"use client";

import { useState, useEffect } from "react";
import {
  Brain,
  Search,
  AlertTriangle,
  TrendingUp,
  Lightbulb,
  Activity,
  Loader2,
  Inbox,
  ShieldAlert,
  BarChart3,
  Sparkles,
  RefreshCw,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Ticket {
  id: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  category: string;
  created_at: string;
}

interface RootCause {
  cause: string;
  affected_tickets: string[];
  severity: string;
  category: string;
  evidence: string;
}

interface Pattern {
  pattern: string;
  frequency: number;
  ticket_ids: string[];
}

interface Recommendation {
  action: string;
  priority: string;
  impact: string;
  addresses_causes: string[];
}

interface RCAResult {
  root_causes: RootCause[];
  patterns: Pattern[];
  recommendations: Recommendation[];
  summary: string;
}

interface TrendingIssue {
  topic: string;
  ticket_count: number;
  ticket_ids: string[];
  trend: string;
  description: string;
}

interface Anomaly {
  type: string;
  description: string;
  affected_tickets: string[];
  severity: string;
}

interface Prediction {
  prediction: string;
  confidence: number;
  basis: string;
  recommended_action: string;
}

interface PatternResult {
  trending_issues: TrendingIssue[];
  anomalies: Anomaly[];
  predictions: Prediction[];
  health_score: number;
  health_summary: string;
}

// ---------------------------------------------------------------------------
// Sync sources
// ---------------------------------------------------------------------------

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
// Severity colors
// ---------------------------------------------------------------------------

const severityColor: Record<string, string> = {
  critical: "bg-red-100 text-red-700 border-red-200",
  high: "bg-orange-100 text-orange-700 border-orange-200",
  medium: "bg-amber-100 text-amber-700 border-amber-200",
  low: "bg-orange-100 text-orange-700 border-orange-200",
};

const priorityColor: Record<string, string> = {
  immediate: "bg-red-100 text-red-700 border-red-200",
  "short-term": "bg-amber-100 text-amber-700 border-amber-200",
  "long-term": "bg-blue-100 text-blue-700 border-blue-200",
};

const trendIcon: Record<string, string> = {
  rising: "text-red-500",
  stable: "text-amber-500",
  declining: "text-orange-500",
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function AIInsightsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(true);

  const [activeTab, setActiveTab] = useState<"rca" | "patterns">("rca");

  const [rcaResult, setRcaResult] = useState<RCAResult | null>(null);
  const [rcaLoading, setRcaLoading] = useState(false);

  const [patternResult, setPatternResult] = useState<PatternResult | null>(null);
  const [patternLoading, setPatternLoading] = useState(false);

  // Fetch tickets
  useEffect(() => {
    const fetches: Promise<Ticket[]>[] = [];

    for (const source of SYNC_SOURCES) {
      const stored = localStorage.getItem(source.storageKey);
      if (!stored) continue;
      try {
        const config = JSON.parse(stored);
        const url = source.buildUrl(config);
        fetches.push(
          fetch(url)
            .then((res) => res.json())
            .then((data) =>
              (data.tickets || []).map((t: Record<string, unknown>) => ({
                id: String(t.id),
                subject: (t.subject as string) || "",
                description: (t.description as string) || "",
                status: (t.status as string) || "open",
                priority: (t.priority as string) || "p3",
                category: (t.category as string) || "General",
                created_at: (t.created_at as string) || "",
              }))
            )
            .catch(() => [] as Ticket[])
        );
      } catch {
        // skip
      }
    }

    if (fetches.length === 0) {
      setLoadingTickets(false);
      return;
    }

    Promise.all(fetches)
      .then((results) => setTickets(results.flat()))
      .finally(() => setLoadingTickets(false));
  }, []);

  // Run RCA
  async function runRCA() {
    if (tickets.length === 0) return;
    setRcaLoading(true);
    setRcaResult(null);

    try {
      const res = await fetch("/api/v1/tickets/rca", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tickets }),
      });
      const data = await res.json();
      if (res.ok && data.analysis) {
        setRcaResult(data.analysis);
      }
    } catch {
      // silent
    } finally {
      setRcaLoading(false);
    }
  }

  // Run Pattern Detection
  async function runPatterns() {
    if (tickets.length === 0) return;
    setPatternLoading(true);
    setPatternResult(null);

    try {
      const res = await fetch("/api/v1/tickets/patterns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tickets }),
      });
      const data = await res.json();
      if (res.ok && data.analysis) {
        setPatternResult(data.analysis);
      }
    } catch {
      // silent
    } finally {
      setPatternLoading(false);
    }
  }

  // Health score ring color
  function healthColor(score: number) {
    if (score >= 80) return "text-orange-500";
    if (score >= 60) return "text-amber-500";
    return "text-red-500";
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-fixly-100">
            <Brain className="h-5 w-5 text-fixly-600" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-[#38240D]">
                AI Insights
              </h1>
              <Badge className="bg-fixly-100 text-fixly-700 border-fixly-200">
                Smart
              </Badge>
            </div>
            <p className="text-sm text-slate-500">
              Root cause analysis, pattern detection, and predictive insights
            </p>
          </div>
        </div>
        {tickets.length > 0 && (
          <span className="text-sm text-slate-500">
            Analyzing {tickets.length} tickets
          </span>
        )}
      </div>

      {/* Tab Switcher */}
      <div className="flex gap-1 rounded-lg bg-slate-100 p-1 w-fit">
        <button
          onClick={() => setActiveTab("rca")}
          className={cn(
            "flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors",
            activeTab === "rca"
              ? "bg-white text-[#38240D] shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          )}
        >
          <Search className="h-4 w-4" />
          Root Cause Analysis
        </button>
        <button
          onClick={() => setActiveTab("patterns")}
          className={cn(
            "flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors",
            activeTab === "patterns"
              ? "bg-white text-[#38240D] shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          )}
        >
          <Activity className="h-4 w-4" />
          Pattern Detection
        </button>
      </div>

      {/* No tickets state */}
      {!loadingTickets && tickets.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
              <Inbox className="h-7 w-7 text-slate-400" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-[#38240D]">
              No tickets to analyze
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Connect an integration and sync tickets to run AI analysis.
            </p>
          </CardContent>
        </Card>
      )}

      {loadingTickets && (
        <div className="flex items-center gap-2 text-sm text-slate-500 py-8 justify-center">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading tickets...
        </div>
      )}

      {/* ======================= RCA TAB ======================= */}
      {activeTab === "rca" && tickets.length > 0 && (
        <div className="space-y-6">
          {/* Run Button */}
          {!rcaResult && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-fixly-50">
                  <Search className="h-8 w-8 text-fixly-600" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#38240D]">
                  Root Cause Analysis
                </h3>
                <p className="mt-1 text-sm text-slate-500 text-center max-w-md">
                  AI will analyze all {tickets.length} tickets to identify root causes,
                  recurring patterns, and actionable recommendations.
                </p>
                <Button
                  onClick={runRCA}
                  disabled={rcaLoading}
                  className="mt-6 gap-2 bg-fixly-600 text-white hover:bg-fixly-700"
                >
                  {rcaLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  {rcaLoading ? "Analyzing..." : "Run RCA Analysis"}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* RCA Results */}
          {rcaResult && (
            <>
              {/* Summary */}
              <Card className="border-fixly-200 bg-fixly-50/50">
                <CardContent className="py-5">
                  <div className="flex items-start gap-3">
                    <Sparkles className="h-5 w-5 text-fixly-600 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-[#38240D]">AI Summary</p>
                      <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                        {rcaResult.summary}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex justify-end">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={runRCA}
                      disabled={rcaLoading}
                      className="gap-1.5"
                    >
                      <RefreshCw className={cn("h-3.5 w-3.5", rcaLoading && "animate-spin")} />
                      Re-analyze
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Root Causes */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <ShieldAlert className="h-5 w-5 text-red-500" />
                    Root Causes
                  </CardTitle>
                  <CardDescription>
                    {rcaResult.root_causes.length} root cause{rcaResult.root_causes.length !== 1 ? "s" : ""} identified
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {rcaResult.root_causes.map((rc, i) => (
                    <div key={i} className="rounded-lg border border-slate-200 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge className={severityColor[rc.severity] || severityColor.medium}>
                              {rc.severity}
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              {rc.category}
                            </Badge>
                          </div>
                          <p className="text-sm font-semibold text-[#38240D]">{rc.cause}</p>
                          <p className="mt-1 text-sm text-slate-500">{rc.evidence}</p>
                        </div>
                        <span className="shrink-0 text-xs text-slate-400">
                          {rc.affected_tickets.length} ticket{rc.affected_tickets.length !== 1 ? "s" : ""}
                        </span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Recommendations */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Lightbulb className="h-5 w-5 text-amber-500" />
                    Recommendations
                  </CardTitle>
                  <CardDescription>
                    AI-suggested actions to resolve and prevent issues
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {rcaResult.recommendations.map((rec, i) => (
                    <div key={i} className="flex items-start gap-3 rounded-lg border border-slate-200 p-4">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                        {i + 1}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge className={priorityColor[rec.priority] || priorityColor["short-term"]}>
                            {rec.priority}
                          </Badge>
                        </div>
                        <p className="text-sm font-semibold text-[#38240D]">{rec.action}</p>
                        <p className="mt-1 text-sm text-slate-500">{rec.impact}</p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-300 shrink-0 mt-1" />
                    </div>
                  ))}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      )}

      {/* ======================= PATTERNS TAB ======================= */}
      {activeTab === "patterns" && tickets.length > 0 && (
        <div className="space-y-6">
          {/* Run Button */}
          {!patternResult && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-fixly-50">
                  <Activity className="h-8 w-8 text-fixly-600" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#38240D]">
                  Pattern Detection
                </h3>
                <p className="mt-1 text-sm text-slate-500 text-center max-w-md">
                  AI will detect trends, anomalies, and predict future issues
                  based on your {tickets.length} tickets.
                </p>
                <Button
                  onClick={runPatterns}
                  disabled={patternLoading}
                  className="mt-6 gap-2 bg-fixly-600 text-white hover:bg-fixly-700"
                >
                  {patternLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  {patternLoading ? "Detecting Patterns..." : "Run Pattern Detection"}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Pattern Results */}
          {patternResult && (
            <>
              {/* Health Score + Summary */}
              <div className="grid gap-4 md:grid-cols-3">
                <Card className="border-fixly-200 bg-fixly-50/50">
                  <CardContent className="flex items-center gap-5 py-6">
                    <div className="relative flex h-20 w-20 items-center justify-center">
                      <svg className="h-20 w-20 -rotate-90" viewBox="0 0 36 36">
                        <path
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          fill="none"
                          stroke="#E2E8F0"
                          strokeWidth="3"
                        />
                        <path
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3"
                          strokeDasharray={`${patternResult.health_score}, 100`}
                          className={healthColor(patternResult.health_score)}
                        />
                      </svg>
                      <span className="absolute text-lg font-bold text-[#38240D]">
                        {patternResult.health_score}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#38240D]">IT Health Score</p>
                      <p className="mt-1 text-sm text-slate-500 leading-relaxed">
                        {patternResult.health_summary}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-6">
                    <TrendingUp className="h-8 w-8 text-amber-500" />
                    <p className="mt-2 text-2xl font-bold text-[#38240D]">
                      {patternResult.trending_issues.length}
                    </p>
                    <p className="text-sm text-slate-500">Trending Issues</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-6">
                    <AlertTriangle className="h-8 w-8 text-red-500" />
                    <p className="mt-2 text-2xl font-bold text-[#38240D]">
                      {patternResult.anomalies.length}
                    </p>
                    <p className="text-sm text-slate-500">Anomalies Detected</p>
                  </CardContent>
                </Card>
              </div>

              <div className="flex justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={runPatterns}
                  disabled={patternLoading}
                  className="gap-1.5"
                >
                  <RefreshCw className={cn("h-3.5 w-3.5", patternLoading && "animate-spin")} />
                  Re-analyze
                </Button>
              </div>

              {/* Trending Issues */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <TrendingUp className="h-5 w-5 text-amber-500" />
                    Trending Issues
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {patternResult.trending_issues.map((issue, i) => (
                    <div key={i} className="flex items-start justify-between gap-4 rounded-lg border border-slate-200 p-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="text-sm font-semibold text-[#38240D]">{issue.topic}</p>
                          <Badge variant="outline" className={cn("text-xs capitalize", trendIcon[issue.trend])}>
                            {issue.trend}
                          </Badge>
                        </div>
                        <p className="text-sm text-slate-500">{issue.description}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-lg font-bold text-[#38240D]">{issue.ticket_count}</p>
                        <p className="text-xs text-slate-400">tickets</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Anomalies */}
              {patternResult.anomalies.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <AlertTriangle className="h-5 w-5 text-red-500" />
                      Anomalies
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {patternResult.anomalies.map((anomaly, i) => (
                      <div key={i} className="rounded-lg border border-slate-200 p-4">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge className={severityColor[anomaly.severity] || severityColor.medium}>
                            {anomaly.severity}
                          </Badge>
                          <Badge variant="outline" className="text-xs capitalize">
                            {anomaly.type.replace("_", " ")}
                          </Badge>
                        </div>
                        <p className="text-sm text-slate-700">{anomaly.description}</p>
                        <p className="mt-1 text-xs text-slate-400">
                          {anomaly.affected_tickets.length} affected ticket{anomaly.affected_tickets.length !== 1 ? "s" : ""}
                        </p>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}

              {/* Predictions */}
              {patternResult.predictions.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <BarChart3 className="h-5 w-5 text-fixly-600" />
                      Predictions
                    </CardTitle>
                    <CardDescription>
                      AI-predicted future issues and proactive recommendations
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {patternResult.predictions.map((pred, i) => (
                      <div key={i} className="rounded-lg border border-slate-200 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-[#38240D]">{pred.prediction}</p>
                            <p className="mt-1 text-sm text-slate-500">{pred.basis}</p>
                            <div className="mt-2 flex items-center gap-2 rounded-md bg-orange-50 px-3 py-1.5 w-fit">
                              <Lightbulb className="h-3.5 w-3.5 text-orange-600" />
                              <span className="text-xs font-medium text-orange-700">
                                {pred.recommended_action}
                              </span>
                            </div>
                          </div>
                          <Badge
                            className={cn(
                              "shrink-0",
                              pred.confidence >= 0.7
                                ? "bg-orange-100 text-orange-700 border-orange-200"
                                : "bg-amber-100 text-amber-700 border-amber-200"
                            )}
                          >
                            {Math.round(pred.confidence * 100)}% conf.
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
