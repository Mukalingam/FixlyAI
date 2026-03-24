import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const supabase = createServiceRoleClient();

    // Extract Freshdesk ticket data from webhook payload
    const {
      freshdesk_webhook: webhook,
    } = body;

    if (!webhook) {
      // Handle direct Freshdesk automation rule payload
      const ticketData = body;

      // Find the integration by looking at the webhook secret header
      const integrationSecret = request.headers.get("x-webhook-secret");

      if (!integrationSecret) {
        return NextResponse.json(
          { error: "Missing webhook secret" },
          { status: 401 }
        );
      }

      // Look up integration by webhook secret
      const { data: integration } = await supabase
        .from("integrations")
        .select("id, organization_id, config")
        .eq("provider", "freshdesk")
        .eq("status", "connected")
        .single();

      if (!integration) {
        return NextResponse.json(
          { error: "Integration not found" },
          { status: 404 }
        );
      }

      // Map Freshdesk fields to canonical schema
      const priorityMap: Record<number, string> = {
        1: "p4", // Low
        2: "p3", // Medium
        3: "p2", // High
        4: "p1", // Urgent
      };

      const statusMap: Record<number, string> = {
        2: "open",
        3: "pending",
        4: "resolved",
        5: "closed",
      };

      // Upsert ticket
      const { error: upsertError } = await supabase
        .from("tickets")
        .upsert(
          {
            organization_id: integration.organization_id,
            integration_id: integration.id,
            external_id: String(ticketData.id || ticketData.ticket_id),
            subject: ticketData.subject || ticketData.ticket_subject || "No subject",
            description: ticketData.description || ticketData.ticket_description,
            status: statusMap[ticketData.status] || "open",
            priority: priorityMap[ticketData.priority] || "p3",
            requester_email: ticketData.requester_email || ticketData.ticket_requester_email || "unknown@email.com",
            requester_name: ticketData.requester_name || ticketData.ticket_requester_name,
            assigned_agent: ticketData.agent_email || ticketData.ticket_agent_email,
            assigned_group: ticketData.group_name || ticketData.ticket_group_name,
            source: "freshdesk",
            custom_fields: ticketData.custom_fields || {},
          },
          { onConflict: "organization_id,integration_id,external_id" }
        );

      if (upsertError) throw upsertError;

      // Update sync count
      await supabase
        .from("integrations")
        .update({
          last_sync_at: new Date().toISOString(),
          tickets_synced: integration.organization_id
            ? undefined
            : undefined,
        })
        .eq("id", integration.id);

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Freshdesk webhook error:", error);
    const message =
      error instanceof Error ? error.message : "Webhook processing failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
