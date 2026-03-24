"use client";

import { useState, useEffect, useCallback } from "react";
import {
  X,
  Sparkles,
  ChevronDown,
  ChevronRight,
  Mail,
  User,
  Calendar,
  Tag,
  UserCheck,
  Loader2,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { ClassifyButton } from "@/components/tickets/classify-button";
import {
  cn,
  getPriorityColor,
  getStatusColor,
  getConfidenceColor,
  getConfidenceBgColor,
  formatDate,
} from "@/lib/utils";
import type { Ticket } from "@/components/tickets/ticket-table";

interface AgentOption {
  id: string;
  name: string;
  email: string;
  source: string;
}

interface TicketDetailPanelProps {
  ticket: Ticket | null;
  onClose: () => void;
  onAssigned?: (ticketId: string, agent: { name: string; email: string; id: string }) => void;
}

export function TicketDetailPanel({
  ticket,
  onClose,
  onAssigned,
}: TicketDetailPanelProps) {
  const [reasoningOpen, setReasoningOpen] = useState(false);
  const [classificationResult, setClassificationResult] = useState<{
    category: string;
    subcategory: string;
    priority: string;
    confidence: number;
    reasoning: string;
  } | null>(null);
  const [agents, setAgents] = useState<AgentOption[]>([]);
  const [agentsLoading, setAgentsLoading] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [assignSuccess, setAssignSuccess] = useState(false);
  const [showAssignDropdown, setShowAssignDropdown] = useState(false);

  // Fetch agents when a ticket is selected
  const fetchAgents = useCallback(() => {
    if (!ticket) return;

    const provider = ticket.source;
    setAgentsLoading(true);

    let storageKey = "";
    let buildUrl: ((cfg: Record<string, string>) => string) | null = null;

    if (provider === "freshdesk") {
      storageKey = "fixly_freshdesk_config";
      buildUrl = (cfg) =>
        `/api/v1/freshdesk/agents?domain=${encodeURIComponent(cfg.domain)}&api_key=${encodeURIComponent(cfg.api_key)}`;
    } else if (provider === "zendesk") {
      storageKey = "fixly_zendesk_config";
      buildUrl = (cfg) =>
        `/api/v1/zendesk/agents?subdomain=${encodeURIComponent(cfg.subdomain)}&email=${encodeURIComponent(cfg.email)}&api_token=${encodeURIComponent(cfg.api_token)}`;
    }

    if (!storageKey || !buildUrl) {
      setAgentsLoading(false);
      return;
    }

    const stored = localStorage.getItem(storageKey);
    if (!stored) {
      setAgentsLoading(false);
      return;
    }

    try {
      const config = JSON.parse(stored);
      const url = buildUrl(config);
      fetch(url)
        .then((res) => res.json())
        .then((data) => {
          if (data.agents) {
            setAgents(data.agents);
          }
        })
        .catch(() => {})
        .finally(() => setAgentsLoading(false));
    } catch {
      setAgentsLoading(false);
    }
  }, [ticket]);

  useEffect(() => {
    if (ticket) {
      fetchAgents();
      setAssignSuccess(false);
      setShowAssignDropdown(false);
    }
  }, [ticket, fetchAgents]);

  const handleAssign = async (agent: AgentOption) => {
    if (!ticket) return;
    setAssigning(true);
    setAssignSuccess(false);

    const provider = ticket.source;
    let storageKey = "";
    if (provider === "freshdesk") storageKey = "fixly_freshdesk_config";
    else if (provider === "zendesk") storageKey = "fixly_zendesk_config";

    const stored = localStorage.getItem(storageKey);
    if (!stored) {
      setAssigning(false);
      return;
    }

    try {
      const credentials = JSON.parse(stored);
      const res = await fetch("/api/v1/tickets/assign", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticket_id: ticket.id,
          agent_id: agent.id,
          agent_name: agent.name,
          agent_email: agent.email,
          provider,
          credentials,
        }),
      });

      if (res.ok) {
        setAssignSuccess(true);
        setShowAssignDropdown(false);
        onAssigned?.(ticket.id, { name: agent.name, email: agent.email, id: agent.id });
      }
    } catch {
      // silently fail
    } finally {
      setAssigning(false);
    }
  };

  if (!ticket) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/30 transition-opacity"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed inset-y-0 right-0 z-50 w-[60%] max-w-3xl bg-white shadow-2xl border-l border-slate-200 overflow-y-auto animate-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm text-slate-500">
              {ticket.id}
            </span>
            <Badge className={cn("capitalize", getStatusColor(ticket.status))}>
              {ticket.status}
            </Badge>
            <Badge className={cn("uppercase", getPriorityColor(ticket.priority))}>
              {ticket.priority}
            </Badge>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Ticket Info */}
          <div>
            <h2 className="text-xl font-semibold text-[#38240D]">
              {ticket.subject}
            </h2>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              {ticket.description}
            </p>
          </div>

          {/* Metadata */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-2 text-sm">
              <User className="h-4 w-4 text-slate-400" />
              <span className="text-slate-500">Customer:</span>
              <span className="font-medium text-[#38240D]">
                {ticket.customerName}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Mail className="h-4 w-4 text-slate-400" />
              <span className="text-slate-500">Email:</span>
              <span className="font-medium text-[#38240D]">
                {ticket.customerEmail}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Tag className="h-4 w-4 text-slate-400" />
              <span className="text-slate-500">Source:</span>
              <span className="font-medium text-[#38240D] capitalize">
                {ticket.source}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="h-4 w-4 text-slate-400" />
              <span className="text-slate-500">Created:</span>
              <span className="font-medium text-[#38240D]">
                {formatDate(ticket.createdAt)}
              </span>
            </div>
          </div>

          {/* Assignee Section */}
          <Card className="border-slate-200">
            <CardContent className="pt-5 pb-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-slate-500" />
                  <span className="text-sm font-medium text-[#38240D]">Assigned To</span>
                </div>
                {assignSuccess && (
                  <span className="flex items-center gap-1 text-xs text-green-600">
                    <Check className="h-3 w-3" />
                    Updated
                  </span>
                )}
              </div>

              {/* Current assignee */}
              <div className="flex items-center justify-between">
                {ticket.assignedAgentName ? (
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-fixly-100 text-xs font-semibold text-fixly-700">
                      {ticket.assignedAgentName.split(" ").map(n => n[0]).join("").slice(0, 2)}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-[#38240D]">{ticket.assignedAgentName}</p>
                      <p className="text-xs text-slate-500">{ticket.assignedAgentEmail}</p>
                    </div>
                  </div>
                ) : (
                  <span className="text-sm text-slate-400">Unassigned</span>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAssignDropdown(!showAssignDropdown)}
                  disabled={agentsLoading}
                  className="text-xs"
                >
                  {agentsLoading ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    "Reassign"
                  )}
                </Button>
              </div>

              {/* Agent dropdown */}
              {showAssignDropdown && (
                <div className="rounded-lg border border-slate-200 bg-white max-h-48 overflow-y-auto">
                  {agents.length === 0 ? (
                    <p className="p-3 text-xs text-slate-500 text-center">No agents found</p>
                  ) : (
                    agents.map((agent) => (
                      <button
                        key={agent.id}
                        onClick={() => handleAssign(agent)}
                        disabled={assigning}
                        className={cn(
                          "flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-fixly-50 transition-colors",
                          agent.id === ticket.assignedAgentId && "bg-fixly-50"
                        )}
                      >
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-600">
                          {agent.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-[#38240D] truncate">{agent.name}</p>
                          <p className="text-xs text-slate-500 truncate">{agent.email}</p>
                        </div>
                        {agent.id === ticket.assignedAgentId && (
                          <Check className="h-4 w-4 text-fixly-600 shrink-0" />
                        )}
                      </button>
                    ))
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* AI Classification Panel */}
          <Card className="border-fixly-200 bg-fixly-50/30">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="h-4 w-4 text-fixly-600" />
                AI Classification
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {(() => {
                const cat = classificationResult?.category || ticket.category;
                const subcat = classificationResult?.subcategory || ticket.subcategory;
                const pri = classificationResult?.priority || ticket.priority;
                const conf = classificationResult?.confidence ?? ticket.confidence;
                const reason = classificationResult?.reasoning || ticket.reasoning;

                return (
                  <>
                    {/* Category & Subcategory */}
                    <div>
                      <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
                        Category
                      </span>
                      <div className="mt-1.5 flex items-center gap-2">
                        <Badge variant="secondary" className="bg-fixly-100 text-fixly-700 border-fixly-200">
                          {cat}
                        </Badge>
                        {subcat && (
                          <Badge variant="outline" className="text-slate-600">
                            {subcat}
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Priority */}
                    <div>
                      <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
                        Priority
                      </span>
                      <div className="mt-1.5">
                        <Badge
                          className={cn(
                            "uppercase text-xs",
                            getPriorityColor(pri)
                          )}
                        >
                          {pri}
                        </Badge>
                      </div>
                    </div>

                    {/* Confidence */}
                    {conf != null && (
                      <div>
                        <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
                          Confidence
                        </span>
                        <div className="mt-1.5 flex items-center gap-3">
                          <div className="h-2.5 w-32 rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all",
                                getConfidenceBgColor(conf)
                              )}
                              style={{ width: `${conf * 100}%` }}
                            />
                          </div>
                          <span
                            className={cn(
                              "text-lg font-bold tabular-nums",
                              getConfidenceColor(conf)
                            )}
                          >
                            {Math.round(conf * 100)}%
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Why this classification? */}
                    {reason && (
                      <div className="border-t border-slate-200 pt-3">
                        <button
                          onClick={() => setReasoningOpen(!reasoningOpen)}
                          className="flex w-full items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#38240D] transition-colors"
                        >
                          {reasoningOpen ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                          Why this classification?
                        </button>
                        {reasoningOpen && (
                          <p className="mt-2 text-sm text-slate-600 leading-relaxed bg-white rounded-lg p-3 border border-slate-200">
                            {reason}
                          </p>
                        )}
                      </div>
                    )}
                  </>
                );
              })()}
            </CardContent>
          </Card>

          {/* Classify with AI button */}
          <div>
            <ClassifyButton
              ticketId={ticket.id}
              subject={ticket.subject}
              description={ticket.description}
              onClassified={(result) => setClassificationResult(result)}
            />
          </div>
        </div>
      </div>
    </>
  );
}
