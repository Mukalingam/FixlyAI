"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { useAuth } from "@/hooks/use-auth";
import { ShieldX } from "lucide-react";

// Map route prefixes to permission keys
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

function getRequiredPermission(pathname: string): string | null {
  for (const [route, key] of Object.entries(ROUTE_PERMISSION_MAP)) {
    if (pathname === route || pathname.startsWith(route + "/")) {
      return key;
    }
  }
  return null; // Dashboard and unmapped routes need no permission
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, profile, loading, signOut } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const pathname = usePathname();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-fixly-200 border-t-fixly-600" />
          <p className="text-sm text-slate-500">Loading Fixly AI...</p>
        </div>
      </div>
    );
  }

  // Check page-level permission
  const permissions = profile?.permissions ?? null;
  const role = profile?.role ?? "user";
  const hasFullAccess = !permissions || role === "owner" || role === "admin";
  const requiredPermission = getRequiredPermission(pathname);
  const isBlocked = requiredPermission && !hasFullAccess && permissions?.[requiredPermission] !== true;

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar
        user={
          profile
            ? {
                full_name: profile.full_name,
                email: user?.email ?? profile.email ?? "",
                avatar_url: profile.avatar_url,
                role: profile.role,
              }
            : user
              ? {
                  full_name: user.email?.split("@")[0] ?? "User",
                  email: user.email ?? "",
                  avatar_url: null,
                  role: "user",
                }
              : undefined
        }
        permissions={permissions}
        onSignOut={signOut}
        collapsed={sidebarCollapsed}
        onCollapsedChange={setSidebarCollapsed}
      />
      <div
        className="flex flex-1 flex-col transition-all duration-250"
        style={{ marginLeft: sidebarCollapsed ? 72 : 260 }}
      >
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          {isBlocked ? (
            <div className="flex flex-col items-center justify-center h-full gap-4 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
                <ShieldX className="h-8 w-8 text-red-500" />
              </div>
              <h2 className="text-xl font-semibold text-slate-800">Access Restricted</h2>
              <p className="text-sm text-slate-500 max-w-md">
                You don&apos;t have permission to access this page. Contact your administrator to request access.
              </p>
              <Link
                href="/dashboard"
                className="mt-2 rounded-lg bg-fixly-600 px-4 py-2 text-sm font-medium text-white hover:bg-fixly-700 transition-colors"
              >
                Go to Dashboard
              </Link>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
