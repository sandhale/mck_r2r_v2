import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { Route, Routes } from 'react-router-dom';
import { CREATE_APPLICATION_MUTATION, PRODUCTS_QUERY } from '../graphql/application';
import ChooseAccountPage from '../pages/ChooseAccountPage';
import { renderApp } from './render';

const APP_ID = 'a3f1c9e2-7b4d-4c1a-9e55-2d8f6b0a41c7';
const CURRENT = { id: 'CURRENT-STD', productCode: 'CURRENT-STD', productType: 'CURRENT', name: 'Current account' };
const SAVINGS = { id: 'SAVINGS-EASY', productCode: 'SAVINGS-EASY', productType: 'SAVINGS', name: 'Easy-access savings account' };

const productsMock = (products = [CURRENT, SAVINGS]) => ({
  request: { query: PRODUCTS_QUERY },
  result: { data: { products } },
});

const created = (productCode: string, product: typeof CURRENT) => ({
  request: { query: CREATE_APPLICATION_MUTATION, variables: { input: { productCode } } },
  result: {
    data: {
      createApplication: {
        application: {
          id: APP_ID,
          productCode,
          lifecycleState: 'STARTED',
          version: 0,
          product: { id: product.id, name: product.name, productType: product.productType },
          eligibility: null,
        },
      },
    },
  },
});

const tree = (
  <Routes>
    <Route path="/" element={<ChooseAccountPage />} />
    <Route path="/apply/details/:id" element={<p>details page</p>} />
  </Routes>
);

describe('ChooseAccountPage', () => {
  it('renders the heading, tiles with the current account selected, helper and summary', async () => {
    renderApp(tree, { mocks: [productsMock()] });
    expect(screen.getByRole('heading', { level: 1, name: 'Choose your account' })).toBeInTheDocument();
    const group = await screen.findByRole('group', { name: 'Account type (required)' });
    expect(within(group).getByRole('radio', { name: /Current account/ })).toBeChecked();
    expect(within(group).getByRole('radio', { name: /Easy-access savings account/ })).not.toBeChecked();
    expect(screen.getByText('For everyday spending, bills and payments.')).toBeInTheDocument();
    expect(screen.getByText('For putting money aside, with access when you need it.')).toBeInTheDocument();
    expect(screen.getByText('You can apply for one account at a time. Each application is for one account.')).toBeInTheDocument();
    const summary = screen.getByRole('complementary');
    expect(within(summary).getByText('Issued when you start')).toBeInTheDocument();
    expect(within(summary).getByText('Not started')).toBeInTheDocument();
    expect(screen.getByText('What happens next')).toBeInTheDocument();
  });

  it('State A: shows the validation message when no account can be chosen', async () => {
    renderApp(tree, { mocks: [productsMock([SAVINGS])] });
    const user = userEvent.setup();
    const group = await screen.findByRole('group', { name: 'Account type (required)' });
    // Savings is the only product, and nothing is selected by default.
    expect(within(group).getByRole('radio', { name: /Easy-access savings account/ })).not.toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Start application' }));
    expect(await screen.findByText('Choose an account type to continue.')).toHaveAttribute('role', 'alert');
  });

  it('State B: starts a savings application and shows the reference', async () => {
    renderApp(tree, { mocks: [productsMock(), created('SAVINGS-EASY', SAVINGS)] });
    const user = userEvent.setup();
    await user.click(await screen.findByRole('radio', { name: /Easy-access savings account/ }));
    await user.click(screen.getByRole('button', { name: 'Start application' }));
    expect(await screen.findByText('Application started')).toBeInTheDocument();
    expect(screen.getByText('Your easy-access savings account application is saved. You can come back to it at any time.')).toBeInTheDocument();
    expect(screen.getByText(APP_ID)).toHaveClass('r2r-id-value');
    expect(within(screen.getByRole('complementary')).getByText('Started')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Continue to your details' }));
    expect(await screen.findByText('details page')).toBeInTheDocument();
  });

  it('State D: shows the service problem with the support reference', async () => {
    const failing = {
      request: { query: CREATE_APPLICATION_MUTATION, variables: { input: { productCode: 'CURRENT-STD' } } },
      result: {
        errors: [new GraphQLError('Something went wrong.', { extensions: { code: 'INTERNAL_SERVER_ERROR', correlationId: '7d2e41a0-5c93-4b8e-a1f6-0b3c92e7d8a4' } })],
      },
    };
    renderApp(tree, { mocks: [productsMock(), failing, created('CURRENT-STD', CURRENT)] });
    const user = userEvent.setup();
    await screen.findByRole('group', { name: 'Account type (required)' });
    await user.click(screen.getByRole('button', { name: 'Start application' }));
    expect(await screen.findByText('We could not start your application')).toBeInTheDocument();
    expect(screen.getByText('7d2e41a0-5c93-4b8e-a1f6-0b3c92e7d8a4')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Application started')).toBeInTheDocument();
  });

  it('State C: includes the resume card', async () => {
    renderApp(tree, { mocks: [productsMock()] });
    expect(screen.getByRole('heading', { name: 'Resume an application' })).toBeInTheDocument();
    expect(screen.getByLabelText('Application reference')).toBeInTheDocument();
  });
});
