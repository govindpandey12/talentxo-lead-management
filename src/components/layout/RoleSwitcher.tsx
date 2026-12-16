import { ArrowLeftRight, ShieldCheck, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRoleNavigation } from "@/hooks/useRoleNavigation";
import type { UserRole } from "@/types";

export function RoleSwitcher() {
  const { activeRole, roleConfig, allRoles, switchRole } = useRoleNavigation();

  const ActiveIcon = activeRole === "operations" ? ShieldCheck : UserCheck;

  return (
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
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
