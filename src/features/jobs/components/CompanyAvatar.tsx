import { cn } from "@/lib/utils";
import { getCompanyInitials } from "@/services/jobService";

interface CompanyAvatarProps {
  companyName: string;
  brandAccent?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "size-8 text-xs",
  md: "size-10 text-xs",
  lg: "size-12 text-sm",
};

export function CompanyAvatar({
  companyName,
  brandAccent = "bg-slate-100 text-slate-700 border-slate-200",
  size = "md",
  className,
}: CompanyAvatarProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg border font-semibold tracking-tight",
        SIZE_CLASSES[size],
        brandAccent,
        className,
      )}
    >
      {getCompanyInitials(companyName)}
    </div>
  );
}
