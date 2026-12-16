import { cn } from "@/lib/utils";

interface BrandLogoProps {
  collapsed?: boolean;
  className?: string;
}

export function BrandLogo({ collapsed = false, className }: BrandLogoProps) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <img
        src="/brand/talentxo-mark.svg"
        alt="TalentXO logo"
        className="size-8 shrink-0 rounded-lg"
      />
      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span className="text-sm font-semibold tracking-tight text-foreground">
            TalentXO
          </span>
          <span className="text-[11px] font-medium text-muted-foreground">
            Lead Manager
          </span>
        </div>
      )}
    </div>
  );
}
