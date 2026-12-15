import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphQLError } from 'graphql';
import { Route, Routes } from 'react-router-dom';
import { APPLICATION_BY_ID_QUERY, SUBMIT_DETAILS_MUTATION } from '../graphql/application';
import YourDetailsPage from '../pages/YourDetailsPage';
import { renderApp } from './render';

const ID = 'a3f1c9e2-7b4d-4c1a-9e55-2d8f6b0a41c7';
const PRODUCT = { id: 'CURRENT-STD', name: 'Current account', productType: 'CURRENT' };

function application(lifecycleState: string, eligibility: { isEligible: boolean; assessedAt: string } | null = null) {
  return { id: ID, productCode: 'CURRENT-STD', lifecycleState, version: 0, product: PRODUCT, eligibility };
}

const loadMock = (state = 'STARTED') => ({
  request: { query: APPLICATION_BY_ID_QUERY, variables: { id: ID } },
  result: { data: { application: application(state) } },
});

const INPUT = {
  applicationId: ID,
  givenName: 'Amara',
  familyName: 'Okafor',
  dateOfBirth: '1996-03-14',
  addresses: [
    { line1: '12 Marlow Court', line2: 'Station Road', city: 'Leeds', postcode: 'LS1 4AP', countryCode: 'GB', fromDate: '2023-09-01' },
    { line1: '7 Hallam Street', city: 'Sheffield', postcode: 'S1 2BX', countryCode: 'GB', fromDate: '2019-10-01', toDate: '2023-08-31' },
  ],
  declarations: [
    { declarationType: 'declaration-tax-residency', declaredValue: 'YES' },
    { declarationType: 'declaration-own-account', declaredValue: 'YES' },
    { declarationType: 'declaration-accuracy', declaredValue: 'CONFIRMED' },
  ],
};

const submitMock = (result: object, input = INPUT) => ({
  request: { query: SUBMIT_DETAILS_MUTATION, variables: { input } },
  result,
});

const tree = (
  <Routes>
    <Route path="/apply/details/:applicationId" element={<YourDetailsPage />} />
    <Route path="/apply" element={<p>choose page</p>} />
    <Route path="/apply/identity/:id" element={<p>identity page</p>} />
    <Route path="/apply/progress/:id" element={<p>progress page</p>} />
  </Routes>
);
const route = `/apply/details/${ID}`;

type User = ReturnType<typeof userEvent.setup>;

async function type(user: User, id: string, text: string) {
  const el = document.getElementById(id);
  if (!el) throw new Error(`no field ${id}`);
  await user.clear(el);
  await user.type(el, text);
}

async function fillForm(user: User, overrides: Partial<Record<string, string>> = {}) {
  const v: Record<string, string> = {
    'given-name': 'Amara',
    'family-name': 'Okafor',
    dob: '14/03/1996',
    'addresses-0--line1': '12 Marlow Court',
    'addresses-0--line2': 'Station Road',
    'addresses-0--city': 'Leeds',
    'addresses-0--postcode': 'LS1 4AP',
    'addresses-0--fromDate': '01/09/2023',
    'addresses-1--line1': '7 Hallam Street',
    'addresses-1--city': 'Sheffield',
    'addresses-1--postcode': 'S1 2BX',
    'addresses-1--fromDate': '01/10/2019',
    'addresses-1--toDate': '31/08/2023',
    ...overrides,
  };
  for (const [id, text] of Object.entries(v)) {
    if (text) await type(user, id, text);
  }
  await user.click(screen.getByLabelText('Yes', { selector: '#tax-yes' }));
  await user.click(screen.getByLabelText('Yes, it is for me'));
  await user.click(screen.getByLabelText('I confirm the information I have given is true and complete (required)'));
}

