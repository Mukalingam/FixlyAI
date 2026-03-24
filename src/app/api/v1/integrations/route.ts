import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const organization_id = searchParams.get("organization_id");

    if (!organization_id) {
      return NextResponse.json(
        { error: "organization_id is required" },
        { status: 400 }
      );
    }

    const supabase = createServiceRoleClient();
    const { data, error } = await supabase
      .from("integrations")
      .select("*")
      .eq("organization_id", organization_id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    return NextResponse.json({ integrations: data });
  } catch (error: unknown) {
    console.error("Integrations fetch error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to fetch integrations";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { organization_id, provider, name, config } = body;

    if (!provider || !name) {
      return NextResponse.json(
        { error: "provider and name are required" },
        { status: 400 }
      );
    }

    // Test connectivity based on provider
    let connectionValid = false;
    let testError = "";

    if (provider === "freshdesk") {
      try {
        let domain = (config?.domain || "").trim();
        const apiKey = (config?.api_key || "").trim();
        if (!domain || !apiKey) throw new Error("Domain and API key required");

        // Clean up domain - extract subdomain from various input formats
        domain = domain
          .replace(/^https?:\/\//, "")
          .replace(/\.freshdesk\.com.*$/, "")
          .replace(/\.myfreshworks\.com.*$/, "")
          .replace(/\/$/, "");

        const url = `https://${domain}.freshdesk.com/api/v2/tickets?per_page=1`;
        console.log("Testing Freshdesk connection:", url);

        const response = await fetch(url, {
          headers: {
            Authorization:
              "Basic " + Buffer.from(apiKey + ":X").toString("base64"),
          },
        });
        connectionValid = response.ok;
        if (!response.ok) {
          const body = await response.text().catch(() => "");
          testError = `HTTP ${response.status}${body ? `: ${body.slice(0, 200)}` : ""}`;
        }
      } catch (e: unknown) {
        testError = e instanceof Error ? e.message : "Connection failed";
      }
    } else if (provider === "zendesk") {
      try {
        let subdomain = (config?.subdomain || "").trim();
        const apiToken = (config?.api_token || "").trim();
        const email = (config?.email || "").trim();
        if (!subdomain || !apiToken || !email)
          throw new Error("Subdomain, email, and API token required");

        // Clean up subdomain
        subdomain = subdomain
          .replace(/^https?:\/\//, "")
          .replace(/\.zendesk\.com.*$/, "")
          .replace(/\/$/, "");

        const response = await fetch(
          `https://${subdomain}.zendesk.com/api/v2/tickets?per_page=1`,
          {
            headers: {
              Authorization:
                "Basic " +
                Buffer.from(`${email}/token:${apiToken}`).toString("base64"),
            },
          }
        );
        connectionValid = response.ok;
        if (!response.ok) {
          const body = await response.text().catch(() => "");
          testError = `HTTP ${response.status}${body ? `: ${body.slice(0, 200)}` : ""}`;
        }
      } catch (e: unknown) {
        testError = e instanceof Error ? e.message : "Connection failed";
      }
    } else if (provider === "jira-sm") {
      try {
        let domain = (config?.domain || "").trim();
        const email = (config?.email || "").trim();
        const apiToken = (config?.api_token || "").trim();
        if (!domain || !email || !apiToken)
          throw new Error("Domain, email, and API token required");

        domain = domain
          .replace(/^https?:\/\//, "")
          .replace(/\.atlassian\.net.*$/, "")
          .replace(/\/$/, "");

        const response = await fetch(
          `https://${domain}.atlassian.net/rest/api/3/search?jql=ORDER BY created DESC&maxResults=1`,
          {
            headers: {
              Authorization:
                "Basic " +
                Buffer.from(`${email}:${apiToken}`).toString("base64"),
              Accept: "application/json",
            },
          }
        );
        connectionValid = response.ok;
        if (!response.ok) {
          const body = await response.text().catch(() => "");
          testError = `HTTP ${response.status}${body ? `: ${body.slice(0, 200)}` : ""}`;
        }
      } catch (e: unknown) {
        testError = e instanceof Error ? e.message : "Connection failed";
      }
    } else if (provider === "servicenow") {
      try {
        let instance = (config?.instance || "").trim();
        const username = (config?.username || "").trim();
        const password = (config?.password || "").trim();
        if (!instance || !username || !password)
          throw new Error("Instance, username, and password required");

        instance = instance
          .replace(/^https?:\/\//, "")
          .replace(/\.service-now\.com.*$/, "")
          .replace(/\/$/, "");

        const response = await fetch(
          `https://${instance}.service-now.com/api/now/table/incident?sysparm_limit=1`,
          {
            headers: {
              Authorization:
                "Basic " +
                Buffer.from(`${username}:${password}`).toString("base64"),
              Accept: "application/json",
            },
          }
        );
        connectionValid = response.ok;
        if (!response.ok) {
          const body = await response.text().catch(() => "");
          testError = `HTTP ${response.status}${body ? `: ${body.slice(0, 200)}` : ""}`;
        }
      } catch (e: unknown) {
        testError = e instanceof Error ? e.message : "Connection failed";
      }
    }

    // If connection test failed, return immediately
    if (!connectionValid) {
      return NextResponse.json({
        integration: null,
        connection_test: {
          success: false,
          error: testError || "Connection test failed",
        },
      });
    }

    // Try to store integration in DB (may fail if tables don't exist yet)
    let savedIntegration = null;
    if (organization_id) {
      try {
        const supabase = createServiceRoleClient();
        const { data, error } = await supabase
          .from("integrations")
          .insert({
            organization_id,
            provider,
            name,
            config,
            status: "connected",
            error_message: null,
          })
          .select()
          .single();

        if (!error) {
          savedIntegration = data;
        } else {
          console.warn("Could not save integration to DB:", error.message);
        }
      } catch (dbError) {
        console.warn("DB save failed (tables may not exist yet):", dbError);
      }
    }

    return NextResponse.json({
      integration: savedIntegration,
      connection_test: {
        success: true,
        error: null,
      },
    });
  } catch (error: unknown) {
    console.error("Integration creation error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to create integration";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
