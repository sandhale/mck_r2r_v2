# TASK-2 handoff: BFF (`/repos/mck_r2r_v2/bff/`)

GraphQL at `POST /graphql` (single endpoint, no Subscription, no batching, CSRF prevention on: browsers need a JSON content-type). SDL is the contract: `bff/src/schema/{base,auth,application}.graphql`. Generated resolver types: `bff/src/__generated__/resolvers.ts` (`npm run codegen`). Frontend codegen should read the same SDL files.

Health: `GET /health` (liveness), `GET /health/ready` (200 only when backend `/actuator/health/readiness` is OK, else 503).
Env (`bff/.env.example`): `BACKEND_URL` (required), `PORT` (4000), `CORS_ORIGINS` (empty), `LOG_LEVEL`, `BACKEND_TIMEOUT_MS`, `READINESS_TIMEOUT_MS`, `BODY_LIMIT`, `NODE_ENV` (introspection + landing page off when `production`).
Run: `npm ci && npm run dev`; prod: `npm run build && node dist/index.js` (build copies `src/schema` to `dist/schema`; Docker: `CMD ["node","dist/index.js"]`, keep `package.json`/lock in the build context).

## Operations
| Operation | Input | Returns | Backend call |
|---|---|---|---|
| `query products` | - | `[Product!]!` {id=productCode, productCode, productType CURRENT/SAVINGS, name} | GET /products |
| `query application(id: ID!)` | | `Application` | GET /applications/{id} |
| `query me` | | `User` or null (401 -> null) | GET /auth/me |
| `mutation login(input: LoginInput!)` | {email, password} | `LoginPayload {token, expiresAt, user}` | POST /auth/login |
| `mutation logout` | - | `LogoutPayload {success}` | POST /auth/logout |
| `mutation createApplication(input)` | {productCode}; client sets HTTP header `Idempotency-Key` | `{application}` | POST /applications |
| `mutation submitDetails(input)` | {applicationId, givenName, familyName, dateOfBirth: Date, addresses: [AddressInput{line1,line2?,city,postcode,countryCode,fromDate: Date,toDate?: Date}], declarations: [{declarationType, declaredValue}]} | `{application}` (from the PUT response) | PUT /applications/{id}/details |
| `mutation startIdentityVerification(input)` | {applicationId, digitalReference} | `{verification {id, verificationResult PASSED/FAILED/PENDING, verifiedAt, fallbackAvailable}, application}` | POST .../identity-verifications, then GET application |
| `mutation submitIdentityDocument(input)` | {applicationId, documentType PASSPORT/DRIVING_LICENCE, expiryDate: Date, reference} | `{document {id, documentType, expiryDate}, application}` | POST .../identity-documents, then GET application |
| `mutation runScreening(input)` | {applicationId, runReference} | `{application}` only; results are never exposed | POST .../screenings, then GET application |

`Application {id, productCode, product (nullable, looked up from products), lifecycleState STARTED|DETAILS_CAPTURED|IDENTITY_PENDING|SCREENING, createdAt, updatedAt, version: Int, eligibility {isEligible, assessedAt} (null until details submitted)}`.
`application` in the identity/screening payloads is nullable: if the follow-up GET fails after the write succeeded, it is null (no error, no retry of the write). `Date` = `YYYY-MM-DD`, `DateTime` = ISO-8601 UTC.
Send `Authorization: Bearer <token>` on every request after login. Forwarded to backend (allow-list): `Authorization`, `X-Correlation-ID` (reused if `[A-Za-z0-9._-]{8,64}`, else generated), `traceparent`, `X-Forwarded-For` (client socket appended), `Accept-Language`, `Idempotency-Key`.
Backend contract assumption: `Application.eligibility {isEligible, assessedAt}` is the additive field from the architecture contract (TASK-4); BFF tolerates its absence (null).

## Errors
`errors[].extensions`: `code`, `status` (backend HTTP status, 0 = no response), `backendCode`, `correlationId`, `fieldErrors [{field, message}]`.
| Backend status | `code` | message |
|---|---|---|
| 400 (and other 4xx) | BAD_USER_INPUT (+ fieldErrors) | backend `detail` |
| 401 | UNAUTHENTICATED | detail |
| 403 | FORBIDDEN | detail |
| 404 | NOT_FOUND | detail |
| 409 | CONFLICT | detail |
| 429 | RATE_LIMITED | detail |
| 5xx / timeout / connection failure | INTERNAL_SERVER_ERROR | generic "Something went wrong. Please try again." (no detail, no fieldErrors) |
GraphQL validation errors keep Apollo codes (e.g. `GRAPHQL_VALIDATION_FAILED`). Writes are never retried; a GET is retried once on connection failure only.
