import { useRef, useState } from 'react';
import { useApolloClient, useMutation, useQuery } from '@apollo/client';
import { Column, Grid, InlineLoading, InlineNotification, Loading } from '@carbon/react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { DigitalIdentityCard } from '../components/apply/DigitalIdentityCard';
import { IdentityFallbackForm, type FallbackSubmission } from '../components/apply/IdentityFallbackForm';
import { IdentityStatusPanel, type IdentityPanelState } from '../components/apply/IdentityStatusPanel';
import { ServiceProblemNotification } from '../components/apply/ServiceProblemNotification';
import { ApplicationSummary } from '../components/layout/ApplicationSummary';
import { PageHeading } from '../components/layout/PageHeading';
import { ProgressSteps } from '../components/layout/ProgressSteps';
import {
  IDENTITY_APPLICATION_QUERY,
  RUN_SCREENING_MUTATION,
  START_IDENTITY_VERIFICATION_MUTATION,
  SUBMIT_IDENTITY_DOCUMENT_MUTATION,
  type IdentityApplication,
} from '../graphql/identity';
import { readError } from '../lib/graphql-errors';
import { routeForState } from '../lib/application-routes';
import { buildDigitalReference, buildRunReference, sandboxControlsEnabled } from '../lib/identity-sandbox';

type View =
  | { kind: 'start' }
  | { kind: 'fallback' }
  | { kind: 'panel'; panel: IdentityPanelState };

function viewFor(app: IdentityApplication): View {
  const identity = app.identity;
  if (app.lifecycleState === 'SCREENING') {
    return { kind: 'panel', panel: { kind: 'confirmed', verifiedAt: identity?.verifiedAt ?? null } };
  }
  if (app.lifecycleState === 'IDENTITY_PENDING') {
    if (identity?.document) {
      return {
        kind: 'panel',
        panel: { kind: 'document-sent', documentType: identity.document.documentType, expiryDate: identity.document.expiryDate },
      };
    }
    if (identity?.verificationResult === 'FAILED') return { kind: 'fallback' };
    return { kind: 'panel', panel: { kind: 'progress' } };
  }
  return { kind: 'start' };
}

function identityLabel(view: View): string {
  if (view.kind === 'panel') {
    if (view.panel.kind === 'confirmed') return 'Confirmed';
    if (view.panel.kind === 'progress') return 'Check in progress';
  }
  return 'Not yet confirmed';
}

function statusLabel(state: IdentityApplication['lifecycleState']): string {
  if (state === 'IDENTITY_PENDING') return 'Identity pending';
  if (state === 'SCREENING') return 'Identity confirmed';
  return 'Details captured';
}

