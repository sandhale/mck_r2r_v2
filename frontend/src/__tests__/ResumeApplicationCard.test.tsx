import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { Route, Routes } from 'react-router-dom';
import { ResumeApplicationCard } from '../components/apply/ResumeApplicationCard';
import { APPLICATION_BY_ID_QUERY } from '../graphql/application';
import { renderApp } from './render';

const ID = 'a3f1c9e2-7b4d-4c1a-9e55-2d8f6b0a41c7';

function found(lifecycleState: string) {
  return {
    request: { query: APPLICATION_BY_ID_QUERY, variables: { id: ID } },
    result: {
      data: {
        application: {
          id: ID,
          productCode: 'SAVINGS-EASY',
          lifecycleState,
          version: 0,
          product: { id: 'SAVINGS-EASY', name: 'Easy-access savings account', productType: 'SAVINGS' },
          eligibility: null,
        },
      },
    },
  };
}

const tree = (
  <Routes>
    <Route path="/" element={<ResumeApplicationCard />} />
    <Route path="/apply/details/:id" element={<p>details page</p>} />
    <Route path="/apply/identity/:id" element={<p>identity page</p>} />
    <Route path="/apply/progress/:id" element={<p>progress page</p>} />
  </Routes>
);

describe('ResumeApplicationCard', () => {
  it('shows the label and helper text', () => {
    renderApp(tree);
    expect(screen.getByLabelText('Application reference')).toBeInTheDocument();
    expect(screen.getByText('Use the reference shown when you started. Only you can open your application.')).toBeInTheDocument();
  });

  it('asks for a reference when empty', async () => {
    renderApp(tree);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Resume application' }));
    expect(await screen.findByText('Enter your application reference.')).toBeInTheDocument();
  });

  it.each([
    ['STARTED', 'details page'],
    ['DETAILS_CAPTURED', 'identity page'],
    ['IDENTITY_PENDING', 'identity page'],
    ['SCREENING', 'progress page'],
  ])('welcomes back and continues from %s to the %s', async (state, page) => {
    renderApp(tree, { mocks: [found(state)] });
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Application reference'), ID);
    await user.click(screen.getByRole('button', { name: 'Resume application' }));
    expect(await screen.findByText('Welcome back')).toBeInTheDocument();
    expect(
      screen.getByText('Your easy-access savings account application is in progress. You do not need to choose your account again.'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByText(page)).toBeInTheDocument();
  });

  it('shows an error notification when the application is not found', async () => {
    const mock = {
      request: { query: APPLICATION_BY_ID_QUERY, variables: { id: ID } },
      result: { errors: [new GraphQLError('nope', { extensions: { code: 'NOT_FOUND' } })] },
    };
    renderApp(tree, { mocks: [mock] });
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Application reference'), ID);
    await user.click(screen.getByRole('button', { name: 'Resume application' }));
    expect(await screen.findByText('We could not find that application')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Continue' })).not.toBeInTheDocument();
  });

  it('shows an error notification when the application belongs to someone else', async () => {
    const mock = {
      request: { query: APPLICATION_BY_ID_QUERY, variables: { id: ID } },
      result: { errors: [new GraphQLError('no', { extensions: { code: 'FORBIDDEN' } })] },
    };
    renderApp(tree, { mocks: [mock] });
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Application reference'), ID);
    await user.click(screen.getByRole('button', { name: 'Resume application' }));
    expect(await screen.findByText('We could not find that application')).toBeInTheDocument();
  });
});
