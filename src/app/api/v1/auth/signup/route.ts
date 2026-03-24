import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password, full_name, org_name, org_size } = body;

    if (!email || !password || !full_name || !org_name) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      );
    }

    const supabase = createServiceRoleClient();

    // 1. Create user
    const { data: authData, error: authError } =
      await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name },
      });

    if (authError) throw authError;
    if (!authData.user) throw new Error("Failed to create user");

    // 2. Create organization
    const slug = org_name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const { data: orgData, error: orgError } = await supabase
      .from("organizations")
      .insert({ name: org_name, slug: slug + "-" + Date.now(), size: org_size })
      .select()
      .single();

    if (orgError) throw orgError;

    // 3. Create profile
    const { error: profileError } = await supabase.from("profiles").insert({
      id: authData.user.id,
      organization_id: orgData.id,
      email,
      full_name,
      role: "owner",
      permissions: null,
    });

    if (profileError) throw profileError;

    return NextResponse.json({
      user: { id: authData.user.id, email },
      organization: { id: orgData.id, name: org_name },
    });
  } catch (error: unknown) {
    console.error("Signup error:", error);
    const message =
      error instanceof Error ? error.message : "Signup failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
