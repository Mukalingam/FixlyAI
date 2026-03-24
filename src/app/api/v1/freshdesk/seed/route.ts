import { NextRequest, NextResponse } from "next/server";

// 50 NEW realistic ITSM ticket templates (batch 2 — different from batch 1)
const TICKET_TEMPLATES = [
  // Network issues (10)
  { subject: "Remote desktop connection timing out for finance team", priority: 3, type: "Network", tags: ["rdp", "remote"] },
  { subject: "DHCP lease exhaustion on subnet 10.0.5.0/24", priority: 4, type: "Network", tags: ["dhcp", "subnet"] },
  { subject: "Load balancer health check failing for web cluster", priority: 4, type: "Network", tags: ["load-balancer", "health-check"] },
  { subject: "Guest network SSID not broadcasting in lobby area", priority: 2, type: "Network", tags: ["wifi", "guest"] },
  { subject: "Proxy authentication errors blocking browser access", priority: 3, type: "Network", tags: ["proxy", "auth"] },
  { subject: "Network switch port flapping on rack 4B", priority: 3, type: "Network", tags: ["switch", "hardware"] },
  { subject: "BGP peering session dropped with ISP secondary link", priority: 4, type: "Network", tags: ["bgp", "isp"] },
  { subject: "SNMP monitoring stopped receiving traps from core router", priority: 3, type: "Network", tags: ["snmp", "monitoring"] },
  { subject: "Multicast traffic flooding VLAN 20 causing slowness", priority: 3, type: "Network", tags: ["multicast", "vlan"] },
  { subject: "802.1X authentication failing for new laptops", priority: 3, type: "Network", tags: ["802.1x", "authentication"] },

  // Software issues (10)
  { subject: "Power BI reports showing stale data after refresh", priority: 3, type: "Software", tags: ["powerbi", "data-refresh"] },
  { subject: "OneDrive sync stuck at 99% for multiple users", priority: 2, type: "Software", tags: ["onedrive", "sync"] },
  { subject: "Java runtime version conflict blocking ERP module", priority: 4, type: "Software", tags: ["java", "erp"] },
  { subject: "Chrome browser memory leak crashing after 2 hours", priority: 2, type: "Software", tags: ["chrome", "memory"] },
  { subject: "SQL Server Agent job failing silently overnight", priority: 4, type: "Software", tags: ["sql-server", "scheduled-job"] },
  { subject: "Git merge conflicts blocking deployment pipeline", priority: 3, type: "Software", tags: ["git", "deployment"] },
  { subject: "Tableau Server license pool exceeded — 3 users locked out", priority: 3, type: "Software", tags: ["tableau", "license"] },
  { subject: "Windows Update KB5034441 causing BSOD on Surface devices", priority: 4, type: "Software", tags: ["windows-update", "bsod"] },
  { subject: "Salesforce Lightning page layout broken after release", priority: 3, type: "Software", tags: ["salesforce", "ui"] },
  { subject: "Print spooler service crashing on Windows Server 2019", priority: 3, type: "Software", tags: ["print-spooler", "server"] },

  // Hardware issues (8)
  { subject: "SSD health warning on developer workstation #312", priority: 3, type: "Hardware", tags: ["ssd", "health"] },
  { subject: "Conference room projector bulb replacement needed", priority: 1, type: "Hardware", tags: ["projector", "maintenance"] },
  { subject: "USB-C hub intermittently disconnecting peripherals", priority: 2, type: "Hardware", tags: ["usb-c", "peripherals"] },
  { subject: "Server rack temperature exceeding threshold in DC-2", priority: 4, type: "Hardware", tags: ["temperature", "data-center"] },
  { subject: "Badge reader malfunctioning at building entrance B", priority: 3, type: "Hardware", tags: ["badge-reader", "physical-security"] },
  { subject: "NAS storage array disk 3 in degraded state", priority: 4, type: "Hardware", tags: ["nas", "disk-failure"] },
  { subject: "Desk phone display showing garbled characters", priority: 1, type: "Hardware", tags: ["phone", "display"] },
  { subject: "Barcode scanner not pairing via Bluetooth in warehouse", priority: 2, type: "Hardware", tags: ["barcode", "bluetooth"] },

  // Access & permissions (8)
  { subject: "Contractor VPN access needed for 30-day engagement", priority: 2, type: "Access", tags: ["contractor", "vpn"] },
  { subject: "Service account password expired for automated reports", priority: 4, type: "Access", tags: ["service-account", "password"] },
  { subject: "LDAP group membership not syncing with Azure AD", priority: 3, type: "Access", tags: ["ldap", "azure-ad"] },
  { subject: "Privileged access review — quarterly audit findings", priority: 3, type: "Access", tags: ["audit", "privileged-access"] },
  { subject: "Shared mailbox delegation missing for new team lead", priority: 2, type: "Access", tags: ["mailbox", "delegation"] },
  { subject: "API gateway returning 401 for valid bearer tokens", priority: 4, type: "Access", tags: ["api-gateway", "auth"] },
  { subject: "File server ACLs not inheriting to child folders", priority: 2, type: "Access", tags: ["file-server", "acl"] },
  { subject: "Disable account for terminated employee immediately", priority: 4, type: "Access", tags: ["offboarding", "urgent"] },

  // Email issues (5)
  { subject: "DMARC policy rejecting legitimate marketing emails", priority: 3, type: "Email", tags: ["dmarc", "marketing"] },
  { subject: "Shared calendar not updating meeting changes", priority: 2, type: "Email", tags: ["calendar", "sync"] },
  { subject: "Email signatures not rendering correctly on mobile", priority: 1, type: "Email", tags: ["signature", "mobile"] },
  { subject: "Exchange Online journaling rule stopped working", priority: 3, type: "Email", tags: ["exchange", "compliance"] },
  { subject: "Bounce-back errors for external recipients at partner domain", priority: 3, type: "Email", tags: ["bounce", "smtp"] },

  // Server & infrastructure (5)
  { subject: "Kubernetes pod CrashLoopBackOff on staging cluster", priority: 3, type: "Infrastructure", tags: ["kubernetes", "staging"] },
  { subject: "Terraform state lock preventing infrastructure changes", priority: 4, type: "Infrastructure", tags: ["terraform", "state-lock"] },
  { subject: "Log aggregation pipeline dropping events under load", priority: 3, type: "Infrastructure", tags: ["logging", "pipeline"] },
  { subject: "Container registry running low on storage — 92% used", priority: 3, type: "Infrastructure", tags: ["registry", "storage"] },
  { subject: "CDN cache invalidation not propagating globally", priority: 3, type: "Infrastructure", tags: ["cdn", "cache"] },

  // General IT (4)
  { subject: "Standing desk motor not adjusting — ergonomic request", priority: 1, type: "General", tags: ["ergonomic", "furniture"] },
  { subject: "IT asset inventory audit for Q2 compliance", priority: 2, type: "General", tags: ["asset-audit", "compliance"] },
  { subject: "New department needs Microsoft 365 E5 licensing plan", priority: 2, type: "General", tags: ["licensing", "m365"] },
  { subject: "Digital signage displays showing error in reception", priority: 1, type: "General", tags: ["signage", "display"] },
];

