import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient, createServerSupabaseClient } from "@/lib/supabase/server";

// GET - List all conversations for the current user
export async function GET() {
  try {
    const sessionClient = await createServerSupabaseClient();
    const { data: { user } } = await sessionClient.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const supabase = createServiceRoleClient();

    const { data: conversations, error } = await supabase
      .from("chat_conversations")
      .select("id, title, updated_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false });

    if (error) throw error;

    // Get the last message preview for each conversation
    const convIds = (conversations ?? []).map((c: { id: string }) => c.id);
    let previews: Record<string, string> = {};

    if (convIds.length > 0) {
      // Get last message per conversation using a query
      const { data: lastMessages } = await supabase
        .from("chat_messages")
        .select("conversation_id, content")
        .in("conversation_id", convIds)
        .order("created_at", { ascending: false });

      if (lastMessages) {
        const seen = new Set<string>();
        for (const msg of lastMessages) {
          if (!seen.has(msg.conversation_id)) {
            previews[msg.conversation_id] = msg.content.slice(0, 100);
            seen.add(msg.conversation_id);
          }
        }
      }
    }

    const result = (conversations ?? []).map((c: { id: string; title: string; updated_at: string }) => ({
      id: c.id,
      title: c.title,
      preview: previews[c.id] || "Empty conversation",
      updatedAt: new Date(c.updated_at).getTime(),
    }));

    return NextResponse.json({ conversations: result });
  } catch (error: unknown) {
    console.error("List conversations error:", error);
    const message = error instanceof Error ? error.message : "Failed to load conversations";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST - Create a new conversation
export async function POST(request: NextRequest) {
  try {
    const sessionClient = await createServerSupabaseClient();
    const { data: { user } } = await sessionClient.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const body = await request.json();
    const { title, messages } = body;

    const supabase = createServiceRoleClient();

    // Get user's org
    const { data: profile } = await supabase
      .from("profiles")
      .select("organization_id")
      .eq("id", user.id)
      .single();

    // Create conversation
    const { data: conversation, error: convError } = await supabase
      .from("chat_conversations")
      .insert({
        user_id: user.id,
        organization_id: profile?.organization_id || null,
        title: title || "New Chat",
      })
      .select("id")
      .single();

    if (convError) throw convError;

    // Insert messages if provided
    if (messages && messages.length > 0) {
      const rows = messages.map((m: { role: string; content: string; feedback?: string }, idx: number) => ({
        conversation_id: conversation.id,
        role: m.role,
        content: m.content,
        feedback: m.feedback || null,
        created_at: new Date(Date.now() + idx).toISOString(),
      }));

      const { error: msgError } = await supabase.from("chat_messages").insert(rows);
      if (msgError) throw msgError;
    }

    return NextResponse.json({ id: conversation.id });
  } catch (error: unknown) {
    console.error("Create conversation error:", error);
    const message = error instanceof Error ? error.message : "Failed to create conversation";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// DELETE - Delete a conversation
export async function DELETE(request: NextRequest) {
  try {
    const sessionClient = await createServerSupabaseClient();
    const { data: { user } } = await sessionClient.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const { id } = await request.json();
    if (!id) {
      return NextResponse.json({ error: "Conversation id required" }, { status: 400 });
    }

    const supabase = createServiceRoleClient();

    // Verify ownership
    const { data: conv } = await supabase
      .from("chat_conversations")
      .select("user_id")
      .eq("id", id)
      .single();

    if (!conv || conv.user_id !== user.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    // Delete (CASCADE handles messages)
    const { error } = await supabase.from("chat_conversations").delete().eq("id", id);
    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Delete conversation error:", error);
    const message = error instanceof Error ? error.message : "Failed to delete conversation";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
