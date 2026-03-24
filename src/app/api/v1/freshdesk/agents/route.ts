import { NextRequest, NextResponse } from "next/server";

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

    const res = await fetch(`${baseUrl}/agents`, { headers });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return NextResponse.json(
        { error: `Freshdesk API error: HTTP ${res.status} ${errText.slice(0, 200)}` },
        { status: 502 }
      );
    }

    const rawAgents: {
      id: number;
      type: string;
      group_ids: number[];
      contact: { name: string; email: string; active: boolean; job_title: string | null };
    }[] = await res.json();

    const agents = rawAgents.map((a) => ({
      id: String(a.id),
      name: a.contact.name,
      email: a.contact.email,
      active: a.contact.active !== false,
      role: a.type || "support_agent",
      job_title: a.contact.job_title || null,
      group_ids: a.group_ids || [],
      source: "freshdesk",
    }));

    return NextResponse.json({ agents });
  } catch (error: unknown) {
    console.error("Freshdesk agents error:", error);
    const message = error instanceof Error ? error.message : "Failed to fetch agents";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
