"use client";

import {
  cn,
  getPriorityColor,
  getStatusColor,
  getConfidenceBgColor,
  timeAgo,
} from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export interface Ticket {
  id: string;
  subject: string;
  description: string;
  status: "open" | "pending" | "resolved" | "closed";
  priority: "p1" | "p2" | "p3" | "p4";
  category: string;
  subcategory?: string;
  source: "freshdesk" | "zendesk" | "email" | "chat";
  confidence?: number;
  createdAt: string;
  customerName?: string;
  customerEmail?: string;
  reasoning?: string;
  assignedAgentName?: string | null;
  assignedAgentEmail?: string | null;
  assignedAgentId?: string | null;
}

interface TicketTableProps {
  tickets: Ticket[];
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onToggleAll: () => void;
  onRowClick: (ticket: Ticket) => void;
}

function SourceIcon({ source }: { source: string }) {
  if (source === "freshdesk") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-orange-700">
        <svg
          className="h-3.5 w-3.5"
          viewBox="0 0 16 16"
          fill="currentColor"
        >
          <circle cx="8" cy="8" r="7" fill="currentColor" opacity="0.15" />
          <text
            x="8"
            y="11"
            textAnchor="middle"
            fontSize="9"
            fontWeight="bold"
            fill="currentColor"
          >
            F
          </text>
        </svg>
        Freshdesk
      </span>
    );
  }

  if (source === "zendesk") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-fixly-700">
        <svg
          className="h-3.5 w-3.5"
          viewBox="0 0 16 16"
          fill="currentColor"
        >
          <circle cx="8" cy="8" r="7" fill="currentColor" opacity="0.15" />
          <text
            x="8"
            y="11"
            textAnchor="middle"
            fontSize="9"
            fontWeight="bold"
            fill="currentColor"
          >
            Z
          </text>
        </svg>
        Zendesk
      </span>
    );
  }

  return (
    <span className="text-xs text-slate-500 capitalize">{source}</span>
  );
}

export function TicketTable({
  tickets,
  selectedIds,
  onToggleSelect,
  onToggleAll,
  onRowClick,
}: TicketTableProps) {
  const allSelected =
    tickets.length > 0 && selectedIds.size === tickets.length;

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full text-sm">
        <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200">
          <tr>
            <th className="w-10 px-4 py-3">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={onToggleAll}
                className="h-4 w-4 rounded border-slate-300 text-fixly-600 focus:ring-fixly-500"
              />
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              Ticket ID
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              Subject
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              Status
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              Priority
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              Category
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              Assigned To
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              Source
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              AI Confidence
            </th>
            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              Created
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {tickets.map((ticket, index) => (
            <tr
              key={ticket.id}
              onClick={() => onRowClick(ticket)}
              className={cn(
                "cursor-pointer transition-colors hover:bg-fixly-50",
                index % 2 === 1 ? "bg-[#F9FAFB]" : "bg-white"
              )}
            >
              <td className="px-4 py-3">
                <input
                  type="checkbox"
                  checked={selectedIds.has(ticket.id)}
                  onChange={(e) => {
                    e.stopPropagation();
                    onToggleSelect(ticket.id);
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className="h-4 w-4 rounded border-slate-300 text-fixly-600 focus:ring-fixly-500"
                />
              </td>
              <td className="px-4 py-3 font-mono text-xs text-slate-600">
                {ticket.id}
              </td>
              <td className="px-4 py-3 max-w-[280px]">
                <span className="truncate block font-medium text-[#38240D]">
                  {ticket.subject}
                </span>
              </td>
              <td className="px-4 py-3">
                <Badge
                  className={cn(
                    "capitalize text-xs",
                    getStatusColor(ticket.status)
                  )}
                >
                  {ticket.status}
                </Badge>
              </td>
              <td className="px-4 py-3">
                <Badge
                  className={cn(
                    "uppercase text-xs",
                    getPriorityColor(ticket.priority)
                  )}
                >
                  {ticket.priority}
                </Badge>
              </td>
              <td className="px-4 py-3 text-slate-600">{ticket.category}</td>
              <td className="px-4 py-3">
                {ticket.assignedAgentName ? (
                  <div className="flex items-center gap-2">
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-fixly-100 text-[10px] font-semibold text-fixly-700">
                      {ticket.assignedAgentName.split(" ").map(n => n[0]).join("").slice(0, 2)}
                    </div>
                    <span className="text-xs text-slate-700 truncate max-w-[100px]">
                      {ticket.assignedAgentName}
                    </span>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">Unassigned</span>
                )}
              </td>
              <td className="px-4 py-3">
                <SourceIcon source={ticket.source} />
              </td>
              <td className="px-4 py-3">
                {ticket.confidence != null ? (
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-20 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          getConfidenceBgColor(ticket.confidence)
                        )}
                        style={{ width: `${ticket.confidence * 100}%` }}
                      />
                    </div>
                    <span
                      className={cn(
                        "text-xs font-medium tabular-nums",
                        ticket.confidence >= 0.85
                          ? "text-orange-600"
                          : ticket.confidence >= 0.6
                            ? "text-amber-600"
                            : "text-red-600"
                      )}
                    >
                      {Math.round(ticket.confidence * 100)}%
                    </span>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">—</span>
                )}
              </td>
              <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                {timeAgo(ticket.createdAt)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
