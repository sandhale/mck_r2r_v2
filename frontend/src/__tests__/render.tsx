import type { ReactElement } from 'react';
import { MockedProvider, type MockedResponse } from '@apollo/client/testing';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../lib/auth-context';

/** The one render helper: Apollo (mocked) + AuthProvider + router, as the app wraps pages. */
export function renderApp(ui: ReactElement, opts: { route?: string; mocks?: MockedResponse[] } = {}) {
  return render(
    <MockedProvider mocks={opts.mocks ?? []}>
      <AuthProvider>
        <MemoryRouter initialEntries={[opts.route ?? '/']}>{ui}</MemoryRouter>
      </AuthProvider>
    </MockedProvider>,
  );
}

export const TEST_USER = { id: 'u1', email: 'amara.okafor@r2r.test', displayName: 'Amara Okafor', role: 'APPLICANT' };
