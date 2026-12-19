# Winter_Hack (Blanket Run) — Engineering, Architecture & Security Audit

**Audit Scope:** Full static inspection of repository structure, dependencies, frontend architecture, state logic, security boundaries, and local compilation/server checks.  
**Constraint Compliance:** No existing application code was modified and no AWS resources were provisioned during this audit.

---

## 1. Existing Project Architecture

### 1.1 Repository & Tooling Overview
The repository (`Winter_Hack`, single commit `5e59fbe` on `main`, with local uncommitted lockfile changes in `package-lock.json`) is a **standalone client-side React + TypeScript + Vite single-page application (SPA)**.

| Layer | Observed Implementation | Notes |
| --- | --- | --- |
| **Package / Build** | `package.json` (`"name": "we-make-dev"`), Vite `^8.4.3`, `@vitejs/plugin-react` `^6.3.1` | Scripts limited to `dev`, `build` (`tsc && vite build`), and `preview` |
| **Language / Compiler** | TypeScript `~7.0.2` (`tsconfig.json`: `ES2023`, `react-jsx`, `verbatimModuleSyntax`, `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly`) | Strict compiler checks enabled; `skipLibCheck: true` |
| **UI & Styling** | React `^19.3.1`, React DOM `^19.3.1`, Tailwind CSS `^4.3.5` (`@tailwindcss/vite`), `src/index.css` | Tactile Zine + dark obsidian/emerald theme, Google Fonts CDN (`Space Grotesk`, `Caveat`, `Plus Jakarta Sans`, `JetBrains Mono`) |
| **Icons & Charts** | `lucide-react` `^1.94.0`, `recharts` `^3.11.3` | Recharts powers bar, pie, and area charts in `AnalyticsView.tsx` |
| **Routing / Navigation** | In-memory state (`activeView`, `activeRole`) in `src/App.tsx` | No `react-router-dom`, hash routing, or URL synchronization |
| **State / Hooks / Contexts** | Monolithic root state in `src/App.tsx` (837 lines) | **0 React Contexts**, **0 custom hooks** (`src/hooks/` absent); all state and handlers prop-drilled |
| **Testing & Linting** | None | No ESLint, Prettier, Vitest, Jest, or Playwright packages or scripts |
| **Backend / API / DB / Auth / AWS** | **None present in repository** | No backend folder, no IaC (CDK/SAM/Terraform/CloudFormation), no `.env*` files, no `@aws-sdk/*` or Cognito packages, no `fetch`/HTTP clients |

### 1.2 Directory & Module Map

```text
Winter_Hack/
├── index.html                           # Title: "BLANKET RUN — AWS Logistics OS"
├── package.json / package-lock.json     # Client-only dependencies
├── tsconfig.json / vite.config.ts       # React + Tailwind v4 Vite configuration
├── public/
│   ├── favicon.svg                      # Unused default purple Vite SVG
│   └── icons.svg                        # Unused template social icon sprite
└── src/
    ├── main.tsx                         # StrictMode root mount
    ├── index.css                        # Theme tokens, paper-grain, keyframe FX, glassmorphism
    ├── App.tsx                          # Central state, domain workflows, race simulators, chart transforms
    ├── types/index.ts                   # Domain interfaces (Centre, InventoryItem, SupplyRequest, PickupTask, etc.)
    ├── data/seedData.ts                 # Hardcoded demo entities, 10 Step Functions stages, hero phrases
    ├── assets/                          # Unused template assets (hero.png, typescript.svg, vite.svg)
    └── components/
        ├── Navbar.tsx                   # Sticky header, view tabs, Tear FX toggle, role pill, live ticker
        ├── OverviewView.tsx             # Hero, pixel snow, metrics strip, sliding cards, 10-stage inspector, role portals
        ├── WorkflowView.tsx             # DynamoDB single-table docs, API endpoint list, IAM security summary
        ├── WorkspacesView.tsx           # Role switcher bar + portal router
        ├── ConcurrencyView.tsx          # Race #1 & Race #2 interactive simulator cards
        ├── AnalyticsView.tsx            # Recharts translucent glass charts
        ├── EnvelopeCardModal.tsx        # 3D animated dispatch letter modal
        ├── Modals.tsx                   # Demo AuthModal, SuspendConfirmModal, ToastStack
        ├── TactileZine.tsx              # TornEdge, WashiTape, 680ms PaperTearTransition
        ├── HeroSnow.tsx                 # Interactive pixel snowfall, snow-drift bar, pixel holiday SVGs
        └── workspaces/
            ├── CentrePortal.tsx         # Incoming request matching/approval, inventory table, add-stock form
            ├── ShelterPortal.tsx        # Supply request form, request tracker, receipt/discrepancy actions
            ├── VolunteerPortal.tsx      # Task search/distance filter, atomic claim, delivery status progression
            └── AdminPortal.tsx          # User list + suspend/reactivate action, searchable audit logs
```

