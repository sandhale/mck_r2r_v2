import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { Route, Routes } from 'react-router-dom';
import { LOGIN_MUTATION } from '../graphql/auth';
import { clearSession } from '../lib/apollo-client';
import LoginPage from '../pages/LoginPage';
import { renderApp, TEST_USER } from './render';

const tree = (
  <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/apply" element={<p>apply page</p>} />
  </Routes>
);

describe('LoginPage', () => {
  it('renders the Sign in form', () => {
    clearSession();
    renderApp(tree, { route: '/login' });
    expect(screen.getByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument();
    expect(screen.getByLabelText('Email address')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
  });

  it('asks for both fields before submitting', async () => {
    clearSession();
    renderApp(tree, { route: '/login' });
    await userEvent.setup().click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter your email address.')).toBeInTheDocument();
    expect(screen.getByText('Enter your password.')).toBeInTheDocument();
  });

  it('shows a notification for wrong credentials', async () => {
    clearSession();
    const mocks = [
      {
        request: { query: LOGIN_MUTATION, variables: { input: { email: 'a@b.test', password: 'bad' } } },
        result: { errors: [new GraphQLError('nope', { extensions: { code: 'UNAUTHENTICATED' } })] },
      },
    ];
    renderApp(tree, { route: '/login', mocks });
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Email address'), 'a@b.test');
    await user.type(screen.getByLabelText('Password'), 'bad');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Your email or password is not correct.')).toBeInTheDocument();
  });

  it('signs in and moves to /apply', async () => {
    clearSession();
    const mocks = [
      {
        request: { query: LOGIN_MUTATION, variables: { input: { email: TEST_USER.email, password: 'pw' } } },
        result: { data: { login: { token: 't', expiresAt: '2030-01-01T00:00:00Z', user: TEST_USER } } },
      },
    ];
    renderApp(tree, { route: '/login', mocks });
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Email address'), TEST_USER.email);
    await user.type(screen.getByLabelText('Password'), 'pw');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('apply page')).toBeInTheDocument();
  });
});
