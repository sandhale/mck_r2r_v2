import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { RequireAuth } from '../components/auth/RequireAuth';
import { ME_QUERY } from '../graphql/auth';
import { clearSession, setToken } from '../lib/apollo-client';
import { renderApp, TEST_USER } from './render';

const tree = (
  <Routes>
    <Route path="/login" element={<p>login screen</p>} />
    <Route
      path="/apply"
      element={
        <RequireAuth>
          <p>protected content</p>
        </RequireAuth>
      }
    />
  </Routes>
);

describe('RequireAuth', () => {
  it('redirects anonymous visitors to /login', async () => {
    clearSession();
    renderApp(tree, { route: '/apply' });
    expect(await screen.findByText('login screen')).toBeInTheDocument();
    expect(screen.queryByText('protected content')).not.toBeInTheDocument();
  });

  it('renders children for a signed-in user', async () => {
    setToken('t');
    renderApp(tree, { route: '/apply', mocks: [{ request: { query: ME_QUERY }, result: { data: { me: TEST_USER } } }] });
    expect(await screen.findByText('protected content')).toBeInTheDocument();
  });
});
