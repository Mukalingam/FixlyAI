"use client";

import { useState, useEffect, useMemo } from "react";
import { Sparkles, ChevronLeft, ChevronRight, Inbox, Loader2, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TicketTable, type Ticket } from "@/components/tickets/ticket-table";
import { TicketDetailPanel } from "@/components/tickets/ticket-detail-panel";
import { useAuth } from "@/hooks/use-auth";

const PAGE_SIZE = 10;

interface SyncConfig {
  provider: string;
  buildUrl: (cfg: Record<string, string>) => string;
}

const SYNC_CONFIGS: SyncConfig[] = [
  {
    provider: "freshdesk",
    buildUrl: (cfg) =>
      `/api/v1/freshdesk/sync?domain=${encodeURIComponent(cfg.domain)}&api_key=${encodeURIComponent(cfg.api_key)}`,
  },
  {
    provider: "zendesk",
    buildUrl: (cfg) =>
      `/api/v1/zendesk/sync?subdomain=${encodeURIComponent(cfg.subdomain)}&email=${encodeURIComponent(cfg.email)}&api_token=${encodeURIComponent(cfg.api_token)}`,
  },
  {
    provider: "jira",
    buildUrl: (cfg) =>
      `/api/v1/jira/sync?domain=${encodeURIComponent(cfg.domain)}&email=${encodeURIComponent(cfg.email)}&api_token=${encodeURIComponent(cfg.api_token)}`,
  },
  {
    provider: "servicenow",
    buildUrl: (cfg) =>
      `/api/v1/servicenow/sync?instance=${encodeURIComponent(cfg.instance)}&username=${encodeURIComponent(cfg.username)}&password=${encodeURIComponent(cfg.password)}`,
  },
];

const STORAGE_KEYS: Record<string, string> = {
  freshdesk: "fixly_freshdesk_config",
  zendesk: "fixly_zendesk_config",
  jira: "fixly_jira_config",
  servicenow: "fixly_servicenow_config",
};

