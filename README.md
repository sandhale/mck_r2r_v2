# R2R Finance – digital account onboarding (MVP: FR-001 to FR-004)

Open a current or savings account: choose a product, submit details and eligibility, verify identity (with document fallback), and run backend-only screening.

**Scope:** FR-001 to FR-004. FR-005 to FR-008 (decision, terms/funding/opening, referral handling, consent/vulnerability review) are deferred and not built.

## Structure

| Path | What |
|---|---|
| `backend/` | Java 21, Spring Boot 3.5, REST under `/api/v1`, Liquibase, SQLite (PostgreSQL optional) |
| `bff/` | Node 22, Apollo Server 5, same-origin GraphQL at `/graphql`; no database, calls the backend over REST |
| `frontend/` | React 18, Vite, Carbon; calls only the relative `/graphql` |
| `start.sh` / `stop.sh` | Local launcher / stopper |
| `docker-compose.yml` | frontend + bff + backend (SQLite on a named volume) |
| `docker-compose.postgres.yml` | Optional PostgreSQL override |

## Prerequisites

JDK 21, Node.js >= 22.12 (see `engines.node`), npm. No Docker, global Maven or database server needed locally (the Maven wrapper is committed).

## One-command start

```bash
./start.sh     # Git Bash, Linux, macOS
./stop.sh
```

`start.sh` picks free ports (backend from 8080, BFF from 4000, frontend from 5173), creates `backend/.env` from `backend/dev.env` if missing (generating `JWT_SECRET_KEY`), builds and starts the backend, BFF and frontend, waits for each to be ready, and prints the URLs. Logs go to `.logs/`, PIDs to `.pids` (both gitignored). Running it again stops the previous run first.

## Per-service start

Each service has an `.env.example`; real environment variables override files.

```bash
cd backend  && ./mvnw -B -ntp -DskipTests package && java -jar target/*.jar   # needs JWT_SECRET_KEY
cd bff      && npm ci && npm run dev                                         # needs BACKEND_URL
cd frontend && npm ci && npm run dev
```

## Seeded logins (from `backend/dev.env`, the single source)

| User | Email | Password |
|---|---|---|
| Applicant 1 | `amara.okafor@r2r.test` | `Passw0rd!Demo12` |
| Applicant 2 | `ben.hughes@r2r.test` | `Passw0rd!Demo34` |

Development only; the seed runs when `APP_SEED_ENABLED=true`.

## URLs

Frontend `http://localhost:<FRONTEND_PORT>/` (default 5173), GraphQL `http://localhost:<BFF_PORT>/graphql` (4000), backend Swagger `http://localhost:<BACKEND_PORT>/swagger-ui/index.html` (8080), health: backend `/actuator/health/readiness`, BFF `/health/ready`. Swagger and OpenAPI docs are served only when `APP_DOCS_ENABLED=true`; GraphQL introspection and the landing page only when `NODE_ENV` is not `production`. Do not enable docs or the sandbox in production.

## Environment variables

### Backend (`backend/.env.example`, `backend/dev.env`)

| Variable | Required | Default | Where to obtain |
|---|---|---|---|
| `JWT_SECRET_KEY` | yes (>= 32 chars) | none | `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`; start.sh generates it locally |
| `DATABASE_URL` | no | SQLite `./app.db` | JDBC URL; PostgreSQL: `jdbc:postgresql://host:5432/r2r` |
| `DATABASE_USERNAME`, `DATABASE_PASSWORD` | PostgreSQL only | empty | your database |
| `INSTANT_JDBC_TYPE` | no | `BIGINT` | `TIMESTAMP_UTC` for PostgreSQL |
| `SERVER_PORT` | no | 8080 | start.sh sets it |
| `APP_SEED_ENABLED`, `APP_SEED_EMAIL(_2)`, `APP_SEED_PASSWORD(_2)` | no | off / empty | `backend/dev.env` |
| `APP_ADAPTERS_SANDBOX_ENABLED` | no | false | enables sandbox adapters |
| `APP_DOCS_ENABLED` | no | false | enables Swagger |
| `APP_JWT_TTL_MINUTES`, `APP_JWT_INACTIVITY_MINUTES` | no | 480, 30 | session policy |
| `APP_BCRYPT_STRENGTH` | no | 12 (minimum) | |
| `APP_LOGIN_MAX_FAILURES`, `APP_LOGIN_WINDOW_SECONDS` | no | 5, 900 | login rate limit |
| `DB_POOL_SIZE`, `LOG_STRUCTURED_FORMAT` | no | 10, `ecs` | |

### BFF (`bff/.env.example`)

| Variable | Required | Default | Where to obtain |
|---|---|---|---|
| `BACKEND_URL` | yes | none | backend base URL (compose: `http://backend:8080`) |
| `PORT` | no | 4000 | |
| `CORS_ORIGINS` | no | empty (same-origin) | comma-separated origins |
| `NODE_ENV` | no | development | `production` disables introspection |
| `LOG_LEVEL`, `BACKEND_TIMEOUT_MS`, `READINESS_TIMEOUT_MS`, `BODY_LIMIT` | no | info, 10000, 2000, 100kb | |

### Frontend (`frontend/.env.example`)

| Variable | Required | Default | Where to obtain |
|---|---|---|---|
| `BFF_PORT` | no | 4000 | Vite dev proxy target for `/graphql`; start.sh sets it |
| `VITE_GRAPHQL_URL` | no | relative `/graphql` | leave unset |
| `VITE_SEED_HINT_EMAIL`, `VITE_SEED_HINT_PASSWORD` | no | unset | dev sign-in hint, equal to `dev.env` |
| `VITE_SANDBOX_CONTROLS` | no | false | shows sandbox controls |

## Sandbox adapter references

With sandbox adapters enabled, identity and screening outcomes follow reference prefixes (for example `pep-` gives a PEP match needing enhanced due diligence, and `?identity=fail` in the identity page URL forces a failed digital result so the document fallback is offered). See `backend/src/main/java/com/r2rfinance/onboarding/adapter/` for the full list.

## Tests

```bash
cd backend  && ./mvnw -B -ntp verify
cd bff      && npm run codegen && npx vitest --run
cd frontend && npx vitest --run          # unit
cd frontend && npx playwright test       # e2e; starts backend, BFF and Vite itself
```

CI (`.github/workflows/ci.yml`) runs backend verify, and for BFF and frontend: install, codegen diff check, lint, type-check, tests, build. No deploy.

## Docker

```bash
docker compose up --build                       # http://localhost/ (SQLite on volume r2r-data)
docker compose -f docker-compose.yml -f docker-compose.postgres.yml up --build   # PostgreSQL 16
```

nginx in the `frontend` image serves the SPA and forwards `/graphql` (WebSocket included) to the `bff` service on 4000; the BFF reaches `backend:8080`. Build arg `MAVEN_MIRROR_URL` routes Maven through a mirror. The compose `JWT_SECRET_KEY` default is for preview only: set your own for anything real. Keep development, preview and production configuration separate; never reuse `dev.env` values in production.
