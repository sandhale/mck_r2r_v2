import { ArrowRight } from '@carbon/icons-react';
import { Button, InlineNotification } from '@carbon/react';
import { formatDateTime } from '../../lib/date-format';

interface Props {
  isEligible: boolean;
  assessedAt: string;
  productName: string;
  statusLabel: string;
  onContinue: () => void;
  onReview: () => void;
}

/** Eligibility outcome after "Submit details": eligible (continue) or not eligible (review answers). */
export function EligibilityResult({ isEligible, assessedAt, productName, statusLabel, onContinue, onReview }: Props) {
  const name = productName.toLowerCase();
  return (
    <section className="r2r-stack" aria-labelledby="eligibility-title">
      <h2 id="eligibility-title" className="r2r-heading-03">
        Eligibility result
      </h2>
      {isEligible ? (
        <InlineNotification
          role="status"
          kind="success"
          lowContrast
          hideCloseButton
          title="Your details are saved"
          subtitle={`Based on your answers, you can continue with a ${name}.`}
        />
      ) : (
        <InlineNotification
          role="status"
          kind="warning"
          lowContrast
          hideCloseButton
          title="You cannot continue with this account"
          subtitle={`Based on your answers, you are not eligible for a ${name} right now. Your answers have been saved and you can review them.`}
        />
      )}
      <dl className="r2r-summary">
        <dt>Eligibility</dt>
        <dd>{isEligible ? 'Eligible for this account' : 'Not eligible for this account'}</dd>
        <dt>Checked on</dt>
        <dd>{formatDateTime(assessedAt)}</dd>
        {isEligible && (
          <>
            <dt>Status</dt>
            <dd>{statusLabel}</dd>
          </>
        )}
      </dl>
      {isEligible ? (
        <Button kind="primary" renderIcon={ArrowRight} onClick={onContinue}>
          Continue to identity
        </Button>
      ) : (
        <Button kind="tertiary" onClick={onReview}>
          Review my answers
        </Button>
      )}
    </section>
  );
}
