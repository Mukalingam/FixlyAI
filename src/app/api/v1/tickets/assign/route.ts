import { NextRequest, NextResponse } from "next/server";

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { ticket_id, agent_id, agent_name, agent_email, provider, credentials } = body;

    if (!ticket_id || !agent_id || !provider || !credentials) {
      return NextResponse.json(
        { error: "ticket_id, agent_id, provider, and credentials are required" },
        { status: 400 }
      );
    }

    // Extract the numeric external ID from our formatted ID (e.g. "FD-123" → "123")
    const externalId = String(ticket_id).replace(/^(FD|ZD|JR|SN)-/i, "");

    if (provider === "freshdesk") {
      const { domain, api_key } = credentials;
      if (!domain || !api_key) {
        return NextResponse.json({ error: "Freshdesk domain and api_key required" }, { status: 400 });
      }

      const cleanDomain = domain
        .replace(/^https?:\/\//, "")
        .replace(/\.freshdesk\.com.*$/, "")
        .replace(/\.myfreshworks\.com.*$/, "")
        .replace(/\/$/, "");

      const res = await fetch(
        `https://${cleanDomain}.freshdesk.com/api/v2/tickets/${externalId}`,
        {
          method: "PUT",
          headers: {
            Authorization: "Basic " + Buffer.from(api_key + ":X").toString("base64"),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ responder_id: Number(agent_id) }),
        }
      );

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        return NextResponse.json(
          { error: `Freshdesk update failed: HTTP ${res.status} ${errText.slice(0, 200)}` },
          { status: 502 }
        );
      }

      return NextResponse.json({
        success: true,
        ticket_id,
        assigned_to: { id: agent_id, name: agent_name, email: agent_email },
      });
    }

    if (provider === "zendesk") {
      const { subdomain, email, api_token } = credentials;
      if (!subdomain || !email || !api_token) {
        return NextResponse.json({ error: "Zendesk subdomain, email, and api_token required" }, { status: 400 });
      }

      const cleanSubdomain = subdomain
        .replace(/^https?:\/\//, "")
        .replace(/\.zendesk\.com.*$/, "")
        .replace(/\/$/, "");

      const res = await fetch(
        `https://${cleanSubdomain}.zendesk.com/api/v2/tickets/${externalId}.json`,
        {
          method: "PUT",
          headers: {
            Authorization:
              "Basic " + Buffer.from(`${email}/token:${api_token}`).toString("base64"),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ ticket: { assignee_id: Number(agent_id) } }),
        }
      );

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        return NextResponse.json(
          { error: `Zendesk update failed: HTTP ${res.status} ${errText.slice(0, 200)}` },
          { status: 502 }
        );
      }

      return NextResponse.json({
        success: true,
        ticket_id,
        assigned_to: { id: agent_id, name: agent_name, email: agent_email },
      });
    }

    return NextResponse.json({ error: `Unsupported provider: ${provider}` }, { status: 400 });
  } catch (error: unknown) {
    console.error("Ticket assign error:", error);
    const message = error instanceof Error ? error.message : "Failed to assign ticket";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