export default function ConfirmIdentityPage() {
  const { applicationId = '' } = useParams();
  const navigate = useNavigate();
  const { search } = useLocation();
  const client = useApolloClient();
  const { data, loading, error: loadError, refetch } = useQuery(IDENTITY_APPLICATION_QUERY, {
    variables: { id: applicationId },
    fetchPolicy: 'network-only',
  });
  const [startVerification] = useMutation(START_IDENTITY_VERIFICATION_MUTATION);
  const [sendDocument] = useMutation(SUBMIT_IDENTITY_DOCUMENT_MUTATION);
  const [runScreening] = useMutation(RUN_SCREENING_MUTATION);
  const [busy, setBusy] = useState(false);
  const [startProblem, setStartProblem] = useState<{ correlationId: string | null } | null>(null);
  const [documentProblem, setDocumentProblem] = useState<{ correlationId: string | null; message: string | null } | null>(null);
  const [continueProblem, setContinueProblem] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  // One reference per user intent: "Try again" resends the same one.
  const reference = useRef<string | null>(null);

  const application = data?.application ?? null;

  if (loading && !application) {
    return (
      <Grid>
        <Column sm={4} md={8} lg={16}>
          <div role="status" aria-label="Loading your application">
            <Loading small withOverlay={false} description="Loading your application" />
          </div>
        </Column>
      </Grid>
    );
  }

  if (loadError || !application) {
    const info = readError(loadError);
    const notFound = !loadError || ['NOT_FOUND', 'FORBIDDEN', 'BAD_USER_INPUT'].includes(info.code);
    return (
      <Grid>
        <Column sm={4} md={8} lg={10} className="r2r-stack">
          <PageHeading title="Confirm your identity" />
          {notFound ? (
            <>
              <InlineNotification
                role="alert"
                kind="error"
                lowContrast
                hideCloseButton
                title="We could not find that application"
                subtitle="Check the reference and try again. Only you can open your own application."
              />
              <Link to="/apply">Back to choose your account</Link>
            </>
          ) : (
            <ServiceProblemNotification
              title="We could not open your application"
              subtitle="Nothing has changed. Try again in a moment. If this keeps happening, quote the support reference below."
              correlationId={info.correlationId}
              onRetry={() => void refetch()}
            />
          )}
        </Column>
      </Grid>
    );
  }

  if (application.lifecycleState === 'STARTED') {
    return <Navigate to={routeForState('STARTED', application.id)} replace />;
  }

  const view = viewFor(application);
  const productName = application.product?.name ?? 'Current account';

  async function start() {
    setBusy(true);
    setStartProblem(null);
    reference.current ??= buildDigitalReference(search, sandboxControlsEnabled());
    try {
      const result = await startVerification({
        variables: { input: { applicationId, digitalReference: reference.current } },
      });
      reference.current = null;
      // The payload's application is nullable: fall back to a fresh read.
      if (!result.data?.startIdentityVerification.application) await refetch();
    } catch (err) {
      setStartProblem({ correlationId: readError(err).correlationId });
    } finally {
      setBusy(false);
    }
  }

  async function submitDocument(submission: FallbackSubmission) {
    setBusy(true);
    setDocumentProblem(null);
    try {
      const result = await sendDocument({ variables: { input: { applicationId, ...submission } } });
      if (!result.data?.submitIdentityDocument.application) await refetch();
    } catch (err) {
      const info = readError(err);
      setDocumentProblem({
        correlationId: info.correlationId,
        message: info.code === 'BAD_USER_INPUT' ? info.fieldErrors[0]?.message ?? info.message : null,
      });
    } finally {
      setBusy(false);
    }
  }

  async function continueApplication() {
    setBusy(true);
    setContinueProblem(null);
    try {
      await runScreening({ variables: { input: { applicationId, runReference: buildRunReference() } } });
      navigate(`/apply/progress/${applicationId}`, { state: { justSubmitted: true } });
    } catch (err) {
      const info = readError(err);
      // CONFLICT means this application has already moved on: carry on to the progress page.
      if (info.code === 'CONFLICT') {
        await client.reFetchObservableQueries();
        navigate(`/apply/progress/${applicationId}`, { state: { justSubmitted: true } });
      } else {
        setContinueProblem('Your application has not changed. Try again in a moment.');
      }
    } finally {
      setBusy(false);
    }
  }

  async function refresh() {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }

  const summaryRows = [
    { label: 'Account', value: productName },
    { label: 'Application reference', value: application.id, mono: true },
    { label: 'Status', value: statusLabel(application.lifecycleState) },
    { label: 'Identity', value: identityLabel(view) },
  ];

  return (
    <Grid>
      <Column sm={4} md={8} lg={16}>
        <ProgressSteps current={2} />
      </Column>
      <Column sm={4} md={8} lg={16}>
        <PageHeading title="Confirm your identity" />
      </Column>
      <Column sm={4} md={8} lg={10} className="r2r-stack-lg">
        <p className="r2r-muted">
          We need to check that you are who you say you are. The quickest way is a digital identity check on your phone.
        </p>
        {view.kind === 'start' && startProblem && (
          <ServiceProblemNotification
            title="We could not start your identity check"
            subtitle="Your application is safe and has not changed. Try again in a moment. If this keeps happening, quote the support reference below."
            correlationId={startProblem.correlationId}
            onRetry={() => void start()}
          />
        )}
        {view.kind === 'start' && !startProblem && (
          <DigitalIdentityCard busy={busy} onBack={() => navigate(`/apply/details/${applicationId}`)} onStart={() => void start()} />
        )}
        {view.kind === 'fallback' && (
          <div className="r2r-stack">
            {documentProblem && (
              <ServiceProblemNotification
                title="We could not send your document"
                subtitle={
                  documentProblem.message ??
                  'Your application has not changed. Try again in a moment. If this keeps happening, quote the support reference below.'
                }
                correlationId={documentProblem.correlationId}
              />
            )}
            <IdentityFallbackForm busy={busy} onSubmit={(s) => void submitDocument(s)} />
          </div>
        )}
        {view.kind === 'panel' && (
          <>
            <IdentityStatusPanel
              state={view.panel}
              busy={busy}
              continueProblem={continueProblem}
              onRefresh={() => void refresh()}
              onContinue={() => void continueApplication()}
            />
            {refreshing && <InlineLoading description="Refreshing" />}
          </>
        )}
      </Column>
      <Column sm={4} md={8} lg={6}>
        <ApplicationSummary rows={summaryRows}>
          <hr className="r2r-divider" />
          <h3 className="r2r-heading-01">Good to know</h3>
          <ul className="r2r-bullets">
            <li>Your application stays on hold while your identity is being confirmed.</li>
            <li>You can leave and resume later.</li>
            <li>If the digital check does not work, we will tell you what to do next.</li>
          </ul>
        </ApplicationSummary>
      </Column>
    </Grid>
  );
}