const DESCRIPTIONS: Record<string, string[]> = {
  Network: [
    "Multiple users have reported this issue starting this morning. Network team has been alerted. Capturing packet traces for analysis.",
    "This is intermittent but happens at least 3-4 times per hour. Impacting remote workers and causing dropped connections during meetings.",
    "Monitoring dashboards show anomalies on the affected segment. No recent changes were deployed. Checking vendor firmware updates.",
    "Escalating to Tier 2 as initial troubleshooting has not resolved the issue. Business-critical applications are affected.",
  ],
  Software: [
    "Error logs attached. The issue started after the latest update was pushed. Development team has confirmed it's not a code change on their end.",
    "Reproduced consistently across 3 different machines. Clearing cache and reinstalling did not help. Suspect a compatibility issue.",
    "This is blocking a critical deadline. The team cannot proceed until this is resolved. Requesting priority attention from the engineering team.",
    "Checked event viewer and found related error entries. Stack trace points to a third-party library conflict. Vendor has been contacted.",
  ],
  Hardware: [
    "Physical inspection shows signs of wear. Device is 3 years old and may be out of warranty. Checking asset management records.",
    "User reports the issue started after moving to a new desk. Tried different cables and ports with same result. Likely a hardware fault.",
    "Diagnostic tests show intermittent failures. Ordering replacement parts. Providing loaner equipment in the meantime.",
  ],
  Access: [
    "Manager approval received via email (attached). Please provision access per the standard onboarding checklist for this role.",
    "This is urgent — the user is locked out and has a client presentation in 2 hours. Please prioritize account recovery.",
    "Security team has flagged this during routine access review. Please remediate within 24 hours per compliance policy.",
  ],
  Email: [
    "Affecting approximately 15 users in the marketing department. Started after a DNS change was made to the mail domain yesterday.",
    "Users are unable to send/receive emails to specific external domains. MX records and SPF checks look correct from our end.",
    "This has been reported to the email admin team. Checking Exchange transport rules and mail flow logs for anomalies.",
  ],
  Infrastructure: [
    "Monitoring alerts triggered at 03:00 AM. On-call engineer investigated but could not identify root cause. Needs senior review.",
    "This is impacting the CI/CD pipeline and blocking all deployments to staging. DevOps team is investigating.",
    "Resource utilization has been trending upward for 2 weeks. Capacity planning indicates we need to scale before month-end.",
  ],
  General: [
    "Standard request submitted through the IT portal. No urgency but would appreciate it being handled within the normal SLA timeframe.",
    "This is a planned activity. Please coordinate with the facilities team for scheduling. Budget already approved.",
    "Routine maintenance request. Can be scheduled during off-hours if needed. Contact the requester for preferred timing.",
  ],
};

