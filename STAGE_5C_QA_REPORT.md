# TalentXO Lead Manager — Stage 5C Independent QA & Product Validation Report

**Date:** 2026-12-17  
**Environment:** Local Vite dev server (`http://localhost:5173/`, `vite@8.4.4`, React `19.3.1`, TypeScript `7.0.2`)  
**Scope:** Stage 5C End-to-End QA across Partner routes (`/partner/day`, `/partner/jobs`, `/partner/jobs/:jobId`, `/partner/leads`, `/partner/leads/:leadId`, `/partner/applications`, `/partner/applications/:applicationId`), Role Switcher, Reset Demo Data, Zustand persistence, and pure business-logic/SSR rendering validation. *(Operations Console implementation excluded by scope.)*

---

## A. Test Summary

### Execution Environment & Tooling Constraint
- **Browser Automation Status:** Neither Playwright nor Cypress is installed (`node_modules/.bin/` contains `jiti`, `nanoid`, `rolldown`, `tsc`, `vite`), and Chrome DevTools remote debugging is unavailable (`DevToolsActivePort` missing). Live headless/interactive DOM interaction, live console inspection, and browser screenshots are therefore **Blocked / Not Executed** and explicitly separated below.
- **Verification Executed:**
  1. Stage 5B Dataset & Reset Integrity Suite (`verify_demo_dataset.ts` executed via Vite SSR runner): **Passed (100% assertions passed)**
  2. Stage 5C E2E Store, Workflow, SSR Page & Static CSS/UX Suite (`verify_stage5c_qa.ts` executed via Vite SSR + `react-dom/server` `renderToStaticMarkup` + isolated `window.localStorage` polyfill): **13 checks — 8 Passed, 5 Failed (pre-fix audit findings)**

| Category | Total | Passed | Failed | Blocked / Not Tested (Live Browser) |
|---|---:|---:|---:|---:|
| Service, Store, Sync, Reset & Cross-Screen (`verify_demo_dataset.ts`) | 1 suite (all assertions) | 1 suite | 0 | — |
| Stage 5C End-to-End Scenarios & SSR Component Checks (`verify_stage5c_qa.ts`) | 13 | 8 | 5 | Live Chromium click/scroll/viewport pixel checks (1440px, 1280px, 390px) & runtime console verification |

---

## B. Functional Findings (Pre-Fix Audit)

### QA-01 — Duplicate Stage Milestone Events in Application Activity Timeline
- **Severity:** Medium
- **Screen / Workflow:** Application Details (`/partner/applications/:applicationId`) → `Application Activity Timeline`
- **Steps to Reproduce:**
  1. Submit a `QUALIFIED` lead via `SubmitApplicationDialog` (or inspect seeded application `app-201`) and/or advance an application stage via Operations (`performOperationsAdvanceApplicationStage`).
  2. Call `buildApplicationTimeline(application, activities)` as rendered on `PartnerApplicationDetailPage`.
- **Expected Result:** Each stage milestone (`SUBMITTED`, `UNDER_REVIEW`, `INTERVIEW`, `OFFER`, `HIRED`, `REJECTED`, `WITHDRAWN`) appears once in chronological order alongside non-stage activities (e.g., partner outreach, qualification, follow-ups, partner notes).
- **Actual Result:** `performSubmitLeadApplication` writes both an `ApplicationStageEvent` (`toStage: "SUBMITTED"`) in `app.stageHistory` **and** a `PartnerActivity` (`type: "application_submitted"`) on `leadId`. Similarly, `performOperationsAdvanceApplicationStage` writes both `stageHistory` and `application_stage_updated`. `buildApplicationTimeline` merges all `app.stageHistory` items and all `activities` matching `act.leadId === app.leadId`, producing **2 entries for the same submission/stage update** (e.g., `Stage: Submitted` and `Submitted candidate application to Groww` at the same timestamp).
- **Relevant Source Files:**
  - `src/services/applicationService.ts` (`buildApplicationTimeline`)

---

### QA-02 — Ambiguous Partner Notes Description Implies Client Visibility
- **Severity:** Medium
- **Screen / Workflow:** Application Details (`/partner/applications/:applicationId`) → `Partner Notes` card
- **Steps to Reproduce:**
  1. Open any partner-owned active application such as `/partner/applications/app-201`.
  2. Read the `Partner Notes` card description under the title.
- **Expected Result:** Partner notes must be clearly described as internal notes for TalentXO Operations and **not** visible to the client.
- **Actual Result:** `PartnerApplicationDetailPage.tsx` renders `"Add context for Operations and client review."`, inaccurately suggesting client visibility.
- **Relevant Source Files:**
  - `src/pages/partner/PartnerApplicationDetailPage.tsx` (line 438)

