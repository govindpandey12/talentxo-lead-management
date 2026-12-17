import { useEffect, useMemo } from "react";
import { ExternalLink, UserCheck } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { buildContextualLink } from "@/lib/routeContext";
import { formatRelativeTime } from "@/services/leadService";
import { buildPartnerWorkloadSummaries } from "@/services/opsService";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";

export function OpsPartnersPage() {
  const location = useLocation();
  const partners = useWorkspaceStore((state) => state.partners);
  const jobs = useWorkspaceStore((state) => state.jobs);
  const candidates = useWorkspaceStore((state) => state.candidates);
  const leads = useWorkspaceStore((state) => state.leads);
  const assignments = useWorkspaceStore((state) => state.assignments);
  const applications = useWorkspaceStore((state) => state.applications);
  const activities = useWorkspaceStore((state) => state.activities);
  const followUps = useWorkspaceStore((state) => state.followUps);
  const ensureFreshDemoSeed = useWorkspaceStore(
    (state) => state.ensureFreshDemoSeed,
  );

  useEffect(() => {
    ensureFreshDemoSeed();
  }, [ensureFreshDemoSeed]);

  const now = useMemo(() => new Date(), []);

  const summaries = useMemo(
    () =>
      buildPartnerWorkloadSummaries(
        {
          partners,
          jobs,
          candidates,
          leads,
          assignments,
          applications,
          activities,
          followUps,
        },
        now,
      ),
    [
      partners,
      jobs,
      candidates,
      leads,
      assignments,
      applications,
      activities,
      followUps,
      now,
    ],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Partner Management"
        description="Inspect Talent Partner ownership workload, 24-hour outreach SLA adherence, and submitted candidate pipelines."
        badge={
          <Badge variant="outline" className="bg-white font-medium">
            <UserCheck className="mr-1.5 size-3.5 text-primary" />
            {partners.length} Talent Partners
          </Badge>
        }
      />

      <Card className="border-border bg-white py-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                <th className="px-4 py-3">Partner</th>
                <th className="px-3 py-3">Region & Role</th>
                <th className="px-3 py-3 text-right">Active Assignments</th>
                <th className="px-3 py-3 text-right">24h SLA Breaches</th>
                <th className="px-3 py-3 text-right">Apps Submitted</th>
                <th className="px-3 py-3 text-right">Active Apps</th>
                <th className="px-3 py-3 text-right">Interviews</th>
                <th className="px-3 py-3 text-right">Offers</th>
                <th className="px-3 py-3 text-right">Hires</th>
                <th className="px-3 py-3">Last Activity</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {summaries.map((row) => (
                <tr
                  key={row.partner.id}
                  className="transition-colors hover:bg-muted/20"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                        {row.partner.initials}
                      </div>
                      <div>
                        <div className="font-semibold text-foreground">
                          {row.partner.name}
                          {row.partner.isCurrentDemoPartner && (
                            <Badge variant="secondary" className="ml-2 text-[10px]">
                              Demo Partner
                            </Badge>
                          )}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {row.partner.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-muted-foreground">
                    <div>{row.partner.roleTitle}</div>
                    <div className="text-[11px]">{row.partner.region}</div>
                  </td>
                  <td className="px-3 py-3 text-right font-semibold text-foreground">
                    {row.activeAssignments}
                  </td>
                  <td className="px-3 py-3 text-right">
                    {row.overdueSlaCount > 0 ? (
                      <Badge
                        variant="outline"
                        className="border-rose-200 bg-rose-50 text-rose-700"
                      >
                        {row.overdueSlaCount}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground">0</span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-right font-medium text-foreground">
                    {row.applicationsSubmitted}
                  </td>
                  <td className="px-3 py-3 text-right font-medium text-foreground">
                    {row.activeApplications}
                  </td>
                  <td className="px-3 py-3 text-right text-foreground">
                    {row.interviews}
                  </td>
                  <td className="px-3 py-3 text-right text-foreground">
                    {row.offers}
                  </td>
                  <td className="px-3 py-3 text-right font-semibold text-emerald-700">
                    {row.hires}
                  </td>
                  <td className="px-3 py-3 text-muted-foreground">
                    {row.lastActivityAt
                      ? formatRelativeTime(row.lastActivityAt, now)
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {(() => {
                      const partnerLink = buildContextualLink({
                        destination: `/ops/partners/${row.partner.id}`,
                        returnTo: `${location.pathname}${location.search}`,
                        returnLabel: "Back to Partner Management",
                        allowedRole: "operations",
                        backKind: "list",
                      });
                      return (
                        <Button asChild size="sm" variant="outline">
                          <Link to={partnerLink.to} state={partnerLink.state}>
                            <span>Details</span>
                            <ExternalLink className="size-3.5" />
                          </Link>
                        </Button>
                      );
                    })()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
