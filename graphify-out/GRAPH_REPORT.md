# Graph Report - mck_r2r_v2  (2026-12-15)

## Corpus Check
- 293 files · ~60,327 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 22 file(s) not represented in the graph (top: (none) 11, .example 3, .graphql 3)

## Summary
- 2320 nodes · 5701 edges · 122 communities (93 shown, 29 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 425 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0803a69b`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- R2R Finance – digital account onboarding (MVP: FR-001 to FR-004)
- AuthAcceptanceTest.java
- TestContextInitializer.java
- org.springframework.stereotype.Component
- ApplicationEvent
- application.yml
- @carbon/react
- OpenApiConfig.java
- ConfirmIdentityPage.tsx
- AuthController.java
- spring
- DetailsSubmission
- ArchitectureTest.java
- AuditLog
- User
- apollo-client.ts
- Application
- ref_vitest
- changeSet
- createIndex
- createIndex
- IdentityController.java
- mvnw script
- changeSet
- changeSet
- property
- logging
- Application.java
- com.r2rfinance:onboarding
- resolvers.ts
- backend-types.ts
- context.ts
- server.ts
- compilerOptions
- .verify
- environment
- @carbon/react
- ScreeningType
- OnboardingJourneyAcceptanceTest
- errors.ts
- org.junit.jupiter.api.Test
- IntegrationTest
- IdentityDocument
- map
- environment
- scripts
- graphql.ts
- EligibilityService.java
- frontend/package.json
- ApplicationResponse
- IdentityFallbackForm.tsx
- @graphql-codegen/cli
- TASK-2 handoff: BFF (`/repos/mck_r2r_v2/bff/`)
- compilerOptions
- ApplicationService
- Product
- org.springframework.transaction.annotation.Transactional
- org.springframework.http.ResponseEntity
- .json
- server.ts
- ApplicantDetailsService.java
- compilerOptions
- scripts
- Address
- createIndex
- Shared components (reuse, never re-implement)
- changeSet
- createIndex
- createIndex
- vite-env.d.ts
- uuid
- JwtService
- ApiException
- Session
- createIndex
- createIndex
- ChooseAccountPage.tsx
- CurrentUserArgumentResolver
- SeedRunner.java
- app
- changeSet
- .create
- changeSet
- health
- SessionAuthenticationFilter.java
- jpa
- seed
- datasource
- springdoc
- jwt
- changeSet
- changeSet
- bff/package.json
- .login
- LoginRateLimiter.java
- ProductService
- @playwright/test
- helpers.ts
- .submit
- .record
- IdentityScreeningSeeder.java
- PipelineSmokeJourneyTest
- start.sh
- TestData
- TASK-6 handoff: FR-003 Identity, FR-004 Screening (backend)
- LifecycleState
- ProductTiles.tsx
- IdentityDocumentService.java
- TASK-1 Handoff: backend scaffold, auth core, database
- gql.ts
- stop.sh
- AppProperties
- ProblemResponseWriter.java
- ApplicationController.java
- ApplicationEventType
- .check
- resolvers/index.ts

## God Nodes (most connected - your core abstractions)
1. `Application` - 38 edges
2. `User` - 32 edges
3. `ApplicationService` - 30 edges
4. `IdentityScreeningSeeder` - 25 edges
5. `Applicant` - 25 edges
6. `AuditLog` - 24 edges
7. `IdentityVerification` - 24 edges
8. `Address` - 24 edges
9. `AuditService` - 23 edges
10. `Session` - 23 edges

## Surprising Connections (you probably didn't know these)
- `Error format (RFC 9457, `application/problem+json`, only from `GlobalExceptionHandler` / `ProblemResponseWriter`)` --references--> `GlobalExceptionHandler`  [INFERRED]
  .handoff/TASK-1.md → backend/src/main/java/com/r2rfinance/onboarding/web/GlobalExceptionHandler.java
- `Shared components (reuse, never re-implement)` --references--> `GlobalExceptionHandler`  [INFERRED]
  .handoff/TASK-1.md → backend/src/main/java/com/r2rfinance/onboarding/web/GlobalExceptionHandler.java
- `Shared components (reuse, never re-implement)` --references--> `CurrentUserArgumentResolver`  [INFERRED]
  .handoff/TASK-1.md → backend/src/main/java/com/r2rfinance/onboarding/security/CurrentUserArgumentResolver.java
- `Shared components (reuse, never re-implement)` --references--> `SecurityConfig`  [INFERRED]
  .handoff/TASK-1.md → backend/src/main/java/com/r2rfinance/onboarding/config/SecurityConfig.java
- `Shared components (reuse, never re-implement)` --references--> `OpenApiConfig`  [INFERRED]
  .handoff/TASK-1.md → backend/src/main/java/com/r2rfinance/onboarding/config/OpenApiConfig.java

## Import Cycles
- None detected.

## Communities (122 total, 29 thin omitted)

### Community 0 - "R2R Finance – digital account onboarding (MVP: FR-001 to FR-004)"
Cohesion: 0.13
Nodes (14): Backend (`backend/.env.example`, `backend/dev.env`), BFF (`bff/.env.example`), Docker, Environment variables, Frontend (`frontend/.env.example`), One-command start, Per-service start, Prerequisites (+6 more)

### Community 1 - "AuthAcceptanceTest.java"
Cohesion: 0.12
Nodes (7): ProductControllerTest, ErasureAndRetentionTest, LogRedactionTest, OpenApiExportTest, ApplicationRepositoryIntegrationTest, SmokeTest, AuthTestSupport

### Community 3 - "org.springframework.stereotype.Component"
Cohesion: 0.16
Nodes (6): SandboxIdentityProviderAdapter, SandboxRulesEngineAdapter, SandboxScreeningProviderAdapter, ProductRepository, ProductSeeder, CorrelationIdFilter

### Community 5 - "application.yml"
Cohesion: 0.15
Nodes (12): web, include, console, logging, structured, management, endpoints, server (+4 more)

### Community 6 - "@carbon/react"
Cohesion: 0.22
Nodes (14): App(), RequireAuth(), AppHeader(), AppShell(), ROUTES, PageHeading(), SideNavigation(), useAuth() (+6 more)

### Community 7 - "OpenApiConfig.java"
Cohesion: 0.11
Nodes (3): AppConfig, OpenApiConfig, SecurityConfig

### Community 8 - "ConfirmIdentityPage.tsx"
Cohesion: 0.09
Nodes (30): DigitalIdentityCard(), Props, STEPS, IdentityApplicationQuery, IDENTITY_APPLICATION_QUERY, IdentityApplication, RUN_SCREENING_MUTATION, START_IDENTITY_VERIFICATION_MUTATION (+22 more)

### Community 9 - "AuthController.java"
Cohesion: 0.15
Nodes (4): AuthController, LoginResponse, UserResponse, CurrentUser

### Community 10 - "spring"
Cohesion: 0.13
Nodes (15): name, import, timeout-per-shutdown-phase, change-log, problemdetails, enabled, spring, application (+7 more)

### Community 13 - "AuditLog"
Cohesion: 0.12
Nodes (5): AuditLog, AuditSeverity, ERROR, INFO, WARN

### Community 14 - "User"
Cohesion: 0.15
Nodes (3): Role, APPLICANT, User

### Community 16 - "apollo-client.ts"
Cohesion: 0.16
Nodes (22): LOGIN_MUTATION, LOGOUT_MUTATION, ME_QUERY, apolloClient, authLink, clearSession(), deriveWsUrl(), errorLink (+14 more)

### Community 18 - "ref_vitest"
Cohesion: 0.13
Nodes (15): application(), load(), shell(), CURRENT, SAVINGS, renderApp(), TEST_USER, application() (+7 more)

### Community 19 - "changeSet"
Cohesion: 0.14
Nodes (13): createIndex, createTable, author, changes, comment, id, columns, indexName (+5 more)

### Community 20 - "createIndex"
Cohesion: 0.15
Nodes (12): createIndex, createTable, author, changes, id, columns, indexName, tableName (+4 more)

### Community 21 - "createIndex"
Cohesion: 0.15
Nodes (12): createIndex, createTable, author, changes, id, columns, indexName, tableName (+4 more)

### Community 22 - "IdentityController.java"
Cohesion: 0.40
Nodes (4): IdentityController, ScreeningController, IdentityService, ScreeningService

### Community 23 - "mvnw script"
Cohesion: 0.08
Nodes (27): defaults, runs-on, steps, defaults, runs-on, steps, run, defaults (+19 more)

### Community 24 - "changeSet"
Cohesion: 0.22
Nodes (8): createTable, author, changes, id, columns, tableName, databaseChangeLog, changeSet

### Community 25 - "changeSet"
Cohesion: 0.22
Nodes (8): createTable, author, changes, id, columns, tableName, databaseChangeLog, changeSet

### Community 26 - "property"
Cohesion: 0.25
Nodes (7): databaseChangeLog, includeAll, property, path, dbms, name, value

### Community 27 - "logging"
Cohesion: 0.25
Nodes (7): console, com.r2rfinance, root, logging, level, structured, format

### Community 30 - "resolvers.ts"
Cohesion: 0.02
Nodes (81): AddressInput, Application, ApplicationResolvers, CreateApplicationInput, CreateApplicationPayload, CreateApplicationPayloadResolvers, DateScalarConfig, DateTimeScalarConfig (+73 more)

### Community 31 - "backend-types.ts"
Cohesion: 0.11
Nodes (24): ApplicationApi, seg(), BackendAddressInput, BackendApplication, BackendApplicationCreate, BackendDeclarationInput, BackendDetailsSubmission, BackendDocumentType (+16 more)

### Community 32 - "context.ts"
Cohesion: 0.11
Nodes (16): buildContext(), ContextInput, GraphQLContext, resolveCorrelationId(), AuthApi, BackendLoginResponse, BackendProduct, BackendUser (+8 more)

### Community 33 - "server.ts"
Cohesion: 0.16
Nodes (14): @apollo/server@^5.5.4, App, buildApp(), Config, csv, loadConfig(), schema, healthRouter() (+6 more)

### Community 34 - "compilerOptions"
Cohesion: 0.08
Nodes (22): compilerOptions, noEmit, rootDir, types, extends, include, compilerOptions, esModuleInterop (+14 more)

### Community 36 - "environment"
Cohesion: 0.07
Nodes (28): BFF_HOST, MAVEN_MIRROR_URL, build, env_file, environment, volumes, build, depends_on (+20 more)

### Community 37 - "@carbon/react"
Cohesion: 0.12
Nodes (14): AddressFields(), err(), text(), AddressValues, EMPTY_ADDRESS, Props, DeclarationValues, Props (+6 more)

### Community 38 - "ScreeningType"
Cohesion: 0.05
Nodes (20): ScreeningProviderPort, RiskAssessmentResponse, MatchOutcome, CLEAR, MATCH, RiskAssessment, RiskRating, HIGH (+12 more)

### Community 40 - "errors.ts"
Cohesion: 0.24
Nodes (10): BackendProblem, codeForStatus(), ErrorCode, FieldError, formatError(), GENERIC_MESSAGE, STATUS_CODES, toGraphQLError() (+2 more)

### Community 41 - "org.junit.jupiter.api.Test"
Cohesion: 0.10
Nodes (3): AuthAcceptanceTest, IdentityScreeningIntegrationTest, PiiMaskerTest

### Community 43 - "IdentityDocument"
Cohesion: 0.18
Nodes (4): DocumentType, DRIVING_LICENCE, PASSPORT, IdentityDocument

### Community 45 - "environment"
Cohesion: 0.11
Nodes (17): depends_on, environment, environment, image, volumes, DATABASE_PASSWORD, DATABASE_URL, DATABASE_USERNAME (+9 more)

### Community 46 - "scripts"
Cohesion: 0.25
Nodes (8): scripts, build, codegen, dev, lint, start, test, type-check

### Community 47 - "graphql.ts"
Cohesion: 0.03
Nodes (75): AddressInput, Application, ApplicationByIdDocument, ApplicationByIdQuery, ApplicationByIdQueryVariables, CreateApplicationDocument, CreateApplicationInput, CreateApplicationMutation (+67 more)

### Community 48 - "EligibilityService.java"
Cohesion: 0.08
Nodes (14): RulesEnginePort, EligibilityOutcome, EligibilityRequest, DeclarationInput, DetailsSubmission, EligibilityAssessment, EligibilityAssessmentRepository, EligibilityServiceTest (+6 more)

### Community 49 - "frontend/package.json"
Cohesion: 0.04
Nodes (59): dependencies, @apollo/client@^3.13.8, @carbon/icons-react@^11.60.0, @carbon/react@^1.85.0, @carbon/styles@^1.84.0, graphql@^16.11.0, graphql-ws@^6.0.4, react@^18.3.1 (+51 more)

### Community 50 - "ApplicationResponse"
Cohesion: 0.16
Nodes (4): ApplicationResponse, EligibilityResponse, IdentityStatusResponse, DocumentSummary

### Community 51 - "IdentityFallbackForm.tsx"
Cohesion: 0.13
Nodes (23): EligibilityResult(), Props, FallbackDocumentType, FallbackSubmission, IdentityFallbackForm(), submit(), Props, DOCUMENT_NAMES (+15 more)

### Community 53 - "TASK-2 handoff: BFF (`/repos/mck_r2r_v2/bff/`)"
Cohesion: 0.50
Nodes (3): Errors, Operations, TASK-2 handoff: BFF (`/repos/mck_r2r_v2/bff/`)

### Community 54 - "compilerOptions"
Cohesion: 0.11
Nodes (17): compilerOptions, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, jsx, lib, module, moduleResolution (+9 more)

### Community 55 - "ApplicationService"
Cohesion: 0.26
Nodes (6): ApplicationController, ApplicationMapper, ApplicationEventRepository, ApplicationEventService, ApplicationService, ApplicationServiceTest

### Community 56 - "Product"
Cohesion: 0.19
Nodes (4): Product, ProductType, CURRENT, SAVINGS

### Community 57 - "org.springframework.transaction.annotation.Transactional"
Cohesion: 0.17
Nodes (3): AuditLogRepository, PolicyKeyRepository, SessionRepository

### Community 58 - "org.springframework.http.ResponseEntity"
Cohesion: 0.15
Nodes (3): RateLimitedException, GlobalExceptionHandler, ProblemField

### Community 59 - ".json"
Cohesion: 0.18
Nodes (4): ApplicationAcceptanceTest, Persona, APPLICANT_1, APPLICANT_2

### Community 60 - "server.ts"
Cohesion: 0.18
Nodes (9): buildSchema(), buildServer(), loadTypeDefs(), schemaDir, introspect(), backendEnv, devEnv, here (+1 more)

### Community 61 - "ApplicantDetailsService.java"
Cohesion: 0.15
Nodes (9): Applicant, AddressRepository, ApplicantRepository, ApplicationRepository, DeclarationRepository, ApplicationSeeder, ApplicantAnonymisationService, ApplicantDetailsService (+1 more)

### Community 62 - "compilerOptions"
Cohesion: 0.17
Nodes (11): compilerOptions, esModuleInterop, lib, module, moduleResolution, noEmit, skipLibCheck, strict (+3 more)

### Community 63 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, build, codegen, dev, e2e, lint, preview, test (+1 more)

### Community 65 - "createIndex"
Cohesion: 0.14
Nodes (13): createIndex, createTable, author, changes, id, columns, indexName, tableName (+5 more)

### Community 66 - "Shared components (reuse, never re-implement)"
Cohesion: 0.40
Nodes (4): DomainEvent, EventBus, InProcessEventBus, Shared components (reuse, never re-implement)

### Community 67 - "changeSet"
Cohesion: 0.14
Nodes (13): createIndex, createTable, author, changes, comment, id, columns, indexName (+5 more)

### Community 68 - "createIndex"
Cohesion: 0.13
Nodes (14): createIndex, createTable, author, changes, comment, id, columns, indexName (+6 more)

### Community 69 - "createIndex"
Cohesion: 0.15
Nodes (12): createIndex, createTable, author, changes, id, columns, indexName, tableName (+4 more)

### Community 71 - "uuid"
Cohesion: 0.05
Nodes (16): IdentityProviderPort, IdentityDocumentResponse, IdentityVerificationRequest, IdentityVerificationResponse, ScreeningRunRequest, BadGatewayException, ServiceUnavailableException, Declaration (+8 more)

### Community 72 - "JwtService"
Cohesion: 0.18
Nodes (6): Jwt, JwtService, Claims, TypeReference<>, TypeReference<>, JwtServiceTest

### Community 73 - "ApiException"
Cohesion: 0.13
Nodes (5): ApiException, BusinessRuleException, ConflictException, ForbiddenException, NotFoundException

### Community 75 - "createIndex"
Cohesion: 0.13
Nodes (14): createIndex, createTable, author, changes, comment, id, columns, indexName (+6 more)

### Community 76 - "createIndex"
Cohesion: 0.15
Nodes (12): createIndex, createTable, author, changes, id, columns, indexName, tableName (+4 more)

### Community 77 - "ChooseAccountPage.tsx"
Cohesion: 0.14
Nodes (26): DeclarationsFieldset(), ProductTiles(), ResumeApplicationCard(), resume(), Props, ServiceProblemNotification(), ApplicationSummary(), SummaryRow (+18 more)

### Community 80 - "CurrentUserArgumentResolver"
Cohesion: 0.16
Nodes (3): WebConfig, UnauthorizedException, CurrentUserArgumentResolver

### Community 81 - "SeedRunner.java"
Cohesion: 0.20
Nodes (3): UserMapper, SeedRunner, AuthService

### Community 82 - "app"
Cohesion: 0.20
Nodes (10): sandbox, app, adapters, docs, security, enabled, enabled, bcrypt-strength (+2 more)

### Community 83 - "changeSet"
Cohesion: 0.20
Nodes (9): createTable, author, changes, comment, id, columns, tableName, databaseChangeLog (+1 more)

### Community 85 - "changeSet"
Cohesion: 0.22
Nodes (8): createTable, author, changes, id, columns, tableName, databaseChangeLog, changeSet

### Community 86 - "health"
Cohesion: 0.25
Nodes (8): health, readiness, group, probes, show-details, endpoint, enabled, include

### Community 87 - "SessionAuthenticationFilter.java"
Cohesion: 0.15
Nodes (3): SessionAuthenticationFilter, SessionService, IssuedToken

### Community 88 - "jpa"
Cohesion: 0.29
Nodes (7): ddl-auto, hibernate, open-in-view, properties, hibernate.jdbc.time_zone, hibernate.type.preferred_instant_jdbc_type, jpa

### Community 89 - "seed"
Cohesion: 0.33
Nodes (6): seed, email, email2, enabled, password, password2

### Community 90 - "datasource"
Cohesion: 0.33
Nodes (6): hikari, password, url, username, maximum-pool-size, datasource

### Community 91 - "springdoc"
Cohesion: 0.40
Nodes (5): enabled, springdoc, api-docs, swagger-ui, enabled

### Community 92 - "jwt"
Cohesion: 0.50
Nodes (4): jwt, inactivity-minutes, secret, ttl-minutes

### Community 93 - "changeSet"
Cohesion: 0.14
Nodes (13): createIndex, createTable, author, changes, comment, id, columns, indexName (+5 more)

### Community 94 - "changeSet"
Cohesion: 0.14
Nodes (13): createIndex, createTable, author, changes, comment, id, columns, indexName (+5 more)

### Community 95 - "bff/package.json"
Cohesion: 0.05
Nodes (52): dependencies, @apollo/datasource-rest@^6.4.1, @as-integrations/express5@^1.1.2, cors@^2.8.5, express@^5.1.0, graphql@^16.11.0, graphql-scalars@^1.24.2, @graphql-tools/merge@^9.1.1 (+44 more)

### Community 98 - "ProductService"
Cohesion: 0.26
Nodes (4): ProductController, ProductResponse, ProductMapper, ProductService

### Community 99 - "@playwright/test"
Cohesion: 0.22
Nodes (9): startAndSubmitDetails(), ApplicationState, fetchApplication(), graphql(), GraphQLResponse, sessionToken(), login(), startCurrentAccount() (+1 more)

### Community 100 - "helpers.ts"
Cohesion: 0.16
Nodes (11): applicationResolvers, AUTH, Fn, APP, fakeBackend(), PRODUCTS, Recorded, Reply (+3 more)

### Community 102 - ".record"
Cohesion: 0.30
Nodes (3): IdentityDocumentCreate, BadRequestException, IdentityDocumentServiceTest

### Community 103 - "IdentityScreeningSeeder.java"
Cohesion: 0.28
Nodes (6): ScreeningMapper, RiskAssessmentRepository, ScreeningResultRepository, IdentityScreeningSeeder, RiskAssessmentService, ScreeningRecorder

### Community 105 - "start.sh"
Cohesion: 0.33
Nodes (10): BACKEND_URL, children_of(), fail(), kill_tree(), pick_port(), PORT, SERVER_PORT, start.sh script (+2 more)

### Community 107 - "TASK-6 handoff: FR-003 Identity, FR-004 Screening (backend)"
Cohesion: 0.29
Nodes (6): Endpoints, Flows, Risk policy (RiskAssessmentService), Sandbox reference prefixes (`app.adapters.sandbox.enabled=true`), Seeded applications (all Amara, logins from `backend/dev.env`), TASK-6 handoff: FR-003 Identity, FR-004 Screening (backend)

### Community 108 - "LifecycleState"
Cohesion: 0.33
Nodes (5): LifecycleState, DETAILS_CAPTURED, IDENTITY_PENDING, SCREENING, STARTED

### Community 109 - "ProductTiles.tsx"
Cohesion: 0.40
Nodes (4): DESCRIPTIONS, ProductItem, Props, ProductsQuery

### Community 110 - "IdentityDocumentService.java"
Cohesion: 0.29
Nodes (7): IdentityMapper, IdentityDocumentRepository, IdentityVerificationRepository, AuditService, EligibilityService, IdentityDocumentService, IdentityRecorder

### Community 111 - "TASK-1 Handoff: backend scaffold, auth core, database"
Cohesion: 0.22
Nodes (7): API prefix, Auth endpoints, Database, Error format (RFC 9457, `application/problem+json`, only from `GlobalExceptionHandler` / `ProblemResponseWriter`), Seeded logins (single source: `backend/dev.env`), TASK-1 Handoff: backend scaffold, auth core, database, Test support (`src/test/java/com/r2rfinance/onboarding/support/`)

### Community 112 - "gql.ts"
Cohesion: 0.29
Nodes (4): Documents, documents, DocumentType, graphql()

### Community 113 - "stop.sh"
Cohesion: 0.83
Nodes (3): children_of(), kill_tree(), stop.sh script

### Community 114 - "AppProperties"
Cohesion: 0.17
Nodes (7): AppProperties, Adapters, Sandbox, Docs, Security, Seed, UserRepository

### Community 118 - "ApplicationEventType"
Cohesion: 0.29
Nodes (5): ApplicationEventType, ApplicationStarted, IdentityFailed, IdentityVerified, ScreeningCompleted

### Community 121 - "resolvers/index.ts"
Cohesion: 0.47
Nodes (3): Resolvers, authResolvers, resolvers

## Knowledge Gaps
- **34 isolated node(s):** `BACKEND_URL`, `PORT`, `SERVER_PORT`, `DETAILS_CAPTURED`, `IDENTITY_PENDING` (+29 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 804 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **29 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `AuditLog` connect `AuditLog` to `org.springframework.transaction.annotation.Transactional`, `.verify`, `map`, `uuid`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **What connects `BACKEND_URL`, `PORT`, `SERVER_PORT` to the rest of the system?**
  _34 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `R2R Finance – digital account onboarding (MVP: FR-001 to FR-004)` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `Product` connect `Product` to `ProductService`, `org.springframework.stereotype.Component`, `uuid`, `.create`, `org.springframework.transaction.annotation.Transactional`?**
  _High betweenness centrality (0.009) - this node is a cross-community bridge._
- **Should `AuthAcceptanceTest.java` be split into smaller, more focused modules?**
  _Cohesion score 0.12489795918367347 - nodes in this community are weakly interconnected._
- **Why does `Shared components (reuse, never re-implement)` connect `Shared components (reuse, never re-implement)` to `org.springframework.stereotype.Component`, `OpenApiConfig.java`, `AuthController.java`, `AuditLog`, `User`, `TASK-1 Handoff: backend scaffold, auth core, database`, `CurrentUserArgumentResolver`, `SeedRunner.java`, `AppProperties`, `ApplicationEventType`, `org.springframework.http.ResponseEntity`?**
  _High betweenness centrality (0.008) - this node is a cross-community bridge._
- **Should `OpenApiConfig.java` be split into smaller, more focused modules?**
  _Cohesion score 0.10591133004926108 - nodes in this community are weakly interconnected._