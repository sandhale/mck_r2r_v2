# TASK-4 handoff: FR-001 Discover, FR-002 Eligibility and details

All paths carry the `/api/v1` prefix (applied once in `WebConfig`). All need `Authorization: Bearer <token>`; no token gives 401.

## Endpoints
| Method and path | Request | Success | Errors |
|---|---|---|---|
| `GET /api/v1/products` | none | 200, **bare array** `[{productCode, productType: CURRENT\|SAVINGS, name, riskBand}]` (not `{items,total}`) | 401 |
| `POST /api/v1/applications` | header `Idempotency-Key` (required, max 100), body `{productCode}` | 201 `Application`; a replay of the same key by the same user returns **200** with the original | 400 (missing key or body), 401, 404 `PRODUCT_NOT_FOUND` |
| `GET /api/v1/applications/{applicationId}` | none | 200 `Application` | 401, 403 (another user's application), 404 `APPLICATION_NOT_FOUND` |
| `PUT /api/v1/applications/{applicationId}/details` | `DetailsSubmission` | 200 `Application` | 400 `VALIDATION_FAILED` with `errors[{field,message}]`, 401, 403, 404, 409 `INVALID_STATE` (not STARTED) or `CONCURRENT_MODIFICATION`, 503 `RULES_ENGINE_UNAVAILABLE` / `RULES_ENGINE_TIMEOUT` |

`Application` = `{applicationId, productCode, lifecycleState: STARTED|DETAILS_CAPTURED|IDENTITY_PENDING|SCREENING, createdAt, updatedAt, version, eligibility}`.
`eligibility` is `null` until details are submitted, then `{isEligible, assessedAt}`.

`DetailsSubmission` = `{givenName, familyName, dateOfBirth (past, yyyy-MM-dd), addresses[1..20], declarations[1..20]}`.
Address = `{line1, line2?, city, postcode, countryCode (2 letters), fromDate (not future), toDate? (>= fromDate)}`.
Declaration = `{declarationType, declaredValue}`.

Errors are `application/problem+json` with `code`, `correlationId` and `errors[]`.

## Sandbox rules (`app.adapters.sandbox.enabled=true`, set in `dev.env`)
Ineligible when age < 18 or the declaration `declaration-own-account` is `NO`. Rules version comes from the `eligibility.rules.version` policy key. The rules call has a 3 second timeout. Failures return a generic 503 with no upstream detail. With the sandbox disabled, submit returns 503.

## Flows
- Create application: writes the application, an `ApplicationStarted` event row and an audit row (`APPLICATION_CREATED`) in one transaction.
- Details submit: replaces applicant, address and declaration rows atomically, writes an `eligibility_assessments` row and a `DETAILS_SUBMITTED` audit row. When eligible the state moves STARTED to DETAILS_CAPTURED. When ineligible the assessment is kept and the state stays STARTED, so the user can resubmit. A submit when not STARTED returns 409.

## Seeded data (logins from `backend/dev.env`: `APP_SEED_EMAIL` is Amara, `APP_SEED_EMAIL_2` is Ben)
| Screen state | Login | applicationId |
|---|---|---|
| Amara, STARTED, CURRENT-STD (your details page) | Amara | `00000000-0000-4000-8000-0000000000a1` |
| Amara, DETAILS_CAPTURED, SAVINGS-EASY, eligible | Amara | `00000000-0000-4000-8000-0000000000a2` |
| Ben, STARTED (403 for Amara) | Ben | `00000000-0000-4000-8000-0000000000b1` |

Products: `CURRENT-STD` (CURRENT, "Current account") and `SAVINGS-EASY` (SAVINGS, "Easy-access savings account"), both riskBand LOW.

## Erasure
`ApplicantAnonymisationService.anonymiseForUser(userId, actor)` blanks names, date of birth and address text and sets `erased_at`. It keeps the evidence rows.
