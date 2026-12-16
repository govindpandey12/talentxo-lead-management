import { Settings2 } from "lucide-react";
import { PlaceholderPageCard } from "@/components/common/PlaceholderPageCard";

export function OperationsPage() {
  return (
    <PlaceholderPageCard
      title="Operations Hub"
      description="Central workspace for Operations teams to coordinate lead intake, routing assignments, and platform governance."
      routeLabel="/ops"
      roleLabel="Operations"
      icon={Settings2}
    />
  );
}
