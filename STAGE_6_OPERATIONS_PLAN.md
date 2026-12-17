# TalentXO Lead Manager — Stage 6 Pre-Implementation Product Analyst Plan (Updated)

**Status:** Approved with Clarifications (2026-12-17)  
**Baseline:** `main` (`6adf334`, Stage 5 Partner Experience & QA)  

---

## 1. Confirmed Clarifications & Resolved Decisions

1. **Reassignment Policy (Resolved):**
   - Preserve existing lead lifecycle status (`CLAIMED`, `CONTACTED`, `INTERESTED`, `QUALIFIED`) during reassignment; do **not** reset `CONTACTED`/`INTERESTED`/`QUALIFIED` back to `CLAIMED`.
   - Preserve candidate interactions and historical activities.
   - Revoke the prior `ACTIVE` assignment (`status: "REVOKED"`, `revokedAt`, mandatory `reasonNote`).
   - Create a new 7-calendar-day `LeadAssignment` (`expiresAt = assignedAt + 7 days`).
   - Apply a fresh 24-hour `firstActivityDeadlineAt` **only if** `lead.firstMeaningfulActivityAt === null`. If meaningful activity was already recorded (`!== null`), carry it onto the new assignment and do not re-trigger first-outreach breach flags.
   - Cancel the previous partner's outstanding follow-ups (`DUE_TODAY`, `UPCOMING`, `OVERDUE`) by setting `status: "CANCELLED"` and `cancelledAt` (preserving history; never deleting follow-up records), and clear active `lead.nextFollowUpAt` / `lead.nextFollowUpNote`.
   - Enforce single active owner invariant (never allow two `ACTIVE` assignments on the same lead).
   - Reassignment of `AVAILABLE`, `SUBMITTED`, or `CLOSED` leads is blocked.

2. **Job Reopening (Resolved):**
   - Operations may reopen `PAUSED` and `CLOSED` jobs to `OPEN` after explicit impact confirmation and a required reason.
   - Previously closed leads with `closedReason === "JOB_CLOSED"` must **not** automatically reopen when a job is reopened; reopening jobs and reopening leads remain separate actions.

3. **Applications on `CLOSED` Jobs (Resolved):**
   - Operations can continue progressing historical non-terminal applications on **both** `PAUSED` and `CLOSED` jobs (`performOperationsAdvanceApplicationStage` updated cleanly).
   - `CLOSED` and `PAUSED` jobs still block new lead claims and new application submissions.

4. **Metric Consistency & Eligibility (Resolved):**
   - Global available-lead pool counts use a dedicated pure function `isLeadGloballyEligibleForAssignment` (without passing empty-string magic partner IDs), verified against the `19` baseline available pool count.
   - Assignment metrics explicitly distinguish stored `status === "ACTIVE"` assignments (`withinWindowActiveAssignments` vs. `timestampExpiredActiveAssignments` where `now > expiresAt`) from `EXPIRED`/`REVOKED`/`RELEASED`/`COMPLETED` statuses so dashboard counts never contradict one another.

5. **Audit Trail Infrastructure (Resolved):**
   - Extend existing `PartnerActivityType` and `PartnerActivity` with optional audit fields (`actorRole`, `jobId`, `previousValue`, `newValue`, `reason`) rather than creating a separate audit system.
   - Every Operations mutation records actor, `actorRole`, timestamp, related record, previous value, new value, and reason.
   - `resetDemoData()` restores the exact deterministic Stage 5B baseline (`81` activities) so existing integrity suites stay intact.

---

## 2. Final Implementation Sequence

1. **Types, Services & Role-Guarded Store Mutations:**
   - Extend `LeadAssignment`, `PartnerActivity`, `AppRoutePath`; update `LeadActivityTimeline` metadata exhaustively.
   - Update `leadWorkflowService.ts` (`isLeadGloballyEligibleForAssignment`, audit fields on partner claim/release/status), `applicationService.ts` (allow existing apps on `CLOSED` jobs to progress, add `performOperationsAddApplicationNote`, support `"all"` scope in `filterAndSortApplications`, enrich Ops transition audit metadata), and add `src/services/opsService.ts` (KPIs, attention queue, assignment SLA state, Assign/Reassign/Release/Job Status transitions, partner workload & job distribution rollups).
   - Update `useWorkspaceStore.ts` (`WORKSPACE_SCHEMA_VERSION = 7`, safe v6→v7 migration, role-gated Ops actions).
2. **Route & Navigation Governance:**
   - Fix `useRoleNavigation.ts` so visiting `/ops*` never auto-promotes `activeRole` from `"partner"` to `"operations"`.
   - Wrap `/ops*` routes in `<OperationsRouteGuard>` (`App.tsx`), expand Ops nav items (`navigation.ts`) and route titles (`roleService.ts`).
3. **Seven Operations Modules:**
   - Module 1: Operations Overview (`/ops`)
   - Module 2: Lead Inventory & Ops Lead Detail (`/ops/leads`, `/ops/leads/:leadId`)
   - Module 3: Assignment Monitor & Assign/Reassign/Release workflows (`/ops/assignments`)
   - Module 4: Partner Management & Detail (`/ops/partners`, `/ops/partners/:partnerId`)
   - Module 5: Application Management & Ops Application Detail (`/ops/applications`, `/ops/applications/:applicationId`)
   - Module 6: Job Management & Ops Job Detail + Job Status workflow (`/ops/jobs`, `/ops/jobs/:jobId`)
   - Module 7: Audit Trail (`/ops/audit`)
4. **QA & Cross-Role Verification:**
   - Implement `verify_stage6_qa.ts` covering all 20 Stage 6 scenarios + SSR component smoke checks for all 7 Ops modules and `<OperationsRouteGuard>`.
   - Re-run Stage 4, Eligibility, Stage 5A, Stage 5B, Stage 5C, Stage 6 QA suites and `npm run build`.