export default function TicketsPage() {
  const { profile } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [page, setPage] = useState(1);

  // Fetch tickets from ALL connected integrations on mount
  useEffect(() => {
    const fetches: Promise<Ticket[]>[] = [];

    for (const syncCfg of SYNC_CONFIGS) {
      const stored = localStorage.getItem(STORAGE_KEYS[syncCfg.provider]);
      if (!stored) continue;

      try {
        const config = JSON.parse(stored);
        const url = syncCfg.buildUrl(config);

        fetches.push(
          fetch(url)
            .then((res) => res.json())
            .then((data) => {
              if (data.tickets) {
                return data.tickets.map((t: Record<string, unknown>) => ({
                  id: t.id as string,
                  subject: t.subject as string,
                  description: (t.description as string) || "",
                  status: t.status as Ticket["status"],
                  priority: t.priority as Ticket["priority"],
                  category: (t.category as string) || "General",
                  source: (t.source as string) || syncCfg.provider,
                  createdAt: t.created_at as string,
                  customerName: (t.requester_name as string) || "",
                  customerEmail: (t.requester_email as string) || "",
                  assignedAgentName: (t.assigned_agent_name as string) || null,
                  assignedAgentEmail: (t.assigned_agent_email as string) || null,
                  assignedAgentId: (t.assigned_agent_id as string) || null,
                }));
              }
              return [];
            })
            .catch(() => [] as Ticket[])
        );
      } catch {
        // skip invalid config
      }
    }

    if (fetches.length === 0) {
      setLoading(false);
      return;
    }

    Promise.all(fetches)
      .then((results) => {
        const merged = results.flat();
        // Sort by creation date descending
        merged.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setTickets(merged);
      })
      .finally(() => setLoading(false));
  }, []);

  // Is this user an agent (not admin/owner/manager)?
  const isAgent = profile?.role === "agent";

  // Filter tickets — agents only see tickets assigned to them
  const filtered = useMemo(() => {
    return tickets.filter((t) => {
      // Agent-level filtering: only show tickets assigned to this agent
      if (isAgent && profile) {
        const matchesEmail =
          t.assignedAgentEmail?.toLowerCase() === profile.email?.toLowerCase();
        const matchesName =
          t.assignedAgentName?.toLowerCase() === profile.full_name?.toLowerCase();
        if (!matchesEmail && !matchesName) return false;
      }
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (priorityFilter !== "all" && t.priority !== priorityFilter)
        return false;
      if (sourceFilter !== "all" && t.source !== sourceFilter) return false;
      return true;
    });
  }, [tickets, statusFilter, priorityFilter, sourceFilter, isAgent, profile]);

  // Paginate
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function handleToggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function handleToggleAll() {
    if (selectedIds.size === paginated.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(paginated.map((t) => t.id)));
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-fixly-100">
            <Sparkles className="h-5 w-5 text-fixly-600" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-[#38240D]">
                Ticket Classifier
              </h1>
              <Badge className="bg-fixly-100 text-fixly-700 border-fixly-200">
                Smart
              </Badge>
              {isAgent && (
                <Badge className="bg-amber-50 text-amber-700 border-amber-200">
                  <ShieldAlert className="mr-1 h-3 w-3" />
                  My Tickets
                </Badge>
              )}
            </div>
            <p className="text-sm text-slate-500">
              {isAgent
                ? "Tickets assigned to you"
                : "View and manage AI-classified support tickets"}
            </p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <label
            htmlFor="status-filter"
            className="text-sm font-medium text-slate-600"
          >
            Status
          </label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-fixly-500 focus:outline-none focus:ring-1 focus:ring-fixly-500"
          >
            <option value="all">All Statuses</option>
            <option value="open">Open</option>
            <option value="pending">Pending</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="priority-filter"
            className="text-sm font-medium text-slate-600"
          >
            Priority
          </label>
          <select
            id="priority-filter"
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-fixly-500 focus:outline-none focus:ring-1 focus:ring-fixly-500"
          >
            <option value="all">All Priorities</option>
            <option value="p1">P1 - Critical</option>
            <option value="p2">P2 - High</option>
            <option value="p3">P3 - Medium</option>
            <option value="p4">P4 - Low</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="source-filter"
            className="text-sm font-medium text-slate-600"
          >
            Source
          </label>
          <select
            id="source-filter"
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-fixly-500 focus:outline-none focus:ring-1 focus:ring-fixly-500"
          >
            <option value="all">All Sources</option>
            <option value="freshdesk">Freshdesk</option>
            <option value="zendesk">Zendesk</option>
            <option value="jira">Jira</option>
            <option value="servicenow">ServiceNow</option>
            <option value="email">Email</option>
            <option value="chat">Chat</option>
          </select>
        </div>

        {selectedIds.size > 0 && (
          <span className="ml-auto text-sm text-slate-500">
            {selectedIds.size} ticket{selectedIds.size > 1 ? "s" : ""} selected
          </span>
        )}
      </div>

      {/* Loading / Empty / Table */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-fixly-500" />
          <p className="mt-3 text-sm text-slate-500">Loading tickets from connected integrations...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 py-16">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
            <Inbox className="h-7 w-7 text-slate-400" />
          </div>
          <h3 className="mt-4 text-lg font-semibold text-[#38240D]">
            No tickets yet
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Connect an integration to start syncing and classifying tickets.
          </p>
        </div>
      ) : (
        <>
          <TicketTable
            tickets={paginated}
            selectedIds={selectedIds}
            onToggleSelect={handleToggleSelect}
            onToggleAll={handleToggleAll}
            onRowClick={setSelectedTicket}
          />

          {/* Pagination */}
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Showing{" "}
              <span className="font-medium text-slate-700">
                {(page - 1) * PAGE_SIZE + 1}
              </span>{" "}
              to{" "}
              <span className="font-medium text-slate-700">
                {Math.min(page * PAGE_SIZE, filtered.length)}
              </span>{" "}
              of{" "}
              <span className="font-medium text-slate-700">
                {filtered.length}
              </span>{" "}
              tickets
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Button
                  key={p}
                  variant={p === page ? "default" : "outline"}
                  size="sm"
                  onClick={() => setPage(p)}
                  className="min-w-[2rem]"
                >
                  {p}
                </Button>
              ))}
              <Button
                variant="outline"
                size="sm"
                disabled={page === totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      )}

      {/* Detail Panel */}
      <TicketDetailPanel
        ticket={selectedTicket}
        onClose={() => setSelectedTicket(null)}
        onAssigned={(ticketId, agent) => {
          setTickets((prev) =>
            prev.map((t) =>
              t.id === ticketId
                ? {
                    ...t,
                    assignedAgentName: agent.name,
                    assignedAgentEmail: agent.email,
                    assignedAgentId: agent.id,
                  }
                : t
            )
          );
          if (selectedTicket?.id === ticketId) {
            setSelectedTicket((prev) =>
              prev
                ? {
                    ...prev,
                    assignedAgentName: agent.name,
                    assignedAgentEmail: agent.email,
                    assignedAgentId: agent.id,
                  }
                : prev
            );
          }
        }}
      />
    </div>
  );
}
