import { useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";

interface ResetDemoDataActionProps {
  onAfterReset?: () => void;
}

export function ResetDemoDataAction({
  onAfterReset,
}: ResetDemoDataActionProps) {
  const resetDemoData = useWorkspaceStore((state) => state.resetDemoData);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resetToast, setResetToast] = useState<string | null>(null);

  const handleConfirmReset = () => {
    const res = resetDemoData();
    setConfirmOpen(false);
    setResetToast(res.message);
    onAfterReset?.();
  };

  const toastNode = resetToast ? (
    <div
      role="status"
      className="fixed right-4 bottom-4 z-50 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900 shadow-md"
    >
      <CheckCircle2 className="size-4 shrink-0 text-emerald-700" />
      <span>{resetToast}</span>
      <button
        type="button"
        onClick={() => setResetToast(null)}
        className="ml-1 underline"
      >
        Dismiss
      </button>
    </div>
  ) : null;

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setConfirmOpen(true)}
        className="gap-1.5"
      >
        <RotateCcw className="size-3.5" />
        <span>Reset Demo Data</span>
      </Button>

      <Dialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        maxWidthClass="max-w-md"
      >
        <DialogHeader
          title="Reset Demo Data?"
          description="Restore the TalentXO workspace to its original demonstration dataset."
          onClose={() => setConfirmOpen(false)}
        />
        <DialogBody className="space-y-3 text-xs leading-relaxed text-muted-foreground">
          <p>
            All demo changes made in this browser — including claimed leads,
            outreach notes, reassignments, submitted applications, stage
            progressions, and job status edits — will be discarded.
          </p>
          <p>
            Candidates, jobs, leads, assignments, applications, activities, and
            follow-ups will return to their seeded baseline. Your current
            authenticated session will stay signed in.
          </p>
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setConfirmOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleConfirmReset}
          >
            Confirm Reset
          </Button>
        </DialogFooter>
      </Dialog>

      {toastNode &&
        (typeof document !== "undefined"
          ? createPortal(toastNode, document.body)
          : toastNode)}
    </>
  );
}
