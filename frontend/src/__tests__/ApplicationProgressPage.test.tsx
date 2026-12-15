import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { Route, Routes } from 'react-router-dom';
import { IDENTITY_APPLICATION_QUERY } from '../graphql/identity';
import ApplicationProgressPage from '../pages/ApplicationProgressPage';
import { renderApp } from './render';

const ID = 'a3f1c9e2-7b4d-4c1a-9e55-2d8f6b0a41c7';

function application(lifecycleState = 'SCREENING') {
  return {
    __typename: 'Application',
    id: ID,
    productCode: 'CURRENT-STD',
    lifecycleState,
    version: 2,
    createdAt: '2026-12-15T10:00:00.000Z',
    updatedAt: '2026-12-15T10:51:00.000Z',
    product: { __typename: 'Product', id: 'CURRENT-STD', name: 'Current account', productType: 'CURRENT' },
    identity: null,
  };
}

const load = (state = 'SCREENING') => ({
  request: { query: IDENTITY_APPLICATION_QUERY, variables: { id: ID } },
  result: { data: { application: application(state) } },
});

const tree = (props: { pollIntervalMs?: number; slowAfterMs?: number } = {}) => (
  <Routes>
    <Route path="/apply/progress/:applicationId" element={<ApplicationProgressPage {...props} />} />
    <Route path="/apply" element={<p>choose page</p>} />
  </Routes>
);
const route = `/apply/progress/${ID}`;
const OUTCOME_WORDS = /approved|declined|rejected|screening|sanction|risk|pep\b|adverse|referral|manual review/i;

describe('ApplicationProgressPage', () => {
  it('state C: entered directly shows Welcome back and only "In progress"', async () => {
    renderApp(tree({ pollIntervalMs: 60_000 }), { route, mocks: [load()] });
    expect(await screen.findByRole('heading', { level: 1, name: 'Application progress' })).toBeInTheDocument();
    expect(await screen.findByText('Welcome back')).toBeInTheDocument();
    expect(screen.getByText('Your application is still in progress. There is nothing you need to do. We will show the next update here.')).toBeInTheDocument();
    expect(screen.getByText('In progress')).toBeInTheDocument();
    expect(screen.getByText('This is not a decision on your application. We will show you the next update on this page when it is ready.')).toBeInTheDocument();
    expect(screen.getByText('Application reference')).toBeInTheDocument();
    expect(screen.getByText(ID)).toBeInTheDocument();
    expect(screen.getByText('Submitted on')).toBeInTheDocument();
    expect(screen.getByText('While you wait')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Help and support' })).toBeInTheDocument();
  });

  it('never states or implies an outcome, whatever the lifecycle state', async () => {
    for (const state of ['STARTED', 'DETAILS_CAPTURED', 'IDENTITY_PENDING', 'SCREENING']) {
      const { container, unmount } = renderApp(tree({ pollIntervalMs: 60_000 }), { route, mocks: [load(state)] });
      await screen.findByText('Application status');
      expect(screen.getByText('In progress')).toBeInTheDocument();
      expect(container.textContent ?? '').not.toMatch(OUTCOME_WORDS);
      unmount();
    }
  });

  it('state A: just submitted shows the hand-off message', async () => {
    renderApp(tree({ pollIntervalMs: 60_000 }), { route: { pathname: route, state: { justSubmitted: true } } as unknown as string, mocks: [load()] });
    expect(await screen.findByText('We have everything we need for now')).toBeInTheDocument();
    expect(screen.getByText('Your application has moved on to its next stage.')).toBeInTheDocument();
  });

  it('state B: no change for the slow threshold shows "taking a little longer"', async () => {
    renderApp(tree({ pollIntervalMs: 60_000, slowAfterMs: 50 }), { route, mocks: [load()] });
    expect(await screen.findByText('This is taking a little longer than usual')).toBeInTheDocument();
    expect(screen.getByText('In progress')).toBeInTheDocument();
  });

  it('Refresh status re-reads the application and keeps the view', async () => {
    renderApp(tree({ pollIntervalMs: 60_000 }), { route, mocks: [load(), load()] });
    await screen.findByText('Welcome back');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Refresh status' }));
    expect(await screen.findByText('Welcome back')).toBeInTheDocument();
    expect(screen.getByText('In progress')).toBeInTheDocument();
  });

  it('Return to start goes to /apply', async () => {
    renderApp(tree({ pollIntervalMs: 60_000 }), { route, mocks: [load()] });
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Return to start' }));
    expect(await screen.findByText('choose page')).toBeInTheDocument();
  });

  it('state D: a service problem shows the support reference and Try again', async () => {
    const failing = {
      request: { query: IDENTITY_APPLICATION_QUERY, variables: { id: ID } },
      result: { errors: [new GraphQLError('x', { extensions: { code: 'INTERNAL_SERVER_ERROR', correlationId: 'e90a3b57-2c14-4d86-bf71-6a05d1c8e932' } })] },
    };
    renderApp(tree({ pollIntervalMs: 60_000 }), { route, mocks: [failing, load()] });
    expect(await screen.findByText('We could not show your application status')).toBeInTheDocument();
    expect(screen.getByText('e90a3b57-2c14-4d86-bf71-6a05d1c8e932')).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Welcome back')).toBeInTheDocument();
  });
});
