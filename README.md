# Blanket Run (`Winter_Hack`)

A full-stack winter essentials donation and volunteer coordination platform connecting **Donation Centres**, **Shelters / NGOs**, **Volunteers**, and **Administrators** with role-based access control, atomic inventory reservations, conditional pickup task locks, immutable activity logging, and an optional read-only planning advisor.

> **Status:** Fully runnable and verified locally against **Amazon DynamoDB Local** (`19/19` live integration tests passed). AWS cloud infrastructure is defined as Infrastructure as Code in [`backend/template.yaml`](backend/template.yaml) (`sam validate --lint` passed) and is **not** deployed to AWS until you authorize and run deployment.

---

## Table of Contents

- [Problem & Solution](#problem--solution)
- [Role-Based Dashboards & Features](#role-based-dashboards--features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [DynamoDB Single-Table Schema](#dynamodb-single-table-schema)
- [API Reference](#api-reference)
- [Authentication, Authorization & Security](#authentication-authorization--security)
- [Read-Only Advisory Insights & Strands Agents](#read-only-advisory-insights--strands-agents)
- [Local Development Setup (Zero AWS Credits)](#local-development-setup-zero-aws-credits)
- [Local Demo Accounts](#local-demo-accounts)
- [Environment Variables](#environment-variables)
- [Verification & Integration Tests](#verification--integration-tests)
- [Deploying to AWS (`ap-south-1`)](#deploying-to-aws-ap-south-1)
- [Troubleshooting](#troubleshooting)
- [Project Artifacts](#project-artifacts)

---

## Problem & Solution

During winter cold waves, relief drives often rely on fragmented spreadsheets and group chats—leading to negative/double-allocated inventory, two volunteers claiming the same pickup, poor visibility into shelter urgency, and no audit trail.

**Blanket Run** replaces ad-hoc coordination with:
- Dedicated, role-isolated dashboards behind backend-enforced authentication.
- Deterministic 4-factor smart matching (`stock coverage`, `distance`, `urgency`, `condition`).
- Atomic stock reservations via DynamoDB `TransactWriteItems` (prevents negative stock).
- Conditional pickup task locking via `UpdateItem` / `TransactWriteItems` (prevents duplicate claims).
- Full request-to-delivery lifecycle tracking with shelter receipt confirmation and discrepancy reporting.
- Read-only, PII-scrubbed planning recommendations that never mutate core records.

---

## Role-Based Dashboards & Features

Every authenticated user is redirected strictly to the dashboard assigned to their backend role. **There are no role-switching buttons** on user dashboards, and manually navigating to another role's URL redirects back to the caller's own workspace (while backend endpoints independently enforce `403 Forbidden`).

| Role | Route | Capabilities |
| --- | --- | --- |
| **Donation Centre** | `/donation-centre/dashboard` | View centre inventory, register donated winter stock (`POST /inventory`), inline edit available quantities without negative values (`PUT /inventory/{id}`), review pending shelter requests with 4-factor match scores, approve & atomically reserve stock, reject requests, view reservation/delivery history, and request read-only supply-gap recommendations. |
| **Shelter / NGO** | `/shelter/dashboard` | Submit urgent supply requests (category, quantity, priority, required-by date, people served, notes), view **only their own** requests (tenant-isolated), see matched donation centres and live statuses, confirm delivered receipts (moves `reserved -> distributed`), and report delivery discrepancies. |
| **Volunteer** | `/volunteer/dashboard` | Browse and filter open pickup tasks by distance slider (`3–20 km`) and search text, accept pickups atomically (`409 Conflict` if already claimed), progress assigned deliveries (`Claimed -> Picked Up -> In Transit -> Delivered`), cancel/release tasks (reverting parent request to `Reserved`), view completed delivery history, and view ranked route suggestions. |
| **Administrator** | `/admin/dashboard` | View live platform KPIs, review flagged delivery discrepancies, filter and suspend/reactivate organizations and volunteers (`PUT /admin/users/{id}`), monitor all requests/deliveries/batches, search immutable platform activity logs, and view cross-platform impact charts. |
| **Impact Analytics** | `/analytics` | Authenticated translucent Recharts visualizations: inventory breakdown (`Available` vs `Reserved` vs `Distributed`), request priority distribution, and fulfillment velocity. |
| **Public Overview** | `/` | Clean user-facing landing page with live summary counters, interactive 10-step workflow overview, sliding dispatch cards with 3D envelope modals, and sign-in entry point (no internal AWS debug jargon exposed to ordinary users). |
| **Authentication** | `/login` | Sign In, Create Account (self-registration blocks `admin`), Email Verification, and Password Reset flows. |

---

## Architecture

```mermaid
flowchart LR
    U["React 19 SPA<br/>(Vite 8 + Tailwind v4 + Recharts)"] -->|"HTTPS / Bearer JWT"| APIGW["API Gateway HTTP API<br/>(Cognito JWT Authorizer)"]
    APIGW --> L["AWS Lambda (Node.js 22 arm64)<br/>Zod Validation + RBAC Router"]
    L -->|"TransactWriteItems &<br/>Conditional Updates"| DDB[("Amazon DynamoDB<br/>Single-Table (PK/SK + GSI1)<br/>PITR · SSE · TTL")]
    L -->|"Short-Lived Presigned PUT<br/>(JPEG/PNG/WEBP ≤ 5 MB)"| S3[("Private Amazon S3<br/>Delivery Proof Bucket")]
    L -.->|"Optional Read-Only<br/>Anonymized Context"| AI["Advisory Engine<br/>(Local Deterministic or<br/>Strands Agents + Bedrock)"]
    C["Amazon Cognito User Pool<br/>Groups: centre, shelter,<br/>volunteer, admin"] -.->|"Issues & Verifies JWT"| APIGW
```

- **Local Development Mode:** `backend/src/local-server.ts` wraps the **exact same Lambda handler** (`backend/src/handlers/api.ts`) over Node `http`, talking directly to **`amazon/dynamodb-local:latest`** so transactions, conditional checks, auth, RBAC, and concurrency races run realistically with **zero AWS credit usage**.
- **AWS Deployment Mode (`AUTH_MODE=cognito`):** API Gateway HTTP API validates Amazon Cognito JWTs before Lambda executes, and Lambda cross-checks account suspension status in DynamoDB.

---

## Tech Stack

### Frontend
- **React** `^19.3.1`, **React DOM** `^19.3.1`
- **TypeScript** `~7.0.2`
- **Vite** `^8.4.3` + `@vitejs/plugin-react` `^6.3.1`
- **Tailwind CSS** `^4.3.5` (`@tailwindcss/vite`)
- **Lucide React** `^1.94.0` (icons)
- **Recharts** `^3.11.3` (analytics charts)
- Browser History API route protection (zero extra router dependency)

### Backend & AWS IaC
- **AWS SAM** (`backend/template.yaml`) — `nodejs22.x`, `arm64`
- **AWS SDK v3:** `@aws-sdk/client-dynamodb`, `@aws-sdk/lib-dynamodb`, `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`
- **Zod** `^3.24.2` (request & advisory output validation)
- **esbuild** `^0.25.0` & **TypeScript** `^5.7.3`
- **Optional AI Reference:** Strands Agents SDK (`backend/agents/strands_advisor.py`, Python — strictly optional & non-mutating)

---

## Project Structure

```text
Winter_Hack/
├── .env.example                          # Frontend env template (no secrets)
├── .gitignore                            # Ignores .env*, .aws-sam/, dist/, node_modules/
├── index.html                            # App HTML entry
├── package.json                          # Frontend dependencies & scripts
├── tsconfig.json / vite.config.ts        # Frontend TypeScript & Vite config
├── PROJECT_AUDIT.md                      # Engineering, architecture & security audit
├── DEMO_SCRIPT.md                        # Synced 3:11 hackathon demo voiceover script
├── blanket-run-demo.webm                 # Recorded 1280x720 silent demo video (38.61 MB)
├── src/
│   ├── main.tsx                          # React root mount
│   ├── index.css                         # Theme tokens, animations, tactile zine & glass panels
│   ├── App.tsx                           # Protected routing, session restore, live API wiring
│   ├── types/index.ts                    # Shared frontend domain types
│   ├── lib/apiClient.ts                  # Bearer JWT fetch wrapper (sessionStorage)
│   ├── data/seedData.ts                  # Categories, hero phrases, 10-step workflow copy
│   └── components/
│       ├── Navbar.tsx                    # Role-aware nav, user badge, Sign Out, live ticker
│       ├── LoginPage.tsx                 # Sign In, Register, Verify Email, Reset Password
│       ├── OverviewView.tsx              # Public landing page
│       ├── WorkspacesView.tsx            # Role-specific dashboard container (no switcher)
│       ├── AdvisoryPanel.tsx             # Read-only Planning Recommendations panel
│       ├── AnalyticsView.tsx             # Recharts bar, pie, and area charts
│       ├── EnvelopeCardModal.tsx         # 3D animated dispatch card modal
│       ├── Modals.tsx                    # Confirm suspend modal & toast stack
│       ├── TactileZine.tsx               # TornEdge, WashiTape, PaperTearTransition
│       ├── HeroSnow.tsx                  # Interactive pixel snow effects
│       └── workspaces/
│           ├── CentrePortal.tsx          # Inventory CRUD, matching approval, history
│           ├── ShelterPortal.tsx         # Request creation, tracker, receipt/discrepancy
│           ├── VolunteerPortal.tsx       # Filtered pickups, status progression, history
│           └── AdminPortal.tsx           # KPIs, user governance, monitors, activity log
└── backend/
    ├── .env.example                      # Backend env template (no secrets)
    ├── package.json                      # Backend scripts & AWS SDK v3 deps
    ├── tsconfig.json / esbuild.config.mjs
    ├── template.yaml                     # AWS SAM IaC (DynamoDB, S3, Cognito, HTTP API, Lambda)
    ├── agents/
    │   └── strands_advisor.py            # Optional Python Strands Agents SDK reference
    └── src/
        ├── handlers/api.ts               # Core HTTP API v2 Lambda router & RBAC enforcement
        ├── agents/advisor.ts             # Modular read-only advisory engine (PII-scrubbed)
        ├── lib/
        │   ├── auth.ts                   # Cognito JWT + local scrypt/HS256 auth & revocation
        │   ├── config.ts                 # Env config (ephemeral CSPRNG secret fallback in local)
        │   ├── db.ts                     # DynamoDB DocumentClient, S3 client, audit builder
        │   ├── matching.ts               # Deterministic 4-factor matching algorithm
        │   ├── types.ts                  # Backend entity & event interfaces
        │   └── validation.ts             # Zod schemas for all inputs & advisory output
        ├── local-server.ts               # Zero-dependency Node HTTP adapter for local dev
        ├── seed-local.ts                 # Idempotent DynamoDB Local table & demo seed script
        └── verify-local.ts               # 19-test live auth, RBAC, race & advisory suite
```

---

## DynamoDB Single-Table Schema

Table name: `BlanketRunTable-${StageName}` (`PAY_PER_REQUEST`, PITR enabled, SSE enabled, TTL on `ttl`).

| Entity | `PK` | `SK` | `GSI1PK` | `GSI1SK` | Key Invariant |
| --- | --- | --- | --- | --- | --- |
| **User Profile** | `USER#<userId>` | `PROFILE` | `USER_EMAIL#<email>` | `USER#<userId>` | `tokenVersion` revocation; `status` (`Active`/`Suspended`) |
| **Centre** | `CENTRE#<centreId>` | `META` | — | — | Owned by donation centre org |
| **Inventory Batch** | `CENTRE#<centreId>` | `INV#<invId>` | `CAT#<category>` | `INV#<invId>` | `ConditionExpression: available >= :qty` |
| **Supply Request** | `SHELTER#<shelterId>` | `REQ#<reqId>` | `REQ_STATUS#<status>` | `REQ#<reqId>` | Tenant-isolated; tracks `matchedInventoryId` |
| **Pickup Task** | `TASK#<taskId>` | `META` | `TASK_STATUS#<status>` | `TASK#<taskId>` | `ConditionExpression: status = :Available` |
| **Audit Log** | `AUDIT#<YYYY-MM-DD>` | `TS#<iso>#<id>` | `AUDIT` | `TS#<iso>#<id>` | Written atomically inside transactions |
| **Auth Token (local)** | `VERIFY#<email>` / `RESET#<email>` | `CODE` | — | — | Hashed code + 15 min TTL |

---

## API Reference

All routes except `GET /health` (and local-mode `/auth/*` endpoints) require `Authorization: Bearer <token>`.

| Method & Path | Allowed Roles | Description |
| --- | --- | --- |
| `GET /health` | Public | Health check (`status`, `authMode`, `region`) |
| `POST /auth/register` | Public (local) | Register `centre`, `shelter`, or `volunteer` (`admin` rejected `400`) |
| `POST /auth/verify-email` | Public (local) | Verify account email with 6-digit code |
| `POST /auth/login` | Public (local) | Authenticate and return HS256 JWT (`403` if unverified or suspended) |
| `POST /auth/logout` | Authenticated | Revoke session (`tokenVersion` increment) |
| `POST /auth/password-reset/request` | Public (local) | Issue password reset code |
| `POST /auth/password-reset/confirm` | Public (local) | Update password and invalidate previous JWTs |
| `GET /auth/me` | Authenticated | Return verified caller profile & role |
| `GET /centres` | Authenticated | List active donation centres |
| `GET /inventory` | Authenticated | Centres see own batches; Admins see all; others see availability summary |
| `POST /inventory` | `centre`, `admin` | Register new donated inventory batch |
| `PUT /inventory/{id}` | `centre` (owner), `admin` | Update `available` stock (never negative), condition, or description |
| `GET /requests` | `shelter`, `centre`, `admin` | Shelters see own requests only; Centres see pending + matched |
| `POST /requests` | `shelter`, `admin` | Create new winter supply request |
| `POST /allocations/{requestId}/approve` | `centre`, `admin` | Atomic `TransactWriteItems`: reserve stock, update request, create task, log audit (`409` on race/shortage) |
| `POST /allocations/{requestId}/reject` | `centre`, `admin` | Reject pending request conditionally |
| `GET /tasks` | `volunteer`, `centre`, `admin` | Volunteers see `Available` + own assigned only |
| `POST /tasks/{taskId}/claim` | `volunteer` | Atomic conditional claim (`409` on duplicate claim) |
| `POST /tasks/{taskId}/progress` | `volunteer` (owner), `admin` | Advance `Claimed -> Picked Up -> In Transit -> Delivered` |
| `POST /tasks/{taskId}/cancel` | `volunteer` (owner), `admin` | Release task to `Available` & revert parent request to `Reserved` |
| `POST /tasks/{taskId}/proof-url` | `volunteer` (owner) | Generate short-lived S3 presigned `PUT` URL (`image/jpeg|png|webp`, `<= 5 MB`) |
| `POST /deliveries/{requestId}/confirm` | `shelter` (owner), `admin` | Atomic `TransactWriteItems`: move `reserved -> distributed` on exact `matchedInventoryId` |
| `POST /deliveries/{requestId}/discrepancy` | `shelter` (owner), `admin` | Flag delivery discrepancy note + audit entry |
| `GET /admin/users` | `admin` | List all registered users (password hashes stripped) |
| `PUT /admin/users/{userId}` | `admin` | Suspend or reactivate user (revokes active sessions; blocks self-suspend) |
| `GET /admin/audit-logs` | `admin` | Query latest 100 immutable activity logs via `GSI1` |
| `POST /assistant/advise` | Authenticated | Role-scoped, PII-free, read-only advisory insights (Zod-validated) |
| `GET /analytics/summary` | Authenticated | Aggregate network KPIs |

---

## Authentication, Authorization & Security

- **Zero hardcoded production credentials or AWS keys.** `.env` and `.env.*` (except `.env.example`) are gitignored.
- **No privilege escalation:** Self-registration validates `role` strictly against `['centre', 'shelter', 'volunteer']`. The `admin` group cannot be self-assigned.
- **Password & Token Security (local mode):** Passwords hashed with Node `crypto.scryptSync` + per-user random salt; comparisons use `crypto.timingSafeEqual`; logout, password reset, and admin suspension increment `tokenVersion` to immediately invalidate issued JWTs.
- **Tenant & Task Isolation:** Shelters only read/confirm their own requests; donation centres only update their own inventory; volunteers only update or cancel tasks where `assignedVolunteerId === caller.sub`.
- **Production Mode (AWS):** `AUTH_MODE=cognito` enforces JWT validation at API Gateway HTTP API using Amazon Cognito User Pools and checks DynamoDB `Suspended` status on every request.

---

## Read-Only Advisory Insights & Strands Agents

We evaluated AI features against real utility and safety:
- **Kept Deterministic (No AI):** Donation-to-shelter matching (`backend/src/lib/matching.ts`) and request prioritization stay rule-based so allocations remain fast, free, explainable, and auditable.
- **Implemented as Read-Only Advisory (`POST /assistant/advise`):** Supply-gap summaries for centres/admins, ranked route suggestions for volunteers, and short planning Q&A.
  - Only **read-only tools** exist (`get_supply_gap_summary`, `get_open_pickup_ranking`, `get_shelter_request_status_summary`).
  - Context is **PII-scrubbed** (aggregate counts, categories, distances, priorities only).
  - Every response is **Zod-validated** (`advisoryOnly: true`).
  - Locally defaults to deterministic advice (`AI_PROVIDER=mock`, zero API cost). Optionally delegates to an external **Strands Agents** service (`STRANDS_AGENT_URL`, reference in [`backend/agents/strands_advisor.py`](backend/agents/strands_advisor.py)) with a 6-second timeout and automatic fallback.

---

## Local Development Setup (Zero AWS Credits)

### Prerequisites
- **Node.js 22+**, **npm**, **Docker Desktop** (running)
- Optional: **AWS CLI v2**, **AWS SAM CLI** (for template linting/deployment)

### 1. Install Dependencies
```powershell
# Frontend
npm install

# Backend
cd backend
npm install
npm run build
cd ..
```

### 2. Start DynamoDB Local (512 MB cap — lightweight for 16 GB RAM)
> **Note:** `localstack/localstack:latest` (`2026.12.0`) requires a `LOCALSTACK_AUTH_TOKEN` on startup, so local testing uses the official license-free **`amazon/dynamodb-local:latest`** image.

```powershell
docker run --rm -d --name blanket-run-ddb -p 8000:8000 --memory=512m amazon/dynamodb-local:latest
```

### 3. Seed Database & Start Local API (`http://127.0.0.1:3000`)
```powershell
cd backend
$env:AWS_REGION="ap-south-1"
$env:AWS_ENDPOINT_URL="http://127.0.0.1:8000"
$env:AWS_ACCESS_KEY_ID="localdev"
$env:AWS_SECRET_ACCESS_KEY="localdev"
$env:TABLE_NAME="BlanketRunTable-local"
$env:PROOF_BUCKET="blanket-run-proofs-local"
$env:AUTH_MODE="local"
$env:SKIP_S3_INIT="true"
$env:PORT="3000"
$env:ALLOWED_ORIGIN="http://localhost:5173"

node dist/seed-local.js
node dist/local-server.js
```

### 4. Start Frontend (`http://localhost:5173`)
In a separate terminal at the repository root:
```powershell
npm run dev
```

### 5. Stop Services & Free RAM
Stop the frontend/API terminals with `Ctrl+C`, then stop DynamoDB Local:
```powershell
docker stop blanket-run-ddb
```

---

## Local Demo Accounts

Seeded **strictly in local/dev environments** by [`backend/src/seed-local.ts`](backend/src/seed-local.ts). Demo admin seeding is automatically skipped whenever `NODE_ENV=production` or `ALLOW_DEMO_ADMIN=false`.

| Role | Email | Password |
| --- | --- | --- |
| **Administrator (Demo)** | `admin@blanketrun.demo` | `BlanketRun@Demo2026!` |
| **Donation Centre** | `ops@helpinghands.org` / `depot@northsidewarmth.org` | `BlanketRun#123` |
| **Shelter / NGO** | `care@hopefoundation.org` / `intake@sunriseshelter.org` | `BlanketRun#123` |
| **Volunteer** | `priya.vol@blanketrun.in` / `rohan.vol@blanketrun.in` | `BlanketRun#123` |

To reset/recreate the demo admin account anytime (with `AWS_ENDPOINT_URL` & `TABLE_NAME` set inside `backend/`):
```powershell
npm run reset:demo-admin
```

---

## Environment Variables

### Frontend (`.env.example`)
| Variable | Local Default | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://127.0.0.1:3000` | Backend API base URL |
| `VITE_AUTH_MODE` | `local` | `local` or `cognito` |
| `VITE_COGNITO_USER_POOL_ID` | *(prod only)* | Cognito User Pool ID |
| `VITE_COGNITO_CLIENT_ID` | *(prod only)* | Cognito App Client ID |

### Backend (`backend/.env.example`)
| Variable | Local Value (DynamoDB Local) | Description |
| --- | --- | --- |
| `AWS_REGION` | `ap-south-1` | Target AWS region |
| `AWS_ENDPOINT_URL` | `http://127.0.0.1:8000` | Omit in AWS; set for DynamoDB Local / LocalStack |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | `localdev` / `localdev` | Dummy alphanumeric values for DynamoDB Local only |
| `TABLE_NAME` | `BlanketRunTable-local` | Single-table DynamoDB name |
| `PROOF_BUCKET` | `blanket-run-proofs-local` | Private S3 delivery proof bucket |
| `AUTH_MODE` | `local` | `local` (HS256 + DynamoDB) or `cognito` (API Gateway JWT) |
| `ALLOWED_ORIGIN` | `http://localhost:5173` | CORS allowed origin |
| `PORT` | `3000` | Local HTTP adapter port |
| `LOCAL_JWT_SECRET` | *(optional)* | If omitted locally, generated via CSPRNG per server boot |
| `DEMO_ADMIN_EMAIL` / `DEMO_ADMIN_PASSWORD` | *(dev only)* | Configurable demo admin overrides; skipped in `production` |
| `AI_PROVIDER` / `STRANDS_AGENT_URL` | *(optional)* | Set `AI_PROVIDER=strands` and endpoint to call remote Strands agent |

---

## Verification & Integration Tests

With DynamoDB Local running and freshly seeded, and `local-server.js` listening on port `3000`:

```powershell
cd backend
node dist/verify-local.js
```

**Latest Verified Run — `19 / 19 PASSED`:**
- Health check (`200`), unauthenticated blocked (`401`), self-registration as `admin` rejected (`400`)
- Registration (`201`), pre-verification login blocked (`403`), email verification (`200`), wrong password (`401`), login (`200`), `/auth/me` (`200`)
- Password reset invalidates old JWT (`401`), logout revokes JWT (`401`)
- Cross-role RBAC enforcement (`403`) & shelter tenant isolation (`SHL-001` only)
- Simultaneous volunteer claim (`Promise.all`): **exactly `1× 200 OK` & `1× 409 Conflict`**
- Cross-volunteer progress/cancel blocked (`403`)
- S3 presigned `PUT` URL rejects `application/pdf` (`400`), accepts `image/jpeg` (`200`)
- Simultaneous blanket allocation `TransactWriteItems` (`60` & `70` against `100`): **exactly `1× 200 OK` & `1× 409 Conflict` (`avail=40, resv=60`)**
- Admin user management & immutable `GSI1` audit log query (`200`)
- Read-only `POST /assistant/advise`: unauthenticated (`401`), role-scoped Centre & Volunteer recommendations (`200`, `advisoryOnly: true`)

Additional checks passed:
- `npx vite build` — frontend production bundle builds cleanly (`2845` modules).
- `cd backend && npm run build` — `tsc && node esbuild.config.mjs` passes cleanly.
- `cd backend && sam validate --lint -t template.yaml` — valid SAM template.

---

## Deploying to AWS (`ap-south-1`)

Deployment is intentionally **manual and approval-gated**. Before deploying:

1. Sign in via **AWS IAM Identity Center (SSO)** (never paste static access keys into code or chat):
   ```powershell
   aws configure sso           # Region: ap-south-1, Profile: winter-hack
   aws sso login --profile winter-hack
   aws sts get-caller-identity --profile winter-hack
   ```
2. Ensure your IAM role permits CloudFormation/SAM, S3 deployment artifacts, IAM execution role creation, Lambda, API Gateway v2, DynamoDB (`CreateTable`, TTL, PITR), S3 bucket setup, Cognito (`UserPool`, `UserPoolClient`, `Groups`), and CloudWatch Logs.
3. Build and deploy:
   ```powershell
   cd backend
   sam build -t template.yaml
   sam deploy --guided --profile winter-hack --region ap-south-1
   ```
4. Set the stack outputs (`ApiUrl`, `UserPoolId`, `UserPoolClientId`) in the frontend deployment environment with `VITE_AUTH_MODE=cognito`.

---

## Troubleshooting

- **`UnrecognizedClientException` from DynamoDB Local:** Use alphanumeric dummy credentials (`localdev` / `localdev`) without hyphens (avoid `local-dev`).
- **`LOCALSTACK_AUTH_TOKEN` exit code `55`:** Newer `localstack/localstack:latest` builds require a license token; use `amazon/dynamodb-local:latest` for free local development.
- **Port `8000`, `3000`, or `5173` already in use:** Stop existing containers with `docker stop blanket-run-ddb` or close previous terminal servers.
- **Re-running `verify-local.js` fails on `PK-205` (`[409, 409]`):** Restart `blanket-run-ddb` and re-run `node dist/seed-local.js` to reset claimed task state.
- **High RAM usage on 16 GB Windows laptops:** Cap WSL2 memory via `%USERPROFILE%\.wslconfig` (`memory=4GB`, `processors=4`, `swap=2GB`, `autoMemoryReclaim=gradual`) and stop `blanket-run-ddb` when idle.
- **Large Vite JS chunk warning (`>500 kB`):** Recharts is bundled eagerly inside the main chunk; lazy-loading `AnalyticsView` can reduce initial bundle size if needed.

---

## Project Artifacts

- [`PROJECT_AUDIT.md`](PROJECT_AUDIT.md) — Initial repository audit, identified gaps, and implementation roadmap.
- [`DEMO_SCRIPT.md`](DEMO_SCRIPT.md) — Timestamped ~3:11 hackathon demo voiceover script.
- [`blanket-run-demo.webm`](blanket-run-demo.webm) — Silent `1280×720` screen recording synced to `DEMO_SCRIPT.md`.
