import { InlineLoading, InlineNotification } from '@carbon/react';
import { formatDateTime } from '../../lib/date-format';

export type ProgressVariant = 'submitted' | 'slow' | 'returning';

interface Props {
  variant: ProgressVariant;
  productName: string;
  applicationId: string;
  submittedOn: string;
}

/** WF4 "Application status" tile. It only ever says "In progress": no lifecycle state or outcome is shown. */
export function ProgressStatusPanel({ variant, productName, applicationId, submittedOn }: Props) {
  return (
    <section className="r2r-tile r2r-stack" aria-labelledby="status-title">
      <h2 id="status-title" className="r2r-heading-03">
        Application status
      </h2>
      <InlineLoading status="active" description="In progress" />
      <p>
        {`Your ${productName.toLowerCase()} application is being processed. This usually does not take long. You can keep this page open or come back to it later using your application reference.`}
      </p>
      {variant === 'submitted' && (
        <InlineNotification
          role="status"
          kind="info"
          lowContrast
          hideCloseButton
          title="We have everything we need for now"
          subtitle="Your application has moved on to its next stage."
        />
      )}
      {variant === 'slow' && (
        <InlineNotification
          role="status"
          kind="info"
          lowContrast
          hideCloseButton
          title="This is taking a little longer than usual"
          subtitle="Your application is still in progress and nothing is needed from you. You can leave this page and come back later."
        />
      )}
      {variant === 'returning' && (
        <InlineNotification
          role="status"
          kind="info"
          lowContrast
          hideCloseButton
          title="Welcome back"
          subtitle="Your application is still in progress. There is nothing you need to do. We will show the next update here."
        />
      )}
      <InlineNotification
        role="status"
        kind="info"
        lowContrast
        hideCloseButton
        title=""
        subtitle="This is not a decision on your application. We will show you the next update on this page when it is ready."
      />
      <dl className="r2r-summary">
        <dt>Account</dt>
        <dd>{productName}</dd>
        <dt>Application reference</dt>
        <dd className="r2r-id-value">{applicationId}</dd>
        <dt>Submitted on</dt>
        <dd>{formatDateTime(submittedOn)}</dd>
      </dl>
    </section>
  );
}
