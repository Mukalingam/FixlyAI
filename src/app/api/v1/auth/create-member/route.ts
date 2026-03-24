import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient, createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password, full_name, role, permissions } = body;
    let { inviter_id } = body;

    if (!email || !password || !full_name || !role) {
      return NextResponse.json(
        { error: "email, password, full_name, and role are required" },
        { status: 400 }
      );
    }

    // If inviter_id not provided, get it from the session cookie
    if (!inviter_id) {
      try {
        const sessionClient = await createServerSupabaseClient();
        const { data: { user: sessionUser } } = await sessionClient.auth.getUser();
        inviter_id = sessionUser?.id;
      } catch {
        // Session lookup failed
      }
    }

    if (!inviter_id) {
      return NextResponse.json(
        { error: "Authentication required. Please log in and try again." },
        { status: 401 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    const validRoles = ["admin", "manager", "agent", "viewer"];
    if (!validRoles.includes(role)) {
      return NextResponse.json(
        { error: `Invalid role. Must be one of: ${validRoles.join(", ")}` },
        { status: 400 }
      );
    }

    const supabase = createServiceRoleClient();

    // 1. Look up the inviter's profile to get their organization_id
    const { data: inviterProfile, error: profileError } = await supabase
      .from("profiles")
      .select("organization_id, role")
      .eq("id", inviter_id)
      .single();

    if (profileError || !inviterProfile) {
      console.error("Profile lookup failed:", profileError?.message, "inviter_id:", inviter_id);
      return NextResponse.json(
        { error: "Could not find your organization profile. Please ensure your account setup is complete." },
        { status: 400 }
      );
    }

    // Only owners and admins can create members
    if (!["owner", "admin"].includes(inviterProfile.role)) {
      return NextResponse.json(
        { error: `Only owners and admins can create team members. Your current role is "${inviterProfile.role}".` },
        { status: 403 }
      );
    }

    const orgId = inviterProfile.organization_id;

    // 2. Create the user in Supabase Auth
    const { data: authData, error: authError } =
      await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name },
      });

    if (authError) {
      // Handle duplicate email
      if (authError.message?.includes("already been registered")) {
        return NextResponse.json(
          { error: "A user with this email already exists" },
          { status: 409 }
        );
      }
      throw authError;
    }

    if (!authData.user) {
      throw new Error("Failed to create user account");
    }

    // 3. Create profile linked to the same organization
    // Admins get all access (null permissions = full access), others get explicit permissions
    const memberPermissions = role === "admin" ? null : (permissions || null);

    const { error: newProfileError } = await supabase.from("profiles").insert({
      id: authData.user.id,
      organization_id: orgId,
      email,
      full_name,
      role,
      permissions: memberPermissions,
    });

    if (newProfileError) {
      // Rollback: delete the auth user if profile creation fails
      await supabase.auth.admin.deleteUser(authData.user.id);
      throw newProfileError;
    }

    return NextResponse.json({
      success: true,
      member: {
        id: authData.user.id,
        email,
        full_name,
        role,
        organization_id: orgId,
      },
    });
  } catch (error: unknown) {
    console.error("Create member error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to create team member";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