---

### QA-03 — Peer Partner Lead Activity Notes Exposed on Direct `/partner/leads/:leadId` URL
- **Severity:** Medium
- **Screen / Workflow:** Lead Workspace (`/partner/leads/:leadId`) — manual URL navigation to a peer-owned active lead (e.g., `/partner/leads/lead-145`)
- **Steps to Reproduce:**
  1. Sign in as Maya Lin (`partner-maya`).
  2. Manually navigate to `/partner/leads/lead-145` (actively assigned to peer partner).
  3. Inspect the page content below the candidate profile card.
- **Expected Result:** Direct contact details, mutation controls, and peer partner private outreach/response timeline details should be restricted, matching peer protection on `PartnerApplicationDetailPage`.
- **Actual Result:** While `Direct Contact` and `LeadWorkspaceActions` are properly locked behind `isOwnedByCurrentPartner`, `PartnerLeadDetailPage` still passes unfiltered `activities.filter(act => act.leadId === lead.id)` into `LeadActivityTimeline`, exposing peer partner activity notes (e.g., `'Submitted checkout PM profile.'`). *(Static prototype limitation also noted under Section C.)*
- **Relevant Source Files:**
  - `src/pages/partner/PartnerLeadDetailPage.tsx` (lines 149–154, 400)

---

### QA-04 — CSS `backdrop-filter` Containing Block Clips/Mispositions Dialogs & Mobile Reset Toast Inside `TopNav`
- **Severity:** High
- **Screen / Workflow:** Global Top Navigation → `RoleSwitcher` → `Reset Demo Data` confirmation dialog & mobile toast banner
- **Steps to Reproduce:**
  1. Open any route where `TopNav` (`sticky top-0 z-30 ... backdrop-blur-xs`) wraps `RoleSwitcher`.
  2. Click `Reset Demo Data` (or view the mobile reset toast `< xl` breakpoint rendered inside `RoleSwitcher`).
- **Expected Result:** `Dialog` (`fixed inset-0 z-50`) and the mobile toast (`fixed right-4 bottom-4`) position relative to the viewport.
- **Actual Result:** Under CSS Filter Effects specification, `backdrop-blur-xs` (`backdrop-filter`) on `<header>` in `TopNav.tsx` creates a **containing block** for `position: fixed` descendants. Because `Dialog.tsx` renders inline without `createPortal(..., document.body)` and `RoleSwitcher.tsx` renders its mobile `fixed right-4 bottom-4` toast inline inside `<header>`, fixed positioning anchors inside the `64px` (`h-16`) sticky header instead of the viewport, clipping or misaligning the Reset confirmation dialog and mobile toast.
- **Relevant Source Files:**
  - `src/components/layout/TopNav.tsx` (line 17)
  - `src/components/ui/dialog.tsx` (lines 32–53)
  - `src/components/layout/RoleSwitcher.tsx` (lines 166–182)

---

### QA-05 — `SubmitApplicationDialog` Compensation Placeholder Can Look Like a Prefilled Value When Blank
- **Severity:** Low
- **Screen / Workflow:** Lead Workspace (`/partner/leads/:leadId`) → `Submit Application` modal
- **Steps to Reproduce:**
  1. Open `SubmitApplicationDialog` for a `QUALIFIED` lead whose candidate profile lacks `compensationExpectation` (e.g., an incomplete profile).
  2. Inspect the `Compensation Expectations` input field.
- **Expected Result:** Placeholders must be unmistakably example/hint text (e.g., prefixed with `"e.g., "`) so evaluators do not mistake a job's `compensationRange` placeholder for an already-saved candidate value, and modal fields should reset cleanly when switching leads without unmounting.
- **Actual Result:** `SubmitApplicationDialog.tsx` sets `placeholder={job?.compensationRange ?? "e.g., ₹65L – ₹75L"}`, rendering bare ranges like `"₹55L – ₹72L"` with no `"e.g., "` prefix. In addition, `submissionSummary`, `qualificationConfirmed`, and `candidateConsentConfirmed` are not cleared when reopening for a different `lead?.id`.
- **Relevant Source Files:**
  - `src/features/leads/components/SubmitApplicationDialog.tsx` (lines 50–56, 131)

---

## C. Business-Rule Validation

