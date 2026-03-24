"use client";

import { useState, useEffect, useMemo } from "react";
import {
  BarChart3,
  Clock,
  CheckCircle2,
  Ticket,
  Search,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Inbox,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface TicketData {
  id: number;
  subject: string;
  description: string;
  status: "open" | "pending" | "resolved" | "closed";
  priority: "p1" | "p2" | "p3" | "p4";
  category: string;
  source: string;
  created_at: string;
  updated_at: string;
  requester_name: string;
  requester_email: string;
  tags: string[];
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

// ---------------------------------------------------------------------------
// Time ranges
// ---------------------------------------------------------------------------
const TIME_RANGES = ["Today", "7d", "30d", "90d", "YTD"] as const;
type TimeRange = (typeof TIME_RANGES)[number];

// ---------------------------------------------------------------------------
// Chart colors
// ---------------------------------------------------------------------------
const COLORS = {
  fixly: "#C05800",
  fixlyLight: "#D4A05A",
  fixlyMid: "#9A4600",
  warm: "#C05800",
  amber: "#F59E0B",
  red: "#EF4444",
  slate: "#64748B",
};

const STATUS_COLORS: Record<string, string> = {
  open: COLORS.fixly,
  pending: COLORS.amber,
  resolved: COLORS.warm,
  closed: COLORS.slate,
};

const PRIORITY_COLORS: Record<string, string> = {
  p1: COLORS.red,
  p2: COLORS.amber,
  p3: COLORS.fixlyMid,
  p4: COLORS.slate,
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function filterByTimeRange(tickets: TicketData[], range: TimeRange): TicketData[] {
  const now = new Date();
  let cutoff: Date;

  switch (range) {
    case "Today":
      cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      break;
    case "7d":
      cutoff = new Date(now.getTime() - 7 * 86_400_000);
      break;
    case "30d":
      cutoff = new Date(now.getTime() - 30 * 86_400_000);
      break;
    case "90d":
      cutoff = new Date(now.getTime() - 90 * 86_400_000);
      break;
    case "YTD":
      cutoff = new Date(now.getFullYear(), 0, 1);
      break;
    default:
      cutoff = new Date(0);
  }

  return tickets.filter((t) => new Date(t.created_at) >= cutoff);
}

function computeMTTR(tickets: TicketData[]): string {
  const resolved = tickets.filter(
    (t) => t.status === "resolved" || t.status === "closed"
  );
  if (resolved.length === 0) return "---";

  const totalMs = resolved.reduce((sum, t) => {
    return sum + (new Date(t.updated_at).getTime() - new Date(t.created_at).getTime());
  }, 0);
  const avgMs = totalMs / resolved.length;
  const avgHours = avgMs / 3_600_000;

  if (avgHours < 1) return `${Math.round(avgHours * 60)}m`;
  if (avgHours < 24) return `${avgHours.toFixed(1)}h`;
  return `${(avgHours / 24).toFixed(1)}d`;
}

function computeResolutionRate(tickets: TicketData[]): string {
  if (tickets.length === 0) return "---";
  const resolved = tickets.filter(
    (t) => t.status === "resolved" || t.status === "closed"
  ).length;
  return `${Math.round((resolved / tickets.length) * 100)}%`;
}

function buildVolumeOverTime(tickets: TicketData[]) {
  const map: Record<string, number> = {};
  tickets.forEach((t) => {
    const day = new Date(t.created_at).toISOString().slice(0, 10);
    map[day] = (map[day] || 0) + 1;
  });
  return Object.entries(map)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({
      date: new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      tickets: count,
    }));
}

function buildStatusDistribution(tickets: TicketData[]) {
  const map: Record<string, number> = { open: 0, pending: 0, resolved: 0, closed: 0 };
  tickets.forEach((t) => {
    map[t.status] = (map[t.status] || 0) + 1;
  });
  return Object.entries(map)
    .filter(([, v]) => v > 0)
    .map(([name, value]) => ({ name, value }));
}

function buildPriorityDistribution(tickets: TicketData[]) {
  const map: Record<string, number> = { p1: 0, p2: 0, p3: 0, p4: 0 };
  tickets.forEach((t) => {
    map[t.priority] = (map[t.priority] || 0) + 1;
  });
  return Object.entries(map).map(([name, value]) => ({ name: name.toUpperCase(), key: name, value }));
}

function buildCategoryBreakdown(tickets: TicketData[]) {
  const map: Record<string, number> = {};
  tickets.forEach((t) => {
    const cat = t.category || "Uncategorized";
    map[cat] = (map[cat] || 0) + 1;
  });
  return Object.entries(map)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .map(([name, value]) => ({ name, value }));
}

// ---------------------------------------------------------------------------
// Custom Tooltip
// ---------------------------------------------------------------------------
function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-lg">
      <p className="text-sm font-medium text-slate-700">{label}</p>
      {payload.map((entry: any, i: number) => (
        <p key={i} className="text-sm" style={{ color: entry.color || entry.fill }}>
          {entry.name}: {entry.value}
        </p>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export default function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState<TimeRange>("30d");
  const [aiQuery, setAiQuery] = useState("");
  const [allTickets, setAllTickets] = useState<TicketData[]>([]);
  const [loading, setLoading] = useState(true);
  const [noConfig, setNoConfig] = useState(false);

  // Fetch tickets from ALL connected integrations on mount
  useEffect(() => {
    const fetches: Promise<TicketData[]>[] = [];

    for (const source of SYNC_SOURCES) {
      const stored = localStorage.getItem(source.storageKey);
      if (!stored) continue;

      try {
        const config = JSON.parse(stored);
        const url = source.buildUrl(config);
        fetches.push(
          fetch(url)
            .then((res) => res.json())
            .then((data) => (data.tickets as TicketData[]) || [])
            .catch(() => [] as TicketData[])
        );
      } catch {
        // skip invalid config
      }
    }

    if (fetches.length === 0) {
      setNoConfig(true);
      setLoading(false);
      return;
    }

    Promise.all(fetches)
      .then((results) => {
        const merged = results.flat();
        merged.sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        setAllTickets(merged);
      })
      .catch((err) => {
        console.error("Failed to fetch tickets:", err);
      })
      .finally(() => setLoading(false));
  }, []);

  // Filter tickets by selected time range
  const tickets = useMemo(
    () => filterByTimeRange(allTickets, timeRange),
    [allTickets, timeRange]
  );

  // Computed analytics
  const mttr = useMemo(() => computeMTTR(tickets), [tickets]);
  const resolutionRate = useMemo(() => computeResolutionRate(tickets), [tickets]);
  const openCount = useMemo(() => tickets.filter((t) => t.status === "open").length, [tickets]);
  const volumeData = useMemo(() => buildVolumeOverTime(tickets), [tickets]);
  const statusData = useMemo(() => buildStatusDistribution(tickets), [tickets]);
  const priorityData = useMemo(() => buildPriorityDistribution(tickets), [tickets]);
  const categoryData = useMemo(() => buildCategoryBreakdown(tickets), [tickets]);

  const kpis = [
    {
      title: "MTTR",
      value: mttr,
      icon: Clock,
      iconBg: "bg-amber-100",
      iconColor: "text-amber-600",
      description: "Mean time to resolve",
    },
    {
      title: "Resolution Rate",
      value: resolutionRate,
      icon: CheckCircle2,
      iconBg: "bg-orange-100",
      iconColor: "text-orange-600",
      description: "Resolved + closed / total",
    },
    {
      title: "Ticket Volume",
      value: tickets.length.toString(),
      icon: Ticket,
      iconBg: "bg-fixly-100",
      iconColor: "text-fixly-600",
      description: "Total this period",
    },
    {
      title: "Open Tickets",
      value: openCount.toString(),
      icon: AlertCircle,
      iconBg: "bg-fixly-100",
      iconColor: "text-fixly-600",
      description: "Currently open",
    },
  ];

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-fixly-100">
            <BarChart3 className="h-5 w-5 text-fixly-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#38240D]">
              Predictive Analytics
            </h1>
            <p className="text-sm text-slate-500">
              Insights into your support operations
            </p>
          </div>
        </div>
      </div>

      {/* AI Query + Time Range */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Ask AI */}
        <div className="relative flex-1 max-w-xl">
          <Sparkles className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fixly-500" />
          <Input
            placeholder="Ask AI about your data..."
            className="pl-10 pr-10"
            value={aiQuery}
            onChange={(e) => setAiQuery(e.target.value)}
          />
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </div>

        {/* Time Range Selector */}
        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
          {TIME_RANGES.map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                timeRange === range
                  ? "bg-fixly-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 py-20">
          <Loader2 className="h-8 w-8 animate-spin text-fixly-500" />
          <p className="mt-4 text-sm text-slate-500">Loading analytics data...</p>
        </div>
      )}

      {/* No Integration State */}
      {!loading && noConfig && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 py-20">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
            <Inbox className="h-7 w-7 text-slate-400" />
          </div>
          <h3 className="mt-4 text-lg font-semibold text-[#38240D]">
            No integration connected
          </h3>
          <p className="mt-1 max-w-sm text-center text-sm text-slate-500">
            Connect an integration (Freshdesk, Zendesk, Jira, or ServiceNow) to see analytics,
            trends, and insights here.
          </p>
        </div>
      )}

      {/* Data Loaded */}
      {!loading && !noConfig && (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {kpis.map((kpi) => {
              const Icon = kpi.icon;
              return (
                <Card key={kpi.title}>
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-slate-500">
                          {kpi.title}
                        </p>
                        <p className="text-2xl font-bold text-[#38240D]">
                          {kpi.value}
                        </p>
                        <span className="text-xs text-slate-400">
                          {kpi.description}
                        </span>
                      </div>
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-lg ${kpi.iconBg}`}
                      >
                        <Icon className={`h-5 w-5 ${kpi.iconColor}`} />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Charts */}
          {tickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 py-20">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
                <Inbox className="h-7 w-7 text-slate-400" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-[#38240D]">
                No tickets in this period
              </h3>
              <p className="mt-1 max-w-sm text-center text-sm text-slate-500">
                Try selecting a wider time range to see analytics data.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Ticket Volume Over Time */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <TrendingUp className="h-4 w-4 text-fixly-500" />
                    Ticket Volume Over Time
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={volumeData}>
                        <defs>
                          <linearGradient id="colorTickets" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={COLORS.fixly} stopOpacity={0.3} />
                            <stop offset="95%" stopColor={COLORS.fixly} stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis
                          dataKey="date"
                          tick={{ fontSize: 12, fill: "#64748B" }}
                          tickLine={false}
                          axisLine={{ stroke: "#E2E8F0" }}
                        />
                        <YAxis
                          tick={{ fontSize: 12, fill: "#64748B" }}
                          tickLine={false}
                          axisLine={false}
                          allowDecimals={false}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Area
                          type="monotone"
                          dataKey="tickets"
                          name="Tickets"
                          stroke={COLORS.fixly}
                          strokeWidth={2}
                          fill="url(#colorTickets)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Status Distribution - Pie */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Status Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={statusData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={3}
                          dataKey="value"
                          nameKey="name"
                          label={((props: Record<string, unknown>) =>
                            `${props.name} ${(((props.percent as number) ?? 0) * 100).toFixed(0)}%`
                          ) as unknown as boolean}
                          labelLine={false}
                        >
                          {statusData.map((entry) => (
                            <Cell
                              key={entry.name}
                              fill={STATUS_COLORS[entry.name] || COLORS.slate}
                            />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                        <Legend
                          iconType="circle"
                          wrapperStyle={{ fontSize: 12 }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Priority Distribution - Vertical Bar */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Priority Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={priorityData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 12, fill: "#64748B" }}
                          tickLine={false}
                          axisLine={{ stroke: "#E2E8F0" }}
                        />
                        <YAxis
                          tick={{ fontSize: 12, fill: "#64748B" }}
                          tickLine={false}
                          axisLine={false}
                          allowDecimals={false}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Bar dataKey="value" name="Tickets" radius={[6, 6, 0, 0]}>
                          {priorityData.map((entry) => (
                            <Cell
                              key={entry.key}
                              fill={PRIORITY_COLORS[entry.key] || COLORS.slate}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Category Breakdown - Horizontal Bar */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="text-base">Category Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={categoryData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                        <XAxis
                          type="number"
                          tick={{ fontSize: 12, fill: "#64748B" }}
                          tickLine={false}
                          axisLine={false}
                          allowDecimals={false}
                        />
                        <YAxis
                          type="category"
                          dataKey="name"
                          tick={{ fontSize: 12, fill: "#64748B" }}
                          tickLine={false}
                          axisLine={false}
                          width={120}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Bar
                          dataKey="value"
                          name="Tickets"
                          fill={COLORS.fixlyMid}
                          radius={[0, 6, 6, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  );
}
