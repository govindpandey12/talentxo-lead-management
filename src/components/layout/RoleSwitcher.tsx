import { useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeftRight,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRoleNavigation } from "@/hooks/useRoleNavigation";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { UserRole } from "@/types";

export function RoleSwitcher() {
  const { activeRole, roleConfig, allRoles, switchRole } = useRoleNavigation();
  const resetDemoData = useWorkspaceStore((state) => state.resetDemoData);

  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [resetToast, setResetToast] = useState<string | null>(null);

  const ActiveIcon = activeRole === "operations" ? ShieldCheck : UserCheck;

  const handleConfirmReset = () => {
    const result = resetDemoData();
    setResetDialogOpen(false);
    setResetToast(result.message);
  };

  return (
    <>
      <div className="flex items-center gap-2">
        {resetToast && (
          <div
            role="status"
            className="hidden items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 xl:inline-flex"
          >
            <CheckCircle2 className="size-3.5 shrink-0" />
            <span>{resetToast}</span>
            <button
              type="button"
              onClick={() => setResetToast(null)}
              className="ml-1 text-emerald-700 underline hover:text-emerald-900"
            >
              Dismiss
            </button>
          </div>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-2 px-3 text-left"
              aria-label="Switch demo role"
            >
              <ActiveIcon className="size-4 text-primary" />
              <span className="hidden text-xs text-muted-foreground sm:inline">
                Demo Role:
              </span>
              <span className="font-medium text-foreground">
                {roleConfig.label}
              </span>
              <ArrowLeftRight className="size-3.5 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72">
            <DropdownMenuLabel>Switch Demo Role</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuRadioGroup
              value={activeRole}
              onValueChange={(value) => switchRole(value as UserRole)}
            >
              {allRoles.map((role) => (
                <DropdownMenuRadioItem
                  key={role.id}
                  value={role.id}
                  className="items-start py-2.5"
                >
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">
                        {role.label}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        ({role.demoUser.name})
                      </span>
                    </div>
                    <span className="text-xs leading-snug text-muted-foreground">
                      {role.description}
                    </span>
                  </div>
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => setResetDialogOpen(true)}
              className="gap-2 py-2 text-xs font-medium text-foreground"
            >
              <RotateCcw className="size-3.5 text-primary" />
              <span>Reset Demo Data</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Dialog
        open={resetDialogOpen}
        onOpenChange={setResetDialogOpen}
        maxWidthClass="max-w-md"
      >
        <DialogHeader
          title="Reset Demo Data"
          description="Restore the TalentXO Lead Manager prototype to its original seeded state."
          onClose={() => setResetDialogOpen(false)}
        />
        <DialogBody className="space-y-3 text-xs leading-relaxed text-muted-foreground">
          <p>
            All changes made during your evaluation session—including claimed
            leads, logged outreach, scheduled follow-ups, submitted
            applications, and added notes—will be discarded.
          </p>
          <p className="font-medium text-foreground">
            Your unrelated browser settings and active demo role preference will
            not be affected.
          </p>
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setResetDialogOpen(false)}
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

      {/* Mobile / narrow-viewport reset toast (portaled to escape TopNav backdrop-blur containing block) */}
      {resetToast &&
        (() => {
          const mobileToast = (
            <div
              role="status"
              className="fixed right-4 bottom-4 z-40 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900 shadow-md xl:hidden"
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
          );
          return typeof document !== "undefined"
            ? createPortal(mobileToast, document.body)
            : mobileToast;
        })()}
    </>
  );
}
