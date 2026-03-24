"use client";

import { useState, useEffect } from "react";
import {
  Bot,
  Zap,
  Route,
  MessageSquareReply,
  Play,
  Loader2,
  CheckCircle2,
  XCircle,
  Send,
  Save,
  SkipForward,
  Inbox,
  ChevronDown,
  Sparkles,
  UserCog,
  Check,
  ArrowRight,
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
  category?: string;
  assignedAgentName?: string | null;
  assignedAgentId?: string | null;
  source?: string;
}

interface AssignmentSuggestion {
  ticket_id: string;
  suggested_agent_id: string;
  suggested_agent_name: string;
  confidence: number;
  reasoning: string;
  should_reassign: boolean;
}

interface IntegrationAgent {
  id: string;
  name: string;
  email: string;
  source: string;
}

interface AgentResult {
  ticket_id: string;
  subject: string;
  resolution: string;
  confidence: number;
  suggested_response: string;
  root_cause: string;
  status: "pending" | "done" | "error";
  agent_type: string;
}

interface AgentConfig {
  id: string;
  name: string;
  description: string;
  icon: React.ElementType;
  color: string;
  bgColor: string;
  type: string;
}

// ---------------------------------------------------------------------------
// Agent definitions
// ---------------------------------------------------------------------------

const agents: AgentConfig[] = [
  {
    id: "resolution",
    name: "Resolution Agent",
    description:
      "Analyzes tickets and generates step-by-step resolution responses with root cause analysis.",
    icon: Zap,
    color: "text-amber-600",
    bgColor: "bg-amber-100",
    type: "resolution",
  },
  {
    id: "triage",
    name: "Triage Agent",
    description:
      "Auto-classifies and routes tickets to the correct teams based on content analysis.",
    icon: Route,
    color: "text-blue-600",
    bgColor: "bg-blue-100",
    type: "triage",
  },
  {
    id: "response",
    name: "Response Agent",
    description:
      "Drafts professional, empathetic customer responses tailored to each ticket.",
    icon: MessageSquareReply,
    color: "text-orange-600",
    bgColor: "bg-orange-100",
    type: "response",
  },
  {
    id: "assignment",
    name: "Assignment Agent",
    description:
      "Analyzes tickets and suggests the best agent from your team to handle each one.",
    icon: UserCog,
    color: "text-purple-600",
    bgColor: "bg-purple-100",
    type: "assignment",
  },
];

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function AgentsPage() {
  // Tickets
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(true);

  // Agent toggles
  const [activeAgents, setActiveAgents] = useState<Record<string, boolean>>({
    resolution: true,
    triage: true,
    response: false,
    assignment: true,
  });

  // Assignment agent state
  const [assignmentSuggestions, setAssignmentSuggestions] = useState<AssignmentSuggestion[]>([]);
  const [integrationAgents, setIntegrationAgents] = useState<IntegrationAgent[]>([]);
  const [assignActionState, setAssignActionState] = useState<Record<string, string>>({});

  // Run agent form
  const [selectedAgentType, setSelectedAgentType] = useState("resolution");
  const [ticketScope, setTicketScope] = useState("all_open");
  const [running, setRunning] = useState(false);

  // Results
  const [results, setResults] = useState<AgentResult[]>([]);

  // Per-result action state: ticket_id -> "sent" | "saved" | "skipped" | "sending" | "error"
  const [actionState, setActionState] = useState<Record<string, string>>({});

  // Active provider tracking
  const [activeProvider, setActiveProvider] = useState<string | null>(null);

  // ------------------------------------------
  // Sync sources — fetch tickets from all configured providers
  // ------------------------------------------
  const SYNC_SOURCES = [
    {
      key: "fixly_freshdesk_config",
      provider: "freshdesk",
      buildUrl: (c: Record<string, string>) =>
        `/api/v1/freshdesk/sync?domain=${encodeURIComponent(c.domain)}&api_key=${encodeURIComponent(c.api_key)}`,
    },
    {
      key: "fixly_zendesk_config",
      provider: "zendesk",
      buildUrl: (c: Record<string, string>) =>
        `/api/v1/zendesk/sync?subdomain=${encodeURIComponent(c.subdomain)}&email=${encodeURIComponent(c.email)}&api_token=${encodeURIComponent(c.api_token)}`,
    },
    {
      key: "fixly_jira_config",
      provider: "jira",
      buildUrl: (c: Record<string, string>) =>
        `/api/v1/jira/sync?domain=${encodeURIComponent(c.domain)}&email=${encodeURIComponent(c.email)}&api_token=${encodeURIComponent(c.api_token)}`,
    },
    {
      key: "fixly_servicenow_config",
      provider: "servicenow",
      buildUrl: (c: Record<string, string>) =>
        `/api/v1/servicenow/sync?instance=${encodeURIComponent(c.instance)}&username=${encodeURIComponent(c.username)}&password=${encodeURIComponent(c.password)}`,
    },
  ];

  useEffect(() => {
    let found = false;
    let pending = 0;
    const allTickets: Ticket[] = [];

    for (const source of SYNC_SOURCES) {
      const stored = localStorage.getItem(source.key);
      if (!stored) continue;

      found = true;
      pending++;

      // Track first configured provider for reply dispatch
      if (!activeProvider) setActiveProvider(source.provider);

      try {
        const config = JSON.parse(stored);
        fetch(source.buildUrl(config))
          .then((res) => res.json())
          .then((data) => {
            if (data.tickets) {
              allTickets.push(
                ...data.tickets.map((t: Record<string, unknown>) => ({
                  id: String(t.id),
                  subject: (t.subject as string) || "",
                  description: (t.description as string) || "",
                  status: (t.status as string) || "open",
                  priority: (t.priority as string) || "p3",
                  category: (t.category as string) || "General",
                  assignedAgentName: (t.assigned_agent_name as string) || null,
                  assignedAgentId: (t.assigned_agent_id as string) || null,
                  source: source.provider,
                }))
              );
            }
          })
          .catch(() => {})
          .finally(() => {
            pending--;
            if (pending === 0) {
              setTickets(allTickets);
              setLoadingTickets(false);
            }
          });
      } catch {
        pending--;
        if (pending === 0) {
          setTickets(allTickets);
          setLoadingTickets(false);
        }
      }
    }

    if (!found) setLoadingTickets(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ------------------------------------------
  // Helpers
  // ------------------------------------------

  function toggleAgent(id: string) {
    setActiveAgents((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function getTicketsForScope(): Ticket[] {
    switch (ticketScope) {
      case "all_open":
        return tickets.filter(
          (t) => t.status === "open" || t.status === "2"
        );
      case "all_unresolved":
        return tickets.filter(
          (t) => t.status !== "resolved" && t.status !== "closed" && t.status !== "4" && t.status !== "5"
        );
      case "selected":
      default:
        return tickets.slice(0, 5);
    }
  }

  // ------------------------------------------
  // Run agent
  // ------------------------------------------

  async function fetchIntegrationAgentsList(): Promise<IntegrationAgent[]> {
    const allAgents: IntegrationAgent[] = [];
    const sources = [
      {
        key: "fixly_freshdesk_config",
        buildUrl: (c: Record<string, string>) =>
          `/api/v1/freshdesk/agents?domain=${encodeURIComponent(c.domain)}&api_key=${encodeURIComponent(c.api_key)}`,
      },
      {
        key: "fixly_zendesk_config",
        buildUrl: (c: Record<string, string>) =>
          `/api/v1/zendesk/agents?subdomain=${encodeURIComponent(c.subdomain)}&email=${encodeURIComponent(c.email)}&api_token=${encodeURIComponent(c.api_token)}`,
      },
    ];
    for (const s of sources) {
      const stored = localStorage.getItem(s.key);
      if (!stored) continue;
      try {
        const config = JSON.parse(stored);
        const res = await fetch(s.buildUrl(config));
        const data = await res.json();
        if (data.agents) allAgents.push(...data.agents);
      } catch { /* skip */ }
    }
    return allAgents;
  }

  async function runAgent() {
    const scope = getTicketsForScope();
    if (scope.length === 0) return;

    setRunning(true);
    setResults([]);
    setAssignmentSuggestions([]);
    setAssignActionState({});

    // Special handling for Assignment Agent
    if (selectedAgentType === "assignment") {
      try {
        const agentsList = await fetchIntegrationAgentsList();
        setIntegrationAgents(agentsList);

        if (agentsList.length === 0) {
          setRunning(false);
          return;
        }

        const res = await fetch("/api/v1/agents/suggest-assignment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tickets: scope.map((t) => ({
              id: t.id,
              subject: t.subject,
              description: t.description,
              category: t.category,
              priority: t.priority,
              assigned_agent_name: t.assignedAgentName,
            })),
            agents: agentsList.map((a) => ({
              id: a.id,
              name: a.name,
              email: a.email,
            })),
          }),
        });

        const data = await res.json();
        if (data.assignments) {
          setAssignmentSuggestions(data.assignments);
        }
      } catch { /* handle error silently */ }
      setRunning(false);
      return;
    }

    const newResults: AgentResult[] = [];

    for (const ticket of scope) {
      try {
        const res = await fetch("/api/v1/agents/resolve", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ticket_id: ticket.id,
            subject: ticket.subject,
            description: ticket.description,
            agent_type: selectedAgentType,
          }),
        });

        const data = await res.json();

        if (res.ok) {
          newResults.push({
            ticket_id: ticket.id,
            subject: ticket.subject,
            resolution: data.resolution || "",
            confidence: data.confidence || 0,
            suggested_response: data.suggested_response || "",
            root_cause: data.root_cause || "",
            status: "done",
            agent_type: selectedAgentType,
          });
        } else {
          newResults.push({
            ticket_id: ticket.id,
            subject: ticket.subject,
            resolution: data.error || "Failed",
            confidence: 0,
            suggested_response: "",
            root_cause: "",
            status: "error",
            agent_type: selectedAgentType,
          });
        }
      } catch {
        newResults.push({
          ticket_id: ticket.id,
          subject: ticket.subject,
          resolution: "Network error",
          confidence: 0,
          suggested_response: "",
          root_cause: "",
          status: "error",
          agent_type: selectedAgentType,
        });
      }

      setResults([...newResults]);
    }

    setRunning(false);
  }

  // ------------------------------------------
  // Action handlers for results
  // ------------------------------------------

  function detectProvider(ticketId: string): string {
    if (ticketId.startsWith("FD-")) return "freshdesk";
    if (ticketId.startsWith("ZD-")) return "zendesk";
    if (ticketId.startsWith("JIRA-")) return "jira";
    if (ticketId.startsWith("SN-")) return "servicenow";
    return activeProvider || "freshdesk";
  }

  function buildReplyPayload(
    provider: string,
    ticketId: string,
    replyBody: string
  ): { url: string; payload: Record<string, string> } | null {
    if (provider === "freshdesk") {
      const stored = localStorage.getItem("fixly_freshdesk_config");
      if (!stored) return null;
      const config = JSON.parse(stored);
      return {
        url: "/api/v1/freshdesk/reply",
        payload: { ticket_id: ticketId, body: replyBody, domain: config.domain, api_key: config.api_key },
      };
    }
    if (provider === "zendesk") {
      const stored = localStorage.getItem("fixly_zendesk_config");
      if (!stored) return null;
      const config = JSON.parse(stored);
      return {
        url: "/api/v1/zendesk/reply",
        payload: { ticket_id: ticketId, body: replyBody, subdomain: config.subdomain, email: config.email, api_token: config.api_token },
      };
    }
    if (provider === "jira") {
      const stored = localStorage.getItem("fixly_jira_config");
      if (!stored) return null;
      const config = JSON.parse(stored);
      return {
        url: "/api/v1/jira/reply",
        payload: { ticket_id: ticketId, body: replyBody, domain: config.domain, email: config.email, api_token: config.api_token },
      };
    }
    if (provider === "servicenow") {
      const stored = localStorage.getItem("fixly_servicenow_config");
      if (!stored) return null;
      const config = JSON.parse(stored);
      return {
        url: "/api/v1/servicenow/reply",
        payload: { ticket_id: ticketId, body: replyBody, instance: config.instance, username: config.username, password: config.password },
      };
    }
    return null;
  }

  async function handleSendResponse(result: AgentResult) {
    setActionState((prev) => ({ ...prev, [result.ticket_id]: "sending" }));

    const provider = detectProvider(result.ticket_id);
    const replyBody = result.suggested_response || result.resolution;

    try {
      const replyInfo = buildReplyPayload(provider, result.ticket_id, replyBody);
      if (!replyInfo) {
        setActionState((prev) => ({ ...prev, [result.ticket_id]: "error" }));
        return;
      }

      const res = await fetch(replyInfo.url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(replyInfo.payload),
      });

      if (res.ok) {
        setActionState((prev) => ({ ...prev, [result.ticket_id]: "sent" }));
      } else {
        setActionState((prev) => ({ ...prev, [result.ticket_id]: "error" }));
      }
    } catch {
      setActionState((prev) => ({ ...prev, [result.ticket_id]: "error" }));
    }
  }

  function handleSaveAsDraft(result: AgentResult) {
    // Save the resolution to localStorage as a draft
    const drafts = JSON.parse(localStorage.getItem("fixly_agent_drafts") || "{}");
    drafts[result.ticket_id] = {
      resolution: result.resolution,
      suggested_response: result.suggested_response,
      root_cause: result.root_cause,
      saved_at: new Date().toISOString(),
    };
    localStorage.setItem("fixly_agent_drafts", JSON.stringify(drafts));
    setActionState((prev) => ({ ...prev, [result.ticket_id]: "saved" }));
  }

  function handleSkip(ticketId: string) {
    setActionState((prev) => ({ ...prev, [ticketId]: "skipped" }));
  }

  // ------------------------------------------
  // Confidence badge
  // ------------------------------------------

  function confidenceBadge(c: number) {
    if (c >= 0.85)
      return (
        <Badge className="bg-orange-100 text-orange-700 border-orange-200">
          High ({Math.round(c * 100)}%)
        </Badge>
      );
    if (c >= 0.6)
      return (
        <Badge className="bg-amber-100 text-amber-700 border-amber-200">
          Medium ({Math.round(c * 100)}%)
        </Badge>
      );
    return (
      <Badge className="bg-red-100 text-red-700 border-red-200">
        Low ({Math.round(c * 100)}%)
      </Badge>
    );
  }

  // ------------------------------------------
  // Render
  // ------------------------------------------

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-fixly-100">
          <Bot className="h-5 w-5 text-fixly-600" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-[#38240D]">
              AI Agents
            </h1>
            <Badge className="bg-fixly-100 text-fixly-700 border-fixly-200">
              Automated
            </Badge>
          </div>
          <p className="text-sm text-slate-500">
            Automate ticket resolution with intelligent agents
          </p>
        </div>
      </div>

      {/* Agent Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {agents.map((agent) => {
          const Icon = agent.icon;
          const isActive = activeAgents[agent.id];
          return (
            <Card
              key={agent.id}
              className={cn(
                "relative overflow-hidden transition-all",
                isActive
                  ? "border-fixly-200 shadow-sm"
                  : "border-slate-200 opacity-75"
              )}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-lg",
                      agent.bgColor
                    )}
                  >
                    <Icon className={cn("h-5 w-5", agent.color)} />
                  </div>
                  {/* Status Toggle */}
                  <button
                    onClick={() => toggleAgent(agent.id)}
                    className={cn(
                      "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fixly-500 focus-visible:ring-offset-2",
                      isActive ? "bg-fixly-600" : "bg-slate-200"
                    )}
                  >
                    <span
                      className={cn(
                        "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition-transform",
                        isActive ? "translate-x-5" : "translate-x-0"
                      )}
                    />
                  </button>
                </div>
                <CardTitle className="text-base mt-3">{agent.name}</CardTitle>
                <CardDescription className="text-sm text-slate-500">
                  {agent.description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 text-xs font-medium",
                      isActive ? "text-orange-600" : "text-slate-400"
                    )}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        isActive
                          ? "bg-orange-500 animate-pulse"
                          : "bg-slate-300"
                      )}
                    />
                    {isActive ? "Active" : "Inactive"}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!isActive}
                    onClick={() => {
                      setSelectedAgentType(agent.type);
                      runAgent();
                    }}
                    className="gap-1.5"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Run
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Assign to Tickets Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-fixly-600" />
            <CardTitle className="text-lg">Assign to Tickets</CardTitle>
          </div>
          <CardDescription>
            Select an agent and ticket scope, then run the agent to generate AI
            resolutions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-end gap-4">
            {/* Agent Type Dropdown */}
            <div className="space-y-1.5">
              <label
                htmlFor="agent-type"
                className="text-sm font-medium text-slate-700"
              >
                Agent Type
              </label>
              <div className="relative">
                <select
                  id="agent-type"
                  value={selectedAgentType}
                  onChange={(e) => setSelectedAgentType(e.target.value)}
                  className="appearance-none rounded-lg border border-slate-200 bg-white px-3 py-2 pr-8 text-sm text-slate-700 focus:border-fixly-500 focus:outline-none focus:ring-1 focus:ring-fixly-500"
                >
                  {agents.map((a) => (
                    <option key={a.id} value={a.type}>
                      {a.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            {/* Ticket Scope Dropdown */}
            <div className="space-y-1.5">
              <label
                htmlFor="ticket-scope"
                className="text-sm font-medium text-slate-700"
              >
                Ticket Scope
              </label>
              <div className="relative">
                <select
                  id="ticket-scope"
                  value={ticketScope}
                  onChange={(e) => setTicketScope(e.target.value)}
                  className="appearance-none rounded-lg border border-slate-200 bg-white px-3 py-2 pr-8 text-sm text-slate-700 focus:border-fixly-500 focus:outline-none focus:ring-1 focus:ring-fixly-500"
                >
                  <option value="selected">Selected Tickets (first 5)</option>
                  <option value="all_open">All Open Tickets</option>
                  <option value="all_unresolved">All Unresolved Tickets</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              </div>
            </div>

            {/* Run Button */}
            <Button
              onClick={runAgent}
              disabled={running || tickets.length === 0}
              className="gap-2 bg-fixly-600 text-white hover:bg-fixly-700"
            >
              {running ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              {running ? "Running Agent..." : "Run Agent"}
            </Button>

            {tickets.length > 0 && (
              <span className="text-sm text-slate-500">
                {getTicketsForScope().length} ticket
                {getTicketsForScope().length !== 1 ? "s" : ""} in scope
              </span>
            )}
          </div>

          {/* Loading tickets indicator */}
          {loadingTickets && (
            <div className="mt-6 flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading tickets...
            </div>
          )}

          {/* No tickets */}
          {!loadingTickets && tickets.length === 0 && (
            <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 py-12">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
                <Inbox className="h-6 w-6 text-slate-400" />
              </div>
              <h3 className="mt-3 text-sm font-semibold text-[#38240D]">
                No tickets available
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Connect a ticketing provider in Integrations to sync tickets.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Results Panel */}
      {results.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-orange-600" />
                <CardTitle className="text-lg">Agent Results</CardTitle>
              </div>
              <Badge className="bg-fixly-100 text-fixly-700 border-fixly-200">
                {results.filter((r) => r.status === "done").length} /{" "}
                {results.length} completed
              </Badge>
            </div>
            <CardDescription>
              Review AI-generated resolutions and take action on each ticket.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {results.map((result) => (
              <div
                key={result.ticket_id}
                className={cn(
                  "rounded-lg border p-4 transition-colors",
                  result.status === "done"
                    ? "border-slate-200 bg-white"
                    : result.status === "error"
                      ? "border-red-200 bg-red-50"
                      : "border-slate-100 bg-slate-50"
                )}
              >
                {/* Ticket header */}
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {result.status === "done" ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-orange-500" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0 text-red-500" />
                      )}
                      <span className="text-xs font-medium text-slate-400">
                        #{result.ticket_id}
                      </span>
                    </div>
                    <h4 className="mt-1 text-sm font-semibold text-[#38240D] truncate">
                      {result.subject}
                    </h4>
                  </div>
                  {result.status === "done" && confidenceBadge(result.confidence)}
                </div>

                {result.status === "done" && (
                  <>
                    {/* Root Cause */}
                    {result.root_cause && (
                      <div className="mb-3">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Root Cause
                        </span>
                        <p className="mt-1 text-sm text-slate-600">
                          {result.root_cause}
                        </p>
                      </div>
                    )}

                    {/* Resolution */}
                    <div className="mb-3">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Resolution
                      </span>
                      <p className="mt-1 text-sm text-slate-700 whitespace-pre-line">
                        {result.resolution}
                      </p>
                    </div>

                    {/* Suggested Response */}
                    {result.suggested_response && (
                      <div className="mb-4 rounded-lg bg-fixly-50 border border-fixly-100 p-3">
                        <span className="text-xs font-semibold uppercase tracking-wider text-fixly-500">
                          Suggested Customer Response
                        </span>
                        <div
                          className="mt-1 text-sm text-slate-700 prose prose-sm max-w-none [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-2 [&_li]:mb-1"
                          dangerouslySetInnerHTML={{ __html: result.suggested_response }}
                        />
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="flex items-center gap-2 pt-1">
                      {actionState[result.ticket_id] === "sent" ? (
                        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-orange-600">
                          <CheckCircle2 className="h-4 w-4" />
                          Response sent to {detectProvider(result.ticket_id).charAt(0).toUpperCase() + detectProvider(result.ticket_id).slice(1)}
                        </span>
                      ) : actionState[result.ticket_id] === "saved" ? (
                        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600">
                          <Save className="h-4 w-4" />
                          Saved as draft
                        </span>
                      ) : actionState[result.ticket_id] === "skipped" ? (
                        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400">
                          <SkipForward className="h-4 w-4" />
                          Skipped
                        </span>
                      ) : actionState[result.ticket_id] === "error" ? (
                        <>
                          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-red-600">
                            <XCircle className="h-4 w-4" />
                            Failed to send
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            className="gap-1.5"
                            onClick={() => handleSendResponse(result)}
                          >
                            Retry
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            className="gap-1.5 bg-fixly-600 text-white hover:bg-fixly-700"
                            disabled={actionState[result.ticket_id] === "sending"}
                            onClick={() => handleSendResponse(result)}
                          >
                            {actionState[result.ticket_id] === "sending" ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Send className="h-3.5 w-3.5" />
                            )}
                            {actionState[result.ticket_id] === "sending" ? "Sending..." : "Send Response"}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-1.5"
                            onClick={() => handleSaveAsDraft(result)}
                          >
                            <Save className="h-3.5 w-3.5" />
                            Save as Draft
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="gap-1.5 text-slate-500"
                            onClick={() => handleSkip(result.ticket_id)}
                          >
                            <SkipForward className="h-3.5 w-3.5" />
                            Skip
                          </Button>
                        </>
                      )}
                    </div>
                  </>
                )}

                {result.status === "error" && (
                  <p className="text-sm text-red-600 mt-1">
                    {result.resolution}
                  </p>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Assignment Suggestions Panel */}
      {assignmentSuggestions.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserCog className="h-5 w-5 text-purple-600" />
                <CardTitle className="text-lg">Assignment Suggestions</CardTitle>
              </div>
              <Badge className="bg-purple-100 text-purple-700 border-purple-200">
                {assignmentSuggestions.filter((s) => s.should_reassign).length} reassignments suggested
              </Badge>
            </div>
            <CardDescription>
              AI-recommended agent assignments based on ticket analysis and team expertise.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {assignmentSuggestions.map((suggestion) => {
              const ticket = tickets.find((t) => t.id === suggestion.ticket_id);
              const actionStatus = assignActionState[suggestion.ticket_id];

              return (
                <div
                  key={suggestion.ticket_id}
                  className="rounded-lg border border-slate-200 bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-slate-400">
                          #{suggestion.ticket_id}
                        </span>
                        {suggestion.should_reassign ? (
                          <Badge className="bg-purple-100 text-purple-700 border-purple-200 text-[10px]">
                            Reassign
                          </Badge>
                        ) : (
                          <Badge className="bg-green-100 text-green-700 border-green-200 text-[10px]">
                            Keep Current
                          </Badge>
                        )}
                      </div>
                      <h4 className="mt-1 text-sm font-semibold text-[#38240D] truncate">
                        {ticket?.subject || suggestion.ticket_id}
                      </h4>
                    </div>
                    {confidenceBadge(suggestion.confidence)}
                  </div>

                  <div className="mt-3 flex items-center gap-3 text-sm">
                    {ticket?.assignedAgentName && (
                      <>
                        <div className="flex items-center gap-1.5">
                          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-500">
                            {ticket.assignedAgentName.split(" ").map(n => n[0]).join("").slice(0, 2)}
                          </div>
                          <span className="text-slate-500">{ticket.assignedAgentName}</span>
                        </div>
                        <ArrowRight className="h-4 w-4 text-slate-400" />
                      </>
                    )}
                    <div className="flex items-center gap-1.5">
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-purple-100 text-[10px] font-semibold text-purple-700">
                        {suggestion.suggested_agent_name.split(" ").map(n => n[0]).join("").slice(0, 2)}
                      </div>
                      <span className="font-medium text-[#38240D]">
                        {suggestion.suggested_agent_name}
                      </span>
                    </div>
                  </div>

                  <p className="mt-2 text-xs text-slate-500 leading-relaxed">
                    {suggestion.reasoning}
                  </p>

                  {suggestion.should_reassign && (
                    <div className="mt-3 flex items-center gap-2">
                      {actionStatus === "assigned" ? (
                        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-green-600">
                          <Check className="h-4 w-4" />
                          Assigned
                        </span>
                      ) : actionStatus === "assigning" ? (
                        <Button size="sm" disabled>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Assigning...
                        </Button>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            onClick={async () => {
                              setAssignActionState((prev) => ({ ...prev, [suggestion.ticket_id]: "assigning" }));

                              // Find the provider and credentials
                              const provider = ticket?.source || activeProvider || "freshdesk";
                              let storageKey = "";
                              if (provider === "freshdesk") storageKey = "fixly_freshdesk_config";
                              else if (provider === "zendesk") storageKey = "fixly_zendesk_config";

                              const stored = localStorage.getItem(storageKey);
                              if (!stored) {
                                setAssignActionState((prev) => ({ ...prev, [suggestion.ticket_id]: "" }));
                                return;
                              }

                              try {
                                const credentials = JSON.parse(stored);
                                const agent = integrationAgents.find((a) => a.id === suggestion.suggested_agent_id);
                                const res = await fetch("/api/v1/tickets/assign", {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({
                                    ticket_id: suggestion.ticket_id,
                                    agent_id: suggestion.suggested_agent_id,
                                    agent_name: suggestion.suggested_agent_name,
                                    agent_email: agent?.email || "",
                                    provider,
                                    credentials,
                                  }),
                                });
                                if (res.ok) {
                                  setAssignActionState((prev) => ({ ...prev, [suggestion.ticket_id]: "assigned" }));
                                } else {
                                  setAssignActionState((prev) => ({ ...prev, [suggestion.ticket_id]: "" }));
                                }
                              } catch {
                                setAssignActionState((prev) => ({ ...prev, [suggestion.ticket_id]: "" }));
                              }
                            }}
                          >
                            <Check className="h-3.5 w-3.5" />
                            Accept
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-slate-500"
                            onClick={() =>
                              setAssignActionState((prev) => ({ ...prev, [suggestion.ticket_id]: "assigned" }))
                            }
                          >
                            <SkipForward className="h-3.5 w-3.5" />
                            Skip
                          </Button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
