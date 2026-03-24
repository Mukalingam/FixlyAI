import { NextResponse } from "next/server";
import { createServiceRoleClient, createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    // Get the requesting user from session
    const sessionClient = await createServerSupabaseClient();
    const { data: { user } } = await sessionClient.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const supabase = createServiceRoleClient();

    // Get requester's org
    const { data: requesterProfile } = await supabase
      .from("profiles")
      .select("organization_id")
      .eq("id", user.id)
      .single();

    if (!requesterProfile) {
      return NextResponse.json({ members: [] });
    }

    // Fetch all org members
    const { data: members, error } = await supabase
      .from("profiles")
      .select("id, email, full_name, role, permissions, avatar_url, created_at")
      .eq("organization_id", requesterProfile.organization_id)
      .order("created_at", { ascending: true });

    if (error) throw error;

    return NextResponse.json({ members: members ?? [] });
  } catch (error: unknown) {
    console.error("List members error:", error);
    const message = error instanceof Error ? error.message : "Failed to load members";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
