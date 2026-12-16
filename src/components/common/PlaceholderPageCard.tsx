import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface PlaceholderPageCardProps {
  title: string;
  description: string;
  routeLabel: string;
  roleLabel: string;
  icon: LucideIcon;
  children?: ReactNode;
}

export function PlaceholderPageCard({
  title,
  description,
  routeLabel,
  roleLabel,
  icon: Icon,
  children,
}: PlaceholderPageCardProps) {
  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        badge={<Badge variant="outline">{roleLabel}</Badge>}
      />

      <Card className="border-dashed bg-card/80">
        <CardHeader className="flex flex-row items-start gap-4 space-y-0">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
            <Icon className="size-5" />
          </div>
          <div className="space-y-1">
            <CardTitle className="text-base">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>Route:</span>
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-foreground">
              {routeLabel}
            </code>
          </div>
          {children}
        </CardContent>
      </Card>
    </div>
  );
}
