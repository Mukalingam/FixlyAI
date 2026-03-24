import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export async function POST() {
  try {
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      db: { schema: "public" },
    });

    // Test if tables already exist by trying to query organizations
    const { error: testError } = await supabase
      .from("organizations")
      .select("id")
      .limit(1);

    if (!testError) {
      return NextResponse.json({
        message: "Database tables already exist",
        status: "ready",
      });
    }

    // If tables don't exist, we need to run the migration via SQL
    // The Supabase JS client can't run raw DDL, so we'll use the Management API
    const projectRef = supabaseUrl.match(
      /https:\/\/([^.]+)\.supabase\.co/
    )?.[1];

    if (!projectRef) {
      return NextResponse.json(
        { error: "Could not determine project ref" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      message:
        "Database tables need to be created. Please run the SQL migration manually.",
      instructions: [
        `1. Go to https://supabase.com/dashboard/project/${projectRef}/sql/new`,
        "2. Copy the contents of supabase/migrations/001_initial_schema.sql",
        "3. Paste it into the SQL editor and click 'Run'",
        "4. Come back and try again",
      ],
      status: "needs_setup",
    });
  } catch (error: unknown) {
    console.error("Setup error:", error);
    const message =
      error instanceof Error ? error.message : "Setup failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
