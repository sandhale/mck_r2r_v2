import type { ApplicationData } from '../graphql/application';

/** The page an application belongs on for its lifecycle state. */
export function routeForState(state: ApplicationData['lifecycleState'], applicationId: string): string {
  switch (state) {
    case 'STARTED':
      return `/apply/details/${applicationId}`;
    case 'DETAILS_CAPTURED':
    case 'IDENTITY_PENDING':
      return `/apply/identity/${applicationId}`;
    case 'SCREENING':
      return `/apply/progress/${applicationId}`;
  }
}
