import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient, createServerSupabaseClient } from "@/lib/supabase/server";

export async function DELETE(request: NextRequest) {
  try {
    const { member_id } = await request.json();

    if (!member_id) {
      return NextResponse.json({ error: "member_id is required" }, { status: 400 });
    }

    // Get the requesting user from session
    const sessionClient = await createServerSupabaseClient();
    const { data: { user } } = await sessionClient.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const supabase = createServiceRoleClient();

    // Verify requester is owner/admin
    const { data: requesterProfile } = await supabase
      .from("profiles")
      .select("organization_id, role")
      .eq("id", user.id)
      .single();

    if (!requesterProfile || !["owner", "admin"].includes(requesterProfile.role)) {
      return NextResponse.json({ error: "Only owners and admins can remove members" }, { status: 403 });
    }

    // Verify target is in same org and not the owner
    const { data: memberProfile } = await supabase
      .from("profiles")
      .select("organization_id, role")
      .eq("id", member_id)
      .single();

    if (!memberProfile || memberProfile.organization_id !== requesterProfile.organization_id) {
      return NextResponse.json({ error: "Member not found in your organization" }, { status: 404 });
    }

    if (memberProfile.role === "owner") {
      return NextResponse.json({ error: "Cannot remove the organization owner" }, { status: 403 });
    }

    // Cannot remove yourself
    if (member_id === user.id) {
      return NextResponse.json({ error: "Cannot remove yourself" }, { status: 400 });
    }

    // Delete profile first (CASCADE will handle related data)
    await supabase.from("profiles").delete().eq("id", member_id);

    // Delete the auth user
    await supabase.auth.admin.deleteUser(member_id);

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Delete member error:", error);
    const message = error instanceof Error ? error.message : "Failed to remove member";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