| Approved Business Rule | Verified Behavior | Status | Notes |
|---|---|---|---|
| Hybrid lead claiming (partner self-claim + ops attribution), max 1 active owner | Enforced in `performClaimLead` & `evaluateLeadClaimEligibility` | **PASS** | Concurrent/duplicate claim against peer-owned lead rejected. |
| 7-calendar-day assignment duration; 24h first meaningful activity deadline | Verified in `performClaimLead` and SLA checks | **PASS** | Opening profile does not satisfy first meaningful activity. |
| Overdue 24h deadline flags lead without auto-revoking ownership | Retained `isActive: true` + `ACTIVE` assignment + `isFirstOutreachOverdue` flag | **PASS** | Verified on My Day overdue leads (`lead-108`). |
| Only `QUALIFIED` leads on `OPEN` jobs can be submitted by active owner | Enforced atomically in `performSubmitLeadApplication` | **PASS** | Non-qualified, missing job, `PAUSED` job, and `CLOSED` job submissions return `{ ok: false }` with zero partial writes. |
| Duplicate active candidate-job applications rejected atomically | Verified against peer fixture `app-205` (`cand-116` / `job-phonepe-staff-go`) | **PASS** | Returns explicit error; lead status and applications unchanged. |
| Submission creates 1 `ApplicationRecord`, marks lead `SUBMITTED`, assignment `COMPLETED`, logs activity | Verified in `SEC3-02` + persisted JSON check | **PASS** | Saved compensation and notice period persist identically in `localStorage`. |
| Closing a `SUBMITTED` lead withdraws its active application cleanly | Verified in `SEC6-01` (`app-201` -> `WITHDRAWN`) | **PASS** | `terminalOutcome: "WITHDRAWN"` set and stage history recorded. |
| Canonical stages + terminal outcomes (`HIRED`, `REJECTED`, `WITHDRAWN`) excluded from active counts | Verified in `calculateApplicationMetrics` & `filterAndSortApplications` | **PASS** | Terminated apps never count toward `activeCount`. |
| Existing apps on `PAUSED` jobs continue progressing via Operations service | Verified via `performOperationsAdvanceApplicationStage` (`actorRole: "operations"`) | **PASS** | `PAUSED` job apps advance cleanly; `CLOSED` job active advances blocked. |
| Partner role cannot mutate stages, modify peer apps, or claim peer leads | Enforced in `canRoleMutateApplicationStage`, `canPartnerViewApplication`, `performClaimLead` | **PASS** | Service functions return explicit `{ ok: false }` authorization errors, not merely hidden buttons. |
| Reset Demo Data restores original seed cleanly & preserves unrelated `localStorage` | Verified across two consecutive resets (`SEC8-01`) | **PASS** | Exact baseline counts restored with zero duplicate records. |

### Architecture Security Note: Prototype vs. Production Authorization
- **Current Prototype Level:** Role separation (`partner` vs. `operations`) and partner-id guards are enforced inside pure TypeScript service functions (`applicationService.ts`, `leadWorkflowService.ts`) and Zustand store actions backed by browser `localStorage`. An interactive user with browser DevTools could inspect or tamper with client `localStorage` or invoke client code directly.
- **Production Requirement:** Real multi-tenant authorization requires server-side session authentication, signed RBAC/ABAC checks on every API endpoint, row-level scoping for peer applications/leads, and immutable server-side audit logging before shipping to production.

---

## D. Cross-Screen Consistency Audit

Verified mathematically across the shared seeded state (`useWorkspaceStore`):
- **Available Leads Pool:** `19` eligible leads across `PartnerLeadsPage` (`Available Pool` tab) == sum of per-job `availableLeadsCount` (`19`) across `PartnerJobsPage` / `buildJobMetricsMap`.
- **My Active Leads:** `17` actively assigned leads on `My Day` (`PrioritySummaryCards` + `ActiveLeadsTable`) == `17` leads on `PartnerLeadsPage` (`My Active Leads` tab) == `calculatePartnerMetrics(...).activeLeadsCount`.
- **My Applications:** `8` total owned applications (`5` active, `3` terminal) on `PartnerApplicationsPage` (`SEC4-01`), matching `My Day` (`Applications in Progress: 5`, `interview/offer stage` matching `interviewsCount + offersCount`).
- **Lead / Job / Candidate References:** Verified across all `60` leads, `54` candidates, `16` jobs (`10` companies), `5` partners, `38` assignments, `17` applications, `81` activities, and `12` follow-ups (`verify_demo_dataset.ts`).

---

## E. Visual & UX Review (Static JSX / Tailwind / Layout Audit)

