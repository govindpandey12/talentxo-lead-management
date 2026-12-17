import { ArrowRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ApplicationStageBadge } from "@/features/applications/components/ApplicationStageBadge";
import { buildContextualLink } from "@/lib/routeContext";
import { isTerminalApplicationStage } from "@/services/applicationService";
import { formatDateTimeLabel } from "@/services/leadService";
import type { ApplicationRecord } from "@/types";

interface ApplicationsTableProps {
  applications: ApplicationRecord[];
}

export function ApplicationsTable({ applications }: ApplicationsTableProps) {
  const location = useLocation();
  const returnTo = `${location.pathname}${location.search}`;
  return (
    <Card className="overflow-hidden border-border bg-white py-0">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[840px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
              <th className="px-4 py-3">Candidate</th>
              <th className="px-4 py-3">Job Title & Client</th>
              <th className="px-4 py-3">Submission Date</th>
              <th className="px-4 py-3">Current Stage</th>
              <th className="px-4 py-3">Last Updated</th>
              <th className="px-4 py-3">Application Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {applications.map((app) => {
              const terminal = isTerminalApplicationStage(app.stage);
              const detailLink = buildContextualLink({
                destination: `/partner/applications/${app.id}`,
                returnTo,
                returnLabel: "Back to My Applications",
                allowedRole: "partner",
                backKind: "list",
              });

              return (
                <tr key={app.id} className="transition-colors hover:bg-muted/25">
                  <td className="px-4 py-3.5 align-top">
                    <Link
                      to={detailLink.to}
                      state={detailLink.state}
                      className="font-semibold text-foreground hover:text-primary hover:underline"
                    >
                      {app.candidateName}
                    </Link>
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <p className="font-medium text-foreground">{app.jobTitle}</p>
                    <p className="text-xs text-muted-foreground">
                      {app.clientName}
                    </p>
                  </td>

                  <td className="px-4 py-3.5 align-top text-xs text-muted-foreground">
                    {formatDateTimeLabel(app.submittedAt)}
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <ApplicationStageBadge stage={app.stage} />
                  </td>

                  <td className="px-4 py-3.5 align-top text-xs text-muted-foreground">
                    {formatDateTimeLabel(app.updatedAt)}
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    {terminal ? (
                      <Badge
                        variant="outline"
                        className="border-slate-200 bg-slate-100 text-xs text-slate-700"
                      >
                        Terminal ({app.terminalOutcome ?? app.stage})
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="border-blue-200 bg-blue-50 text-xs text-primary"
                      >
                        Active
                      </Badge>
                    )}
                  </td>

                  <td className="px-4 py-3.5 text-right align-top">
                    <Button asChild size="sm" variant="outline">
                      <Link to={detailLink.to} state={detailLink.state}>
                        <span>View Details</span>
                        <ArrowRight className="size-3.5" />
                      </Link>
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
