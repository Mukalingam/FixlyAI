import { NextRequest, NextResponse } from "next/server";

interface ZendeskTicket {
  id: number;
  subject: string;
  description: string;
  status: string;
  priority: string | null;
  type: string | null;
  assignee_id: number | null;
  group_id: number | null;
  created_at: string;
  updated_at: string;
  tags: string[];
  requester: { name: string; email: string } | null;
}

const STATUS_MAP: Record<string, string> = {
  new: "open",
  open: "open",
  pending: "pending",
  hold: "pending",
  solved: "resolved",
  closed: "closed",
};

const PRIORITY_MAP: Record<string, string> = {
  urgent: "p1",
  high: "p2",
  normal: "p3",
  low: "p4",
};

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    let subdomain = searchParams.get("subdomain") || "";
    const email = searchParams.get("email") || "";
    const apiToken = searchParams.get("api_token") || "";

    if (!subdomain || !email || !apiToken) {
      return NextResponse.json(
        { error: "subdomain, email, and api_token are required" },
        { status: 400 }
      );
    }

    // Clean up subdomain
    subdomain = subdomain
      .replace(/^https?:\/\//, "")
      .replace(/\.zendesk\.com.*$/, "")
      .replace(/\/$/, "");

    const baseUrl = `https://${subdomain}.zendesk.com/api/v2`;
    const headers = {
      Authorization:
        "Basic " +
        Buffer.from(`${email}/token:${apiToken}`).toString("base64"),
      "Content-Type": "application/json",
    };

    // Fetch tickets (up to 100, sorted by creation date descending)
    const ticketsRes = await fetch(
      `${baseUrl}/tickets.json?sort_by=created_at&sort_order=desc&per_page=100`,
      { headers }
    );

    if (!ticketsRes.ok) {
      const errText = await ticketsRes.text().catch(() => "");
      return NextResponse.json(
        {
          error: `Zendesk API error: HTTP ${ticketsRes.status} ${errText.slice(0, 200)}`,
        },
        { status: 502 }
      );
    }

    const body = await ticketsRes.json();
    const rawTickets: ZendeskTicket[] = body.tickets || [];

    // Fetch agents to resolve assignee_id → name/email
    let agentMap: Record<number, { name: string; email: string }> = {};
    try {
      const agentsRes = await fetch(
        `${baseUrl}/users.json?role=agent&per_page=100`,
        { headers }
      );
      if (agentsRes.ok) {
        const agentsBody = await agentsRes.json();
        const agents: { id: number; name: string; email: string }[] = agentsBody.users || [];
        agentMap = Object.fromEntries(
          agents.map((a) => [a.id, { name: a.name, email: a.email }])
        );
      }
    } catch {
      // Non-critical
    }

    // Transform to canonical format
    const tickets = rawTickets.map((t) => {
      const agent = t.assignee_id ? agentMap[t.assignee_id] : null;
      return {
        id: `ZD-${t.id}`,
        external_id: String(t.id),
        subject: t.subject || "(No subject)",
        description: t.description || "",
        status: STATUS_MAP[t.status] || "open",
        priority: PRIORITY_MAP[t.priority || "normal"] || "p3",
        category: t.type || "General",
        source: "zendesk",
        requester_name: t.requester?.name || "Unknown",
        requester_email: t.requester?.email || "",
        assigned_agent_name: agent?.name || null,
        assigned_agent_email: agent?.email || null,
        assigned_agent_id: t.assignee_id ? String(t.assignee_id) : null,
        created_at: t.created_at,
        updated_at: t.updated_at,
        tags: t.tags || [],
      };
    });

    // Compute stats
    const stats = {
      totalTickets: tickets.length,
      openTickets: tickets.filter((t) => t.status === "open").length,
      pendingTickets: tickets.filter((t) => t.status === "pending").length,
      resolvedTickets: tickets.filter(
        (t) => t.status === "resolved" || t.status === "closed"
      ).length,
    };

    return NextResponse.json({ tickets, stats });
  } catch (error: unknown) {
    console.error("Zendesk sync error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to sync from Zendesk";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
