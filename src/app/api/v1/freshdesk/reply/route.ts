import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { ticket_id, body, domain, api_key } = await request.json();

    if (!ticket_id || !body || !domain || !api_key) {
      return NextResponse.json(
        { error: "ticket_id, body, domain, and api_key are required" },
        { status: 400 }
      );
    }

    // Extract numeric Freshdesk ID from our formatted ID (e.g. "FD-123" -> "123")
    const numericId = String(ticket_id).replace(/^FD-/i, "");

    const cleanDomain = domain
      .replace(/^https?:\/\//, "")
      .replace(/\.freshdesk\.com.*$/, "")
      .replace(/\.myfreshworks\.com.*$/, "")
      .replace(/\/$/, "");

    const baseUrl = `https://${cleanDomain}.freshdesk.com/api/v2`;
    const headers = {
      Authorization: "Basic " + Buffer.from(api_key + ":X").toString("base64"),
      "Content-Type": "application/json",
    };

    // Convert plain text to HTML if the body doesn't already contain HTML tags
    let htmlBody = body;
    if (!/<[a-z][\s\S]*>/i.test(body)) {
      htmlBody = body
        .split(/\n\n+/)
        .map((block: string) => {
          const trimmed = block.trim();
          // Check if block is a bullet list (lines starting with •, -, or *)
          const lines = trimmed.split(/\n/);
          const isList = lines.every(
            (l: string) => /^\s*[•\-*]\s/.test(l) || l.trim() === ""
          );
          if (isList) {
            const items = lines
              .filter((l: string) => l.trim())
              .map((l: string) => `<li>${l.replace(/^\s*[•\-*]\s*/, "")}</li>`)
              .join("");
            return `<ul>${items}</ul>`;
          }
          // Regular paragraph — convert single newlines to <br>
          return `<p>${trimmed.replace(/\n/g, "<br>")}</p>`;
        })
        .filter(Boolean)
        .join("");
    }

    // Send reply to the ticket
    const res = await fetch(`${baseUrl}/tickets/${numericId}/reply`, {
      method: "POST",
      headers,
      body: JSON.stringify({ body: htmlBody }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return NextResponse.json(
        { error: `Freshdesk API error: HTTP ${res.status} ${errText.slice(0, 300)}` },
        { status: 502 }
      );
    }

    const data = await res.json();
    return NextResponse.json({ success: true, reply_id: data.id });
  } catch (error: unknown) {
    console.error("Freshdesk reply error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to send reply";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
