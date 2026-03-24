import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const supabase = createServiceRoleClient();

    const integrationSecret = request.headers.get("x-webhook-secret");

    if (!integrationSecret) {
      return NextResponse.json(
        { error: "Missing webhook secret" },
        { status: 401 }
      );
    }

    // Look up Zendesk integration
    const { data: integration } = await supabase
      .from("integrations")
      .select("id, organization_id, config")
      .eq("provider", "zendesk")
      .eq("status", "connected")
      .single();

    if (!integration) {
      return NextResponse.json(
        { error: "Integration not found" },
        { status: 404 }
      );
    }

    const ticketData = body.ticket || body;

    // Map Zendesk priority
    const priorityMap: Record<string, string> = {
      urgent: "p1",
      high: "p2",
      normal: "p3",
      low: "p4",
    };

    // Map Zendesk status
    const statusMap: Record<string, string> = {
      new: "open",
      open: "open",
      pending: "pending",
      hold: "pending",
      solved: "resolved",
      closed: "closed",
    };

    const { error: upsertError } = await supabase
      .from("tickets")
      .upsert(
        {
          organization_id: integration.organization_id,
          integration_id: integration.id,
          external_id: String(ticketData.id),
          subject: ticketData.subject || "No subject",
          description: ticketData.description,
          status: statusMap[ticketData.status] || "open",
          priority: priorityMap[ticketData.priority] || "p3",
          requester_email: ticketData.requester?.email || ticketData.requester_email || "unknown@email.com",
          requester_name: ticketData.requester?.name || ticketData.requester_name,
          assigned_agent: ticketData.assignee?.email || ticketData.assignee_email,
          assigned_group: ticketData.group?.name || ticketData.group_name,
          source: "zendesk",
          custom_fields: ticketData.custom_fields || {},
        },
        { onConflict: "organization_id,integration_id,external_id" }
      );

    if (upsertError) throw upsertError;

    await supabase
      .from("integrations")
      .update({ last_sync_at: new Date().toISOString() })
      .eq("id", integration.id);

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Zendesk webhook error:", error);
    const message =
      error instanceof Error ? error.message : "Webhook processing failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
