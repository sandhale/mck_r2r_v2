export interface StepDef {
  /** Label in the Carbon ProgressIndicator. */
  progressLabel: string;
  /** Label in the SideNav. */
  navLabel: string;
  /** Route for the step; steps after the first need an application id. */
  path: (applicationId?: string) => string | null;
}

export const STEPS: readonly StepDef[] = [
  { progressLabel: 'Choose account', navLabel: 'Choose your account', path: () => '/apply' },
  { progressLabel: 'Your details', navLabel: 'Your details', path: (id) => (id ? `/apply/details/${id}` : null) },
  { progressLabel: 'Identity', navLabel: 'Confirm your identity', path: (id) => (id ? `/apply/identity/${id}` : null) },
  { progressLabel: 'Application progress', navLabel: 'Application progress', path: (id) => (id ? `/apply/progress/${id}` : null) },
];
