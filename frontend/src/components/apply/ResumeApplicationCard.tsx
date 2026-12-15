import { useState } from 'react';
import { useApolloClient } from '@apollo/client';
import { ArrowRight } from '@carbon/icons-react';
import { Button, InlineNotification, TextInput } from '@carbon/react';
import { useNavigate } from 'react-router-dom';
import { APPLICATION_BY_ID_QUERY, type ApplicationData } from '../../graphql/application';
import { routeForState } from '../../lib/application-routes';
import { readError } from '../../lib/graphql-errors';
import { ServiceProblemNotification } from './ServiceProblemNotification';

/** "Resume an application": looks the reference up and routes to the page for its lifecycle state. */
export function ResumeApplicationCard() {
  const client = useApolloClient();
  const navigate = useNavigate();
  const [reference, setReference] = useState('');
  const [found, setFound] = useState<ApplicationData | null>(null);
  const [busy, setBusy] = useState(false);
  const [missing, setMissing] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null | undefined>(undefined);

  async function resume() {
    const id = reference.trim();
    setFound(null);
    setMissing(false);
    setProblem(undefined);
    if (!id) {
      setFieldError('Enter your application reference.');
      return;
    }
    setFieldError(null);
    setBusy(true);
    try {
      const { data } = await client.query({ query: APPLICATION_BY_ID_QUERY, variables: { id }, fetchPolicy: 'network-only' });
      if (data.application) setFound(data.application);
      else setMissing(true);
    } catch (err) {
      const info = readError(err);
      if (info.code === 'NOT_FOUND' || info.code === 'FORBIDDEN' || info.code === 'BAD_USER_INPUT') setMissing(true);
      else setProblem(info.correlationId);
    } finally {
      setBusy(false);
    }
  }

  const productName = found?.product?.name?.toLowerCase() ?? 'account';

  return (
    <section className="r2r-card r2r-stack" aria-labelledby="resume-title">
      <h2 id="resume-title" className="r2r-heading-03">
        Resume an application
      </h2>
      <TextInput
        id="resume-ref"
        labelText="Application reference"
        helperText="Use the reference shown when you started. Only you can open your application."
        autoComplete="off"
        value={reference}
        invalid={fieldError !== null}
        invalidText={fieldError ?? ''}
        onChange={(e) => {
          setReference(e.target.value);
          setFound(null);
          setMissing(false);
        }}
      />
      {found && (
        <InlineNotification
          role="status"
          kind="info"
          lowContrast
          hideCloseButton
          title="Welcome back"
          subtitle={`Your ${productName} application is in progress. You do not need to choose your account again.`}
        />
      )}
      {missing && (
        <InlineNotification
          role="alert"
          kind="error"
          lowContrast
          hideCloseButton
          title="We could not find that application"
          subtitle="Check the reference and try again. Only you can open your own application."
        />
      )}
      {problem !== undefined && (
        <ServiceProblemNotification
          title="We could not open your application"
          subtitle="Nothing has changed. Try again in a moment. If this keeps happening, quote the support reference below."
          correlationId={problem}
          onRetry={() => void resume()}
        />
      )}
      <div className="r2r-btn-group">
        <Button kind="tertiary" disabled={busy} onClick={() => void resume()}>
          Resume application
        </Button>
        {found && (
          <Button kind="primary" renderIcon={ArrowRight} onClick={() => navigate(routeForState(found.lifecycleState, found.id))}>
            Continue
          </Button>
        )}
      </div>
    </section>
  );
}