### 1.3 Local Execution & Verification Results
Ran compilation, production build, and local dev server checks without altering application code:
- **TypeScript (`npx tsc --noEmit`)**: Exited `0` — zero type errors.
- **Production Build (`npm run build` / `tsc && vite build`)**: Exited `0` in `7.08s` (`2844` modules transformed):
  - `dist/index.html`: `0.48 kB` (`gzip: 0.32 kB`)
  - `dist/assets/index-Bc7-TP7e.css`: `53.53 kB` (`gzip: 10.24 kB`)
  - `dist/assets/index-BJfLRWs6.js`: `812.95 kB` (`gzip: 230.70 kB`)
  - **Build Warning:** Vite warned that chunks exceed `500 kB` after minification due to eager bundling without dynamic `import()` code-splitting. *(Generated `dist/` was cleaned up after verification.)*
- **Dev Server (`npm run dev` / `vite`)**: Started cleanly (`VITE v8.4.4 ready in 773 ms` on `http://localhost:5173/`). HTTP fetches returned `200 OK` for `/` (`text/html`), `/src/main.tsx`, `/src/App.tsx`, and `/src/index.css`.
- **Browser Runtime Inspection Limitation:** Automated Chrome DevTools inspection (`chrome_devtools` MCP) could not attach because Chrome was not running with remote debugging (`DevToolsActivePort` missing). Live DOM interactions and console output in a browser window were not directly observed; behavioral issues below are verified from source inspection.

---

## 2. Completed Features (Client-Side UI & In-Memory Prototype)

- **Design System & Tactile Zine Visual Language (`src/index.css`, `TactileZine.tsx`, `HeroSnow.tsx`)**
  - Custom CSS variables (`--bg-obsidian`, `--paper-cream`, `--paper-lilac`, `--paper-emerald`, sticky note colors), `.paper-grain`, `.ink-card`, `.glass-chart-panel`.
  - Toggleable 2-phase 680ms `PaperTearTransition` across views, role portals, and overview bands (`Navbar.tsx`, `App.tsx`).
  - Interactive hover-clearable `HeroSnowFall` and regenerating `TextSnowDrift` over the hero headline.
  - Reusable 3D `EnvelopeCardModal` with flap rotation, letter slide-out animation, replay seal button, and deep navigation action.
- **Navigation & Overview Experience (`Navbar.tsx`, `OverviewView.tsx`)**
  - 5 top-level views (`overview`, `workflow`, `workspaces`, `concurrency`, `analytics`) with desktop + mobile navigation strips and continuous marquee AWS ticker.
  - Dynamic cycling `HERO_DYNAMIC_PHRASES`, floating polaroid preview, computed `liveMetrics` counters (`totalStock`, `activeRequests`, `verifiedVolunteers`, `fulfillmentRate`), pauseable horizontal sliding dispatch cards, interactive 10-stage Step Functions inspector (`STEP_FUNCTIONS_STAGES`), and 4 sticky-note role portal cards.
- **Architecture Documentation View (`WorkflowView.tsx`)**
  - Visualizes the target AWS request pipeline (`API Gateway -> Lambda -> DynamoDB -> Audit Trail`), single-table `PK`/`SK`/`GSI1` access patterns (`ACCESS_PATTERNS`), REST contract specifications (`API_ENDPOINTS`), and least-privilege IAM checklist.
