import { NextRequest, NextResponse } from "next/server";

interface JiraIssue {
  key: string;
  id: string;
  fields: {
    summary: string;
    description: unknown;
    status: {
      name: string;
      statusCategory: { name: string };
    };
    priority: { name: string } | null;
    issuetype: { name: string } | null;
    reporter: { displayName: string; emailAddress: string } | null;
    created: string;
    updated: string;
    labels: string[];
  };
}

const PRIORITY_MAP: Record<string, string> = {
  Highest: "p1",
  Blocker: "p1",
  High: "p2",
  Medium: "p3",
  Low: "p4",
  Lowest: "p4",
};

const STATUS_CATEGORY_MAP: Record<string, string> = {
  "To Do": "open",
  "In Progress": "pending",
  Done: "resolved",
};

function extractDescription(desc: unknown): string {
  if (!desc) return "";
  if (typeof desc === "string") return desc;
  // Jira v3 uses ADF (Atlassian Document Format) — extract text from content nodes
  try {
    const adf = desc as { content?: Array<{ content?: Array<{ text?: string }> }> };
    return (
      adf.content
        ?.flatMap((block) => block.content?.map((inline) => inline.text || "") || [])
        .join(" ")
        .trim() || ""
    );
  } catch {
    return "";
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    let domain = searchParams.get("domain") || "";
    const email = searchParams.get("email") || "";
    const apiToken = searchParams.get("api_token") || "";

    if (!domain || !email || !apiToken) {
      return NextResponse.json(
        { error: "domain, email, and api_token are required" },
        { status: 400 }
      );
    }

    // Clean up domain
    domain = domain
      .replace(/^https?:\/\//, "")
      .replace(/\.atlassian\.net.*$/, "")
      .replace(/\/$/, "");

    const baseUrl = `https://${domain}.atlassian.net/rest/api/3`;
    const headers = {
      Authorization:
        "Basic " + Buffer.from(`${email}:${apiToken}`).toString("base64"),
      "Content-Type": "application/json",
      Accept: "application/json",
    };

    // Fetch issues (up to 100, sorted by creation date descending)
    const issuesRes = await fetch(
      `${baseUrl}/search?jql=ORDER BY created DESC&maxResults=100&fields=summary,description,status,priority,issuetype,reporter,created,updated,labels`,
      { headers }
    );

    if (!issuesRes.ok) {
      const errText = await issuesRes.text().catch(() => "");
      return NextResponse.json(
        {
          error: `Jira API error: HTTP ${issuesRes.status} ${errText.slice(0, 200)}`,
        },
        { status: 502 }
      );
    }

    const body = await issuesRes.json();
    const rawIssues: JiraIssue[] = body.issues || [];

    // Transform to canonical format
    const tickets = rawIssues.map((issue) => {
      const f = issue.fields;
      const statusCategory = f.status?.statusCategory?.name || "";
      const priorityName = f.priority?.name || "Medium";

      return {
        id: `JIRA-${issue.key}`,
        external_id: issue.key,
        subject: f.summary || "(No summary)",
        description: extractDescription(f.description),
        status: STATUS_CATEGORY_MAP[statusCategory] || "open",
        priority: PRIORITY_MAP[priorityName] || "p3",
        category: f.issuetype?.name || "General",
        source: "jira",
        requester_name: f.reporter?.displayName || "Unknown",
        requester_email: f.reporter?.emailAddress || "",
        created_at: f.created,
        updated_at: f.updated,
        tags: f.labels || [],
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
    console.error("Jira sync error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to sync from Jira";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
