# AGENTS.md: R2R Finance digital account onboarding

Sources: codebase, HLD (read in part: scope, deferred list, security and tier rules), Verify quality report. Commands below are copied from the files named beside them; they are declared, not run by the author of this file.

## What this is

A three-tier web app for opening a current or easy-access savings account: choose a product, submit details and eligibility evidence, verify identity (digital, with a document-upload fallback), and run backend-only sanctions/PEP/adverse-media screening that the customer never sees as a screen. The authoritative lifecycle ends when `ScreeningCompleted` is recorded. Scope is FR-001 to FR-004.

## Layout

| Path | Owns |
|---|---|
| `backend/` | Java 21, Spring Boot (parent in `backend/pom.xml`), REST under `/api/v1`, Liquibase, JPA, SQLite by default (PostgreSQL optional), Maven wrapper `mvnw` |
| `bff/` | Node >=22.12, TypeScript, Apollo Server 5, GraphQL at `/graphql`, REST data sources calling the backend, codegen output in `src/__generated__/` |
| `frontend/` | React 18, Vite 7, Carbon (`@carbon/react`), Apollo Client, react-router-dom 6, SCSS in `src/styles/index.scss`, generated GraphQL types in `src/graphql/__generated__/` |
| `tests/e2e/` | Root Playwright spec (`journey.spec.ts`) configured by root `playwright.config.ts` |
| `frontend/e2e/` | Per-wireframe and journey Playwright specs configured by `frontend/playwright.config.ts` |
| `.github/workflows/ci.yml` | CI: backend `verify`; BFF and frontend install, codegen diff check, lint, type-check, vitest, build |
| `docker-compose.yml`, `docker-compose.postgres.yml` | Container run (frontend nginx on 80, bff 4000, backend 8080); optional PostgreSQL override |
| `start.sh`, `stop.sh` (and `.bat` equivalents) | Local launcher and stopper |
| `.verification/` | Test result XML (`TEST-*.xml` backend, `vitest.xml`, `vitest-bff.xml`) |
| `.handoff/` | Task notes `TASK-1.md`, `TASK-2.md`, `TASK-4.md`, `TASK-6.md` |
| `README.md` | Env variable tables, URLs, Docker usage |

Backend packages under `backend/src/main/java/com/r2rfinance/onboarding/`: `controller`, `service`, `repository`, `model` (JPA entities), `dto`, `mapper`, `adapter` (ports plus sandbox adapters for identity, screening, rules engine), `security`, `config`, `exception`, `web` (problem responses, correlation id filter), `event`, `seed`.

Frontend pages (`frontend/src/pages/`), routed in `frontend/src/App.tsx`: `/login`, `/apply`, `/apply/details/:applicationId`, `/apply/identity/:applicationId`, `/apply/progress/:applicationId`. All but `/login` sit behind `RequireAuth`; `/` redirects to `/apply`.

## How the tiers connect

Browser -> frontend (relative `/graphql`, proxied by Vite in dev or nginx in Docker) -> BFF -> backend REST at `/api/v1` -> database. The backend mounts its routes under `/api/v1` (`config/WebConfig.java`, `API_PREFIX`); the BFF appends the same prefix (`bff/src/datasources/base-api.ts`, `API_PREFIX`) to `BACKEND_URL`.