- **In-Memory Multi-Portal Workflows (`WorkspacesView.tsx`, `src/components/workspaces/*`)**
  - **Donation Centre (`CentrePortal.tsx`):** Lists `Pending` requests with deterministic 4-factor match score breakdown (`stockScore`, `distScore`, `priorityScore`, `condScore`), approves requests (deducting `available`, incrementing `reserved`, creating an `Available` `PickupTask`), rejects requests, displays live inventory table, and validates/registers new stock batches.
  - **Shelter / NGO (`ShelterPortal.tsx`):** Submits new requests with category, quantity, priority, required-by date, and notes; tracks request statuses; confirms receipt on `Delivered` requests (`reserved -> distributed`, status `Fulfilled`); logs discrepancy warnings.
  - **Volunteer (`VolunteerPortal.tsx`):** Filters `Available` pickup tasks by search text and max-distance slider (`3–20 km`), claims tasks, progresses statuses (`Claimed -> Picked Up -> In Transit -> Delivered`), and cancels/releases tasks back to `Available`.
  - **Administrator (`AdminPortal.tsx`, `Modals.tsx`):** Displays organization/volunteer directory, suspends/reactivates users via `SuspendConfirmModal`, and provides searchable chronological audit log viewer.
- **Visual Simulators & Analytics (`ConcurrencyView.tsx`, `AnalyticsView.tsx`)**
  - Race #1 (simultaneous shelter reservations) and Race #2 (simultaneous volunteer claim) animated 3-step visual demos.
  - Three Recharts visualizations (`BarChart` inventory breakdown, `PieChart` priority distribution, `AreaChart` velocity trend) styled over drifting ambient orbs.

---

## 3. Partially Completed Features

1. **Explainable Matching Engine (`App.tsx#L264-L288`, `CentrePortal.tsx`)**
   - *Done:* Computes `totalScore` (`0–100`) from `stockScore`, `distScore`, `priorityScore`, and `condScore`, and renders factor cards.
   - *Incomplete:* `distScore` is hardcoded (`item.centreId === 'CTR-001' ? 25 : 20`) instead of computing distance from `Centre.coords` (`seedData.ts#L17`, `#L25`) or `req.distanceKm`. Multi-batch / split-centre allocation is unsupported—a request fails unless one single `InventoryItem` covers 100% of `req.quantity`.
2. **Authentication & RBAC (`Modals.tsx#L19-L127`, `App.tsx#L66-L75`)**
   - *Done:* `AuthModal` UI exists with role selector and email input; `Navbar` shows `currentUser.role`.
   - *Incomplete:* Mock-only ("Demo Mode"). No password or verification-code input exists (step 1 jumps straight to "Verification Code Sent"), `currentUser` does not enforce portal permissions or populate actor names in mutations/audit logs, and there is no logout or token lifecycle.
3. **Shelter Request Intake & Scoping (`ShelterPortal.tsx`, `App.tsx#L91-L99`, `#L383-L411`)**
   - *Done:* Form collects category, quantity, priority, date, and notes.
   - *Incomplete:* `shelterName` and `peopleServed` exist on `NewRequestFormState` without inputs in `ShelterPortal.tsx`; `shelterId`, `location`, and `distanceKm` are hardcoded; `"My Shelter Requests"` renders every shelter's requests rather than scoping to the logged-in shelter.
4. **Centre Portal Scoping & Actor Attribution (`CentrePortal.tsx`, `App.tsx#L319-L380`)**
   - *Done:* Stock intake allows selecting `CTR-001` or `CTR-002`.
   - *Incomplete:* Incoming requests and inventory ledger are global across all centres; `handleApproveAllocation` can allocate from a different centre than the logged-in user; `handleRejectRequest` hardcodes `'Helping Hands Foundation'` as actor.
5. **Volunteer Delivery Proof (`VolunteerPortal.tsx#L130`, `App.tsx#L455`)**
   - *Done:* UI displays a camera icon and `PickupTask.photoProof` boolean; audit logs reference `"Uploaded S3 proof"`.
   - *Incomplete:* No file selector, MIME/size check, S3 presigned URL upload, or image viewer exists; clicking `Confirm Pickup` or `Mark Delivered` merely sets `photoProof = true`.
6. **Live Overview & Analytics Feeds (`OverviewView.tsx`, `AnalyticsView.tsx`, `App.tsx#L599-L695`)**
   - *Done:* Top counters, BarChart, PieChart, and Telemetry envelope card read live React state.
   - *Incomplete:* Hero Polaroid feed (`PK-206`), sliding dispatch cards 1–3, `HUBS: 2 LIVE`, and Monday–Wednesday chart points (`efficiencyTrendData`) are static hardcoded values.
7. **Concurrency Stress Lab (`ConcurrencyView.tsx`, `App.tsx#L504-L570`)**
   - *Done:* Interactive UI with 3-step race feedback and audit log entries.
   - *Incomplete:* Simulated purely with `setTimeout` callbacks and hardcoded strings (`60`, `70`, `PK-204`, `Priya Sharma`, `Rohan Verma`); does not touch real backend concurrency locks or live `inventory`/`tasks` state.

