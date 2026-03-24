import { NextRequest, NextResponse } from "next/server";

interface FreshdeskTicket {
  id: number;
  subject: string;
  description_text: string;
  status: number;
  priority: number;
  type: string | null;
  requester_id: number;
  responder_id: number | null;
  group_id: number | null;
  source: number;
  created_at: string;
  updated_at: string;
  due_by: string;
  tags: string[];
  custom_fields: Record<string, unknown>;
  requester?: { name: string; email: string };
}

interface FreshdeskAgent {
  id: number;
  contact: { name: string; email: string };
}

const STATUS_MAP: Record<number, string> = {
  2: "open",
  3: "pending",
  4: "resolved",
  5: "closed",
};

const PRIORITY_MAP: Record<number, string> = {
  1: "p4",
  2: "p3",
  3: "p2",
  4: "p1",
};

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    let domain = searchParams.get("domain") || "";
    const apiKey = searchParams.get("api_key") || "";

    if (!domain || !apiKey) {
      return NextResponse.json(
        { error: "domain and api_key are required" },
        { status: 400 }
      );
    }

    // Clean up domain
    domain = domain
      .replace(/^https?:\/\//, "")
      .replace(/\.freshdesk\.com.*$/, "")
      .replace(/\.myfreshworks\.com.*$/, "")
      .replace(/\/$/, "");

    const baseUrl = `https://${domain}.freshdesk.com/api/v2`;
    const headers = {
      Authorization: "Basic " + Buffer.from(apiKey + ":X").toString("base64"),
      "Content-Type": "application/json",
    };

    // Fetch tickets (up to 100, sorted by creation date descending)
    const ticketsRes = await fetch(
      `${baseUrl}/tickets?per_page=100&order_by=created_at&order_type=desc&include=requester`,
      { headers }
    );

    if (!ticketsRes.ok) {
      const errText = await ticketsRes.text().catch(() => "");
      return NextResponse.json(
        { error: `Freshdesk API error: HTTP ${ticketsRes.status} ${errText.slice(0, 200)}` },
        { status: 502 }
      );
    }

    const rawTickets: FreshdeskTicket[] = await ticketsRes.json();

    // Fetch agents to resolve responder_id → agent name/email
    let agentMap: Record<number, { name: string; email: string }> = {};
    try {
      const agentsRes = await fetch(`${baseUrl}/agents`, { headers });
      if (agentsRes.ok) {
        const agents: FreshdeskAgent[] = await agentsRes.json();
        agentMap = Object.fromEntries(
          agents.map((a) => [a.id, { name: a.contact.name, email: a.contact.email }])
        );
      }
    } catch {
      // Non-critical — continue without agent names
    }

    // Transform to our canonical format
    const tickets = rawTickets.map((t) => {
      const agent = t.responder_id ? agentMap[t.responder_id] : null;
      return {
        id: `FD-${t.id}`,
        external_id: String(t.id),
        subject: t.subject || "(No subject)",
        description: t.description_text || "",
        status: STATUS_MAP[t.status] || "open",
        priority: PRIORITY_MAP[t.priority] || "p3",
        category: t.type || "General",
        source: "freshdesk",
        requester_name: t.requester?.name || "Unknown",
        requester_email: t.requester?.email || "",
        assigned_agent_name: agent?.name || null,
        assigned_agent_email: agent?.email || null,
        assigned_agent_id: t.responder_id ? String(t.responder_id) : null,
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
    console.error("Freshdesk sync error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to sync from Freshdesk";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