describe('YourDetailsPage', () => {
  it('shows a loading status, then the form and the summary', async () => {
    renderApp(tree, { route, mocks: [loadMock()] });
    expect(screen.getByRole('status', { name: 'Loading your application' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 1, name: 'Your details' })).toBeInTheDocument();
    for (const legend of ['Personal details', 'Where you live', 'Previous address', 'Declarations']) {
      expect(screen.getByText(legend)).toBeInTheDocument();
    }
    expect(screen.getByLabelText('Date of birth (required)')).toBeInTheDocument();
    expect(screen.getByText('Format dd/mm/yyyy. For example, 14/03/1996')).toBeInTheDocument();
    const summary = screen.getByRole('complementary');
    expect(within(summary).getByText(ID)).toBeInTheDocument();
    expect(within(summary).getByText('Started')).toBeInTheDocument();
    expect(within(summary).getByText('Checked when you submit')).toBeInTheDocument();
    expect(within(summary).getByText('Before you submit')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add another address' })).toBeInTheDocument();
  });

  it('State A: client-side checks show per-field messages and the problem notification', async () => {
    renderApp(tree, { route, mocks: [loadMock()] });
    const user = userEvent.setup();
    await screen.findByRole('heading', { name: 'Your details' });
    await type(user, 'given-name', 'Amara');
    await type(user, 'dob', '31/02/1996');
    await user.click(screen.getByRole('button', { name: 'Submit details' }));
    expect(await screen.findByText('There is a problem with your details')).toBeInTheDocument();
    expect(screen.getByText('Complete the highlighted fields. You cannot move on until your details are complete.')).toBeInTheDocument();
    expect(screen.getByText('Enter your family name.')).toBeInTheDocument();
    expect(screen.getByText('Enter a real date of birth in the format dd/mm/yyyy.')).toBeInTheDocument();
  });

  it('State A: shows backend field errors per field', async () => {
    const mock = submitMock({
      errors: [
        new GraphQLError('Validation failed', {
          extensions: { code: 'BAD_USER_INPUT', fieldErrors: [{ field: 'familyName', message: 'Enter your family name.' }] },
        }),
      ],
    });
    renderApp(tree, { route, mocks: [loadMock(), mock] });
    const user = userEvent.setup();
    await screen.findByRole('heading', { name: 'Your details' });
    await fillForm(user);
    await user.click(screen.getByRole('button', { name: 'Submit details' }));
    expect(await screen.findByText('Enter your family name.')).toBeInTheDocument();
    expect(screen.getByText('There is a problem with your details')).toBeInTheDocument();
  });

  it('State B: eligible submission shows the result and continues to identity', async () => {
    const assessedAt = '2026-12-15T10:42:00.000Z';
    const mock = submitMock({
      data: { submitDetails: { application: application('DETAILS_CAPTURED', { isEligible: true, assessedAt }) } },
    });
    renderApp(tree, { route, mocks: [loadMock(), mock] });
    const user = userEvent.setup();
    await screen.findByRole('heading', { name: 'Your details' });
    await fillForm(user);
    await user.click(screen.getByRole('button', { name: 'Submit details' }));
    expect(await screen.findByText('Your details are saved')).toBeInTheDocument();
    expect(screen.getByText('Based on your answers, you can continue with a current account.')).toBeInTheDocument();
    const resultRegion = screen.getByRole('region', { name: 'Eligibility result' });
    expect(within(resultRegion).getByText('Eligible for this account')).toBeInTheDocument();
    expect(within(resultRegion).getByText('Checked on')).toBeInTheDocument();
    expect(within(resultRegion).getByText(/15 December 2026, \d{2}:\d{2}/)).toBeInTheDocument();
    expect(within(resultRegion).getByText('Details captured')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Continue to identity' }));
    expect(await screen.findByText('identity page')).toBeInTheDocument();
  });

  it('State C: not eligible shows the warning and lets the applicant review answers', async () => {
    const mock = submitMock({
      data: { submitDetails: { application: application('STARTED', { isEligible: false, assessedAt: '2026-12-15T10:42:00.000Z' }) } },
    });
    renderApp(tree, { route, mocks: [loadMock(), mock] });
    const user = userEvent.setup();
    await screen.findByRole('heading', { name: 'Your details' });
    await fillForm(user);
    await user.click(screen.getByRole('button', { name: 'Submit details' }));
    expect(await screen.findByText('You cannot continue with this account')).toBeInTheDocument();
    expect(screen.getByText('Not eligible for this account')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Review my answers' }));
    expect(await screen.findByLabelText('Given name (required)')).toHaveValue('Amara');
  });

  it('State D: service problem keeps the answers and offers Try again', async () => {
    const failing = submitMock({
      errors: [new GraphQLError('Something went wrong.', { extensions: { code: 'INTERNAL_SERVER_ERROR', correlationId: '2b9c7e10-84ad-4f3b-b6d1-91e0a7c35f28' } })],
    });
    const ok = submitMock({
      data: { submitDetails: { application: application('DETAILS_CAPTURED', { isEligible: true, assessedAt: '2026-12-15T10:42:00.000Z' }) } },
    });
    renderApp(tree, { route, mocks: [loadMock(), failing, ok] });
    const user = userEvent.setup();
    await screen.findByRole('heading', { name: 'Your details' });
    await fillForm(user);
    await user.click(screen.getByRole('button', { name: 'Submit details' }));
    expect(await screen.findByText('We could not save your details')).toBeInTheDocument();
    expect(screen.getByText('2b9c7e10-84ad-4f3b-b6d1-91e0a7c35f28')).toBeInTheDocument();
    expect(screen.getByLabelText('Family name (required)')).toHaveValue('Okafor');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Your details are saved')).toBeInTheDocument();
  });

  it('CONFLICT shows the backend detail with a Reload button', async () => {
    const conflict = submitMock({
      errors: [new GraphQLError('The application was changed by another request.', { extensions: { code: 'CONFLICT' } })],
    });
    renderApp(tree, { route, mocks: [loadMock(), conflict, loadMock()] });
    const user = userEvent.setup();
    await screen.findByRole('heading', { name: 'Your details' });
    await fillForm(user);
    await user.click(screen.getByRole('button', { name: 'Submit details' }));
    expect(await screen.findByText('The application was changed by another request.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument();
  });

  it('redirects to the right step when the application already moved on', async () => {
    renderApp(tree, { route, mocks: [loadMock('SCREENING')] });
    expect(await screen.findByText('progress page')).toBeInTheDocument();
  });

  it('redirects a captured application to identity', async () => {
    renderApp(tree, { route, mocks: [loadMock('DETAILS_CAPTURED')] });
    expect(await screen.findByText('identity page')).toBeInTheDocument();
  });

  it('shows a not-found notification for an unknown application', async () => {
    const missing = {
      request: { query: APPLICATION_BY_ID_QUERY, variables: { id: ID } },
      result: { errors: [new GraphQLError('nope', { extensions: { code: 'NOT_FOUND' } })] },
    };
    renderApp(tree, { route, mocks: [missing] });
    expect(await screen.findByText('We could not find that application')).toBeInTheDocument();
  });

  it('Back returns to /apply', async () => {
    renderApp(tree, { route, mocks: [loadMock()] });
    const user = userEvent.setup();
    await screen.findByRole('heading', { name: 'Your details' });
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(await screen.findByText('choose page')).toBeInTheDocument();
  });
});
