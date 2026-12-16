import { cn } from "@/lib/utils";

interface BrandLogoProps {
  collapsed?: boolean;
  showSubtitle?: boolean;
  className?: string;
}

export function BrandLogo({
  collapsed = false,
  showSubtitle = false,
  className,
}: BrandLogoProps) {
  if (collapsed) {
    return (
      <div
        className={cn(
          "h-7 w-9 shrink-0 overflow-hidden rounded-md",
          className,
        )}
        title="TalentXO Lead Manager"
      >
        <img
          src="/brand/talentxo-logo.png"
          alt="TalentXO"
          className="h-7 w-[97px] max-w-none object-cover object-right"
        />
      </div>
    );
  }

  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <img
        src="/brand/talentxo-logo.png"
        alt="TalentXO"
        className="h-7 w-auto shrink-0 object-contain"
      />
      {showSubtitle && (
        <span className="border-l border-border pl-2 text-[11px] font-medium text-muted-foreground">
          Lead Manager
        </span>
      )}
    </div>
  );
}
