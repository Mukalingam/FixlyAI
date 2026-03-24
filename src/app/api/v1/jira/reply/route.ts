import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { ticket_id, body, domain, email, api_token } =
      await request.json();

    if (!ticket_id || !body || !domain || !email || !api_token) {
      return NextResponse.json(
        {
          error: "ticket_id, body, domain, email, and api_token are required",
        },
        { status: 400 }
      );
    }

    // Extract Jira issue key from our formatted ID (e.g. "JIRA-PROJ-123" -> "PROJ-123")
    const issueKey = String(ticket_id).replace(/^JIRA-/i, "");

    const cleanDomain = domain
      .replace(/^https?:\/\//, "")
      .replace(/\.atlassian\.net.*$/, "")
      .replace(/\/$/, "");

    const baseUrl = `https://${cleanDomain}.atlassian.net/rest/api/3`;
    const headers = {
      Authorization:
        "Basic " + Buffer.from(`${email}:${api_token}`).toString("base64"),
      "Content-Type": "application/json",
      Accept: "application/json",
    };

    // Strip HTML tags for Jira ADF (Atlassian Document Format) — Jira v3 uses ADF, not HTML
    const plainText = body.replace(/<[^>]*>/g, "").trim();

    // Jira v3 uses ADF for comments
    const adfBody = {
      version: 1,
      type: "doc",
      content: plainText.split(/\n\n+/).map((paragraph: string) => ({
        type: "paragraph",
        content: paragraph
          .trim()
          .split(/\n/)
          .flatMap((line: string, i: number, arr: string[]) => {
            const nodes: Array<{ type: string; text?: string }> = [
              { type: "text", text: line },
            ];
            if (i < arr.length - 1) {
              nodes.push({ type: "hardBreak" });
            }
            return nodes;
          }),
      })),
    };

    const res = await fetch(`${baseUrl}/issue/${issueKey}/comment`, {
      method: "POST",
      headers,
      body: JSON.stringify({ body: adfBody }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return NextResponse.json(
        {
          error: `Jira API error: HTTP ${res.status} ${errText.slice(0, 300)}`,
        },
        { status: 502 }
      );
    }

    const data = await res.json();
    return NextResponse.json({ success: true, comment_id: data.id });
  } catch (error: unknown) {
    console.error("Jira reply error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to send reply";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
