import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { OperationsRouteGuard } from "@/features/operations/components/OperationsRouteGuard";
import { PartnerRouteGuard } from "@/features/partner/components/PartnerRouteGuard";
import { LoginPage } from "@/pages/LoginPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { OperationsPage } from "@/pages/operations/OperationsPage";
import { OpsApplicationDetailPage } from "@/pages/operations/OpsApplicationDetailPage";
import { OpsApplicationsPage } from "@/pages/operations/OpsApplicationsPage";
import { OpsAssignmentsPage } from "@/pages/operations/OpsAssignmentsPage";
import { OpsAuditPage } from "@/pages/operations/OpsAuditPage";
import { OpsJobDetailPage } from "@/pages/operations/OpsJobDetailPage";
import { OpsJobsPage } from "@/pages/operations/OpsJobsPage";
import { OpsLeadDetailPage } from "@/pages/operations/OpsLeadDetailPage";
import { OpsLeadsPage } from "@/pages/operations/OpsLeadsPage";
import { OpsPartnerDetailPage } from "@/pages/operations/OpsPartnerDetailPage";
import { OpsPartnersPage } from "@/pages/operations/OpsPartnersPage";
import { PartnerApplicationDetailPage } from "@/pages/partner/PartnerApplicationDetailPage";
import { PartnerApplicationsPage } from "@/pages/partner/PartnerApplicationsPage";
import { PartnerDayPage } from "@/pages/partner/PartnerDayPage";
import { PartnerJobDetailPage } from "@/pages/partner/PartnerJobDetailPage";
import { PartnerJobsPage } from "@/pages/partner/PartnerJobsPage";
import { PartnerLeadDetailPage } from "@/pages/partner/PartnerLeadDetailPage";
import { PartnerLeadsPage } from "@/pages/partner/PartnerLeadsPage";
import { getDefaultRouteForRole } from "@/services/roleService";
import { useAuthStore } from "@/store/useAuthStore";

function RoleIndexRedirect() {
  const session = useAuthStore((state) => state.session);
  if (!session) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getDefaultRouteForRole(session.role)} replace />;
}

function RequireAuthenticatedLayout() {
  const session = useAuthStore((state) => state.session);
  if (!session) {
    return <Navigate to="/login" replace />;
  }
  return <AppShell />;
}

function UnknownRouteWrapper() {
  const session = useAuthStore((state) => state.session);
  if (!session) {
    return <NotFoundPage />;
  }
  return <AppShell />;
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route index element={<RoleIndexRedirect />} />

        <Route element={<RequireAuthenticatedLayout />}>
          <Route element={<PartnerRouteGuard />}>
            <Route path="/partner/day" element={<PartnerDayPage />} />
            <Route path="/partner/jobs" element={<PartnerJobsPage />} />
            <Route
              path="/partner/jobs/:jobId"
              element={<PartnerJobDetailPage />}
            />
            <Route path="/partner/leads" element={<PartnerLeadsPage />} />
            <Route
              path="/partner/leads/:leadId"
              element={<PartnerLeadDetailPage />}
            />
            <Route
              path="/partner/applications"
              element={<PartnerApplicationsPage />}
            />
            <Route
              path="/partner/applications/:applicationId"
              element={<PartnerApplicationDetailPage />}
            />
          </Route>

          <Route element={<OperationsRouteGuard />}>
            <Route path="/ops" element={<OperationsPage />} />
            <Route path="/ops/leads" element={<OpsLeadsPage />} />
            <Route path="/ops/leads/:leadId" element={<OpsLeadDetailPage />} />
            <Route path="/ops/assignments" element={<OpsAssignmentsPage />} />
            <Route path="/ops/partners" element={<OpsPartnersPage />} />
            <Route
              path="/ops/partners/:partnerId"
              element={<OpsPartnerDetailPage />}
            />
            <Route path="/ops/applications" element={<OpsApplicationsPage />} />
            <Route
              path="/ops/applications/:applicationId"
              element={<OpsApplicationDetailPage />}
            />
            <Route path="/ops/jobs" element={<OpsJobsPage />} />
            <Route path="/ops/jobs/:jobId" element={<OpsJobDetailPage />} />
            <Route path="/ops/audit" element={<OpsAuditPage />} />
          </Route>
        </Route>

        <Route element={<UnknownRouteWrapper />}>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
