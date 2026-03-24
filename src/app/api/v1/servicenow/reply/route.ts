import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { ticket_id, body, instance, username, password } =
      await request.json();

    if (!ticket_id || !body || !instance || !username || !password) {
      return NextResponse.json(
        {
          error:
            "ticket_id, body, instance, username, and password are required",
        },
        { status: 400 }
      );
    }

    // Extract ServiceNow incident number from our formatted ID (e.g. "SN-INC0010001" -> "INC0010001")
    const incidentNumber = String(ticket_id).replace(/^SN-/i, "");

    const cleanInstance = instance
      .replace(/^https?:\/\//, "")
      .replace(/\.service-now\.com.*$/, "")
      .replace(/\/$/, "");

    const baseUrl = `https://${cleanInstance}.service-now.com/api/now/table`;
    const headers = {
      Authorization:
        "Basic " +
        Buffer.from(`${username}:${password}`).toString("base64"),
      "Content-Type": "application/json",
      Accept: "application/json",
    };

    // Strip HTML tags for ServiceNow work notes (plain text)
    const plainText = body.replace(/<[^>]*>/g, "").trim();

    // First, find the sys_id for the incident number
    const lookupRes = await fetch(
      `${baseUrl}/incident?sysparm_query=number=${encodeURIComponent(incidentNumber)}&sysparm_limit=1&sysparm_fields=sys_id`,
      { headers }
    );

    if (!lookupRes.ok) {
      const errText = await lookupRes.text().catch(() => "");
      return NextResponse.json(
        {
          error: `ServiceNow lookup error: HTTP ${lookupRes.status} ${errText.slice(0, 300)}`,
        },
        { status: 502 }
      );
    }

    const lookupData = await lookupRes.json();
    const sysId = lookupData.result?.[0]?.sys_id;

    if (!sysId) {
      return NextResponse.json(
        { error: `Incident ${incidentNumber} not found in ServiceNow` },
        { status: 404 }
      );
    }

    // Add a comment (customer-visible) to the incident
    const res = await fetch(`${baseUrl}/incident/${sysId}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({
        comments: plainText,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return NextResponse.json(
        {
          error: `ServiceNow API error: HTTP ${res.status} ${errText.slice(0, 300)}`,
        },
        { status: 502 }
      );
    }

    const data = await res.json();
    return NextResponse.json({
      success: true,
      sys_id: data.result?.sys_id,
    });
  } catch (error: unknown) {
    console.error("ServiceNow reply error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to send reply";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
