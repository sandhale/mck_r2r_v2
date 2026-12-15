import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ProgressSteps } from '../components/layout/ProgressSteps';

describe('ProgressSteps', () => {
  it('shows the four steps with Completed / Current step / Not started labels', () => {
    render(<ProgressSteps current={2} />);
    expect(screen.getByText('Choose account')).toBeInTheDocument();
    expect(screen.getByText('Your details')).toBeInTheDocument();
    expect(screen.getByText('Identity')).toBeInTheDocument();
    expect(screen.getByText('Application progress')).toBeInTheDocument();
    expect(screen.getAllByText('Completed')).toHaveLength(2);
    expect(screen.getAllByText('Current step')).toHaveLength(1);
    expect(screen.getAllByText('Not started')).toHaveLength(1);
  });

  it('labels the list with the step number', () => {
    render(<ProgressSteps current={0} />);
    expect(screen.getByLabelText('Application progress, step 1 of 4')).toBeInTheDocument();
    expect(screen.getAllByText('Not started')).toHaveLength(3);
  });
});
