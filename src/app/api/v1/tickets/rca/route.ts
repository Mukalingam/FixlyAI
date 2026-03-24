import { NextRequest, NextResponse } from "next/server";
import { anthropic, MODELS } from "@/lib/anthropic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { tickets } = body;

    if (!tickets || !Array.isArray(tickets) || tickets.length === 0) {
      return NextResponse.json(
        { error: "At least one ticket is required" },
        { status: 400 }
      );
    }

    const ticketSummaries = tickets
      .map(
        (t: { id: string; subject: string; description?: string; category?: string; priority?: string }) =>
          `[${t.id}] (${t.priority || "unknown"}) ${t.subject}\n${t.description || "No description"}`
      )
      .join("\n\n---\n\n");

    const response = await anthropic.messages.create({
      model: MODELS.classification,
      max_tokens: 2048,
      system: `You are an expert IT Root Cause Analysis (RCA) engine for Fixly AI ITSM platform.

Analyze the provided IT support tickets and identify root causes, patterns, and actionable recommendations.

You MUST respond with ONLY a valid JSON object (no markdown, no code blocks) with this structure:
{
  "root_causes": [
    {
      "cause": "<brief description of the root cause>",
      "affected_tickets": ["<ticket IDs>"],
      "severity": "<critical|high|medium|low>",
      "category": "<Infrastructure|Software|Process|Human Error|External>",
      "evidence": "<brief evidence from the tickets>"
    }
  ],
  "patterns": [
    {
      "pattern": "<description of the recurring pattern>",
      "frequency": <number of occurrences>,
      "ticket_ids": ["<ticket IDs>"]
    }
  ],
  "recommendations": [
    {
      "action": "<recommended action>",
      "priority": "<immediate|short-term|long-term>",
      "impact": "<description of expected impact>",
      "addresses_causes": ["<root cause descriptions>"]
    }
  ],
  "summary": "<2-3 sentence executive summary of the analysis>"
}`,
      messages: [
        {
          role: "user",
          content: `Analyze these ${tickets.length} IT support tickets for root causes and patterns:\n\n${ticketSummaries}`,
        },
      ],
    });

    const responseText =
      response.content[0].type === "text" ? response.content[0].text : "";

    let analysis;
    try {
      analysis = JSON.parse(responseText);
    } catch {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        analysis = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("Failed to parse RCA response");
      }
    }

    return NextResponse.json({ analysis, usage: response.usage });
  } catch (error: unknown) {
    console.error("RCA error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to perform RCA";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
