import { useRef, useState, type FormEvent } from 'react';
import { useMutation, useQuery } from '@apollo/client';
import { ArrowRight } from '@carbon/icons-react';
import { Button, Column, Grid, InlineLoading, InlineNotification } from '@carbon/react';
import { useNavigate } from 'react-router-dom';
import { ProductTiles } from '../components/apply/ProductTiles';
import { ResumeApplicationCard } from '../components/apply/ResumeApplicationCard';
import { ServiceProblemNotification } from '../components/apply/ServiceProblemNotification';
import { ApplicationSummary } from '../components/layout/ApplicationSummary';
import { PageHeading } from '../components/layout/PageHeading';
import { ProgressSteps } from '../components/layout/ProgressSteps';
import { CREATE_APPLICATION_MUTATION, PRODUCTS_QUERY } from '../graphql/application';
import { newCorrelationId } from '../lib/correlation';
import { readError } from '../lib/graphql-errors';

export default function ChooseAccountPage() {
  const navigate = useNavigate();
  const { data, loading, error: productsError, refetch } = useQuery(PRODUCTS_QUERY);
  const [create, { data: created }] = useMutation(CREATE_APPLICATION_MUTATION);
  const [choice, setChoice] = useState<string | null>(null);
  const [validation, setValidation] = useState<string | null>(null);
  const [problem, setProblem] = useState<{ correlationId: string | null } | null>(null);
  const [busy, setBusy] = useState(false);
  // One key per attempt: "Try again" replays it, so a retry cannot create a second application.
  const idempotencyKey = useRef<string>(newCorrelationId());

  const products = data?.products ?? [];
  const selectedCode = choice ?? products.find((p) => p.productType === 'CURRENT')?.productCode ?? null;
  const selected = products.find((p) => p.productCode === selectedCode);
  const application = created?.createApplication.application ?? null;

  async function start(e?: FormEvent) {
    e?.preventDefault();
    if (!selectedCode) {
      setValidation('Choose an account type to continue.');
      return;
    }
    setValidation(null);
    setProblem(null);
    setBusy(true);
    try {
      await create({
        variables: { input: { productCode: selectedCode } },
        context: { headers: { 'Idempotency-Key': idempotencyKey.current } },
      });
      idempotencyKey.current = newCorrelationId();
    } catch (err) {
      setProblem({ correlationId: readError(err).correlationId });
    } finally {
      setBusy(false);
    }
  }

  const accountName = application?.product?.name ?? selected?.name ?? 'Current account';

  return (
    <Grid>
      <Column sm={4} md={8} lg={16}>
        <ProgressSteps current={0} />
      </Column>
      <Column sm={4} md={8} lg={16}>
        <PageHeading title="Choose your account" />
      </Column>
      <Column sm={4} md={8} lg={10} className="r2r-stack-lg">
        <p className="r2r-muted">
          Open a current account or an easy-access savings account online. You can leave at any time and pick up the same
          application later, without choosing your account again.
        </p>
        <form aria-labelledby="form-title" noValidate onSubmit={(e) => void start(e)}>
          <h2 id="form-title" className="cds--visually-hidden">
            Account choice
          </h2>
          {loading && <InlineLoading description="Loading accounts" role="status" />}
          {productsError && (
            <ServiceProblemNotification
              title="We could not load the accounts"
              subtitle="Try again in a moment. If this keeps happening, quote the support reference below."
              correlationId={readError(productsError).correlationId}
              onRetry={() => void refetch()}
            />
          )}
          {!loading && !productsError && (
            <>
              <ProductTiles products={products} value={selectedCode} onChange={(c) => { setChoice(c); setValidation(null); }} error={validation} />
              <p className="r2r-muted">You can apply for one account at a time. Each application is for one account.</p>
            </>
          )}
          {application && (
            <div className="r2r-stack">
              <InlineNotification
                role="status"
                kind="success"
                lowContrast
                hideCloseButton
                title="Application started"
                subtitle={`Your ${accountName.toLowerCase()} application is saved. You can come back to it at any time.`}
              />
              <Button kind="primary" renderIcon={ArrowRight} onClick={() => navigate(`/apply/details/${application.id}`)}>
                Continue to your details
              </Button>
            </div>
          )}
          {problem && (
            <ServiceProblemNotification
              title="We could not start your application"
              subtitle="Nothing has been saved. Try again in a moment. If this keeps happening, quote the support reference below."
              correlationId={problem.correlationId}
              onRetry={() => void start()}
            />
          )}
          {!application && !problem && (
            <div className="r2r-page-actions">
              <Button
                kind="ghost"
                type="button"
                onClick={() => document.getElementById('resume-ref')?.focus()}
              >
                Resume an application
              </Button>
              <Button kind="primary" type="submit" renderIcon={ArrowRight} disabled={busy || loading}>
                Start application
              </Button>
            </div>
          )}
        </form>
        <ResumeApplicationCard />
      </Column>
      <Column sm={4} md={8} lg={6}>
        <ApplicationSummary
          rows={[
            { label: 'Account', value: accountName },
            { label: 'Status', value: application ? 'Started' : 'Not started' },
            application
              ? { label: 'Application reference', value: application.id, mono: true }
              : { label: 'Application reference', value: 'Issued when you start' },
          ]}
        >
          <hr className="r2r-divider" />
          <h3 className="r2r-heading-01">What happens next</h3>
          <ol className="r2r-steps-list">
            {[
              'Tell us about yourself and confirm you are eligible.',
              'Confirm your identity.',
              'We process your application and show you its status.',
            ].map((text, i) => (
              <li key={text}>
                <span className="r2r-steps-list__num" aria-hidden="true">
                  {i + 1}
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ol>
        </ApplicationSummary>
      </Column>
    </Grid>
  );
}