- **Confirmed Visual Defect (`QA-04` — High):** `TopNav.tsx` uses `backdrop-blur-xs`, breaking viewport anchoring for `position: fixed` `Dialog` and mobile `RoleSwitcher` toast components inside `TopNav`.
- **Confirmed UX Clarity Defect (`QA-02` — Medium):** `PartnerApplicationDetailPage.tsx` `Partner Notes` description implies client review visibility rather than internal Operations-only visibility.
- **Confirmed Form Placeholder Defect (`QA-05` — Low):** `SubmitApplicationDialog.tsx` displays bare `job.compensationRange` when candidate compensation is blank without an `"e.g., "` prefix.
- **Responsive Layout & Overflow Review (Static Class Audit):**
  - `AppShell.tsx` uses `min-w-0 flex-1` with `max-w-6xl` container and responsive padding `p-4 sm:p-6 lg:p-8`.
  - `Sidebar.tsx` switches from collapsible desktop `aside` (`lg:flex`) to mobile drawer below `lg`.
  - Tables (`ActiveLeadsTable`, `MyActiveLeadsTable`, `ApplicationsTable`) wrap rows cleanly in `overflow-x-auto` containers.
  - **Limitation:** Because live browser rendering is unavailable in this environment, actual rendered pixel measurements (1440px, 1280px, 390px) and runtime browser console errors were not observed in a live Chromium viewport.

---

## F. Evidence & Test Artifacts

- **Dataset Validation Script:** `verify_demo_dataset.ts` — **Passed** (`partners: 5`, `companies: 10`, `jobs: 16`, `candidates: 54`, `leads: 60`, `assignments: 38`, `applications: 17`, `activities: 81`, `followUps: 12`, `availablePool: 19`, `myActiveLeads: 17`, `myApplicationsTotal: 8`, `myApplicationsActive: 5`).
- **Stage 5C Verification Script:** `verify_stage5c_qa.ts` — Pre-fix run: **8 passed, 5 failed** (`SEC5-02`, `SEC5-03`, `SEC7-02`, `SEC10-01`, `SEC10-02` reproduced cleanly).
- **Browser Screenshots:** Not captured (Chrome DevTools MCP `DevToolsActivePort` ENOENT and Playwright/Cypress unavailable).

---

## G. Final Recommendation & Post-Fix Retest Verification

### Remediation Summary (All 5 Pre-Fix Findings Resolved & Retested)
1. **QA-01 Fixed (`src/services/applicationService.ts`):** Updated `buildApplicationTimeline` to exclude stage-mirroring `PartnerActivity` records (`application_submitted`, `application_stage_updated`, and `lead_closed` when `app.stage === "WITHDRAWN"`) because `app.stageHistory` is the canonical source for stage milestones. Retested via `SEC5-02` (**PASS**).
2. **QA-02 Fixed (`src/pages/partner/PartnerApplicationDetailPage.tsx`):** Updated Partner Notes card description to `"Internal notes for TalentXO Operations only (not shared with the client)."` Retested via `SEC5-03` (**PASS**).
3. **QA-03 Fixed (`src/pages/partner/PartnerLeadDetailPage.tsx`):** Suppressed `leadActivities` on peer-owned leads (`isPeerOwnedLead`) so manual `/partner/leads/:leadId` URLs never expose peer outreach/response notes. Retested via `SEC7-02` (**PASS**).
4. **QA-04 Fixed (`src/components/ui/dialog.tsx`, `src/components/layout/RoleSwitcher.tsx`):** Added `createPortal(..., document.body)` (SSR-safe) to `Dialog` and the mobile reset toast in `RoleSwitcher` so fixed overlays escape `TopNav`'s `backdrop-blur-xs` CSS containing block. Retested via `SEC10-01` (**PASS**).
5. **QA-05 Fixed (`src/features/leads/components/SubmitApplicationDialog.tsx`):** Prefixed `job?.compensationRange` placeholder with `"e.g., "` and reset summary/checkbox fields cleanly when reopening or switching leads. Retested via `SEC10-02` (**PASS**).

### Post-Fix Verification Results
- `verify_stage5c_qa.ts` (post-fix): **13 Passed, 0 Failed (13 total)**
- `verify_demo_dataset.ts` (post-fix): **Passed (`ALL_DEMO_DATASET_AND_RESET_CHECKS_PASSED`)**
- Production build (`npm run build` → `tsc -b && vite build`): **Passed** (`dist/assets/index-Bd6Xi15Z.js`, built in `788ms`)
- **Live Browser Caveat:** Interactive Chromium viewport/DOM testing (`1440px`, `1280px`, `390px`), live console checks, and browser screenshots remain **Not Executed / Blocked** because Chrome DevTools remote debugging (`DevToolsActivePort` ENOENT) and Playwright/Cypress are unavailable in this environment.

### Final Recommendation
**READY FOR OPERATIONS CONSOLE** *(subject to optional visual smoke-check in a live browser once opened locally at `http://localhost:5173/`)*.
