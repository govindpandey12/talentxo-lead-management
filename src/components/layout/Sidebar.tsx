import { useState } from "react";
import {
  LogOut,
  Mail,
  PanelLeftClose,
  PanelLeftOpen,
  Settings2,
  X,
} from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { BrandLogo } from "@/components/common/BrandLogo";
import { ResetDemoDataAction } from "@/components/common/ResetDemoDataAction";
import { RoleBadge } from "@/components/common/RoleBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { useRoleNavigation } from "@/hooks/useRoleNavigation";
import { cn } from "@/lib/utils";
import { getNavItemsForRole, getRoleConfig } from "@/services/roleService";
import { useAppStore } from "@/store/useAppStore";
import { useAuthStore } from "@/store/useAuthStore";
import type { UserRole } from "@/types";

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  roleOverride?: UserRole;
  collapsedOverride?: boolean;
}

export function Sidebar({
  mobileOpen,
  onCloseMobile,
  roleOverride,
  collapsedOverride,
}: SidebarProps) {
  const navigate = useNavigate();
  const nav = useRoleNavigation();
  const activeRole = roleOverride ?? nav.activeRole;
  const roleConfig = getRoleConfig(activeRole);
  const navItems = getNavItemsForRole(activeRole);
  const sidebarCollapsed =
    collapsedOverride ?? useAppStore((state) => state.sidebarCollapsed);
  const toggleSidebarCollapsed = useAppStore(
    (state) => state.toggleSidebarCollapsed,
  );
  const logout = useAuthStore((state) => state.logout);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);

  const handleLogout = () => {
    setProfileDialogOpen(false);
    onCloseMobile();
    logout();
    navigate("/login", { replace: true });
  };

  const renderNavLinks = (collapsed: boolean) => (
    <nav
      className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
      aria-label="Main navigation"
    >
      {!collapsed && (
        <p className="px-2.5 pb-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          {roleConfig.label}
        </p>
      )}
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.id}
            to={item.to}
            end={item.to === "/ops"}
            onClick={onCloseMobile}
            title={collapsed ? item.label : undefined}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                collapsed && "justify-center px-2",
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground hover:bg-muted/70 hover:text-foreground",
              )
            }
          >
            <Icon className="size-4 shrink-0" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        );
      })}
    </nav>
  );

  const renderUserFooter = (collapsed: boolean) => (
    <div className="shrink-0 border-t border-sidebar-border bg-sidebar p-3">
      {collapsed ? (
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => setProfileDialogOpen(true)}
            title={`${roleConfig.demoUser.name} · ${roleConfig.label} — Profile & settings`}
            aria-label={`Open profile for ${roleConfig.demoUser.name} (${roleConfig.label})`}
            className="flex size-9 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground shadow-xs transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
          >
            {roleConfig.demoUser.initials}
          </button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleLogout}
            title="Log out"
            aria-label="Log out"
            className="size-8 text-muted-foreground hover:text-foreground"
          >
            <LogOut className="size-4" />
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-lg border border-border/70 bg-muted/40 p-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
            {roleConfig.demoUser.initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-foreground">
              {roleConfig.demoUser.name}
            </p>
            <div className="mt-0.5 flex items-center gap-1.5">
              <Badge
                variant="outline"
                className="h-4 border-primary/25 bg-blue-50/70 px-1.5 text-[10px] font-medium text-primary"
              >
                {roleConfig.label}
              </Badge>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setProfileDialogOpen(true)}
              title="Profile & workspace settings"
              aria-label="Open profile and workspace settings"
              className="size-7 text-muted-foreground hover:text-foreground"
            >
              <Settings2 className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              title="Log out"
              aria-label="Log out"
              className="size-7 text-muted-foreground hover:text-rose-700"
            >
              <LogOut className="size-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop sidebar — sticky viewport height so bottom profile stays pinned */}
      <aside
        className={cn(
          "hidden shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 lg:sticky lg:top-0 lg:flex lg:h-screen",
          sidebarCollapsed ? "w-[68px]" : "w-64",
        )}
      >
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-sidebar-border px-4",
            sidebarCollapsed ? "justify-center px-2" : "justify-between",
          )}
        >
          <BrandLogo collapsed={sidebarCollapsed} />
          {!sidebarCollapsed && (
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleSidebarCollapsed}
              aria-label="Collapse sidebar"
              className="size-8 text-muted-foreground"
            >
              <PanelLeftClose className="size-4" />
            </Button>
          )}
        </div>

        {sidebarCollapsed && (
          <div className="flex shrink-0 justify-center border-b border-sidebar-border py-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleSidebarCollapsed}
              aria-label="Expand sidebar"
              className="size-8 text-muted-foreground"
            >
              <PanelLeftOpen className="size-4" />
            </Button>
          </div>
        )}

        {renderNavLinks(sidebarCollapsed)}
        {renderUserFooter(sidebarCollapsed)}
      </aside>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-foreground/30 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-sidebar-border bg-sidebar shadow-xl">
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border px-4">
              <BrandLogo />
              <Button
                variant="ghost"
                size="icon"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
              >
                <X className="size-4" />
              </Button>
            </div>
            <div className="shrink-0 px-4 pt-3">
              <RoleBadge role={activeRole} />
            </div>
            <Separator className="mt-3 shrink-0" />
            {renderNavLinks(false)}
            {renderUserFooter(false)}
          </aside>
        </div>
      )}

      {/* Demo Profile, Reset Demo Data & Logout Modal */}
      <Dialog
        open={profileDialogOpen}
        onOpenChange={setProfileDialogOpen}
        maxWidthClass="max-w-md"
      >
        <DialogHeader
          title="Profile & Session Preferences"
          description="Signed-in demo account and workspace maintenance."
          onClose={() => setProfileDialogOpen(false)}
        />
        <DialogBody className="space-y-4 text-xs">
          <div className="flex items-center gap-3.5 rounded-lg border border-border bg-muted/25 p-3.5">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
              {roleConfig.demoUser.initials}
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-foreground">
                  {roleConfig.demoUser.name}
                </p>
                <RoleBadge role={activeRole} />
              </div>
              <p className="text-muted-foreground">{roleConfig.demoUser.title}</p>
              <p className="flex items-center gap-1.5 break-all text-muted-foreground">
                <Mail className="size-3.5 shrink-0 text-primary" />
                <span>{roleConfig.demoUser.email}</span>
              </p>
            </div>
          </div>

          <div className="space-y-2.5 rounded-lg border border-border p-3">
            <p className="font-semibold text-foreground">Layout Preferences</p>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">
                Desktop Sidebar Layout
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={toggleSidebarCollapsed}
              >
                {sidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
              </Button>
            </div>
          </div>

          <div className="space-y-2.5 rounded-lg border border-border p-3">
            <p className="font-semibold text-foreground">Demo Workspace Data</p>
            <p className="text-muted-foreground">
              Restore seeded leads, jobs, and applications without signing out.
            </p>
            <div>
              <ResetDemoDataAction />
            </div>
          </div>

          <Separator />

          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-foreground">Session</p>
              <p className="text-muted-foreground">
                Logging out clears only the session and keeps workspace edits.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="shrink-0 gap-1.5 text-rose-700 hover:bg-rose-50 hover:text-rose-800"
            >
              <LogOut className="size-3.5" />
              <span>Log Out</span>
            </Button>
          </div>
        </DialogBody>
        <DialogFooter>
          <Button
            type="button"
            size="sm"
            onClick={() => setProfileDialogOpen(false)}
          >
            Close
          </Button>
        </DialogFooter>
      </Dialog>
    </>
  );
}
