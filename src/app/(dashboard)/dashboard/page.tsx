"use client";

import { useState, useEffect, useMemo } from "react";
import {
  TicketCheck,
  CircleAlert,
  Hourglass,
  CircleCheckBig,
  Bot,
  Users,
  Trophy,
  TrendingUp,
  UserCheck,
  Zap,
  Target,
  BarChart3,
  Loader2,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { StatCard } from "@/components/dashboard/stat-card";
import { ActivityStream } from "@/components/dashboard/activity-stream";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

function getGreetingDate() {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date());
}

interface RawTicket {
  id: string;
  subject: string;
  status: string;
  priority: string;
  category: string;
  source: string;
  created_at: string;
  updated_at?: string;
  assigned_agent_name: string | null;
  assigned_agent_email: string | null;
  assigned_agent_id: string | null;
  requester_name?: string;
  requester_email?: string;
  description?: string;
}

interface SyncSource {
  storageKey: string;
  buildUrl: (cfg: Record<string, string>) => string;
}

const SYNC_SOURCES: SyncSource[] = [
  {
    storageKey: "fixly_freshdesk_config",
    buildUrl: (cfg) =>
      `/api/v1/freshdesk/sync?domain=${encodeURIComponent(cfg.domain)}&api_key=${encodeURIComponent(cfg.api_key)}`,
  },
  {
    storageKey: "fixly_zendesk_config",
    buildUrl: (cfg) =>
      `/api/v1/zendesk/sync?subdomain=${encodeURIComponent(cfg.subdomain)}&email=${encodeURIComponent(cfg.email)}&api_token=${encodeURIComponent(cfg.api_token)}`,
  },
  {
    storageKey: "fixly_jira_config",
    buildUrl: (cfg) =>
      `/api/v1/jira/sync?domain=${encodeURIComponent(cfg.domain)}&email=${encodeURIComponent(cfg.email)}&api_token=${encodeURIComponent(cfg.api_token)}`,
  },
  {
    storageKey: "fixly_servicenow_config",
    buildUrl: (cfg) =>
      `/api/v1/servicenow/sync?instance=${encodeURIComponent(cfg.instance)}&username=${encodeURIComponent(cfg.username)}&password=${encodeURIComponent(cfg.password)}`,
  },
];

interface AgentPerformance {
  name: string;
  email: string | null;
  total: number;
  resolved: number;
  open: number;
  pending: number;
  resolutionRate: number;
  p1Count: number;
  p2Count: number;
}