---

## 4. Missing Features

### 4.1 AWS Infrastructure & Backend Services (Zero Files Implemented)
- **IaC & Deployment:** No AWS CDK, SAM, Serverless Framework, or Terraform definitions.
- **API Layer:** No API Gateway HTTP/REST API, CORS configuration, request validation middleware (Zod), or Lambda function handlers for any route listed in `WorkflowView.tsx`.
- **Database:** No DynamoDB table (`PK`/`SK`/`GSI1`) or `TransactWriteItems` / conditional `UpdateItem` backend logic.
- **Orchestration:** No AWS Step Functions state machine definition (`.asl.json` / CDK constructs), task tokens (`.waitForTaskToken`), retry/backoff policies, or compensating transactions.
- **Storage & Notifications:** No S3 bucket for delivery proof images, no presigned URL generator, and no Amazon SES/SNS dispatch/alert integration.

### 4.2 Security, Auth & Multi-Tenant Governance
- **Real Cognito Integration:** No Cognito User Pool, Cognito Groups (`DonationCentre`, `Shelter`, `Volunteer`, `Admin`), or server-side JWT verification.
- **Client & Server RBAC Guards:** Any user can switch into the `Administrator` tab in `WorkspacesView.tsx` and suspend/reactivate accounts, or act inside any role portal regardless of `currentUser.role`.
- **Data Scoping / Privacy:** Volunteers can view and mutate tasks belonging to other volunteers; shelters see other shelters' requests; centres see/modify other centres' inventory.
- **Admin Verification & Discrepancy Resolution Workflows:** Newly registered organizations have no pending-approval queue (`verified` is static); `handleReportDiscrepancy` only writes a `WARNING` audit log with no ticket/status state or admin resolution workflow.

### 4.3 Application Infrastructure & Quality
- **Persistence & Sync:** State resets completely on page reload (`localStorage`, API fetching, and polling/WebSocket updates do not exist).
- **URL Routing & Deep Linking:** No `react-router-dom` routes for `/workflow`, `/workspaces/:role`, `/concurrency`, `/analytics`, or entity details.
- **Geospatial Distance Calculation:** No Haversine or Amazon Location Service distance calculation using centre/shelter coordinates.
- **Testing, Linting & Code Splitting:** No unit/integration/E2E tests, no ESLint config, and no dynamic route imports (`812.95 kB` single JS chunk).

---

## 5. Current Bugs (Verified from Source & Build)

1. **First Click on "Tear to Next Part" Does Not Scroll (`src/components/OverviewView.tsx`, `src/App.tsx#L234-L249`)**
   - `tearToBand` maps 5 bands (`0`: hero, `1`: `'the mission'`, `2`: `'live numbers'`, `3`: `'10-stage engine'`, `4`: `'choose your portal'`).
   - `OverviewView.tsx` assigns `bandRefs.current[0]` (Hero), `bandRefs.current[2]` (Band 3), `bandRefs.current[3]` (Band 4), and `bandRefs.current[4]` (Band 5)—**Band 2 (`bandRefs.current[1]`) is missing completely**. Clicking "Tear to Next Part" from Band 0 plays the tear overlay for `'the mission'`, sets `currentBand` to `1`, and skips scrolling because `bandRefs.current[1]` is `undefined`.
2. **Seed Data Referential Integrity & Accounting Mismatch (`src/data/seedData.ts#L31-L164`, `src/App.tsx#L414-L428`)**
   - `INITIAL_TASKS` includes `PK-205` (`requestId: 'REQ-498'`, 18 `Sweaters` at `CTR-001`) and `PK-206` (`requestId: 'REQ-499'`, 20 `Winter Clothes` at `CTR-002`), **neither of which exists in `INITIAL_REQUESTS`**.
   - Additionally, `INV-103` (`CTR-001` Sweaters) has `reserved: 0` (`available: 30`) and `INV-203` (`CTR-002` Winter Clothes) has `reserved: 0` (`distributed: 20`). Delivering `PK-205` or `PK-206` cannot update a shelter request, and confirming receipt against unreserved inventory silently skips inventory reconciliation (`inv.reserved >= req.quantity` in `handleConfirmReceipt` fails silently while still marking the request `Fulfilled`).
