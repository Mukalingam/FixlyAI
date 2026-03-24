import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient, createServerSupabaseClient } from "@/lib/supabase/server";

// GET - Load messages for a conversation
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const sessionClient = await createServerSupabaseClient();
    const { data: { user } } = await sessionClient.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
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

    // Try with feedback column first, fall back without it
    let messages;
    const { data, error } = await supabase
      .from("chat_messages")
      .select("id, role, content, feedback, created_at")
      .eq("conversation_id", id)
      .order("created_at", { ascending: true });

    if (error && error.code === "42703") {
      // feedback column doesn't exist yet — query without it
      const { data: fallback, error: fbError } = await supabase
        .from("chat_messages")
        .select("id, role, content, created_at")
        .eq("conversation_id", id)
        .order("created_at", { ascending: true });
      if (fbError) throw fbError;
      messages = (fallback ?? []).map((m: Record<string, unknown>) => ({ ...m, feedback: null }));
    } else if (error) {
      throw error;
    } else {
      messages = data ?? [];
    }

    return NextResponse.json({ messages });
  } catch (error: unknown) {
    console.error("Load messages error:", error);
    const message = error instanceof Error ? error.message : "Failed to load messages";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// PATCH - Add messages to a conversation + update title
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const sessionClient = await createServerSupabaseClient();
    const { data: { user } } = await sessionClient.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const body = await request.json();
    const { messages, title, feedback } = body;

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

    // Update feedback on a specific message (skip silently if column missing)
    if (feedback) {
      const { messageId, type } = feedback;
      const { error: fbError } = await supabase
        .from("chat_messages")
        .update({ feedback: type })
        .eq("id", messageId)
        .eq("conversation_id", id);
      if (fbError && fbError.code !== "42703") throw fbError;
    }

    // Append new messages
    if (messages && messages.length > 0) {
      const rows = messages.map((m: { role: string; content: string }, idx: number) => ({
        conversation_id: id,
        role: m.role,
        content: m.content,
        created_at: new Date(Date.now() + idx).toISOString(),
      }));

      const { error: msgError } = await supabase.from("chat_messages").insert(rows);
      if (msgError) throw msgError;
    }

    // Update conversation title and timestamp
    const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (title) update.title = title;

    await supabase.from("chat_conversations").update(update).eq("id", id);

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Update conversation error:", error);
    const message = error instanceof Error ? error.message : "Failed to update conversation";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
