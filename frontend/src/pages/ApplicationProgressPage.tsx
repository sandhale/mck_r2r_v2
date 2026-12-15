import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@apollo/client';
import { Button, Column, Grid, Loading } from '@carbon/react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ProgressStatusPanel, type ProgressVariant } from '../components/apply/ProgressStatusPanel';
import { ServiceProblemNotification } from '../components/apply/ServiceProblemNotification';
import { PageHeading } from '../components/layout/PageHeading';
import { ProgressSteps } from '../components/layout/ProgressSteps';
import { IDENTITY_APPLICATION_QUERY, type IdentityApplication } from '../graphql/identity';
import { readError } from '../lib/graphql-errors';

interface Props {
  /** How often the status is re-read while the page is open. */
  pollIntervalMs?: number;
  /** How long without a change before "taking longer than usual" is shown. */
  slowAfterMs?: number;
}

export default function ApplicationProgressPage({ pollIntervalMs = 5_000, slowAfterMs = 30_000 }: Props) {
  const { applicationId = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const justSubmitted = (location.state as { justSubmitted?: boolean } | null)?.justSubmitted === true;
  const { data, error, refetch } = useQuery(IDENTITY_APPLICATION_QUERY, {
    variables: { id: applicationId },
    fetchPolicy: 'network-only',
    pollInterval: pollIntervalMs,
    notifyOnNetworkStatusChange: false,
  });
  // A failed poll must not blank a page that already has data.
  const last = useRef<IdentityApplication | null>(null);
  if (data?.application) last.current = data.application;
  const application = data?.application ?? last.current;

  const stamp = application ? `${application.version}|${application.updatedAt}` : null;
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    setSlow(false);
    if (stamp === null) return undefined;
    const timer = window.setTimeout(() => setSlow(true), slowAfterMs);
    return () => window.clearTimeout(timer);
  }, [stamp, slowAfterMs]);

  const steps = (
    <Column sm={4} md={8} lg={16}>
      <ProgressSteps current={3} />
    </Column>
  );

  if (!application) {
    if (!error) {
      return (
        <Grid>
          {steps}
          <Column sm={4} md={8} lg={16}>
            <PageHeading title="Application progress" />
            <div role="status" aria-label="Loading your application status">
              <Loading small withOverlay={false} description="Loading your application status" />
            </div>
          </Column>
        </Grid>
      );
    }
    return (
      <Grid>
        {steps}
        <Column sm={4} md={8} lg={16}>
          <PageHeading title="Application progress" />
        </Column>
        <Column sm={4} md={8} lg={10} className="r2r-stack">
          <ServiceProblemNotification
            title="We could not show your application status"
            subtitle="Your application has not been affected. Try again in a moment. If this keeps happening, quote the support reference below."
            correlationId={readError(error).correlationId}
            onRetry={() => void refetch()}
          />
          <Link to="/apply">Return to start</Link>
        </Column>
      </Grid>
    );
  }

  const variant: ProgressVariant = slow ? 'slow' : justSubmitted ? 'submitted' : 'returning';

  return (
    <Grid>
      {steps}
      <Column sm={4} md={8} lg={16}>
        <PageHeading title="Application progress" />
      </Column>
      <Column sm={4} md={8} lg={10} className="r2r-stack-lg">
        <p className="r2r-muted">
          Thank you. You have given us everything we need for now. We are completing the next stage of your application. You do
          not need to do anything.
        </p>
        <ProgressStatusPanel
          variant={variant}
          productName={application.product?.name ?? 'Current account'}
          applicationId={application.id}
          submittedOn={application.updatedAt}
        />
        {error && (
          <ServiceProblemNotification
            title="We could not show your application status"
            subtitle="Your application has not been affected. Try again in a moment. If this keeps happening, quote the support reference below."
            correlationId={readError(error).correlationId}
          />
        )}
        <div className="r2r-page-actions">
          <Button kind="ghost" onClick={() => navigate('/apply')}>
            Return to start
          </Button>
          <Button kind="tertiary" onClick={() => void refetch()}>
            Refresh status
          </Button>
        </div>
      </Column>
      <Column sm={4} md={8} lg={6}>
        <aside className="r2r-tile" aria-labelledby="summary-title">
          <h2 id="summary-title" className="r2r-heading-03">
            While you wait
          </h2>
          <ul className="r2r-bullets">
            <li>Your application is saved. You can leave this page at any time.</li>
            <li>Use your application reference to come back to it.</li>
            <li>If you need extra time or support, contact us and quote your reference.</li>
          </ul>
          <hr className="r2r-divider" />
          <h3 className="r2r-heading-01">Need help?</h3>
          <p>
            <a href="#main-content">Help and support</a>
          </p>
        </aside>
      </Column>
    </Grid>
  );
}