3. **Cancelling a Claimed Task Leaves Parent Request Stuck (`src/App.tsx#L444-L485`)**
   - `handleClaimTask` sets the linked `SupplyRequest.status` to `'Volunteer Claimed'`. `handleCancelTask` resets `PickupTask.status` to `'Available'` and `assignedVolunteer` to `null`, **but never resets `SupplyRequest.status` back to `'Reserved'`**.
4. **Wrong-Batch Deduction Risk on Receipt Confirmation (`src/types/index.ts#L29-L45`, `src/App.tsx#L327-L341`, `#L414-L424`)**
   - `SupplyRequest` stores `matchedCentreId` without `matchedInventoryId`. When multiple inventory batches of the same category at one centre have sufficient `reserved` quantity, `handleConfirmReceipt` deducts from the first matching array entry rather than the batch reserved during `handleApproveAllocation`.
5. **Cross-Volunteer Task Hijacking in Volunteer Portal (`src/components/workspaces/VolunteerPortal.tsx#L107-L159`, `src/App.tsx#L436-L485`)**
   - "Assigned Deliveries" renders `tasks.filter((t) => t.status !== 'Available')`, exposing other volunteers' active tasks (e.g., Rohan Verma's `PK-206`) with live `Mark Delivered` and `Cancel & Release` buttons, while `handleClaimTask` hardcodes `'Priya Sharma'`.
6. **AuthModal Permanently Locked in `'register'` Mode (`src/App.tsx#L67`, `src/components/Modals.tsx#L21-L53`)**
   - `const [authMode] = useState<'login' | 'register'>('register');` omits a state setter and UI mode toggle, making `'Sign In'` unreachable.
7. **Unwired Shelter Form Fields & Hardcoded Location (`src/App.tsx#L91-L99`, `#L390-L406`, `src/components/workspaces/ShelterPortal.tsx`)**
   - `newReq.shelterName` and `newReq.peopleServed` have no inputs rendered in `ShelterPortal.tsx`, and `handleCreateRequest` hardcodes `shelterId: 'SHL-001'`, `location: 'Station Road Night Wing, Ranchi'`, and `distanceKm: 3.8`.
8. **Unchecked Approval Button & Hardcoded Distance Score (`src/components/workspaces/CentrePortal.tsx#L118-L124`, `src/App.tsx#L264-L325`)**
   - `Approve & Reserve Stock` remains enabled when `!match || !match.canFullyCover`, forcing a runtime conflict toast instead of disabling or supporting split fulfillment.
   - `computeMatchForRequest` hardcodes `distScore = item.centreId === 'CTR-001' ? 25 : 20`.
9. **Admin User Metric & Concurrency Reset Timer Race (`src/components/OverviewView.tsx#L516`, `src/components/ConcurrencyView.tsx#L129-L137`, `#L232-L240`, `src/App.tsx#L504-L570`)**
   - `OverviewView.tsx#L516` displays `USERS` as `liveMetrics.verifiedVolunteers + 4` instead of `users.length`, causing total user count to drop when a volunteer is suspended.
   - Clicking Reset in Concurrency Lab while `running` is `true` does not clear pending `650ms` and `1500ms` `setTimeout` handles, causing timers to overwrite the reset state.
10. **Minor UX, State & Asset Hygiene Issues**
    - `InventoryItem.updatedAt` is not refreshed when stock is reserved (`handleApproveAllocation`) or reconciled (`handleConfirmReceipt`).
    - `VolunteerPortal.tsx` has no empty-state message when search/distance filters return 0 results; `AnalyticsView.tsx` has no empty-state guard on `priorityChartData` and uses `liveMetrics.totalReserved` (a mutable stock state) inside historical `efficiencyTrendData` Thursday `matched`.
    - `currentBand` in `OverviewView.tsx` is not updated when the user scrolls manually.
    - Unused Vite template files remain in `public/favicon.svg`, `public/icons.svg`, `src/assets/hero.png`, `src/assets/typescript.svg`, and `src/assets/vite.svg`, and `package.json` still has `"name": "we-make-dev"`.

---

## 6. Recommended Implementation Order

*(Preserving all existing UI components, Tactile Zine styling, and layout structure.)*

