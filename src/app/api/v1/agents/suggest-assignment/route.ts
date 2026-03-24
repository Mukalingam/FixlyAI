import { NextRequest, NextResponse } from "next/server";
import { anthropic, MODELS } from "@/lib/anthropic";

interface TicketInput {
  id: string;
  subject: string;
  description?: string;
  category?: string;
  priority?: string;
  assigned_agent_name?: string | null;
}

interface AgentInput {
  id: string;
  name: string;
  email: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { tickets, agents } = body as {
      tickets: TicketInput[];
      agents: AgentInput[];
    };

    if (!tickets || !Array.isArray(tickets) || tickets.length === 0) {
      return NextResponse.json(
        { error: "tickets array is required" },
        { status: 400 }
      );
    }

    if (!agents || !Array.isArray(agents) || agents.length === 0) {
      return NextResponse.json(
        { error: "agents array is required" },
        { status: 400 }
      );
    }

    const agentsList = agents
      .map((a) => `- ID: ${a.id} | Name: ${a.name} | Email: ${a.email}`)
      .join("\n");

    const ticketsList = tickets
      .map(
        (t) =>
          `- Ticket ID: ${t.id} | Subject: ${t.subject} | Category: ${t.category || "Unknown"} | Priority: ${t.priority || "Unknown"} | Currently Assigned: ${t.assigned_agent_name || "Unassigned"}\n  Description: ${(t.description || "No description").slice(0, 200)}`
      )
      .join("\n\n");

    const systemPrompt = `You are Fixly AI Assignment Agent, an intelligent ticket-to-agent matching engine.

Your job is to analyze IT support tickets and recommend the best agent to handle each one based on:
1. The ticket's subject, description, category, and priority
2. The available agents and their likely expertise (inferred from their name/role)
3. Workload distribution — try to spread tickets evenly among agents

You MUST respond with ONLY a valid JSON object (no markdown, no code blocks) with this exact structure:
{
  "assignments": [
    {
      "ticket_id": "<ticket ID>",
      "suggested_agent_id": "<agent ID>",
      "suggested_agent_name": "<agent name>",
      "confidence": <float between 0 and 1>,
      "reasoning": "<brief explanation of why this agent is the best fit>",
      "should_reassign": <true if current assignment should change, false if current is optimal>
    }
  ],
  "summary": "<brief summary of assignment strategy>"
}

Guidelines:
- Consider ticket complexity — high-priority tickets may need senior agents
- Distribute workload fairly across agents
- If a ticket is already well-assigned, set should_reassign to false
- Provide clear reasoning for each recommendation
- Confidence should reflect how well the agent matches the ticket`;

    const response = await anthropic.messages.create({
      model: MODELS.chatbot,
      max_tokens: 4096,
      system: systemPrompt,
      messages: [
        {
          role: "user",
          content: `Available Agents:\n${agentsList}\n\nTickets to Assign:\n${ticketsList}`,
        },
      ],
    });

    const responseText =
      response.content[0].type === "text" ? response.content[0].text : "";

    let result;
    try {
      result = JSON.parse(responseText);
    } catch {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        result = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("Failed to parse AI response");
      }
    }

    return NextResponse.json({
      ...result,
      usage: response.usage,
    });
  } catch (error: unknown) {
    console.error("Suggest assignment error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to generate assignment suggestions";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