const REQUESTER_NAMES = [
  "Alex Morgan", "Deepak Verma", "Hannah Brooks", "Carlos Mendez", "Yuki Tanaka",
  "Fatima Al-Hussein", "Liam O'Connor", "Sneha Kapoor", "Thomas Muller", "Grace Okafor",
  "Ryan Cheng", "Isabella Torres", "Nate Williams", "Aisha Khan", "Oliver Bennett",
];

const REQUESTER_EMAILS = REQUESTER_NAMES.map(
  (name) => name.toLowerCase().replace(/[' ]/g, ".").replace("..", ".") + "@company.com"
);

// Freshdesk agent IDs
const AGENT_IDS = [
  87004884981, // Muka Lingam
  87004890337, // Kutumbha Rao
  87004890338, // Mike Hill
  87004890339, // Amit Sheth
  87004890340, // Steve Anthony
];

// Freshdesk status: 2=open, 3=pending, 4=resolved, 5=closed
function randomStatus(): number {
  const weights = [
    { status: 2, weight: 40 }, // open
    { status: 3, weight: 25 }, // pending
    { status: 4, weight: 25 }, // resolved
    { status: 5, weight: 10 }, // closed
  ];
  const total = weights.reduce((sum, w) => sum + w.weight, 0);
  let rand = Math.random() * total;
  for (const w of weights) {
    rand -= w.weight;
    if (rand <= 0) return w.status;
  }
  return 2;
}

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    let domain = searchParams.get("domain") || "";
    const apiKey = searchParams.get("api_key") || "";
    const count = Math.min(parseInt(searchParams.get("count") || "50", 10), 50);

    if (!domain || !apiKey) {
      return NextResponse.json(
        { error: "domain and api_key query params are required" },
        { status: 400 }
      );
    }

    domain = domain
      .replace(/^https?:\/\//, "")
      .replace(/\.freshdesk\.com.*$/, "")
      .replace(/\.myfreshworks\.com.*$/, "")
      .replace(/\/$/, "");

    const baseUrl = `https://${domain}.freshdesk.com/api/v2`;
    const headers = {
      Authorization: "Basic " + Buffer.from(apiKey + ":X").toString("base64"),
      "Content-Type": "application/json",
    };

    // Verify API connectivity first
    const testRes = await fetch(`${baseUrl}/tickets?per_page=1`, { headers });
    if (!testRes.ok) {
      return NextResponse.json(
        { error: `Freshdesk API auth failed: HTTP ${testRes.status}` },
        { status: 502 }
      );
    }

    const templates = TICKET_TEMPLATES.slice(0, count);
    const results: { id: number; subject: string; status: string; assignee: string }[] = [];
    const errors: string[] = [];

    // Create tickets with small delay to avoid rate limiting
    for (let i = 0; i < templates.length; i++) {
      const t = templates[i];
      const requesterIdx = Math.floor(Math.random() * REQUESTER_NAMES.length);
      const descOptions = DESCRIPTIONS[t.type] || DESCRIPTIONS.General;
      const description = descOptions[Math.floor(Math.random() * descOptions.length)];
      const status = randomStatus();
      const agentId = AGENT_IDS[i % AGENT_IDS.length]; // Round-robin assignment

      const payload: Record<string, unknown> = {
        subject: t.subject,
        description: `<p>${description}</p><p><br></p><p><em>Ticket auto-generated for testing purposes.</em></p>`,
        email: REQUESTER_EMAILS[requesterIdx],
        priority: t.priority,
        status,
        tags: t.tags,
        responder_id: agentId,
      };

      try {
        const res = await fetch(`${baseUrl}/tickets`, {
          method: "POST",
          headers,
          body: JSON.stringify(payload),
        });

        if (res.ok) {
          const data = await res.json();
          const statusMap: Record<number, string> = { 2: "open", 3: "pending", 4: "resolved", 5: "closed" };
          const agentNames: Record<number, string> = {
            87004884981: "Muka Lingam",
            87004890337: "Kutumbha Rao",
            87004890338: "Mike Hill",
            87004890339: "Amit Sheth",
            87004890340: "Steve Anthony",
          };
          results.push({
            id: data.id,
            subject: t.subject,
            status: statusMap[status] || "open",
            assignee: agentNames[agentId] || "Unknown",
          });
        } else {
          const errText = await res.text().catch(() => "");
          errors.push(`Ticket "${t.subject}": HTTP ${res.status} - ${errText.slice(0, 100)}`);
        }
      } catch (err) {
        errors.push(`Ticket "${t.subject}": ${err instanceof Error ? err.message : "Unknown error"}`);
      }

      // Delay between each ticket to avoid rate limit (Freshdesk trial ~40 req/min)
      if (i < templates.length - 1) {
        await new Promise((r) => setTimeout(r, 2000));
      }
    }

    return NextResponse.json({
      message: `Created ${results.length} of ${templates.length} tickets`,
      created: results.length,
      failed: errors.length,
      tickets: results,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error: unknown) {
    console.error("Freshdesk seed error:", error);
    const message = error instanceof Error ? error.message : "Failed to seed tickets";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
