import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { Route, Routes } from 'react-router-dom';
import {
  IDENTITY_APPLICATION_QUERY,
  RUN_SCREENING_MUTATION,
  START_IDENTITY_VERIFICATION_MUTATION,
  SUBMIT_IDENTITY_DOCUMENT_MUTATION,
} from '../graphql/identity';
import ConfirmIdentityPage from '../pages/ConfirmIdentityPage';
import { renderApp } from './render';

const ID = 'a3f1c9e2-7b4d-4c1a-9e55-2d8f6b0a41c7';
const VERIFIED_AT = '2026-12-15T10:51:00.000Z';

interface Identity {
  verificationResult: string;
  verifiedAt: string | null;
  fallbackAvailable: boolean;
  document: { documentType: string; expiryDate: string } | null;
}

function application(lifecycleState: string, identity: Identity | null = null) {
  return {
    __typename: 'Application',
    id: ID,
    productCode: 'CURRENT-STD',
    lifecycleState,
    version: 1,
    createdAt: '2026-12-15T10:00:00.000Z',
    updatedAt: VERIFIED_AT,
    product: { __typename: 'Product', id: 'CURRENT-STD', name: 'Current account', productType: 'CURRENT' },
    identity: identity ? { __typename: 'IdentityStatus', ...identity, document: identity.document ? { __typename: 'IdentityDocumentSummary', ...identity.document } : null } : null,
  };
}

const failed: Identity = { verificationResult: 'FAILED', verifiedAt: VERIFIED_AT, fallbackAvailable: true, document: null };
const pending: Identity = { verificationResult: 'PENDING', verifiedAt: VERIFIED_AT, fallbackAvailable: false, document: null };
const passed: Identity = { verificationResult: 'PASSED', verifiedAt: VERIFIED_AT, fallbackAvailable: false, document: null };

const load = (state: string, identity: Identity | null = null) => ({
  request: { query: IDENTITY_APPLICATION_QUERY, variables: { id: ID } },
  result: { data: { application: application(state, identity) } },
});

const anyVars = () => true;

const tree = (
  <Routes>
    <Route path="/apply/identity/:applicationId" element={<ConfirmIdentityPage />} />
    <Route path="/apply/details/:id" element={<p>details page</p>} />
    <Route path="/apply/progress/:id" element={<p>progress page</p>} />
  </Routes>
);
const route = `/apply/identity/${ID}`;

