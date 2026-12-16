import { useState } from "react";
import {
  ArrowRightLeft,
  Ban,
  CalendarPlus,
  FileCheck2,
  MessageSquareReply,
  PhoneOff,
  RotateCcw,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { LEAD_STATUS_META } from "@/services/leadService";
import {
  ALLOWED_STATUS_TRANSITIONS,
  CLOSED_REASON_META,
  type ClaimEligibilityResult,
} from "@/services/leadWorkflowService";
import type { ActionFeedback } from "@/store/useWorkspaceStore";
import type { Lead, LeadClosedReason, LeadStatus } from "@/types";

type ActiveModal =
  | null
  | "outreach"
  | "response"
  | "followup"
  | "status"
  | "release"
  | "not_interested"
  | "unreachable";

interface LeadWorkspaceActionsProps {
  lead: Lead;
  isOwnedByCurrentPartner: boolean;
  eligibility: ClaimEligibilityResult;
  onRequestClaim: () => void;
  onRequestSubmitApplication: () => void;
  onLogOutreach: (params: {
    channel: "Email" | "LinkedIn" | "Phone";
    summary: string;
  }) => ActionFeedback;
  onRecordResponse: (params: {
    outcome: "interested" | "neutral" | "needs_follow_up";
    summary: string;
  }) => ActionFeedback;
  onScheduleFollowUp: (params: {
    followUpIso: string;
    note: string;
  }) => ActionFeedback;
  onUpdateStatus: (params: {
    nextStatus: LeadStatus;
    note?: string;
    closedReason?: LeadClosedReason;
  }) => ActionFeedback;
  onReleaseLead: (reasonNote?: string) => ActionFeedback;
  onFeedback: (feedback: ActionFeedback) => void;
}

function getDefaultFollowUpLocalInput(): string {
  const d = new Date(Date.now() + 2 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function LeadWorkspaceActions({
  lead,
  isOwnedByCurrentPartner,
  eligibility,
  onRequestClaim,
  onRequestSubmitApplication,
  onLogOutreach,
  onRecordResponse,
  onScheduleFollowUp,
  onUpdateStatus,
  onReleaseLead,
  onFeedback,
}: LeadWorkspaceActionsProps) {
  const [modal, setModal] = useState<ActiveModal>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  // Outreach form
  const [channel, setChannel] = useState<"Email" | "LinkedIn" | "Phone">("Email");
  const [outreachSummary, setOutreachSummary] = useState("");

  // Response form
  const [outcome, setOutcome] = useState<
    "interested" | "neutral" | "needs_follow_up"
  >("interested");
  const [responseSummary, setResponseSummary] = useState("");

  // Follow-up form
  const [followUpDateTime, setFollowUpDateTime] = useState(
    getDefaultFollowUpLocalInput,
  );
  const [followUpNote, setFollowUpNote] = useState("");

  // Status update form (generic status updates exclude terminal CLOSED and dedicated SUBMITTED)
  const allowedNextStatuses = ALLOWED_STATUS_TRANSITIONS[lead.status].filter(
    (s) => s !== "CLOSED" && s !== "SUBMITTED",
  );
  const [targetStatus, setTargetStatus] = useState<LeadStatus>(
    allowedNextStatuses[0] ?? "CONTACTED",
  );
  const [statusNote, setStatusNote] = useState("");

  // Release & close forms
  const [releaseNote, setReleaseNote] = useState("");
  const [closeNote, setCloseNote] = useState("");
  const [unreachableReason, setUnreachableReason] =
    useState<LeadClosedReason>("UNREACHABLE");

  const openModal = (next: ActiveModal) => {
    setModalError(null);
    if (next === "status") {
      setTargetStatus(allowedNextStatuses[0] ?? "CONTACTED");
      setStatusNote("");
    }
    if (next === "followup") {
      setFollowUpDateTime(getDefaultFollowUpLocalInput());
      setFollowUpNote("");
    }
    setModal(next);
  };

  const closeModal = () => {
    setModal(null);
    setModalError(null);
  };

  const handleSubmitResult = (result: ActionFeedback, reset?: () => void) => {
    if (!result.ok) {
      setModalError(result.message);
      return;
    }
    reset?.();
    closeModal();
    onFeedback(result);
  };

  if (!isOwnedByCurrentPartner) {
    return (
      <Card className="border-border bg-white py-5">
        <CardHeader className="px-5">
          <CardTitle className="text-base">Actions</CardTitle>
          <CardDescription className="text-xs">
            {eligibility.statusTitle}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 px-5">
          <p className="text-xs leading-relaxed text-muted-foreground">
            {eligibility.statusDetail}
          </p>
          <Button
            type="button"
            className="w-full"
            size="sm"
            disabled={!eligibility.canClaim}
            onClick={onRequestClaim}
          >
            {eligibility.canClaim ? "Claim Lead" : "Claim Unavailable"}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const isClosed = lead.status === "CLOSED";
  const isSubmitted = lead.status === "SUBMITTED";

  return (
    <>
      <Card className="border-border bg-white py-5">
        <CardHeader className="px-5">
          <CardTitle className="text-base">Partner Actions</CardTitle>
          <CardDescription className="text-xs">
            Log meaningful activity, schedule follow-ups, or manage ownership.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-2.5 px-5">
          <Button
            type="button"
            className="w-full justify-start"
            size="sm"
            disabled={isClosed}
            onClick={() => openModal("outreach")}
          >
            <Send className="size-4" />
            <span>Log Outreach</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            className="w-full justify-start"
            size="sm"
            disabled={isClosed}
            onClick={() => openModal("response")}
          >
            <MessageSquareReply className="size-4" />
            <span>Record Candidate Response</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            className="w-full justify-start"
            size="sm"
            disabled={isClosed}
            onClick={() => openModal("followup")}
          >
            <CalendarPlus className="size-4" />
            <span>Schedule Follow-up</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            className="w-full justify-start"
            size="sm"
            disabled={isClosed || allowedNextStatuses.length === 0}
            onClick={() => openModal("status")}
          >
            <ArrowRightLeft className="size-4" />
            <span>Update Lead Status</span>
          </Button>

          <Button
            type="button"
            className="w-full justify-start bg-emerald-600 text-white hover:bg-emerald-700"
            size="sm"
            disabled={lead.status !== "QUALIFIED"}
            onClick={onRequestSubmitApplication}
            title={
              lead.status !== "QUALIFIED"
                ? "Lead must reach QUALIFIED status before submitting an application"
                : "Submit qualified candidate application"
            }
          >
            <FileCheck2 className="size-4" />
            <span>Submit Application</span>
          </Button>
          {!isClosed && !isSubmitted && lead.status !== "QUALIFIED" && (
            <p className="text-[11px] text-muted-foreground">
              Advance lead to <strong>Qualified</strong> to enable application
              submission.
            </p>
          )}

          <div className="my-2 border-t border-border pt-2.5 space-y-2">
            <Button
              type="button"
              variant="outline"
              className="w-full justify-start text-slate-700"
              size="sm"
              disabled={isClosed || isSubmitted}
              onClick={() => openModal("release")}
            >
              <RotateCcw className="size-4" />
              <span>Release Lead</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              className="w-full justify-start text-rose-700 hover:bg-rose-50 hover:text-rose-800"
              size="sm"
              disabled={isClosed}
              onClick={() => openModal("not_interested")}
            >
              <Ban className="size-4" />
              <span>Mark Not Interested</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              className="w-full justify-start text-rose-700 hover:bg-rose-50 hover:text-rose-800"
              size="sm"
              disabled={isClosed}
              onClick={() => openModal("unreachable")}
            >
              <PhoneOff className="size-4" />
              <span>Mark Unreachable / Close</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Log Outreach Modal */}
      <Dialog open={modal === "outreach"} onOpenChange={(o) => !o && closeModal()}>
        <DialogHeader
          title="Log Meaningful Outreach"
          description={`Record outreach sent to ${lead.candidateName}.`}
          onClose={closeModal}
        />
        <DialogBody className="space-y-4">
          {modalError && (
            <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {modalError}
            </p>
          )}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Outreach Channel
            </label>
            <select
              value={channel}
              onChange={(e) =>
                setChannel(e.target.value as "Email" | "LinkedIn" | "Phone")
              }
              className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm"
            >
              <option value="Email">Email</option>
              <option value="LinkedIn">LinkedIn Message</option>
              <option value="Phone">Phone / Voice Call</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Outreach Summary
            </label>
            <textarea
              rows={3}
              value={outreachSummary}
              onChange={(e) => setOutreachSummary(e.target.value)}
              placeholder="Summarize role pitch, compensation context, or call notes..."
              className="w-full rounded-md border border-input bg-white p-2.5 text-sm focus:border-primary focus:outline-none"
            />
          </div>
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onClick={closeModal}>
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() =>
              handleSubmitResult(
                onLogOutreach({ channel, summary: outreachSummary }),
                () => setOutreachSummary(""),
              )
            }
          >
            Save Outreach
          </Button>
        </DialogFooter>
      </Dialog>

      {/* Record Response Modal */}
      <Dialog open={modal === "response"} onOpenChange={(o) => !o && closeModal()}>
        <DialogHeader
          title="Record Candidate Response"
          description={`Capture ${lead.candidateName}'s feedback or reply.`}
          onClose={closeModal}
        />
        <DialogBody className="space-y-4">
          {modalError && (
            <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {modalError}
            </p>
          )}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Response Outcome
            </label>
            <select
              value={outcome}
              onChange={(e) =>
                setOutcome(
                  e.target.value as "interested" | "neutral" | "needs_follow_up",
                )
              }
              className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm"
            >
              <option value="interested">Interested in exploring</option>
              <option value="needs_follow_up">Needs follow-up / timing check</option>
              <option value="neutral">Neutral / requested more details</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Response Notes
            </label>
            <textarea
              rows={3}
              value={responseSummary}
              onChange={(e) => setResponseSummary(e.target.value)}
              placeholder="Record candidate availability, compensation expectations, or questions..."
              className="w-full rounded-md border border-input bg-white p-2.5 text-sm focus:border-primary focus:outline-none"
            />
          </div>
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onClick={closeModal}>
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() =>
              handleSubmitResult(
                onRecordResponse({ outcome, summary: responseSummary }),
                () => setResponseSummary(""),
              )
            }
          >
            Record Response
          </Button>
        </DialogFooter>
      </Dialog>

      {/* Schedule Follow-up Modal */}
      <Dialog open={modal === "followup"} onOpenChange={(o) => !o && closeModal()}>
        <DialogHeader
          title="Schedule Follow-up"
          description="Set a scheduled touchpoint on your My Day calendar."
          onClose={closeModal}
        />
        <DialogBody className="space-y-4">
          {modalError && (
            <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {modalError}
            </p>
          )}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Date & Time
            </label>
            <input
              type="datetime-local"
              value={followUpDateTime}
              onChange={(e) => setFollowUpDateTime(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Follow-up Agenda
            </label>
            <textarea
              rows={3}
              value={followUpNote}
              onChange={(e) => setFollowUpNote(e.target.value)}
              placeholder="e.g., Confirm interview availability and comp alignment..."
              className="w-full rounded-md border border-input bg-white p-2.5 text-sm focus:border-primary focus:outline-none"
            />
          </div>
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onClick={closeModal}>
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() =>
              handleSubmitResult(
                onScheduleFollowUp({
                  followUpIso: new Date(followUpDateTime).toISOString(),
                  note: followUpNote,
                }),
                () => setFollowUpNote(""),
              )
            }
          >
            Schedule Follow-up
          </Button>
        </DialogFooter>
      </Dialog>

      {/* Update Status Confirmation Modal */}
      <Dialog open={modal === "status"} onOpenChange={(o) => !o && closeModal()}>
        <DialogHeader
          title="Confirm Lead Status Update"
          description="Only valid pipeline transitions following logged meaningful activity are permitted."
          onClose={closeModal}
        />
        <DialogBody className="space-y-4">
          {modalError && (
            <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {modalError}
            </p>
          )}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Next Lead Status (from {LEAD_STATUS_META[lead.status].label})
            </label>
            <select
              value={targetStatus}
              onChange={(e) => setTargetStatus(e.target.value as LeadStatus)}
              className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm"
            >
              {allowedNextStatuses.map((status) => (
                <option key={status} value={status}>
                  {LEAD_STATUS_META[status].label} ({status})
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">
              Transition Notes
            </label>
            <textarea
              rows={3}
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              placeholder="Document qualification criteria or progression rationale..."
              className="w-full rounded-md border border-input bg-white p-2.5 text-sm focus:border-primary focus:outline-none"
            />
          </div>
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onClick={closeModal}>
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() =>
              handleSubmitResult(
                onUpdateStatus({
                  nextStatus: targetStatus,
                  note: statusNote,
                }),
              )
            }
          >
            Confirm Status Update
          </Button>
        </DialogFooter>
      </Dialog>

      {/* Release Lead Confirmation Modal */}
      <Dialog open={modal === "release"} onOpenChange={(o) => !o && closeModal()}>
        <DialogHeader
          title="Confirm Lead Release"
          description={`Release ownership of ${lead.candidateName}?`}
          onClose={closeModal}
        />
        <DialogBody className="space-y-4 text-xs">
          {modalError && (
            <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800">
              {modalError}
            </p>
          )}
          <p className="leading-relaxed text-muted-foreground">
            Releasing ends your active assignment and returns{" "}
            <strong className="text-foreground">{lead.candidateName}</strong> to
            the available candidate pool (if the job remains OPEN), hiding
            private contact details again.
          </p>
          <div className="space-y-1.5">
            <label className="font-medium text-foreground">
              Release Note (optional)
            </label>
            <textarea
              rows={2}
              value={releaseNote}
              onChange={(e) => setReleaseNote(e.target.value)}
              placeholder="Why are you releasing this lead?"
              className="w-full rounded-md border border-input bg-white p-2.5 text-sm focus:border-primary focus:outline-none"
            />
          </div>
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onClick={closeModal}>
            Keep Ownership
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() =>
              handleSubmitResult(onReleaseLead(releaseNote), () =>
                setReleaseNote(""),
              )
            }
          >
            Confirm Release
          </Button>
        </DialogFooter>
      </Dialog>

      {/* Mark Not Interested Confirmation Modal */}
      <Dialog
        open={modal === "not_interested"}
        onOpenChange={(o) => !o && closeModal()}
      >
        <DialogHeader
          title="Mark Candidate Not Interested"
          description={`Close ${lead.candidateName} as Not Interested?`}
          onClose={closeModal}
        />
        <DialogBody className="space-y-4 text-xs">
          {modalError && (
            <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800">
              {modalError}
            </p>
          )}
          <p className="leading-relaxed text-muted-foreground">
            This sets the lead status to{" "}
            <strong className="text-foreground">CLOSED</strong> with reason{" "}
            <strong className="text-foreground">NOT_INTERESTED</strong>.
          </p>
          <div className="space-y-1.5">
            <label className="font-medium text-foreground">Notes</label>
            <textarea
              rows={2}
              value={closeNote}
              onChange={(e) => setCloseNote(e.target.value)}
              placeholder="e.g., Candidate recently accepted another role or prefers remote only..."
              className="w-full rounded-md border border-input bg-white p-2.5 text-sm focus:border-primary focus:outline-none"
            />
          </div>
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onClick={closeModal}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() =>
              handleSubmitResult(
                onUpdateStatus({
                  nextStatus: "CLOSED",
                  closedReason: "NOT_INTERESTED",
                  note: closeNote,
                }),
                () => setCloseNote(""),
              )
            }
          >
            Confirm Close
          </Button>
        </DialogFooter>
      </Dialog>

      {/* Mark Unreachable / Other Closed Reason Modal */}
      <Dialog
        open={modal === "unreachable"}
        onOpenChange={(o) => !o && closeModal()}
      >
        <DialogHeader
          title="Mark Unreachable / Close Lead"
          description={`Select closure reason for ${lead.candidateName}.`}
          onClose={closeModal}
        />
        <DialogBody className="space-y-4 text-xs">
          {modalError && (
            <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800">
              {modalError}
            </p>
          )}
          <div className="space-y-1.5">
            <label className="font-medium text-foreground">Closure Reason</label>
            <select
              value={unreachableReason}
              onChange={(e) =>
                setUnreachableReason(e.target.value as LeadClosedReason)
              }
              className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm"
            >
              {(
                [
                  "UNREACHABLE",
                  "NOT_QUALIFIED",
                  "APPLIED_ELSEWHERE",
                  "DO_NOT_CONTACT",
                  "JOB_CLOSED",
                ] as LeadClosedReason[]
              ).map((reason) => (
                <option key={reason} value={reason}>
                  {CLOSED_REASON_META[reason].label} ({reason})
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="font-medium text-foreground">
              Supporting Details
            </label>
            <textarea
              rows={3}
              value={closeNote}
              onChange={(e) => setCloseNote(e.target.value)}
              placeholder="Document outreach attempts or closure context..."
              className="w-full rounded-md border border-input bg-white p-2.5 text-sm focus:border-primary focus:outline-none"
            />
          </div>
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="outline" size="sm" onClick={closeModal}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() =>
              handleSubmitResult(
                onUpdateStatus({
                  nextStatus: "CLOSED",
                  closedReason: unreachableReason,
                  note: closeNote,
                }),
                () => setCloseNote(""),
              )
            }
          >
            Confirm & Close Lead
          </Button>
        </DialogFooter>
      </Dialog>
    </>
  );
}
