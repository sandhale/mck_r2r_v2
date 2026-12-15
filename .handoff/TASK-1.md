# TASK-1 Handoff: backend scaffold, auth core, database

Base root: `/repos/mck_r2r_v2/backend/` (Java 21, Spring Boot 3.5.16, Maven wrapper `./mvnw`). Root package `com.r2rfinance.onboarding`.

## API prefix
Every `@RestController` in `controller/` is mounted under **`/api/v1`** in ONE place: `config/WebConfig.configurePathMatch`. Controllers declare only their resource path (`@RequestMapping("/auth")`). Do not write `/api/v1` in a controller.
Permitted without a token: `POST /api/v1/auth/login`, `/actuator/health/**`, and (only when `app.docs.enabled=true`) `/v3/api-docs`, `/swagger-ui.html`, `/swagger-ui/**`. Everything else needs `Authorization: Bearer <token>`.

## Auth endpoints
| Method + path | Request | Success |
|---|---|---|
| `POST /api/v1/auth/login` | `{ "email": string, "password": string }` (both required, email <= 254, password <= 128) | `200 { "token": string, "expiresAt": ISO-8601 UTC, "user": { "id": uuid, "email", "displayName", "role": "APPLICANT" } }` |
| `POST /api/v1/auth/logout` | Bearer | `204` (session row revoked; the token is 401 immediately) |
| `GET /api/v1/auth/me` | Bearer | `200 { "id", "email", "displayName", "role" }` |

Login failures: wrong email/password -> `401` code `INVALID_CREDENTIALS`; the 6th failure inside 15 minutes for the same client IP + email -> `429` code `RATE_LIMITED` with `Retry-After`. The client IP is the first `X-Forwarded-For` value (BFF must forward it), else the socket address. A success clears the counter.
Token: HS256 JWT, claims `sub` (user id), `sid` (session id), `iat`, `exp` (absolute 480 min default). A server session row (SHA-256 token hash only) must also be live: not revoked, not expired, last activity within 30 min (touched at most once a minute).

## Error format (RFC 9457, `application/problem+json`, only from `GlobalExceptionHandler` / `ProblemResponseWriter`)
`{ "type", "title", "status", "detail", "code", "correlationId", "errors": [ { "field", "message" } ] }`  (`errors` is always present, empty when not applicable).
Codes: `VALIDATION_FAILED` (400), `UNAUTHENTICATED`/`INVALID_CREDENTIALS` (401), `FORBIDDEN` (403), `NOT_FOUND` (404), `CONFLICT`/`CONCURRENT_MODIFICATION` (409), `<rule code>` (422 `BusinessRuleException`), `RATE_LIMITED` (429), `INTERNAL_ERROR` (500, generic). `DataIntegrityViolationException` -> 409.
Every response carries `X-Correlation-ID` (a well-formed inbound value `[A-Za-z0-9._-]{8,64}` is reused, else a UUID is minted); it is in the MDC key `correlationId`, in problem bodies, audit rows and event rows.

## Seeded logins (single source: `backend/dev.env`)
- Applicant 1: `amara.okafor@r2r.test` / `Passw0rd!Demo12` (Amara Okafor, id `00000000-0000-4000-8000-000000000001`)
- Applicant 2: `ben.hughes@r2r.test` / `Passw0rd!Demo34` (Ben Hughes, id `00000000-0000-4000-8000-000000000002`)
Seed policy keys: `eligibility.rules.version`, `identity.document.types`, `screening.required.types`, `risk.rating.policy.version`, `auth.bcrypt.work.factor`.
`JWT_SECRET_KEY` is blank in `dev.env` on purpose: **start.sh must generate it into `backend/.env`** (>= 32 chars) before launching; the app refuses to start without it. Env flags in dev.env: `APP_SEED_ENABLED`, `APP_ADAPTERS_SANDBOX_ENABLED`, `APP_DOCS_ENABLED` (all true), `DATABASE_URL` (SQLite).

## Shared components (reuse, never re-implement)
- `security/`: `CurrentUser(UUID id, String email, Set<String> roles, UUID sessionId)` + `CurrentUserArgumentResolver` (add a `CurrentUser` parameter to a controller method), `JwtService`, `SessionAuthenticationFilter`, `LoginRateLimiter` (`clear()` = test reset hook).
- `service/`: `SessionService`, `AuthService`, `AuditService.record(actor, action, entityType, entityId, applicationId, severity, metadata)` (joins the caller's transaction, masks PII), `ApplicationEventService.record(type, applicationId, actor, metadata)` (**`Propagation.MANDATORY`**: call it inside the business transaction), `PiiMasker`.
- `event/`: `EventBus` port, `InProcessEventBus` (`@TransactionalEventListener(AFTER_COMMIT)`), `DomainEvent`.
- `web/`: `CorrelationIdFilter`, `GlobalExceptionHandler`, `Problems`, `ProblemField`.
- `exception/`: `NotFoundException`, `ConflictException`, `BusinessRuleException(code, msg)`, `ForbiddenException`, `UnauthorizedException`, `RateLimitedException`.
- `config/`: `AppProperties` (`app.seed.*`, `app.adapters.sandbox.enabled`, `app.docs.enabled`, `app.jwt.*`, `app.security.*`), `AppConfig` (Clock, BCrypt cost 12, rejects < 12), `WebConfig`, `SecurityConfig`, `OpenApiConfig`.
- `model/`: `User`, `Session`, `PolicyKey`, `AuditLog`, `ApplicationEvent`, enums `Role`, `AuditSeverity`, `ApplicationEventType` (ApplicationStarted, IdentityVerified, IdentityFailed, ScreeningCompleted). Repositories in `repository/`.
- `seed/SeedRunner` (`@Order(100)`, gated `app.seed.enabled`); `seed()` is public and idempotent. Later seeders: `seed/*Seeder` with `@Order` > 100.

## Database
Liquibase master `db/changelog/db.changelog-master.yaml` has properties `uuid.type`, `timestamp.type`, `date.type`, `json.type`, `identity.type` and `includeAll changes/`. Changesets `0001-users` .. `0005-application-events`. Next free number: **0006**. `application_events.application_id` is an indexed UUID with deliberately NO foreign key (applications is created in TASK-4; integrity is a service concern). Identity PK columns use `${identity.type}` (SQLite requires INTEGER for AUTOINCREMENT).

## Test support (`src/test/java/com/r2rfinance/onboarding/support/`)
- `@IntegrationTest` on every Spring test (one shared cached context, random port, throwaway SQLite at `target/test-<pid>.db`, config from `TestContextInitializer` + `application-test.yml`; seed credentials read from `dev.env` via `TestEnv`).
- `AuthTestSupport(TestRestTemplate)`: `login(Persona.APPLICANT_1 | APPLICANT_2)` -> bearer token through the real login endpoint; `loginRaw(email, password, clientIp)`; `bearer(token)`; `json(body)`.
- `TestData`: `user(...)`, `session(...)` factories (millisecond-precision times).
- Tests that log in repeatedly should `@Autowired LoginRateLimiter` and call `clear()` in `@BeforeEach`.
- `openapi.json` is regenerated by `OpenApiExportTest` on every `verify`; commit it after adding endpoints.
