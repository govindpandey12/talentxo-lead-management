import { useEffect, useState } from "react";
import { FileCheck2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import type { ActionFeedback } from "@/store/useWorkspaceStore";
import type { CandidateProfile, Job, Lead } from "@/types";

interface SubmitApplicationDialogProps {
  open: boolean;
  lead: Lead;
  job: Job | undefined;
  candidate?: CandidateProfile;
  onClose: () => void;
  onSubmitApplication: (params: {
    compensationExpectation?: string;
    noticePeriod?: string;
    submissionSummary: string;
    qualificationConfirmed: boolean;
    candidateConsentConfirmed: boolean;
  }) => ActionFeedback;
  onSuccess: (feedback: ActionFeedback) => void;
}

export function SubmitApplicationDialog({
  open,
  lead,
  job,
  candidate,
  onClose,
  onSubmitApplication,
  onSuccess,
}: SubmitApplicationDialogProps) {
  const [qualificationConfirmed, setQualificationConfirmed] = useState(false);
  const [candidateConsentConfirmed, setCandidateConsentConfirmed] =
    useState(false);
  const [compensationExpectation, setCompensationExpectation] = useState(
    candidate?.compensationExpectation ?? "",
  );
  const [noticePeriod, setNoticePeriod] = useState(
    candidate?.noticePeriod ?? "",
  );
  const [submissionSummary, setSubmissionSummary] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setCompensationExpectation(candidate?.compensationExpectation ?? "");
      setNoticePeriod(candidate?.noticePeriod ?? "");
      setSubmissionSummary("");
      setQualificationConfirmed(false);
      setCandidateConsentConfirmed(false);
      setError(null);
    }
  }, [open, candidate, lead?.id]);

  const handleClose = () => {
    setError(null);
    onClose();
  };

  const handleConfirm = (event: React.FormEvent) => {
    event.preventDefault();
    const res = onSubmitApplication({
      compensationExpectation,
      noticePeriod,
      submissionSummary,
      qualificationConfirmed,
      candidateConsentConfirmed,
    });
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setError(null);
    setQualificationConfirmed(false);
    setCandidateConsentConfirmed(false);
    setCompensationExpectation("");
    setNoticePeriod("");
    setSubmissionSummary("");
    onClose();
    onSuccess(res);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !next && handleClose()}
      maxWidthClass="max-w-lg"
    >
      <DialogHeader
        title="Submit Candidate Application"
        description="Convert this qualified lead into a formal client application."
        onClose={handleClose}
      />

      <form onSubmit={handleConfirm}>
        <DialogBody className="space-y-4 text-xs">
          {error && (
            <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800">
              {error}
            </p>
          )}

          <div className="rounded-lg border border-border bg-muted/25 p-3.5 space-y-2">
            <div>
              <p className="text-muted-foreground">Candidate</p>
              <p className="text-sm font-semibold text-foreground">
                {lead.candidateName}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Target Job</p>
              <p className="text-sm font-semibold text-foreground">
                {lead.jobTitle} · {lead.clientName}
                {job ? ` (${job.status})` : ""}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="font-medium text-foreground">
                Compensation Expectations
              </label>
              <input
                type="text"
                value={compensationExpectation}
                onChange={(e) => setCompensationExpectation(e.target.value)}
                placeholder={
                  job?.compensationRange
                    ? `e.g., ${job.compensationRange}`
                    : "e.g., ₹65L – ₹75L"
                }
                className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-medium text-foreground">Notice Period</label>
              <input
                type="text"
                value={noticePeriod}
                onChange={(e) => setNoticePeriod(e.target.value)}
                placeholder="e.g., 30 days / Immediate"
                className="h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="font-medium text-foreground">
              Submission Summary <span className="text-rose-600">*</span>
            </label>
            <textarea
              rows={3}
              value={submissionSummary}
              onChange={(e) => setSubmissionSummary(e.target.value)}
              placeholder="Summarize relevant experience, key mandate alignment, and interview readiness..."
              className="w-full rounded-md border border-input bg-white p-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
            />
          </div>

          <div className="space-y-2.5 rounded-lg border border-border p-3">
            <label className="flex cursor-pointer items-start gap-2.5">
              <input
                type="checkbox"
                checked={qualificationConfirmed}
                onChange={(e) => setQualificationConfirmed(e.target.checked)}
                className="mt-0.5 size-4 rounded border-input accent-primary"
              />
              <span className="leading-snug text-foreground">
                I confirm this candidate meets the core requirements and has been
                verified as <strong>QUALIFIED</strong> for {lead.jobTitle}.
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-2.5">
              <input
                type="checkbox"
                checked={candidateConsentConfirmed}
                onChange={(e) => setCandidateConsentConfirmed(e.target.checked)}
                className="mt-0.5 size-4 rounded border-input accent-primary"
              />
              <span className="leading-snug text-foreground">
                Candidate explicitly consented to being submitted to{" "}
                <strong>{lead.clientName}</strong> for this role.
              </span>
            </label>
          </div>
        </DialogBody>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClose}
          >
            Cancel
          </Button>
          <Button type="submit" size="sm">
            <FileCheck2 className="size-4" />
            <span>Confirm & Submit Application</span>
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
