import { ShieldCheck, UserCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getRoleConfig } from "@/services/roleService";
import type { UserRole } from "@/types";

interface RoleBadgeProps {
  role: UserRole;
  className?: string;
}

export function RoleBadge({ role, className }: RoleBadgeProps) {
  const config = getRoleConfig(role);
  const Icon = role === "operations" ? ShieldCheck : UserCheck;

  return (
    <Badge
      variant={role === "operations" ? "secondary" : "outline"}
      className={className}
    >
      <Icon className="size-3" />
      <span>{config.label}</span>
    </Badge>
  );
}
