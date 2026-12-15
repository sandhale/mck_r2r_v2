import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LOGIN_MUTATION, LOGOUT_MUTATION, ME_QUERY } from '../graphql/auth';
import { clearSession, getToken, setToken } from '../lib/apollo-client';
import { useAuth } from '../lib/auth-context';
import { renderApp, TEST_USER } from './render';

function Probe() {
  const { user, loading, login, logout } = useAuth();
  return (
    <div>
      <p data-testid="state">{loading ? 'loading' : (user?.email ?? 'anonymous')}</p>
      <button onClick={() => void login('amara.okafor@r2r.test', 'pw')}>login</button>
      <button onClick={() => void logout()}>logout</button>
    </div>
  );
}

describe('AuthProvider', () => {
  it('starts anonymous without a stored token', async () => {
    clearSession();
    renderApp(<Probe />);
    expect(await screen.findByText('anonymous')).toBeInTheDocument();
  });

  it('restores the user from a stored token through the me query', async () => {
    setToken('stored');
    renderApp(<Probe />, { mocks: [{ request: { query: ME_QUERY }, result: { data: { me: TEST_USER } } }] });
    expect(await screen.findByText(TEST_USER.email)).toBeInTheDocument();
  });

  it('drops an invalid stored token', async () => {
    setToken('stale');
    renderApp(<Probe />, { mocks: [{ request: { query: ME_QUERY }, result: { data: { me: null } } }] });
    expect(await screen.findByText('anonymous')).toBeInTheDocument();
    expect(getToken()).toBeNull();
  });

  it('logs in, stores the token, then logs out and clears it', async () => {
    clearSession();
    const mocks = [
      {
        request: { query: LOGIN_MUTATION, variables: { input: { email: 'amara.okafor@r2r.test', password: 'pw' } } },
        result: { data: { login: { token: 'tok', expiresAt: '2030-01-01T00:00:00Z', user: TEST_USER } } },
      },
      { request: { query: LOGOUT_MUTATION }, result: { data: { logout: { success: true } } } },
    ];
    renderApp(<Probe />, { mocks });
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'login' }));
    expect(await screen.findByText(TEST_USER.email)).toBeInTheDocument();
    expect(getToken()).toBe('tok');
    await user.click(screen.getByRole('button', { name: 'logout' }));
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('anonymous'));
    expect(getToken()).toBeNull();
  });
});
