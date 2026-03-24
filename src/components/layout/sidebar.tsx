"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutGrid,
  ScanLine,
  MessagesSquare,
  TrendingUp,
  LibraryBig,
  Unplug,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  LogOut,
  Workflow,
  Lightbulb,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";

interface SidebarProps {
  user?: {
    full_name: string;
    email: string;
    avatar_url?: string | null;
    role: string;
  };
  permissions?: Record<string, boolean> | null;
  onSignOut?: () => void;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
}

// Map route paths to permission keys
const ROUTE_PERMISSION_MAP: Record<string, string> = {
  "/tickets": "tickets",
  "/chatbot": "chatbot",
  "/analytics": "analytics",
  "/agents": "agents",
  "/ai-insights": "insights",
  "/knowledge-base": "knowledge_base",
  "/integrations": "integrations",
  "/settings": "settings",
};

const navItems = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutGrid,
  },
  {
    label: "Ticket Classifier",
    href: "/tickets",
    icon: ScanLine,
  },
  {
    label: "Chatbot",
    href: "/chatbot",
    icon: MessagesSquare,
  },
  {
    label: "Agents",
    href: "/agents",
    icon: Workflow,
  },
  {
    label: "Insights",
    href: "/ai-insights",
    icon: Lightbulb,
  },
  {
    label: "Analytics",
    href: "/analytics",
    icon: TrendingUp,
  },
  {
    label: "Knowledge Base",
    href: "/knowledge-base",
    icon: LibraryBig,
  },
  {
    label: "Integrations",
    href: "/integrations",
    icon: Unplug,
  },
];

const bottomItems = [
  {
    label: "Settings",
    href: "/settings",
    icon: SlidersHorizontal,
  },
];

export function Sidebar({ user, permissions, onSignOut, collapsed: controlledCollapsed, onCollapsedChange }: SidebarProps) {
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const collapsed = controlledCollapsed ?? internalCollapsed;
  const setCollapsed = (v: boolean) => {
    setInternalCollapsed(v);
    onCollapsedChange?.(v);
  };
  const pathname = usePathname();

  // Owners/admins have full access (permissions is null).
  // Other roles: if permissions object exists, only show allowed features.
  const hasFullAccess = !permissions || user?.role === "owner" || user?.role === "admin";

  const canAccess = (href: string) => {
    if (hasFullAccess) return true;
    const key = ROUTE_PERMISSION_MAP[href];
    if (!key) return true; // Dashboard and unmapped routes are always visible
    return permissions?.[key] === true;
  };

  const filteredNavItems = navItems.filter((item) => canAccess(item.href));
  const filteredBottomItems = bottomItems.filter((item) => canAccess(item.href));

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 flex h-screen flex-col bg-[#38240D] text-white transition-all duration-250 ease-in-out",
        collapsed ? "w-[72px]" : "w-[260px]"
      )}
    >
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 border-b border-white/10 px-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-fixly-600">
          <Sparkles className="h-5 w-5 text-white" />
        </div>
        {!collapsed && (
          <div className="flex flex-col">
            <span className="text-base font-bold tracking-tight">Fixly AI</span>
            <span className="text-[10px] text-slate-400">Smart IT, Fixed Fast.</span>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {filteredNavItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-white/10 text-white border-l-4 border-fixly-400 ml-0 pl-2"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              )}
              title={collapsed ? item.label : undefined}
            >
              <item.icon className={cn("h-5 w-5 shrink-0", isActive ? "text-fixly-400" : "text-slate-400 group-hover:text-white")} />
              {!collapsed && (
                <>
                  <span className="flex-1">{item.label}</span>
                </>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom section */}
      <div className="border-t border-white/10 px-3 py-3 space-y-1">
        {filteredBottomItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-white/10 text-white"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              )}
            >
              <item.icon className="h-5 w-5 shrink-0 text-slate-400" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}

        {/* User area */}
        {user && (
          <div className="space-y-1">
            {/* Profile link */}
            <Link
              href="/profile"
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-slate-300 hover:bg-white/5 hover:text-white transition-colors"
              title={collapsed ? user.full_name : undefined}
            >
              <Avatar
                fallback={user.full_name}
                src={user.avatar_url}
                size="sm"
              />
              {!collapsed && (
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">
                    {user.full_name}
                  </p>
                  <p className="text-xs text-slate-400 truncate capitalize">
                    {user.role}
                  </p>
                </div>
              )}
            </Link>

            {/* Logout button */}
            {onSignOut && (
              <button
                onClick={onSignOut}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-red-500/10 hover:text-red-400 transition-colors",
                  collapsed && "justify-center"
                )}
                title={collapsed ? "Sign out" : undefined}
              >
                <LogOut className="h-5 w-5 shrink-0" />
                {!collapsed && <span>Sign out</span>}
              </button>
            )}
          </div>
        )}

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex w-full items-center justify-center rounded-lg py-2 text-slate-400 hover:bg-white/5 hover:text-white transition-colors"
        >
          {collapsed ? (
            <ChevronRight className="h-5 w-5" />
          ) : (
            <ChevronLeft className="h-5 w-5" />
          )}
        </button>
      </div>
    </aside>
  );
}
