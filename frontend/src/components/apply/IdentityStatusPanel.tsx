import { ArrowRight } from '@carbon/icons-react';
import { Button, InlineLoading, InlineNotification } from '@carbon/react';
import { formatDateTime, isoToUkDate } from '../../lib/date-format';

export type IdentityPanelState =
  | { kind: 'progress' }
  | { kind: 'confirmed'; verifiedAt: string | null }
  | { kind: 'document-sent'; documentType: 'PASSPORT' | 'DRIVING_LICENCE'; expiryDate: string };

interface Props {
  state: IdentityPanelState;
  busy?: boolean;
  /** Shown under "Continue" when starting the next stage failed. */
  continueProblem?: string | null;
  onRefresh: () => void;
  onContinue: () => void;
}

const DOCUMENT_NAMES = { PASSPORT: 'Passport', DRIVING_LICENCE: 'Driving licence' } as const;

/** WF3 states A (check in progress), B (identity confirmed) and D (backup document sent). */
export function IdentityStatusPanel({ state, busy = false, continueProblem, onRefresh, onContinue }: Props) {
  if (state.kind === 'progress') {
    return (
      <section className="r2r-tile r2r-stack" aria-labelledby="identity-state-title">
        <h2 id="identity-state-title" className="r2r-heading-02">
          Checking your identity
        </h2>
        <InlineLoading status="active" description="Waiting for your identity check to finish" />
        <p className="r2r-muted">
          This can take a few minutes. You can keep this page open, or leave and come back to it later.
        </p>
        <dl className="r2r-summary">
          <dt>Identity</dt>
          <dd>Check in progress</dd>
          <dt>Status</dt>
          <dd>Identity pending</dd>
        </dl>
        <Button kind="tertiary" onClick={onRefresh}>
          Refresh
        </Button>
      </section>
    );
  }

  if (state.kind === 'confirmed') {
    return (
      <section className="r2r-tile r2r-stack" aria-labelledby="identity-state-title">
        <h2 id="identity-state-title" className="r2r-heading-02">
          Identity confirmed
        </h2>
        <InlineNotification
          role="status"
          kind="success"
          lowContrast
          hideCloseButton
          title="Your identity is confirmed"
          subtitle="Thank you. You can continue with your application."
        />
        <dl className="r2r-summary">
          <dt>Identity</dt>
          <dd>Confirmed</dd>
          {state.verifiedAt && (
            <>
              <dt>Confirmed on</dt>
              <dd>{formatDateTime(state.verifiedAt)}</dd>
            </>
          )}
        </dl>
        {continueProblem && (
          <InlineNotification
            role="alert"
            kind="error"
            lowContrast
            hideCloseButton
            title="We could not continue your application"
            subtitle={continueProblem}
          />
        )}
        <div className="r2r-btn-group">
          <Button kind="primary" renderIcon={ArrowRight} disabled={busy} onClick={onContinue}>
            Continue
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className="r2r-tile r2r-stack" aria-labelledby="identity-state-title">
      <h2 id="identity-state-title" className="r2r-heading-02">
        Document received
      </h2>
      <InlineNotification
        role="status"
        kind="info"
        lowContrast
        hideCloseButton
        title="We have your document"
        subtitle="Your application stays on hold while we confirm your identity. You do not need to do anything else for now."
      />
      <dl className="r2r-summary">
        <dt>Document</dt>
        <dd>{`${DOCUMENT_NAMES[state.documentType]}, expires ${isoToUkDate(state.expiryDate)}`}</dd>
        <dt>Status</dt>
        <dd>Identity pending</dd>
      </dl>
    </section>
  );
}