Backend endpoints (from the controllers): `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `GET /products`, `POST /applications`, `GET /applications/{applicationId}`, `PUT /applications/{applicationId}/details`, `POST /applications/{applicationId}/identity-verifications`, `POST /applications/{applicationId}/identity-documents`, `POST /applications/{applicationId}/screenings`. `backend/openapi.json` is the exported spec (written by `OpenApiExportTest`).

## Commands

Prerequisites (README.md, `engines` in `bff/package.json` and `frontend/package.json`, `backend/pom.xml`): JDK 21, Node.js >=22.12, npm. Maven wrapper is committed.

| Purpose | Command | Defined in |
|---|---|---|
| Start everything locally | `./start.sh` | `start.sh` |
| Stop it | `./stop.sh` | `stop.sh` |
| Backend build and run | `cd backend && ./mvnw -B -ntp -DskipTests package && java -jar target/*.jar` | README.md, `start.sh` |
| BFF dev | `cd bff && npm ci && npm run dev` | `bff/package.json` |
| Frontend dev | `cd frontend && npm ci && npm run dev` | `frontend/package.json` |
| Backend tests | `cd backend && ./mvnw -B -ntp verify` | `ci.yml` |
| BFF codegen / lint / types / tests / build | `npm run codegen`, `npm run lint`, `npm run type-check`, `npx vitest --run`, `npm run build` (in `bff/`) | `bff/package.json`, `ci.yml` |
| Frontend codegen / lint / types / tests / build | same script names in `frontend/` | `frontend/package.json`, `ci.yml` |
| Frontend e2e | `cd frontend && npx playwright test` | README.md, `frontend/playwright.config.ts` |
| Docker | `docker compose up --build` | README.md |
| Docker with PostgreSQL | `docker compose -f docker-compose.yml -f docker-compose.postgres.yml up --build` | README.md |

Clean start: `./start.sh` picks free ports (backend from 8080, BFF from 4000, frontend from 5173), copies `backend/dev.env` to `backend/.env` if missing and generates `JWT_SECRET_KEY` there when empty, builds and starts backend, BFF, frontend in order, waits for readiness, and prints URLs. Logs go to `.logs/`, PIDs to `.pids`. Rerunning stops the previous run first.

URLs (defaults): frontend `http://localhost:5173/`, GraphQL `http://localhost:4000/graphql`, Swagger `http://localhost:8080/swagger-ui/index.html` (only when `APP_DOCS_ENABLED=true`), health: backend `/actuator/health/readiness`, BFF `/health/ready`. Docker serves the app on `http://localhost/`.

Run one test: backend `cd backend && ./mvnw -B -ntp -Dtest=ClassName verify` (standard Surefire flag; not written in a repo file); BFF/frontend `npx vitest --run <path>` from the package directory. The BFF vitest config writes JUnit XML to `bff/vitest.xml` (`bff/vitest.config.ts`).

Playwright e2e starts its own backend, BFF and Vite (`frontend/playwright.config.ts` webServer entries; ports from `E2E_BACKEND_PORT`, `E2E_BFF_PORT`, `E2E_FRONTEND_PORT`). The root `playwright.config.ts` targets `http://localhost:5173` (`E2E_BASE_URL`) and expects the app already running (for example via `./start.sh`).

## Data, seed, login

- Schema changes: only through Liquibase changesets in `backend/src/main/resources/db/changelog/changes/` (`0001`..`0015`), registered in `db.changelog-master.yaml`. Add the next numbered YAML file and list it in the master.
- Seed runs only when `APP_SEED_ENABLED=true` (`seed/` classes are `@ConditionalOnProperty`). `ProductSeeder` creates the current and savings products; `ApplicationSeeder` and `IdentityScreeningSeeder` create sample applications in Started, Details Captured, Identity Pending and Screening states for the two users. The seeders check `existsById` before inserting, so rerunning appears safe (read from the code; `SeedIdempotencyTest` covers it).
- Seeded logins: `amara.okafor@r2r.test` and `ben.hughes@r2r.test`. Passwords are defined in `backend/dev.env` as `APP_SEED_PASSWORD` and `APP_SEED_PASSWORD_2`; emails as `APP_SEED_EMAIL` and `APP_SEED_EMAIL_2`. Development only.
- Reset: SQLite file defaults to `backend/app.db` (`DATABASE_URL` default); delete it and restart to rebuild from migrations. Docker uses the named volume `r2r-data`.
- Backend tests are configured by `backend/src/test/resources/application-test.yml` and `backend/src/test/java/com/r2rfinance/onboarding/support/TestContextInitializer.java`; the quality report says they ran on SQLite files under `target/`. Isolation details are unverified.

## Configuration (names only)

Backend (`backend/src/main/resources/application.yml`, examples in `backend/.env.example`): `JWT_SECRET_KEY` (required, >=32 chars), `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `INSTANT_JDBC_TYPE`, `DB_POOL_SIZE`, `SERVER_PORT`, `APP_SEED_ENABLED`, `APP_SEED_EMAIL`, `APP_SEED_PASSWORD`, `APP_SEED_EMAIL_2`, `APP_SEED_PASSWORD_2`, `APP_ADAPTERS_SANDBOX_ENABLED`, `APP_DOCS_ENABLED`, `APP_JWT_TTL_MINUTES`, `APP_JWT_INACTIVITY_MINUTES`, `APP_BCRYPT_STRENGTH`, `APP_LOGIN_MAX_FAILURES`, `APP_LOGIN_WINDOW_SECONDS`, `LOG_STRUCTURED_FORMAT`.
BFF (`bff/src/config.ts`, `bff/.env.example`): `BACKEND_URL` (required), `PORT`, `CORS_ORIGINS`, `NODE_ENV`, `LOG_LEVEL`, `BACKEND_TIMEOUT_MS`, `READINESS_TIMEOUT_MS`, `BODY_LIMIT`.
Frontend (`frontend/.env.example`): `BFF_PORT`, `VITE_GRAPHQL_URL`, `VITE_SEED_HINT_EMAIL`, `VITE_SEED_HINT_PASSWORD`, `VITE_SANDBOX_CONTROLS`.
Real environment variables override `.env` files. Do not commit values.

Logs: backend writes structured console logs (`LOG_STRUCTURED_FORMAT`, default `ecs`); BFF uses pino with `LOG_LEVEL`; `start.sh` captures them in `.logs/backend.log`, `.logs/bff.log`, `.logs/frontend.log`.

Sandbox adapters (`APP_ADAPTERS_SANDBOX_ENABLED=true`): identity and screening outcomes follow reference prefixes (for example `pep-`), and `?identity=fail` on the identity page URL forces a failed digital result so the document fallback appears. The full list is in `backend/src/main/java/com/r2rfinance/onboarding/adapter/`.

## Rules: do not break these

1. **Deferred scope: FR-005, FR-006, FR-007, FR-008.** Do not implement decision/status, terms/funding/opening, referral handling, or consent/vulnerability review: no endpoints, tables, screens, components or lifecycle transitions for them. They are out of scope for this release; building them goes beyond the agreed MVP. (HLD, README.md)
2. **PEP match or high risk must never lead to an approval transition.** Screening records the risk outcome and enhanced-due-diligence flag only. A direct approval would bypass financial-crime controls. Check: `ScreeningServiceTest`, `RiskAssessmentServiceTest`, `ScreeningAcceptanceTest`. (HLD)
3. **Screening is never shown to the customer.** No frontend screen or GraphQL field for screening mechanics. (HLD)
4. **The backend is the only database client and the only tier that validates tokens, authorizes, applies business rules, audits and calls third parties.** The BFF has no database, signing secret or domain rules; the browser calls only `/graphql`. Reason: security and a single source of truth. (HLD)
5. **Backend layering, enforced by ArchUnit** in `backend/src/test/java/com/r2rfinance/onboarding/ArchitectureTest.java`: layers point one way; controllers must not depend on `model` or `repository`; DTOs must not reference entities; services must not use servlet or Spring web types; no field injection (`@Autowired` on fields); `@Transactional` must not start a second transaction; `@Entity` classes live in `model`. Check: `./mvnw -B -ntp verify` in `backend/`. (code)
6. **Third-party calls go only through the ports in `adapter/`** (`IdentityProviderPort`, `ScreeningProviderPort`, `RulesEnginePort`); sandbox adapters are non-production stand-ins. Check: `AdapterContractTest`. (code)
7. **Passwords hashed with bcrypt strength >= 12; sessions are server-side and revocable; login is rate limited.** Settings are `APP_BCRYPT_STRENGTH`, `APP_JWT_*`, `APP_LOGIN_*`. Check: `AuthAcceptanceTest`, `JwtServiceTest`. (HLD)
8. **Errors are RFC 9457 problem responses with correlation ids** (`web/GlobalExceptionHandler`, `Problems`, `CorrelationIdFilter`; frontend `lib/correlation.ts`). Keep new errors on the `exception/` types. (HLD, code)
9. **Personal data must not appear in logs.** Use `PiiMasker`. Check: `LogRedactionTest`, `PiiMaskerTest`. Erasure and retention behavior: `ErasureAndRetentionTest`. (code)
10. **Generated GraphQL code is committed and CI fails on drift.** After changing `bff/src/schema/*.graphql` or `frontend/src/graphql/*.ts`, run `npm run codegen` in that package and commit `bff/src/__generated__/` or `frontend/src/graphql/__generated__/`. Check: the `git diff --exit-code` steps in `ci.yml`. (code)
11. **The frontend talks only to the relative `/graphql` through the Apollo client in `frontend/src/lib/apollo-client.ts`.** Leave `VITE_GRAPHQL_URL` unset. (code)
12. **Do not enable docs, seed or sandbox adapters in production; never reuse `backend/dev.env` values outside development.** `NODE_ENV=production` turns off GraphQL introspection. (README.md, code)
13. **Frontend UI uses Carbon components and the SCSS entry `frontend/src/styles/index.scss`.** (code)

## Known failures and findings

- `PipelineSmokeJourneyTest` fails with `JWT_SECRET_KEY is not set` on a checkout without `backend/.env`; it boots the app the way `start.sh` does. Copy `backend/dev.env` to `backend/.env` (gitignored) first. (quality report)
- `npm audit` reported open high-severity production dependency findings: BFF `@graphql-tools/utils`, `graphql-scalars`, `zod` (fix is a major bump); frontend `react-router`, `react-router-dom`. (quality report)

## Reports and results

- Quality and security report: `/artifacts/57e29e898117_verify/quality_report.md` (outside the repo). It records backend 105/105, BFF 56/56, frontend 81/81 passing and the Playwright journey passing.
- Result XML inside the repo: `.verification/TEST-*.xml`, `.verification/vitest.xml`, `.verification/vitest-bff.xml`, `bff/vitest.xml`. Pass summaries in `.pass_summaries/`.

## Where to look first

- Backend entry points: `controller/`, then `service/`, then `repository/`; security in `security/` and `config/SecurityConfig.java`; properties in `config/AppProperties.java`.
- BFF: `src/schema/*.graphql`, `src/resolvers/`, `src/datasources/`, `src/mappers/`, `src/context.ts`, `src/errors.ts`.
- Frontend: `src/pages/`, `src/components/apply/`, `src/components/layout/`, `src/lib/auth-context.tsx`, `src/lib/application-routes.ts`.

## Adding things

- Endpoint: add DTOs in `dto/`, a mapper in `mapper/`, service logic in `service/`, a controller in `controller/`; then the BFF datasource (`bff/src/datasources/`), schema, resolver, run codegen; then the frontend query in `frontend/src/graphql/` and run its codegen.
- Page: add a component in `frontend/src/pages/`, export it from `pages/index.ts`, add a `Route` in `frontend/src/App.tsx`, add a step in `components/layout/steps.ts` if it is a journey step, and a test in `frontend/src/__tests__/`.
- Migration: see Data section.
