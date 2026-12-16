import { Menu } from "lucide-react";
import { RoleBadge } from "@/components/common/RoleBadge";
import { RoleSwitcher } from "@/components/layout/RoleSwitcher";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useRoleNavigation } from "@/hooks/useRoleNavigation";

interface TopNavProps {
  onOpenMobileMenu: () => void;
}

export function TopNav({ onOpenMobileMenu }: TopNavProps) {
  const { activeRole, pageMeta } = useRoleNavigation();

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border bg-card/95 px-4 backdrop-blur-xs sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu className="size-5" />
        </Button>

        <div className="flex min-w-0 items-center gap-2.5">
          <span className="hidden text-xs font-medium text-muted-foreground sm:inline">
            {pageMeta.section}
          </span>
          <Separator
            orientation="vertical"
            className="hidden h-4 sm:block"
          />
          <span className="truncate text-sm font-semibold text-foreground">
            {pageMeta.title}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <RoleBadge role={activeRole} className="hidden md:inline-flex" />
        <RoleSwitcher />
      </div>
    </header>
  );
}
