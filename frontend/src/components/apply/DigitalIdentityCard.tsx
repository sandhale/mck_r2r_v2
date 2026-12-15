import { ArrowRight } from '@carbon/icons-react';
import { Button, InlineLoading, InlineNotification } from '@carbon/react';

interface Props {
  busy: boolean;
  onBack: () => void;
  onStart: () => void;
}

const STEPS = [
  'Start the check. It opens a secure identity service for you.',
  'Follow the on-screen instructions to confirm your identity.',
  'Return here. We will show you the result.',
];

/** WF3 start view: the three-step "Digital identity check" tile with Back and "Start identity check". */
export function DigitalIdentityCard({ busy, onBack, onStart }: Props) {
  return (
    <section className="r2r-tile r2r-stack" aria-labelledby="digital-title">
      <h2 id="digital-title" className="r2r-heading-03">
        Digital identity check
      </h2>
      <ol className="r2r-steps-list">
        {STEPS.map((text, i) => (
          <li key={text}>
            <span className="r2r-steps-list__num" aria-hidden="true">
              {i + 1}
            </span>
            <span>{text}</span>
          </li>
        ))}
      </ol>
      <InlineNotification
        role="status"
        kind="info"
        lowContrast
        hideCloseButton
        title=""
        subtitle="You will need a smartphone with a camera and your photo ID to hand. The check usually takes a few minutes."
      />
      <div className="r2r-page-actions">
        <Button kind="ghost" onClick={onBack}>
          Back
        </Button>
        {busy ? (
          <InlineLoading description="Starting your identity check" />
        ) : (
          <Button kind="primary" renderIcon={ArrowRight} onClick={onStart}>
            Start identity check
          </Button>
        )}
      </div>
    </section>
  );
}
