import { PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { NavLink } from "react-router-dom";
import { BrandLogo } from "@/components/common/BrandLogo";
import { RoleBadge } from "@/components/common/RoleBadge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useRoleNavigation } from "@/hooks/useRoleNavigation";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const { activeRole, roleConfig, navItems } = useRoleNavigation();
  const sidebarCollapsed = useAppStore((state) => state.sidebarCollapsed);
  const toggleSidebarCollapsed = useAppStore(
    (state) => state.toggleSidebarCollapsed,
  );

  const renderNavLinks = (collapsed: boolean) => (
    <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Main navigation">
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
    <div className="border-t border-sidebar-border p-3">
      <div
        className={cn(
          "flex items-center gap-3 rounded-lg bg-muted/50 p-2",
          collapsed && "justify-center p-1.5",
        )}
      >
        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
          {roleConfig.demoUser.initials}
        </div>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-foreground">
              {roleConfig.demoUser.name}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              {roleConfig.demoUser.title}
            </p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 lg:flex",
          sidebarCollapsed ? "w-[68px]" : "w-64",
        )}
      >
        <div
          className={cn(
            "flex h-16 items-center border-b border-sidebar-border px-4",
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
          <div className="flex justify-center border-b border-sidebar-border py-2">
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
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-sidebar-border bg-sidebar shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-4">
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
            <div className="px-4 pt-3">
              <RoleBadge role={activeRole} />
            </div>
            <Separator className="mt-3" />
            {renderNavLinks(false)}
            {renderUserFooter(false)}
          </aside>
        </div>
      )}
    </>
  );
}
