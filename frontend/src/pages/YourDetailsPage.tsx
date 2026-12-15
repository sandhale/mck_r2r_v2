import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery } from '@apollo/client';
import { Add, ArrowRight } from '@carbon/icons-react';
import { Button, Column, FormGroup, Grid, InlineNotification, Loading, TextInput } from '@carbon/react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { AddressFields, EMPTY_ADDRESS, type AddressValues } from '../components/apply/AddressFields';
import { DeclarationsFieldset, type DeclarationValues } from '../components/apply/DeclarationsFieldset';
import { EligibilityResult } from '../components/apply/EligibilityResult';
import { ServiceProblemNotification } from '../components/apply/ServiceProblemNotification';
import { ApplicationSummary } from '../components/layout/ApplicationSummary';
import { PageHeading } from '../components/layout/PageHeading';
import { ProgressSteps } from '../components/layout/ProgressSteps';
import { APPLICATION_BY_ID_QUERY, SUBMIT_DETAILS_MUTATION } from '../graphql/application';
import { routeForState } from '../lib/application-routes';
import { formatDateTime, todayIso, ukDateToIso } from '../lib/date-format';
import { readError } from '../lib/graphql-errors';

interface FormValues {
  givenName: string;
  familyName: string;
  dateOfBirth: string;
  current: AddressValues;
  previous: AddressValues[];
  declarations: DeclarationValues;
}

const INITIAL: FormValues = {
  givenName: '',
  familyName: '',
  dateOfBirth: '',
  current: { ...EMPTY_ADDRESS },
  previous: [{ ...EMPTY_ADDRESS }],
  declarations: { taxResidency: '', ownAccount: '', accuracy: false },
};

const DATE_MESSAGE = 'Enter a real date in the format dd/mm/yyyy.';

function isBlank(a: AddressValues): boolean {
  return !a.line1 && !a.city && !a.postcode && !a.fromDate && !a.toDate;
}

/** Client-side checks, run before anything is sent. Keys match the backend's field names. */
function validate(v: FormValues): Record<string, string> {
  const e: Record<string, string> = {};
  const today = todayIso();
  if (!v.givenName.trim()) e.givenName = 'Enter your given name.';
  if (!v.familyName.trim()) e.familyName = 'Enter your family name.';
  const dob = ukDateToIso(v.dateOfBirth);
  if (!dob || dob >= today) e.dateOfBirth = 'Enter a real date of birth in the format dd/mm/yyyy.';

  const checkAddress = (a: AddressValues, key: string, previous: boolean) => {
    if (!a.line1.trim()) e[`${key}.line1`] = 'Enter the first line of the address.';
    if (!a.city.trim()) e[`${key}.city`] = 'Enter the town or city.';
    if (!a.postcode.trim()) e[`${key}.postcode`] = 'Enter the postcode.';
    const from = ukDateToIso(a.fromDate);
    if (!from || from > today) e[`${key}.fromDate`] = DATE_MESSAGE;
    if (previous) {
      const to = ukDateToIso(a.toDate);
      if (!to || to > today || (from && to < from)) e[`${key}.toDate`] = DATE_MESSAGE;
    }
  };
  checkAddress(v.current, 'addresses[0]', false);
  v.previous.forEach((a, i) => {
    if (!isBlank(a)) checkAddress(a, `addresses[${i + 1}]`, true);
  });

  if (!v.declarations.taxResidency) e['declaration-tax-residency'] = 'Select yes or no.';
  if (!v.declarations.ownAccount) e['declaration-own-account'] = 'Select yes or no.';
  if (!v.declarations.accuracy) e['declaration-accuracy'] = 'Confirm the information is true and complete.';
  return e;
}

function toAddressInput(a: AddressValues, previous: boolean) {
  return {
    line1: a.line1.trim(),
    ...(a.line2.trim() ? { line2: a.line2.trim() } : {}),
    city: a.city.trim(),
    postcode: a.postcode.trim(),
    countryCode: a.countryCode,
    fromDate: ukDateToIso(a.fromDate) ?? '',
    ...(previous ? { toDate: ukDateToIso(a.toDate) ?? '' } : {}),
  };
}

