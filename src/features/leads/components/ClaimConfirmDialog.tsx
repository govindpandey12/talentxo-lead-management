import { Calendar, Clock, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import type { Lead } from "@/types";

interface ClaimConfirmDialogProps {
  open: boolean;
  lead: Lead | null;
  onCancel: () => void;
  onConfirm: (lead: Lead) => void;
}

export function ClaimConfirmDialog({
  open,
  lead,
  onCancel,
  onConfirm,
}: ClaimConfirmDialogProps) {
  if (!lead) return null;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onCancel()} maxWidthClass="max-w-md">
      <DialogHeader
        title="Confirm Lead Claim"
        description="Review ownership terms before claiming this candidate opportunity."
        onClose={onCancel}
      />

      <DialogBody className="space-y-4 text-sm">
        <div className="rounded-lg border border-border bg-muted/25 p-3.5 space-y-2">
          <div>
            <p className="text-xs text-muted-foreground">Candidate</p>
            <p className="font-semibold text-foreground">{lead.candidateName}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Target Job</p>
            <p className="font-semibold text-foreground">
              {lead.jobTitle} · {lead.clientName}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="rounded-lg border border-border p-3 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-foreground">
              <Calendar className="size-3.5 text-primary" />
              <span>Assignment Duration</span>
            </div>
            <p className="mt-1 text-muted-foreground">7 calendar days</p>
          </div>

          <div className="rounded-lg border border-border p-3 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-foreground">
              <Clock className="size-3.5 text-primary" />
              <span>First Activity SLA</span>
            </div>
            <p className="mt-1 text-muted-foreground">24 hours from claim</p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-lg border border-blue-100 bg-blue-50/60 p-3 text-xs text-slate-700">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
          <p className="leading-relaxed">
            Claiming gives you exclusive active ownership of this candidate–job
            lead for 7 calendar days. Log your first meaningful outreach or
            candidate interaction within 24 hours; missing the 24-hour window
            raises an overdue warning flag without automatically revoking
            ownership.
          </p>
        </div>
      </DialogBody>

      <DialogFooter>
        <Button type="button" variant="outline" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="button" size="sm" onClick={() => onConfirm(lead)}>
          Confirm & Claim Lead
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