export default function DashboardPage() {
  const { profile } = useAuth();
  const [allTickets, setAllTickets] = useState<RawTicket[]>([]);
  const [loading, setLoading] = useState(true);

  const displayName = profile?.full_name ?? "User";
  const isAdmin = profile?.role === "owner" || profile?.role === "admin" || profile?.role === "manager";

  // Fetch full ticket data from all connected integrations
  useEffect(() => {
    const fetches: Promise<RawTicket[]>[] = [];

    for (const source of SYNC_SOURCES) {
      const stored = localStorage.getItem(source.storageKey);
      if (!stored) continue;

      try {
        const config = JSON.parse(stored);
        const url = source.buildUrl(config);

        fetches.push(
          fetch(url)
            .then((res) => res.json())
            .then((data) => (data.tickets as RawTicket[]) || [])
            .catch(() => [] as RawTicket[])
        );
      } catch {
        // skip
      }
    }

    if (fetches.length === 0) {
      setLoading(false);
      return;
    }

    Promise.all(fetches)
      .then((results) => setAllTickets(results.flat()))
      .finally(() => setLoading(false));
  }, []);

  // ─── Computed KPIs ───
  const kpis = useMemo(() => {
    const total = allTickets.length;
    if (total === 0) return null;

    const open = allTickets.filter((t) => t.status === "open").length;
    const pending = allTickets.filter((t) => t.status === "pending").length;
    const resolved = allTickets.filter((t) => t.status === "resolved" || t.status === "closed").length;
    const assigned = allTickets.filter((t) => t.assigned_agent_name).length;
    const unassigned = total - assigned;

    // Priority breakdown
    const p1 = allTickets.filter((t) => t.priority === "p1").length;
    const p2 = allTickets.filter((t) => t.priority === "p2").length;
    const p3 = allTickets.filter((t) => t.priority === "p3").length;
    const p4 = allTickets.filter((t) => t.priority === "p4").length;

    // Resolution rate
    const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

    // Assignment rate
    const assignmentRate = total > 0 ? Math.round((assigned / total) * 100) : 0;

    // Category breakdown
    const categoryMap: Record<string, number> = {};
    for (const t of allTickets) {
      const cat = t.category || "General";
      categoryMap[cat] = (categoryMap[cat] || 0) + 1;
    }
    const topCategories = Object.entries(categoryMap)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5);

    // Source breakdown
    const sourceMap: Record<string, number> = {};
    for (const t of allTickets) {
      sourceMap[t.source] = (sourceMap[t.source] || 0) + 1;
    }

    // Agent performance
    const agentMap: Record<string, AgentPerformance> = {};
    for (const t of allTickets) {
      const agentName = t.assigned_agent_name;
      if (!agentName) continue;

      if (!agentMap[agentName]) {
        agentMap[agentName] = {
          name: agentName,
          email: t.assigned_agent_email,
          total: 0,
          resolved: 0,
          open: 0,
          pending: 0,
          resolutionRate: 0,
          p1Count: 0,
          p2Count: 0,
        };
      }
      agentMap[agentName].total++;
      if (t.status === "resolved" || t.status === "closed") agentMap[agentName].resolved++;
      if (t.status === "open") agentMap[agentName].open++;
      if (t.status === "pending") agentMap[agentName].pending++;
      if (t.priority === "p1") agentMap[agentName].p1Count++;
      if (t.priority === "p2") agentMap[agentName].p2Count++;
    }

    const agents = Object.values(agentMap)
      .map((a) => ({
        ...a,
        resolutionRate: a.total > 0 ? Math.round((a.resolved / a.total) * 100) : 0,
      }))
      .sort((a, b) => b.resolved - a.resolved);

    // Workload distribution (how evenly tickets are spread)
    const avgPerAgent = agents.length > 0 ? total / agents.length : 0;
    const maxWorkload = agents.length > 0 ? Math.max(...agents.map((a) => a.total)) : 0;

    return {
      total,
      open,
      pending,
      resolved,
      assigned,
      unassigned,
      p1,
      p2,
      p3,
      p4,
      resolutionRate,
      assignmentRate,
      topCategories,
      sourceMap,
      agents,
      avgPerAgent: Math.round(avgPerAgent),
      maxWorkload,
      totalAgents: agents.length,
    };
  }, [allTickets]);

  // ─── Top-level stat cards ───
  const stats = [
    {
      title: "Total Tickets",
      value: kpis ? kpis.total.toLocaleString() : "0",
      change: 0,
      changeLabel: "all sources",
      icon: TicketCheck,
      iconColor: "bg-fixly-100 text-fixly-600",
    },
    {
      title: "Open",
      value: kpis ? kpis.open.toLocaleString() : "0",
      change: 0,
      changeLabel: "need attention",
      icon: CircleAlert,
      iconColor: "bg-orange-100 text-orange-600",
    },
    {
      title: "Pending",
      value: kpis ? kpis.pending.toLocaleString() : "0",
      change: 0,
      changeLabel: "awaiting action",
      icon: Hourglass,
      iconColor: "bg-amber-100 text-amber-600",
    },
    {
      title: "Resolved",
      value: kpis ? kpis.resolved.toLocaleString() : "0",
      change: kpis?.resolutionRate ?? 0,
      changeLabel: "resolution rate",
      icon: CircleCheckBig,
      iconColor: "bg-fixly-100 text-fixly-600",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#38240D]">
          Welcome back, {displayName}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{getGreetingDate()}</p>
      </div>

      {/* KPI stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard
            key={stat.title}
            title={stat.title}
            value={stat.value}
            change={stat.change}
            changeLabel={stat.changeLabel}
            icon={stat.icon}
            iconColor={stat.iconColor}
          />
        ))}
      </div>

      {/* ─── Admin-only: Operational KPIs ─── */}
      {isAdmin && kpis && kpis.total > 0 && (
        <>
          {/* Row 2: Quick insight cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Unassigned</p>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
                  <UserCheck className="h-5 w-5 text-red-600" />
                </div>
              </div>
              <p className="mt-2 text-3xl font-bold tracking-tight text-[#38240D]">{kpis.unassigned}</p>
              <p className="mt-1 text-xs text-slate-400">{kpis.assignmentRate}% assignment rate</p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Active Agents</p>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100">
                  <Users className="h-5 w-5 text-blue-600" />
                </div>
              </div>
              <p className="mt-2 text-3xl font-bold tracking-tight text-[#38240D]">{kpis.totalAgents}</p>
              <p className="mt-1 text-xs text-slate-400">~{kpis.avgPerAgent} tickets per agent</p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Critical (P1)</p>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
                  <Zap className="h-5 w-5 text-red-600" />
                </div>
              </div>
              <p className="mt-2 text-3xl font-bold tracking-tight text-[#38240D]">{kpis.p1}</p>
              <p className="mt-1 text-xs text-slate-400">{kpis.p2} high priority (P2)</p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">AI Processed</p>
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-100">
                  <Bot className="h-5 w-5 text-purple-600" />
                </div>
              </div>
              <p className="mt-2 text-3xl font-bold tracking-tight text-[#38240D]">{kpis.total}</p>
              <p className="mt-1 text-xs text-slate-400">classification + routing ready</p>
            </Card>
          </div>

          {/* Row 3: Agent Performance + Priority Distribution */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            {/* Agent Leaderboard */}
            <Card className="xl:col-span-2">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-fixly-500" />
                  <CardTitle>Agent Performance</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                {kpis.agents.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-400">No agent data available</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-slate-100 text-left text-xs font-medium uppercase tracking-wider text-slate-400">
                          <th className="pb-3 pr-4">#</th>
                          <th className="pb-3 pr-4">Agent</th>
                          <th className="pb-3 pr-4 text-center">Assigned</th>
                          <th className="pb-3 pr-4 text-center">Resolved</th>
                          <th className="pb-3 pr-4 text-center">Open</th>
                          <th className="pb-3 pr-4 text-center">P1/P2</th>
                          <th className="pb-3 text-center">Resolution Rate</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {kpis.agents.map((agent, idx) => (
                          <tr key={agent.name} className="hover:bg-slate-50">
                            <td className="py-3 pr-4">
                              {idx === 0 ? (
                                <span className="text-lg">&#129351;</span>
                              ) : idx === 1 ? (
                                <span className="text-lg">&#129352;</span>
                              ) : idx === 2 ? (
                                <span className="text-lg">&#129353;</span>
                              ) : (
                                <span className="text-slate-400">{idx + 1}</span>
                              )}
                            </td>
                            <td className="py-3 pr-4">
                              <div className="flex items-center gap-2.5">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-fixly-100 text-xs font-bold text-fixly-700">
                                  {agent.name
                                    .split(" ")
                                    .map((n) => n[0])
                                    .join("")
                                    .slice(0, 2)
                                    .toUpperCase()}
                                </div>
                                <div>
                                  <p className="font-medium text-[#38240D]">{agent.name}</p>
                                  {agent.email && (
                                    <p className="text-xs text-slate-400">{agent.email}</p>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-3 pr-4 text-center font-semibold text-[#38240D]">{agent.total}</td>
                            <td className="py-3 pr-4 text-center font-semibold text-green-600">{agent.resolved}</td>
                            <td className="py-3 pr-4 text-center font-semibold text-orange-600">{agent.open}</td>
                            <td className="py-3 pr-4 text-center">
                              <span className="font-semibold text-red-600">{agent.p1Count + agent.p2Count}</span>
                            </td>
                            <td className="py-3 text-center">
                              <div className="flex items-center justify-center gap-2">
                                <div className="h-2 w-16 overflow-hidden rounded-full bg-slate-100">
                                  <div
                                    className={cn(
                                      "h-full rounded-full transition-all",
                                      agent.resolutionRate >= 70
                                        ? "bg-green-500"
                                        : agent.resolutionRate >= 40
                                          ? "bg-amber-500"
                                          : "bg-red-500"
                                    )}
                                    style={{ width: `${agent.resolutionRate}%` }}
                                  />
                                </div>
                                <span
                                  className={cn(
                                    "text-xs font-bold",
                                    agent.resolutionRate >= 70
                                      ? "text-green-600"
                                      : agent.resolutionRate >= 40
                                        ? "text-amber-600"
                                        : "text-red-600"
                                  )}
                                >
                                  {agent.resolutionRate}%
                                </span>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Priority + Status Breakdown */}
            <div className="space-y-6">
              {/* Priority Distribution */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <Target className="h-5 w-5 text-fixly-500" />
                    <CardTitle className="text-base">Priority Distribution</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {[
                      { label: "P1 - Critical", count: kpis.p1, color: "bg-red-500", textColor: "text-red-700" },
                      { label: "P2 - High", count: kpis.p2, color: "bg-amber-500", textColor: "text-amber-700" },
                      { label: "P3 - Medium", count: kpis.p3, color: "bg-teal-500", textColor: "text-teal-700" },
                      { label: "P4 - Low", count: kpis.p4, color: "bg-slate-400", textColor: "text-slate-700" },
                    ].map((p) => (
                      <div key={p.label}>
                        <div className="mb-1 flex items-center justify-between text-sm">
                          <span className="text-slate-600">{p.label}</span>
                          <span className={cn("font-bold", p.textColor)}>{p.count}</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={cn("h-full rounded-full transition-all", p.color)}
                            style={{ width: kpis.total > 0 ? `${(p.count / kpis.total) * 100}%` : "0%" }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Top Categories */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-fixly-500" />
                    <CardTitle className="text-base">Top Categories</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2.5">
                    {kpis.topCategories.map(([cat, count]) => (
                      <div key={cat} className="flex items-center justify-between">
                        <span className="text-sm text-slate-600">{cat}</span>
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-fixly-500"
                              style={{ width: `${(count / kpis.total) * 100}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold text-[#38240D] w-8 text-right">{count}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Row 4: Workload & Assignment Insights */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            {/* Agent Workload Distribution */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-fixly-500" />
                  <CardTitle>Workload Distribution</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                {kpis.agents.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-400">No agent data</p>
                ) : (
                  <div className="space-y-3">
                    {kpis.agents.map((agent) => (
                      <div key={agent.name} className="flex items-center gap-3">
                        <div className="w-28 truncate text-sm font-medium text-[#38240D]">{agent.name.split(" ")[0]}</div>
                        <div className="flex-1">
                          <div className="flex h-6 w-full overflow-hidden rounded-md bg-slate-100">
                            {agent.resolved > 0 && (
                              <div
                                className="bg-green-500 transition-all"
                                style={{ width: `${(agent.resolved / kpis.maxWorkload) * 100}%` }}
                                title={`Resolved: ${agent.resolved}`}
                              />
                            )}
                            {agent.open > 0 && (
                              <div
                                className="bg-orange-400 transition-all"
                                style={{ width: `${(agent.open / kpis.maxWorkload) * 100}%` }}
                                title={`Open: ${agent.open}`}
                              />
                            )}
                            {agent.pending > 0 && (
                              <div
                                className="bg-amber-300 transition-all"
                                style={{ width: `${(agent.pending / kpis.maxWorkload) * 100}%` }}
                                title={`Pending: ${agent.pending}`}
                              />
                            )}
                          </div>
                        </div>
                        <span className="w-8 text-right text-xs font-bold text-[#38240D]">{agent.total}</span>
                      </div>
                    ))}
                    <div className="mt-3 flex items-center gap-4 text-xs text-slate-400">
                      <span className="flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded-sm bg-green-500" /> Resolved</span>
                      <span className="flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded-sm bg-orange-400" /> Open</span>
                      <span className="flex items-center gap-1"><span className="inline-block h-2.5 w-2.5 rounded-sm bg-amber-300" /> Pending</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Quick Operational Insights */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-fixly-500" />
                  <CardTitle>Operational Insights</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Best performer */}
                  {kpis.agents.length > 0 && (
                    <div className="rounded-lg bg-green-50 p-4">
                      <div className="flex items-center gap-2 text-sm font-semibold text-green-800">
                        <Trophy className="h-4 w-4" />
                        Top Performer
                      </div>
                      <p className="mt-1 text-lg font-bold text-green-900">{kpis.agents[0].name}</p>
                      <p className="text-sm text-green-700">
                        {kpis.agents[0].resolved} tickets resolved &middot; {kpis.agents[0].resolutionRate}% rate
                      </p>
                    </div>
                  )}

                  {/* Bottleneck warning */}
                  {kpis.unassigned > 0 && (
                    <div className="rounded-lg bg-red-50 p-4">
                      <div className="flex items-center gap-2 text-sm font-semibold text-red-800">
                        <CircleAlert className="h-4 w-4" />
                        Unassigned Tickets
                      </div>
                      <p className="mt-1 text-lg font-bold text-red-900">{kpis.unassigned} tickets</p>
                      <p className="text-sm text-red-700">
                        {Math.round((kpis.unassigned / kpis.total) * 100)}% of tickets have no agent assigned
                      </p>
                    </div>
                  )}

                  {/* P1 alert */}
                  {kpis.p1 > 0 && (
                    <div className="rounded-lg bg-amber-50 p-4">
                      <div className="flex items-center gap-2 text-sm font-semibold text-amber-800">
                        <Zap className="h-4 w-4" />
                        Critical Tickets Active
                      </div>
                      <p className="mt-1 text-lg font-bold text-amber-900">{kpis.p1} P1 tickets</p>
                      <p className="text-sm text-amber-700">
                        Require immediate attention
                      </p>
                    </div>
                  )}

                  {/* AI automation highlight */}
                  <div className="rounded-lg bg-purple-50 p-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-purple-800">
                      <Bot className="h-4 w-4" />
                      AI Automation
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-2xl font-bold text-purple-900">{kpis.total}</p>
                        <p className="text-xs text-purple-600">Tickets Classified</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-purple-900">{kpis.assigned}</p>
                        <p className="text-xs text-purple-600">Auto-Routed</p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}

      {/* Activity Stream */}
      <ActivityStream />

      {/* Loading overlay for initial fetch */}
      {loading && (
        <div className="flex flex-col items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-fixly-500" />
          <p className="mt-3 text-sm text-slate-500">Loading dashboard data...</p>
        </div>
      )}
    </div>
  );
}
