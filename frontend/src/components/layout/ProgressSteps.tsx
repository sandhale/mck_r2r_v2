import { ProgressIndicator, ProgressStep } from '@carbon/react';
import { STEPS } from './steps';

/** Four-step Carbon ProgressIndicator; `current` is the zero-based index of the current step. */
export function ProgressSteps({ current }: { current: 0 | 1 | 2 | 3 }) {
  return (
    <ProgressIndicator
      currentIndex={current}
      spaceEqually
      aria-label={`Application progress, step ${current + 1} of ${STEPS.length}`}
    >
      {STEPS.map((step, i) => (
        <ProgressStep
          key={step.progressLabel}
          label={step.progressLabel}
          secondaryLabel={i < current ? 'Completed' : i === current ? 'Current step' : 'Not started'}
        />
      ))}
    </ProgressIndicator>
  );
}
