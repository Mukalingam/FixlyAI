import { NextRequest, NextResponse } from "next/server";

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

    const res = await fetch(`${baseUrl}/users.json?role=agent&per_page=100`, { headers });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return NextResponse.json(
        { error: `Zendesk API error: HTTP ${res.status} ${errText.slice(0, 200)}` },
        { status: 502 }
      );
    }

    const body = await res.json();
    const rawAgents: {
      id: number;
      name: string;
      email: string;
      active: boolean;
      role: string;
      default_group_id: number | null;
    }[] = body.users || [];

    const agents = rawAgents.map((a) => ({
      id: String(a.id),
      name: a.name,
      email: a.email,
      active: a.active,
      role: a.role,
      job_title: null,
      group_ids: a.default_group_id ? [a.default_group_id] : [],
      source: "zendesk",
    }));

    return NextResponse.json({ agents });
  } catch (error: unknown) {
    console.error("Zendesk agents error:", error);
    const message = error instanceof Error ? error.message : "Failed to fetch agents";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
