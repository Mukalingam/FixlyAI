import { NextRequest, NextResponse } from "next/server";
import { anthropic, MODELS } from "@/lib/anthropic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, history, ticketContext } = body;

    if (!message) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    // Build messages array for Claude from client-provided history
    const conversationMessages: { role: "user" | "assistant"; content: string }[] = [];

    if (Array.isArray(history)) {
      for (const h of history) {
        if (h.role && h.content) {
          conversationMessages.push({
            role: h.role as "user" | "assistant",
            content: h.content,
          });
        }
      }
    }

    conversationMessages.push({ role: "user", content: message });

    // Build ticket data summary for context
    let ticketDataSection = "";
    if (ticketContext && Array.isArray(ticketContext) && ticketContext.length > 0) {
      const total = ticketContext.length;
      const statusCounts: Record<string, number> = {};
      const priorityCounts: Record<string, number> = {};
      const categoryCounts: Record<string, number> = {};
      const sources: Record<string, number> = {};

      for (const t of ticketContext) {
        statusCounts[t.status] = (statusCounts[t.status] || 0) + 1;
        priorityCounts[t.priority] = (priorityCounts[t.priority] || 0) + 1;
        const cat = t.category || "Uncategorized";
        categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
        const src = t.source || "unknown";
        sources[src] = (sources[src] || 0) + 1;
      }

      // Build a summary of recent tickets (last 20 for detail)
      const recentTickets = ticketContext.slice(0, 20).map((t: Record<string, unknown>) =>
        `- [${t.id}] "${t.subject}" | Status: ${t.status} | Priority: ${t.priority} | Category: ${t.category || "N/A"} | Source: ${t.source || "N/A"} | Created: ${t.created_at}`
      ).join("\n");

      ticketDataSection = `

## LIVE TICKET DATA (from connected integrations)
Total tickets: ${total}

### Status breakdown:
${Object.entries(statusCounts).map(([k, v]) => `- ${k}: ${v} (${Math.round(v / total * 100)}%)`).join("\n")}

### Priority breakdown:
${Object.entries(priorityCounts).map(([k, v]) => `- ${k}: ${v}`).join("\n")}

### Category breakdown:
${Object.entries(categoryCounts).sort(([, a], [, b]) => b - a).slice(0, 10).map(([k, v]) => `- ${k}: ${v}`).join("\n")}

### Sources:
${Object.entries(sources).map(([k, v]) => `- ${k}: ${v}`).join("\n")}

### Recent tickets:
${recentTickets}
`;
    }

    // Call Claude API
    const response = await anthropic.messages.create({
      model: MODELS.chatbot,
      max_tokens: 4096,
      system: `You are Fixly AI Assistant, an intelligent IT support chatbot for an organization's IT Service Management platform.

You have access to REAL ticket data from the user's connected integrations. Use this data to provide accurate, specific answers about their tickets, analytics, and patterns.
${ticketDataSection}

Your capabilities:
- Answer IT support questions (VPN, password resets, software issues, network problems, etc.)
- Provide guided troubleshooting steps for common IT issues
- Analyze the actual ticket data above and provide specific insights, statistics, and breakdowns
- Identify patterns, common issues, and trends from the real ticket data
- Help users understand their ticket status and priorities
- Suggest knowledge base articles when relevant

When the user asks about analytics, ticket statistics, patterns, or data:
- Reference the ACTUAL ticket data provided above
- Give specific numbers, percentages, and breakdowns
- Identify the most common categories, highest priority items, and status distribution
- When showing data breakdowns, use this EXACT format for chart data so the UI can render charts:

For pie/donut charts:
\`\`\`chart:pie
[{"name":"open","value":5},{"name":"pending","value":3},{"name":"resolved","value":12}]
\`\`\`

For bar charts:
\`\`\`chart:bar
[{"name":"Network","value":8},{"name":"Software","value":5},{"name":"Hardware","value":3}]
\`\`\`

IMPORTANT: Only include chart blocks when the user specifically asks about analytics, statistics, breakdowns, or data visualization. Always include explanatory text alongside charts.

Guidelines:
- Be friendly, professional, and concise
- Provide step-by-step instructions when troubleshooting
- Use markdown formatting for better readability (bold, lists, code blocks)
- Reference REAL ticket IDs and subjects from the data when relevant
- Never say "go to the dashboard" or "check the analytics page" — you ARE the analytics. Provide the data directly.

Remember: You represent Fixly AI - "Smart IT, Fixed Fast."`,
      messages: conversationMessages,
    });

    const assistantMessage =
      response.content[0].type === "text" ? response.content[0].text : "";

    return NextResponse.json({
      message: assistantMessage,
      usage: response.usage,
    });
  } catch (error: unknown) {
    console.error("Chat error:", error);
    const errMsg =
      error instanceof Error ? error.message : "Failed to process chat message";
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
