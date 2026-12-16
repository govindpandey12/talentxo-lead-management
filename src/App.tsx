import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { OperationsPage } from "@/pages/operations/OperationsPage";
import { PartnerApplicationDetailPage } from "@/pages/partner/PartnerApplicationDetailPage";
import { PartnerApplicationsPage } from "@/pages/partner/PartnerApplicationsPage";
import { PartnerDayPage } from "@/pages/partner/PartnerDayPage";
import { PartnerJobDetailPage } from "@/pages/partner/PartnerJobDetailPage";
import { PartnerJobsPage } from "@/pages/partner/PartnerJobsPage";
import { PartnerLeadDetailPage } from "@/pages/partner/PartnerLeadDetailPage";
import { PartnerLeadsPage } from "@/pages/partner/PartnerLeadsPage";
import { getDefaultRouteForRole } from "@/services/roleService";
import { useAppStore } from "@/store/useAppStore";

function RoleIndexRedirect() {
  const activeRole = useAppStore((state) => state.activeRole);
  return <Navigate to={getDefaultRouteForRole(activeRole)} replace />;
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<RoleIndexRedirect />} />
          <Route path="/partner/day" element={<PartnerDayPage />} />
          <Route path="/partner/jobs" element={<PartnerJobsPage />} />
          <Route path="/partner/jobs/:jobId" element={<PartnerJobDetailPage />} />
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
          <Route path="/ops" element={<OperationsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
