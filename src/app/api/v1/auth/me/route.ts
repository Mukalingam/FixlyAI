import { NextResponse } from "next/server";
import { createServerSupabaseClient, createServiceRoleClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    // 1. Get the authenticated user from cookies
    const sessionClient = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await sessionClient.auth.getUser();

    if (authError || !user) {
      console.log("[/api/v1/auth/me] No authenticated user:", authError?.message);
      return NextResponse.json({ profile: null }, { status: 401 });
    }

    console.log("[/api/v1/auth/me] Authenticated user:", user.id, user.email);

    // 2. Fetch profile using service role (bypasses RLS)
    const supabase = createServiceRoleClient();
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, organization_id, email, full_name, avatar_url, role, permissions")
      .eq("id", user.id)
      .single();

    if (profileError) {
      console.log("[/api/v1/auth/me] Profile lookup error:", profileError.message, "for user:", user.id);
    }

    if (profileError || !profile) {
      // No profile row — return auth metadata as fallback with restricted access
      return NextResponse.json({
        profile: {
          id: user.id,
          organization_id: "",
          email: user.email ?? "",
          full_name: user.user_metadata?.full_name ?? user.email?.split("@")[0] ?? "User",
          avatar_url: user.user_metadata?.avatar_url ?? null,
          role: "viewer",
          permissions: {},
        },
      });
    }

    console.log("[/api/v1/auth/me] Profile found:", profile.role, "permissions:", JSON.stringify(profile.permissions));
    return NextResponse.json({ profile });
  } catch (err) {
    console.error("[/api/v1/auth/me] Unexpected error:", err);
    return NextResponse.json({ profile: null }, { status: 500 });
  }
}
