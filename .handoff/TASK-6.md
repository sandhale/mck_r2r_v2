# TASK-6 handoff: FR-003 Identity, FR-004 Screening (backend)

All paths carry the `/api/v1` prefix. All need `Authorization: Bearer <token>` (no token = 401; another user's application = 403; unknown = 404).

## Endpoints
| Method and path | Request | Success | Errors |
|---|---|---|---|
| `POST /api/v1/applications/{id}/identity-verifications` | `{digitalReference}` (1-100 chars, `[A-Za-z0-9._:-]`) | 200 `IdentityVerification {verificationId, verificationResult: PASSED\|FAILED\|PENDING, verifiedAt, fallbackAvailable}` | 400, 401, 403, 404, 409 `INVALID_STATE` (not DETAILS_CAPTURED or IDENTITY_PENDING), 502 `IDENTITY_PROVIDER_TIMEOUT`/`_UNAVAILABLE`, 503 no adapter |
| `POST /api/v1/applications/{id}/identity-documents` | `{documentType: PASSPORT\|DRIVING_LICENCE, expiryDate (future, yyyy-MM-dd), reference}` | 201 `IdentityDocument {documentId, documentType, expiryDate}` | 400 `INVALID_DOCUMENT_TYPE` / `DOCUMENT_EXPIRED` / `VALIDATION_FAILED`, 401, 403, 404, 409 `FALLBACK_NOT_AVAILABLE` |
| `POST /api/v1/applications/{id}/screenings` | `{runReference}` | 200 `RiskAssessment {riskAssessmentId, riskRating: LOW\|MEDIUM\|HIGH, riskScore, requiresEDD, assessedAt}` | 400, 401, 403, 404, 409 (`INVALID_STATE`, `IDENTITY_NOT_PASSED`, `SCREENING_ALREADY_RUN`), 502 `SCREENING_PROVIDER_*` |

`verifiedAt` is the time the outcome was recorded. `fallbackAvailable` is true only for a FAILED result with no document recorded yet.

## Flows
- A passed verification moves the application to SCREENING and records `IdentityVerified`; the client then calls POST screenings.
- FAILED records `IdentityFailed`, `fallbackAvailable=true`, state stays IDENTITY_PENDING. PENDING stays IDENTITY_PENDING. A retry is allowed while IDENTITY_PENDING.
- The PENDING state is committed BEFORE the provider is called (two sequential transactions: `IdentityService` is not transactional, `IdentityRecorder` holds the transactions). A provider timeout or error returns a generic 502 and the application stays IDENTITY_PENDING.
- Document receipt never changes state. It only records metadata and an audit row (no binary, reference not logged).
- Screening runs the provider outside any transaction, then persists 3 `screening_results`, 1 `risk_assessments`, a `ScreeningCompleted` event and an audit row in ONE transaction. A provider failure or an answer missing a type persists nothing. A PEP match or HIGH rating sets `requiresEDD=true` only; state stays SCREENING (INV-02). No referral/decision table or transition exists.
- The BFF must discard the risk assessment: no screening or risk field is shown to customers.

## Sandbox reference prefixes (`app.adapters.sandbox.enabled=true`)
Identity: `fail-` FAILED, `pending-` PENDING, `error-` simulated outage (502), anything else PASSED.
Screening: `pep-` PEP match (HIGH, EDD), `highrisk-` adverse-media match (HIGH, EDD), `error-` outage (502), anything else all clear (LOW).
Provider timeout: `app.adapters.timeout-millis` (default 3000).

## Seeded applications (all Amara, logins from `backend/dev.env`)
| Screen state | applicationId |
|---|---|
| STARTED, current account (WF2 details form) | `00000000-0000-4000-8000-0000000000a1` |
| DETAILS_CAPTURED, savings, eligible (WF3 start of identity) | `00000000-0000-4000-8000-0000000000a2` |
| IDENTITY_PENDING, current account, FAILED digital result, fallback available, no document (WF3 fallback state) | `00000000-0000-4000-8000-0000000000c1` |
| SCREENING, savings, PASSED identity + completed screening, risk LOW, `ScreeningCompleted` (WF4 "Welcome back") | `00000000-0000-4000-8000-0000000000c2` |
| Ben, STARTED (403 for Amara) | `00000000-0000-4000-8000-0000000000b1` |

Seeding `c1`/`c2` is idempotent (`seed/IdentityScreeningSeeder`). Posting a document to `c1` in a test changes it (a document then exists, `fallbackAvailable` false); tests that do so should use fresh applications.

## Risk policy (RiskAssessmentService)
Base by product band (LOW 10, MEDIUM 30, HIGH 50) + sanctions 80 + PEP 50 + adverse media 50 + 10 if `declaration-tax-residency` is NO, capped at 100. HIGH when sanctions or PEP matched or score >= 60; MEDIUM >= 30. `requiresEDD` = PEP match or HIGH.
