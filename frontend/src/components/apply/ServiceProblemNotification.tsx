import { Button, InlineNotification } from '@carbon/react';
import { ArrowRight } from '@carbon/icons-react';

interface Props {
  title: string;
  subtitle: string;
  correlationId: string | null;
  onRetry?: () => void;
}

/** Error notification with the support reference (the error's correlationId) and "Try again". */
export function ServiceProblemNotification({ title, subtitle, correlationId, onRetry }: Props) {
  return (
    <div className="r2r-stack">
      <InlineNotification role="alert" kind="error" lowContrast hideCloseButton title={title} subtitle={subtitle} />
      {correlationId && (
        <dl className="r2r-summary">
          <dt>Support reference</dt>
          <dd className="r2r-id-value">{correlationId}</dd>
        </dl>
      )}
      {onRetry && (
        <Button kind="primary" renderIcon={ArrowRight} onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
