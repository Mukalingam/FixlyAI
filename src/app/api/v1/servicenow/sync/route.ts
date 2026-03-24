import { NextRequest, NextResponse } from "next/server";

interface ServiceNowIncident {
  number: string;
  sys_id: string;
  short_description: string;
  description: string;
  state: string;
  impact: string;
  urgency: string;
  category: string;
  caller_id: { display_value?: string } | string;
  sys_created_on: string;
  sys_updated_on: string;
  opened_by: { display_value?: string } | string;
}

const STATE_MAP: Record<string, string> = {
  New: "open",
  "In Progress": "pending",
  Active: "pending",
  "On Hold": "pending",
  Resolved: "resolved",
  Closed: "closed",
  Canceled: "closed",
};

function mapPriority(impact: string, urgency: string): string {
  // ServiceNow uses 1=High, 2=Medium, 3=Low for both impact and urgency
  const impactNum = parseInt(impact, 10) || 3;
  const urgencyNum = parseInt(urgency, 10) || 3;
  const score = Math.min(impactNum, urgencyNum);
  if (score <= 1) return "p1";
  if (score <= 2) return "p2";
  if (score <= 3) return "p3";
  return "p4";
}

function extractDisplayValue(
  field: { display_value?: string } | string | null | undefined
): string {
  if (!field) return "";
  if (typeof field === "string") return field;
  return field.display_value || "";
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    let instance = searchParams.get("instance") || "";
    const username = searchParams.get("username") || "";
    const password = searchParams.get("password") || "";

    if (!instance || !username || !password) {
      return NextResponse.json(
        { error: "instance, username, and password are required" },
        { status: 400 }
      );
    }

    // Clean up instance
    instance = instance
      .replace(/^https?:\/\//, "")
      .replace(/\.service-now\.com.*$/, "")
      .replace(/\/$/, "");

    const baseUrl = `https://${instance}.service-now.com/api/now/table`;
    const headers = {
      Authorization:
        "Basic " +
        Buffer.from(`${username}:${password}`).toString("base64"),
      "Content-Type": "application/json",
      Accept: "application/json",
    };

    // Fetch incidents (up to 100, sorted by creation date descending)
    const incidentsRes = await fetch(
      `${baseUrl}/incident?sysparm_limit=100&sysparm_display_value=true&sysparm_query=ORDERBYDESCsys_created_on`,
      { headers }
    );

    if (!incidentsRes.ok) {
      const errText = await incidentsRes.text().catch(() => "");
      return NextResponse.json(
        {
          error: `ServiceNow API error: HTTP ${incidentsRes.status} ${errText.slice(0, 200)}`,
        },
        { status: 502 }
      );
    }

    const body = await incidentsRes.json();
    const rawIncidents: ServiceNowIncident[] = body.result || [];

    // Transform to canonical format
    const tickets = rawIncidents.map((inc) => {
      const callerName = extractDisplayValue(inc.caller_id) || extractDisplayValue(inc.opened_by);

      return {
        id: `SN-${inc.number}`,
        external_id: inc.number || inc.sys_id,
        subject: inc.short_description || "(No description)",
        description: inc.description || "",
        status: STATE_MAP[inc.state] || "open",
        priority: mapPriority(inc.impact, inc.urgency),
        category: inc.category || "General",
        source: "servicenow",
        requester_name: callerName || "Unknown",
        requester_email: "",
        created_at: inc.sys_created_on,
        updated_at: inc.sys_updated_on,
        tags: [] as string[],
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
    console.error("ServiceNow sync error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to sync from ServiceNow";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