describe('ConfirmIdentityPage', () => {
  it('shows the start card for DETAILS_CAPTURED with the wireframe copy', async () => {
    renderApp(tree, { route, mocks: [load('DETAILS_CAPTURED')] });
    expect(await screen.findByRole('heading', { level: 1, name: 'Confirm your identity' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Digital identity check' })).toBeInTheDocument();
    expect(screen.getByText(/You will need a smartphone with a camera/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start identity check' })).toBeInTheDocument();
    expect(screen.getByText('Details captured')).toBeInTheDocument();
    expect(screen.getByText('Not yet confirmed')).toBeInTheDocument();
    expect(screen.getByText('Good to know')).toBeInTheDocument();
  });

  it('state A: a pending check shows the in-progress panel and Refresh re-queries', async () => {
    renderApp(tree, { route, mocks: [load('IDENTITY_PENDING', pending), load('IDENTITY_PENDING', passed)] });
    expect(await screen.findByText('Waiting for your identity check to finish')).toBeInTheDocument();
    expect(screen.getAllByText('Check in progress').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Identity pending')).toHaveLength(2);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Refresh' }));
    expect(await screen.findByText('Waiting for your identity check to finish')).toBeInTheDocument();
  });

  it('starting the check sends an r2r- reference and shows state A for PENDING', async () => {
    let seen = '';
    const start = {
      request: { query: START_IDENTITY_VERIFICATION_MUTATION, variables: anyVars },
      variableMatcher: (v: { input: { applicationId: string; digitalReference: string } }) => {
        seen = v.input.digitalReference;
        return v.input.applicationId === ID;
      },
      result: {
        data: {
          startIdentityVerification: {
            __typename: 'StartIdentityVerificationPayload',
            verification: { __typename: 'IdentityVerification', id: 'v1', verificationResult: 'PENDING', verifiedAt: VERIFIED_AT, fallbackAvailable: false },
            application: application('IDENTITY_PENDING', pending),
          },
        },
      },
    };
    renderApp(tree, { route, mocks: [load('DETAILS_CAPTURED'), { ...start, request: { query: START_IDENTITY_VERIFICATION_MUTATION } }] });
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Start identity check' }));
    expect(await screen.findByText('Waiting for your identity check to finish')).toBeInTheDocument();
    expect(seen).toMatch(/^(r2r-|fail-r2r-|pending-r2r-)/);
  });

  it('state B: a confirmed identity shows the success message, the time and Continue runs screening', async () => {
    const screening = {
      request: { query: RUN_SCREENING_MUTATION },
      variableMatcher: (v: { input: { applicationId: string; runReference: string } }) =>
        v.input.applicationId === ID && /^r2r-/.test(v.input.runReference),
      result: {
        data: { runScreening: { __typename: 'RunScreeningPayload', application: { ...application('SCREENING', passed) } } },
      },
    };
    renderApp(tree, { route, mocks: [load('SCREENING', passed), screening] });
    expect(await screen.findByText('Your identity is confirmed')).toBeInTheDocument();
    expect(screen.getByText('Thank you. You can continue with your application.')).toBeInTheDocument();
    expect(screen.getByText('Confirmed on')).toBeInTheDocument();
    expect(screen.getByText(/15 December 2026/)).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByText('progress page')).toBeInTheDocument();
  });

  it('state B: a CONFLICT from screening is treated as already screened', async () => {
    const screening = {
      request: { query: RUN_SCREENING_MUTATION },
      variableMatcher: () => true,
      result: { errors: [new GraphQLError('already', { extensions: { code: 'CONFLICT', status: 409 } })] },
    };
    renderApp(tree, { route, mocks: [load('SCREENING', passed), screening, load('SCREENING', passed)] });
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Continue' }));
    expect(await screen.findByText('progress page')).toBeInTheDocument();
  });

  it('state B: a screening service problem keeps the page and offers Continue again', async () => {
    const screening = {
      request: { query: RUN_SCREENING_MUTATION },
      variableMatcher: () => true,
      result: { errors: [new GraphQLError('boom', { extensions: { code: 'INTERNAL_SERVER_ERROR' } })] },
    };
    renderApp(tree, { route, mocks: [load('SCREENING', passed), screening] });
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Continue' }));
    expect(await screen.findByText('We could not continue your application')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continue' })).toBeEnabled();
  });

  it('state C: a failed check offers the backup document form; submitting shows state D', async () => {
    const send = {
      request: { query: SUBMIT_IDENTITY_DOCUMENT_MUTATION },
      variableMatcher: (v: { input: { applicationId: string; documentType: string; expiryDate: string; reference: string } }) =>
        v.input.applicationId === ID &&
        v.input.documentType === 'PASSPORT' &&
        v.input.expiryDate === '2031-07-22' &&
        /^doc-/.test(v.input.reference),
      result: {
        data: {
          submitIdentityDocument: {
            __typename: 'SubmitIdentityDocumentPayload',
            document: { __typename: 'IdentityDocument', id: 'd1', documentType: 'PASSPORT', expiryDate: '2031-07-22' },
            application: application('IDENTITY_PENDING', { ...failed, fallbackAvailable: false, document: { documentType: 'PASSPORT', expiryDate: '2031-07-22' } }),
          },
        },
      },
    };
    renderApp(tree, { route, mocks: [load('IDENTITY_PENDING', failed), send] });
    expect(await screen.findByText('We could not confirm your identity digitally')).toBeInTheDocument();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Expiry date (required)'), '22/07/2031');
    await user.upload(screen.getByLabelText('Photo of your document'), new File(['x'], 'p.png', { type: 'image/png' }));
    await user.click(screen.getByRole('button', { name: 'Submit document' }));
    expect(await screen.findByText('We have your document')).toBeInTheDocument();
    expect(screen.getByText('Passport, expires 22/07/2031')).toBeInTheDocument();
    expect(screen.getAllByText('Identity pending')).toHaveLength(2);
  });

  it('state D on reload: an existing document shows "We have your document"', async () => {
    renderApp(tree, {
      route,
      mocks: [load('IDENTITY_PENDING', { ...failed, fallbackAvailable: false, document: { documentType: 'DRIVING_LICENCE', expiryDate: '2030-01-05' } })],
    });
    expect(await screen.findByText('We have your document')).toBeInTheDocument();
    expect(screen.getByText('Driving licence, expires 05/01/2030')).toBeInTheDocument();
  });

  it('state E: a failing start shows the support reference and Try again', async () => {
    const start = {
      request: { query: START_IDENTITY_VERIFICATION_MUTATION },
      variableMatcher: () => true,
      result: {
        errors: [new GraphQLError('x', { extensions: { code: 'INTERNAL_SERVER_ERROR', correlationId: 'c41f08d3-1e6a-47b2-8d09-5a7be3f2c610' } })],
      },
    };
    renderApp(tree, { route, mocks: [load('DETAILS_CAPTURED'), start] });
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Start identity check' }));
    expect(await screen.findByText('We could not start your identity check')).toBeInTheDocument();
    expect(screen.getByText('c41f08d3-1e6a-47b2-8d09-5a7be3f2c610')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('sends a STARTED application back to its details', async () => {
    renderApp(tree, { route, mocks: [load('STARTED')] });
    expect(await screen.findByText('details page')).toBeInTheDocument();
  });
});