export default function YourDetailsPage() {
  const { applicationId = '' } = useParams();
  const navigate = useNavigate();
  const { data, loading, error: loadError, refetch } = useQuery(APPLICATION_BY_ID_QUERY, {
    variables: { id: applicationId },
    fetchPolicy: 'network-only',
  });
  const [submit, { data: submitted, reset }] = useMutation(SUBMIT_DETAILS_MUTATION);
  const [values, setValues] = useState<FormValues>(INITIAL);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [summaryProblem, setSummaryProblem] = useState(false);
  const [service, setService] = useState<{ correlationId: string | null } | null>(null);
  const [conflict, setConflict] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [busy, setBusy] = useState(false);
  // The state the page was opened in: a later cache update after a successful submit must not redirect.
  const [entryState, setEntryState] = useState<string | null>(null);

  const application = data?.application ?? null;
  useEffect(() => {
    if (application && entryState === null) setEntryState(application.lifecycleState);
  }, [application, entryState]);

  if (loading && !application) {
    return (
      <Grid>
        <Column sm={4} md={8} lg={16}>
          <div role="status" aria-label="Loading your application">
            <Loading small withOverlay={false} description="Loading your application" />
          </div>
        </Column>
      </Grid>
    );
  }

  if (loadError || !application) {
    const info = readError(loadError);
    const notFound = !loadError || info.code === 'NOT_FOUND' || info.code === 'FORBIDDEN' || info.code === 'BAD_USER_INPUT';
    return (
      <Grid>
        <Column sm={4} md={8} lg={10} className="r2r-stack">
          <PageHeading title="Your details" />
          {notFound ? (
            <>
              <InlineNotification
                role="alert"
                kind="error"
                lowContrast
                hideCloseButton
                title="We could not find that application"
                subtitle="Check the reference and try again. Only you can open your own application."
              />
              <Link to="/apply">Back to choose your account</Link>
            </>
          ) : (
            <ServiceProblemNotification
              title="We could not open your application"
              subtitle="Nothing has changed. Try again in a moment. If this keeps happening, quote the support reference below."
              correlationId={info.correlationId}
              onRetry={() => void refetch()}
            />
          )}
        </Column>
      </Grid>
    );
  }

  if (entryState !== null && entryState !== 'STARTED') {
    return <Navigate to={routeForState(application.lifecycleState, application.id)} replace />;
  }

  const result = submitted?.submitDetails.application ?? null;
  const eligibility = result?.eligibility ?? null;
  const productName = application.product?.name ?? 'Current account';
  const showResult = eligibility !== null && !reviewing;
  const status = result?.lifecycleState === 'DETAILS_CAPTURED' ? 'Details captured' : 'Started';

  async function send(e?: FormEvent) {
    e?.preventDefault();
    const found = validate(values);
    setErrors(found);
    setService(null);
    setConflict(null);
    if (Object.keys(found).length > 0) {
      setSummaryProblem(true);
      return;
    }
    setSummaryProblem(false);
    setBusy(true);
    try {
      const addresses = [
        toAddressInput(values.current, false),
        ...values.previous.filter((a) => !isBlank(a)).map((a) => toAddressInput(a, true)),
      ];
      await submit({
        variables: {
          input: {
            applicationId,
            givenName: values.givenName.trim(),
            familyName: values.familyName.trim(),
            dateOfBirth: ukDateToIso(values.dateOfBirth) ?? '',
            addresses,
            declarations: [
              { declarationType: 'declaration-tax-residency', declaredValue: values.declarations.taxResidency },
              { declarationType: 'declaration-own-account', declaredValue: values.declarations.ownAccount },
              { declarationType: 'declaration-accuracy', declaredValue: 'CONFIRMED' },
            ],
          },
        },
      });
      setReviewing(false);
    } catch (err) {
      const info = readError(err);
      if (info.code === 'BAD_USER_INPUT') {
        const mapped: Record<string, string> = {};
        for (const f of info.fieldErrors) mapped[f.field] = f.message;
        setErrors(mapped);
        setSummaryProblem(true);
      } else if (info.code === 'CONFLICT') {
        setConflict(info.message);
      } else {
        setService({ correlationId: info.correlationId });
      }
    } finally {
      setBusy(false);
    }
  }

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) => setValues((v) => ({ ...v, [key]: value }));

  const summaryRows = [
    { label: 'Account', value: productName },
    { label: 'Application reference', value: application.id, mono: true },
    { label: 'Status', value: status },
    {
      label: 'Eligibility',
      value: eligibility
        ? `${eligibility.isEligible ? 'Eligible' : 'Not eligible'}, checked ${formatDateTime(eligibility.assessedAt)}`
        : 'Checked when you submit',
    },
  ];

  return (
    <Grid>
      <Column sm={4} md={8} lg={16}>
        <ProgressSteps current={1} />
      </Column>
      <Column sm={4} md={8} lg={16}>
        <PageHeading title="Your details" />
      </Column>
      <Column sm={4} md={8} lg={10} className="r2r-stack-lg">
        <p className="r2r-muted">
          Tell us a little about yourself so we can check you are eligible for your {productName.toLowerCase()}. We only ask for
          what we need. Required fields are marked.
        </p>
        {showResult && eligibility && result && (
          <EligibilityResult
            isEligible={eligibility.isEligible}
            assessedAt={eligibility.assessedAt}
            productName={productName}
            statusLabel={status}
            onContinue={() => navigate(`/apply/identity/${application.id}`)}
            onReview={() => {
              setReviewing(true);
              reset();
            }}
          />
        )}
        {!showResult && (
          <form aria-labelledby="form-title" noValidate onSubmit={(e) => void send(e)}>
            <h2 id="form-title" className="cds--visually-hidden">
              Personal details, address history and declarations
            </h2>
            <div className="r2r-stack-lg">
              {summaryProblem && (
                <InlineNotification
                  role="alert"
                  kind="error"
                  lowContrast
                  hideCloseButton
                  title="There is a problem with your details"
                  subtitle="Complete the highlighted fields. You cannot move on until your details are complete."
                />
              )}
              {conflict && (
                <div className="r2r-stack">
                  <InlineNotification role="alert" kind="error" lowContrast hideCloseButton title="This application has changed" subtitle={conflict} />
                  <Button
                    kind="tertiary"
                    onClick={() => {
                      setConflict(null);
                      setEntryState(null);
                      void refetch();
                    }}
                  >
                    Reload
                  </Button>
                </div>
              )}
              {service && (
                <ServiceProblemNotification
                  title="We could not save your details"
                  subtitle="Your answers are still on this page. Try again in a moment. If this keeps happening, quote the support reference below."
                  correlationId={service.correlationId}
                  onRetry={() => void send()}
                />
              )}
              <FormGroup legendText="Personal details">
                <div className="r2r-form-grid">
                  <TextInput
                    id="given-name"
                    labelText="Given name (required)"
                    autoComplete="given-name"
                    value={values.givenName}
                    invalid={Boolean(errors.givenName)}
                    invalidText={errors.givenName}
                    onChange={(e) => set('givenName', e.target.value)}
                  />
                  <TextInput
                    id="family-name"
                    labelText="Family name (required)"
                    autoComplete="family-name"
                    value={values.familyName}
                    invalid={Boolean(errors.familyName)}
                    invalidText={errors.familyName}
                    onChange={(e) => set('familyName', e.target.value)}
                  />
                  <TextInput
                    id="dob"
                    labelText="Date of birth (required)"
                    helperText="Format dd/mm/yyyy. For example, 14/03/1996"
                    inputMode="numeric"
                    autoComplete="bday"
                    value={values.dateOfBirth}
                    invalid={Boolean(errors.dateOfBirth)}
                    invalidText={errors.dateOfBirth}
                    onChange={(e) => set('dateOfBirth', e.target.value)}
                  />
                </div>
              </FormGroup>
              <FormGroup legendText="Where you live">
                <AddressFields
                  name="addresses[0]"
                  variant="current"
                  values={values.current}
                  errors={errors}
                  onChange={(a) => set('current', a)}
                />
              </FormGroup>
              <FormGroup legendText="Previous address">
                <div className="r2r-stack">
                  <p className="r2r-muted">Add earlier addresses so your address history is complete.</p>
                  {values.previous.map((a, i) => (
                    <AddressFields
                      key={`previous-${i}`}
                      name={`addresses[${i + 1}]`}
                      variant="previous"
                      values={a}
                      errors={errors}
                      onChange={(next) => set('previous', values.previous.map((p, j) => (j === i ? next : p)))}
                    />
                  ))}
                  <Button
                    kind="ghost"
                    type="button"
                    renderIcon={Add}
                    onClick={() => set('previous', [...values.previous, { ...EMPTY_ADDRESS }])}
                  >
                    Add another address
                  </Button>
                </div>
              </FormGroup>
              <DeclarationsFieldset values={values.declarations} errors={errors} onChange={(d) => set('declarations', d)} />
            </div>
            <div className="r2r-page-actions">
              <Button kind="ghost" onClick={() => navigate('/apply')}>
                Back
              </Button>
              <Button kind="primary" type="submit" renderIcon={ArrowRight} disabled={busy}>
                Submit details
              </Button>
            </div>
          </form>
        )}
      </Column>
      <Column sm={4} md={8} lg={6}>
        <ApplicationSummary rows={summaryRows}>
          <hr className="r2r-divider" />
          <h3 className="r2r-heading-01">Before you submit</h3>
          <ul className="r2r-bullets">
            <li>All required fields must be completed before you can move on.</li>
            <li>Your answers are saved to this application.</li>
            <li>You can leave and resume later from the first step.</li>
          </ul>
        </ApplicationSummary>
      </Column>
    </Grid>
  );
}
