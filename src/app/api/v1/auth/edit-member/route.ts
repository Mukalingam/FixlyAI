import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient, createServerSupabaseClient } from "@/lib/supabase/server";

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { member_id, role, permissions } = body;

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

    // Verify requester is owner/admin in the same org
    const { data: requesterProfile } = await supabase
      .from("profiles")
      .select("organization_id, role")
      .eq("id", user.id)
      .single();

    if (!requesterProfile || !["owner", "admin"].includes(requesterProfile.role)) {
      return NextResponse.json({ error: "Only owners and admins can edit members" }, { status: 403 });
    }

    // Verify target member is in the same org
    const { data: memberProfile } = await supabase
      .from("profiles")
      .select("organization_id, role")
      .eq("id", member_id)
      .single();

    if (!memberProfile || memberProfile.organization_id !== requesterProfile.organization_id) {
      return NextResponse.json({ error: "Member not found in your organization" }, { status: 404 });
    }

    // Cannot edit owner role
    if (memberProfile.role === "owner") {
      return NextResponse.json({ error: "Cannot modify the owner's role" }, { status: 403 });
    }

    // Build update object
    const update: Record<string, unknown> = {};
    if (role) {
      const validRoles = ["admin", "manager", "agent", "viewer"];
      if (!validRoles.includes(role)) {
        return NextResponse.json({ error: `Invalid role. Must be one of: ${validRoles.join(", ")}` }, { status: 400 });
      }
      update.role = role;
      // Admins get null permissions (full access)
      if (role === "admin") {
        update.permissions = null;
      }
    }
    if (permissions !== undefined) {
      update.permissions = permissions;
    }

    const { error: updateError } = await supabase
      .from("profiles")
      .update(update)
      .eq("id", member_id);

    if (updateError) throw updateError;

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Edit member error:", error);
    const message = error instanceof Error ? error.message : "Failed to update member";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
