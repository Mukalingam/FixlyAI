import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient, createServerSupabaseClient } from "@/lib/supabase/server";
import crypto from "crypto";

function generatePassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%";
  let password = "";
  const bytes = crypto.randomBytes(12);
  for (let i = 0; i < 12; i++) {
    password += chars[bytes[i] % chars.length];
  }
  return password;
}

interface ImportedAgent {
  name: string;
  email: string;
  password: string;
  role: string;
  status: "created" | "exists" | "failed";
  error?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { provider, agents } = body;

    // agents: Array<{ id: string; name: string; email: string }>
    if (!provider || !agents || !Array.isArray(agents) || agents.length === 0) {
      return NextResponse.json(
        { error: "provider and agents array are required" },
        { status: 400 }
      );
    }

    // Get current user from session
    const sessionClient = await createServerSupabaseClient();
    const { data: { user: sessionUser } } = await sessionClient.auth.getUser();

    if (!sessionUser) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const supabase = createServiceRoleClient();

    // Get inviter's org and role
    const { data: inviterProfile, error: profileError } = await supabase
      .from("profiles")
      .select("organization_id, role")
      .eq("id", sessionUser.id)
      .single();

    if (profileError || !inviterProfile) {
      return NextResponse.json(
        { error: "Could not find your organization profile" },
        { status: 400 }
      );
    }

    if (!["owner", "admin"].includes(inviterProfile.role)) {
      return NextResponse.json(
        { error: "Only owners and admins can import agents" },
        { status: 403 }
      );
    }

    const orgId = inviterProfile.organization_id;
    const results: ImportedAgent[] = [];

    // Default permissions for imported agents: tickets, chatbot, agents access
    const agentPermissions = {
      tickets: true,
      chatbot: true,
      agents: true,
      analytics: false,
      insights: false,
      knowledge_base: false,
      integrations: false,
      settings: false,
    };

    for (const agent of agents) {
      const { name, email } = agent;

      if (!name || !email) {
        results.push({
          name: name || "Unknown",
          email: email || "",
          password: "",
          role: "agent",
          status: "failed",
          error: "Missing name or email",
        });
        continue;
      }

      // Skip the admin's own email
      if (email.toLowerCase() === sessionUser.email?.toLowerCase()) {
        results.push({
          name,
          email,
          password: "",
          role: "agent",
          status: "exists",
          error: "This is your own account",
        });
        continue;
      }

      const password = generatePassword();

      try {
        // Create user in Supabase Auth
        const { data: authData, error: authError } =
          await supabase.auth.admin.createUser({
            email,
            password,
            email_confirm: true,
            user_metadata: { full_name: name },
          });

        if (authError) {
          if (authError.message?.includes("already been registered")) {
            results.push({
              name,
              email,
              password: "",
              role: "agent",
              status: "exists",
              error: "User already exists",
            });
            continue;
          }
          throw authError;
        }

        if (!authData.user) {
          results.push({
            name,
            email,
            password: "",
            role: "agent",
            status: "failed",
            error: "Failed to create auth user",
          });
          continue;
        }

        // Create profile
        const { error: profileErr } = await supabase.from("profiles").insert({
          id: authData.user.id,
          organization_id: orgId,
          email,
          full_name: name,
          role: "agent",
          permissions: agentPermissions,
        });

        if (profileErr) {
          // Rollback auth user
          await supabase.auth.admin.deleteUser(authData.user.id);
          results.push({
            name,
            email,
            password: "",
            role: "agent",
            status: "failed",
            error: profileErr.message,
          });
          continue;
        }

        results.push({
          name,
          email,
          password,
          role: "agent",
          status: "created",
        });
      } catch (err) {
        results.push({
          name,
          email,
          password: "",
          role: "agent",
          status: "failed",
          error: err instanceof Error ? err.message : "Unknown error",
        });
      }
    }

    const created = results.filter((r) => r.status === "created").length;
    const existing = results.filter((r) => r.status === "exists").length;
    const failed = results.filter((r) => r.status === "failed").length;

    return NextResponse.json({
      message: `Imported ${created} agents. ${existing} already existed. ${failed} failed.`,
      created,
      existing,
      failed,
      results,
    });
  } catch (error: unknown) {
    console.error("Import agents error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to import agents";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
