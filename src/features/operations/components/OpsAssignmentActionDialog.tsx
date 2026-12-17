import { useEffect, useState } from "react";
import { AlertCircle, ArrowLeftRight, Info, RotateCcw, UserPlus } from "lucide-react";
import { LeadStatusBadge } from "@/components/common/LeadStatusBadge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import type { ActionFeedback } from "@/store/useWorkspaceStore";
import type { CandidateProfile, Job, Lead, TalentPartnerRecord } from "@/types";

export type OpsAssignmentModalMode = "assign" | "reassign" | "release";

interface OpsAssignmentActionDialogProps {
  open: boolean;
  mode: OpsAssignmentModalMode;
  lead: Lead | null;
  eligibleLeads?: Lead[];
  candidate?: CandidateProfile;
  job?: Job;
  partners: TalentPartnerRecord[];
  onClose: () => void;
  onAssign: (params: {
    leadId: string;
    targetPartnerId: string;
    reasonNote?: string;
  }) => ActionFeedback;
  onReassign: (params: {
    leadId: string;
    targetPartnerId: string;
    reason: string;
  }) => ActionFeedback;
  onRelease: (params: { leadId: string; reason: string }) => ActionFeedback;
  onSuccess?: (feedback: ActionFeedback) => void;
}

export function OpsAssignmentActionDialog({
  open,
  mode,
  lead,
  eligibleLeads = [],
  candidate,
  job,
  partners,
  onClose,
  onAssign,
  onReassign,
  onRelease,
  onSuccess,
}: OpsAssignmentActionDialogProps) {
  const [selectedLeadId, setSelectedLeadId] = useState(lead?.id ?? "");
  const [targetPartnerId, setTargetPartnerId] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const activeLead =
    lead ?? eligibleLeads.find((item) => item.id === selectedLeadId) ?? null;

  const selectablePartners = partners.filter((p) =>
    mode === "reassign" ? p.id !== activeLead?.partnerId : true,
  );

  useEffect(() => {
    if (!open) return;
    setSelectedLeadId(lead?.id ?? eligibleLeads[0]?.id ?? "");
    const firstValidPartner = partners.find((p) =>
      mode === "reassign" ? p.id !== lead?.partnerId : true,
    );
    setTargetPartnerId(firstValidPartner?.id ?? "");
    setReason("");
    setError(null);
  }, [open, mode, lead?.id, lead?.partnerId, eligibleLeads, partners]);

  if (!open) return null;

  const currentOwnerName =
    activeLead?.partnerId
      ? partners.find((p) => p.id === activeLead.partnerId)?.name ??
        activeLead.partnerId
      : "Unassigned";

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeLead) {
      setError("Please select a lead first.");
      return;
    }

    let result: ActionFeedback;
    if (mode === "assign") {
      result = onAssign({
        leadId: activeLead.id,
        targetPartnerId,
        reasonNote: reason,
      });
    } else if (mode === "reassign") {
      result = onReassign({
        leadId: activeLead.id,
        targetPartnerId,
        reason,
      });
    } else {
      result = onRelease({
        leadId: activeLead.id,
        reason,
      });
    }

    if (!result.ok) {
      setError(result.message);
      return;
    }

    onSuccess?.(result);
    onClose();
  };

  const title =
    mode === "assign"
      ? "Assign Lead to Talent Partner"
      : mode === "reassign"
        ? "Reassign Lead Ownership"
        : "Release Active Assignment";

  const Icon =
    mode === "assign"
      ? UserPlus
      : mode === "reassign"
        ? ArrowLeftRight
        : RotateCcw;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      maxWidthClass="max-w-lg"
    >
      <DialogHeader
        title={title}
        description="Operations-authorized assignment action with full audit logging."
        onClose={onClose}
      />

      <form onSubmit={handleSubmit}>
        <DialogBody className="space-y-4 text-xs">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!lead && mode === "assign" && (
            <div className="space-y-1.5">
              <label className="font-medium text-foreground">
                Select Eligible Available Lead
              </label>
              {eligibleLeads.length === 0 ? (
                <p className="rounded-md border border-dashed border-border p-3 text-muted-foreground">
                  No globally eligible AVAILABLE leads found on OPEN jobs.
                </p>
              ) : (
                <select
                  value={selectedLeadId}
                  onChange={(e) => setSelectedLeadId(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
                >
                  {eligibleLeads.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.candidateName} — {item.jobTitle} ({item.clientName})
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {activeLead && (
            <div className="rounded-lg border border-border bg-muted/25 p-3 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-foreground">
                  {activeLead.candidateName}
                </span>
                <LeadStatusBadge status={activeLead.status} />
              </div>
              <p className="text-muted-foreground">
                {candidate?.currentDesignation ?? activeLead.candidateTitle} ·{" "}
                {activeLead.jobTitle} ({activeLead.clientName}
                {job ? ` · ${job.status}` : ""})
              </p>
              {mode !== "assign" && (
                <p className="text-muted-foreground">
                  Current Owner:{" "}
                  <strong className="font-semibold text-foreground">
                    {currentOwnerName}
                  </strong>
                </p>
              )}
            </div>
          )}

          {(mode === "assign" || mode === "reassign") && (
            <div className="space-y-1.5">
              <label className="font-medium text-foreground">
                Target Talent Partner
              </label>
              <select
                value={targetPartnerId}
                onChange={(e) => setTargetPartnerId(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
              >
                {selectablePartners.map((partner) => (
                  <option key={partner.id} value={partner.id}>
                    {partner.name} ({partner.region} · {partner.roleTitle})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50/70 p-3 text-slate-800">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" />
            <div className="space-y-1 leading-relaxed">
              {mode === "assign" && (
                <p>
                  Creates a <strong>7-calendar-day</strong> active assignment with a{" "}
                  <strong>24-hour</strong> first meaningful activity SLA.
                </p>
              )}
              {mode === "reassign" && (
                <>
                  <p>
                    Revokes the prior assignment (history preserved), creates a new{" "}
                    <strong>7-day</strong> assignment, and cancels open prior follow-ups.
                  </p>
                  <p>
                    <strong>Lead status ({activeLead?.status}) is preserved</strong>.{" "}
                    {activeLead?.firstMeaningfulActivityAt
                      ? "Prior meaningful activity is carried forward without resetting the 24h outreach clock."
                      : "A fresh 24-hour first activity SLA applies since no meaningful activity was recorded."}
                  </p>
                </>
              )}
              {mode === "release" && (
                <p>
                  Marks the active assignment as <strong>RELEASED</strong>, cancels
                  open follow-ups, and returns the lead to the global Available Pool
                  if the job is OPEN and candidate is eligible.
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-medium text-foreground">
              {mode === "assign"
                ? "Assignment Note (Optional)"
                : "Operational Reason (Required)"}
              {mode !== "assign" && <span className="text-rose-600"> *</span>}
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                mode === "assign"
                  ? "Optional routing context for audit log..."
                  : mode === "reassign"
                    ? "Explain why ownership is being reassigned (e.g., SLA breach escalation, domain fit)..."
                    : "Explain why this assignment is being released..."
              }
              className="w-full rounded-md border border-input bg-white p-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
            />
          </div>
        </DialogBody>

        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            size="sm"
            variant={mode === "release" ? "destructive" : "default"}
            disabled={mode === "assign" && eligibleLeads.length === 0 && !lead}
            className="gap-1.5"
          >
            <Icon className="size-3.5" />
            <span>
              {mode === "assign"
                ? "Confirm Assignment"
                : mode === "reassign"
                  ? "Confirm Reassignment"
                  : "Confirm Release"}
            </span>
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
