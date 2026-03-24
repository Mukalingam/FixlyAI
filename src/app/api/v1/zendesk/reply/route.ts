import { NextRequest, NextResponse } from "next/server";

function toHtml(text: string): string {
  if (/<[a-z][\s\S]*>/i.test(text)) return text;
  return text
    .split(/\n\n+/)
    .map((block) => {
      const trimmed = block.trim();
      const lines = trimmed.split(/\n/);
      const isList = lines.every(
        (l) => /^\s*[•\-*]\s/.test(l) || l.trim() === ""
      );
      if (isList) {
        const items = lines
          .filter((l) => l.trim())
          .map((l) => `<li>${l.replace(/^\s*[•\-*]\s*/, "")}</li>`)
          .join("");
        return `<ul>${items}</ul>`;
      }
      return `<p>${trimmed.replace(/\n/g, "<br>")}</p>`;
    })
    .filter(Boolean)
    .join("");
}

export async function POST(request: NextRequest) {
  try {
    const { ticket_id, body, subdomain, email, api_token } =
      await request.json();

    if (!ticket_id || !body || !subdomain || !email || !api_token) {
      return NextResponse.json(
        {
          error:
            "ticket_id, body, subdomain, email, and api_token are required",
        },
        { status: 400 }
      );
    }

    const numericId = String(ticket_id).replace(/^ZD-/i, "");

    const cleanSubdomain = subdomain
      .replace(/^https?:\/\//, "")
      .replace(/\.zendesk\.com.*$/, "")
      .replace(/\/$/, "");

    const baseUrl = `https://${cleanSubdomain}.zendesk.com/api/v2`;
    const headers = {
      Authorization:
        "Basic " +
        Buffer.from(`${email}/token:${api_token}`).toString("base64"),
      "Content-Type": "application/json",
    };

    const htmlBody = toHtml(body);

    // Zendesk uses tickets/{id} with a comment update
    const res = await fetch(`${baseUrl}/tickets/${numericId}.json`, {
      method: "PUT",
      headers,
      body: JSON.stringify({
        ticket: {
          comment: {
            body: htmlBody,
            html_body: htmlBody,
            public: true,
          },
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return NextResponse.json(
        {
          error: `Zendesk API error: HTTP ${res.status} ${errText.slice(0, 300)}`,
        },
        { status: 502 }
      );
    }

    const data = await res.json();
    return NextResponse.json({
      success: true,
      ticket_id: data.ticket?.id,
    });
  } catch (error: unknown) {
    console.error("Zendesk reply error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to send reply";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