### Phase 1 — Frontend Correctness, Modularity & Test Baseline
1. **Fix Existing Logic & Seed Bugs:** Add `bandRefs.current[1]` (or align `tearToBand` to existing sections), align `INITIAL_TASKS` (`PK-205`/`PK-206`) with `INITIAL_REQUESTS` and `INITIAL_INVENTORY` reserved counts, add `matchedInventoryId` to `SupplyRequest`, rollback `SupplyRequest.status` on `handleCancelTask`, clear Concurrency Lab `setTimeout` refs on reset/unmount, wire `AuthModal` mode toggle and `ShelterPortal` inputs, guard the Centre approve button when `!match?.canFullyCover`, and scope Volunteer tasks/actors to the active user.
2. **Modularize State & Services:** Split `src/App.tsx` (837 lines) into domain contexts/hooks (`AuthContext`, `LogisticsContext` or service adapters) and pure matching/reconciliation utilities without changing any UI presentation.
3. **Add Routing, Code-Splitting & Tooling:** Add `react-router-dom` (syncing views/portals to URLs), lazy-load `AnalyticsView` (`Recharts`) and heavy views to resolve the `812.95 kB` bundle warning, configure ESLint, and add Vitest unit tests for matching scores and inventory invariants.

### Phase 2 — AWS Infrastructure Provisioning (IaC via AWS CDK)
1. **DynamoDB Single-Table (`BlanketRunTable`):** Define `PK`, `SK`, `GSI1PK`/`GSI1SK` (and `GSI2` if needed for shelter/volunteer queries) matching `WorkflowView.tsx`, with KMS encryption and Point-in-Time Recovery.
2. **Amazon Cognito User Pool & Groups:** Configure `DonationCentre`, `Shelter`, `Volunteer`, and `Admin` Cognito Groups. Enforce via `PostConfirmation` / `PreTokenGeneration` Lambda triggers that public signups cannot self-assign `Admin`.
3. **Private S3 Proof Bucket:** Configure private bucket with Block Public Access, strict CORS for frontend origin, and 1-year lifecycle archival/expiration.

### Phase 3 — Backend API Gateway, Lambda & Security Boundaries
1. **HTTP API + Cognito JWT Authorizer:** Expose endpoints matching `WorkflowView.tsx` (`POST /inventory`, `POST /requests`, `POST /allocations/{id}/approve`, `POST /tasks/{id}/claim`, `GET /admin/audit-logs`, plus `/deliveries/confirm`, `/deliveries/discrepancy`, `/tasks/{id}/proof-url`, `/admin/users/{id}`).
2. **Lambda Handlers with Zod + Least-Privilege IAM:**
   - Validate all payloads with Zod and enforce RBAC against Cognito `cognito:groups` and `sub`/org attributes server-side.
   - Use DynamoDB `TransactWriteItems` with `ConditionExpression` (`available >= :req`) and idempotency keys for reservations and receipt reconciliation, appending immutable `AuditLog` items in the same transaction.
   - Use conditional `UpdateItem` (`attribute_exists(PK) AND #status = :AVAILABLE`) for volunteer task claims and verify `assignedVolunteerId === callerSub` on status transitions.
   - Issue short-lived S3 presigned `PUT` URLs restricted by MIME type (`image/jpeg`, `image/png`, `image/webp`) and max 5 MB size.

### Phase 4 — Step Functions Orchestration, Matching & Notifications
1. **Step Functions State Machine:** Implement the 10-stage workflow with `.waitForTaskToken` callbacks for human approvals/deliveries, error handling on `ConditionalCheckFailedException`, and compensating transactions to release reserved inventory on timeout/rejection/cancellation.
2. **Real Geospatial Matching:** Replace hardcoded `distScore` with Haversine (or Amazon Location Service) calculation between `Centre.coords` and shelter coordinates, plus optional multi-batch split allocation.
3. **Asynchronous Amazon SES Notifications:** Emit EventBridge events or add a decoupled Step Functions final step for email alerts so SES errors never fail or roll back DynamoDB commits.

### Phase 5 — Frontend-Backend Integration & Verification
1. **Cognito Auth & API Adapter Layer:** Replace `AuthModal` demo mode with real Cognito sign-up/verification/login/logout, JWT refresh, and RBAC route/tab guards.
2. **Replace Seed State with API Calls:** Hydrate portals from API Gateway, handle `409 Conflict` responses gracefully with toast + state refresh, add upload progress for S3 delivery proofs, and connect Concurrency Lab optionally to a safe sandbox race endpoint.
3. **End-to-End & Security Verification:** Run Playwright E2E flows across all 4 roles, verify cross-tenant/cross-volunteer authorization rejection (`403`), verify concurrent reservation/claim atomicity (`409`), and clean up unused Vite template files (`public/icons.svg`, `src/assets/*`).
