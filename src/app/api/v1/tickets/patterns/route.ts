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
        (t: { id: string; subject: string; category?: string; priority?: string; status?: string; created_at?: string }) =>
          `[${t.id}] Status:${t.status} Priority:${t.priority} Category:${t.category || "uncategorized"} Created:${t.created_at || "unknown"} - ${t.subject}`
      )
      .join("\n");

    const response = await anthropic.messages.create({
      model: MODELS.classification,
      max_tokens: 2048,
      system: `You are a pattern detection engine for Fixly AI ITSM platform.

Analyze the ticket data and identify trends, anomalies, and actionable patterns.

You MUST respond with ONLY a valid JSON object (no markdown, no code blocks) with this structure:
{
  "trending_issues": [
    {
      "topic": "<topic name>",
      "ticket_count": <number>,
      "ticket_ids": ["<IDs>"],
      "trend": "<rising|stable|declining>",
      "description": "<brief description>"
    }
  ],
  "anomalies": [
    {
      "type": "<spike|unusual_pattern|outlier>",
      "description": "<what's unusual>",
      "affected_tickets": ["<IDs>"],
      "severity": "<high|medium|low>"
    }
  ],
  "predictions": [
    {
      "prediction": "<what might happen>",
      "confidence": <float 0-1>,
      "basis": "<why you predict this>",
      "recommended_action": "<proactive step>"
    }
  ],
  "health_score": <integer 0-100>,
  "health_summary": "<1-2 sentence summary of overall IT health>"
}`,
      messages: [
        {
          role: "user",
          content: `Analyze these ${tickets.length} IT support tickets for patterns and trends:\n\n${ticketSummaries}`,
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
        throw new Error("Failed to parse pattern analysis response");
      }
    }

    return NextResponse.json({ analysis, usage: response.usage });
  } catch (error: unknown) {
    console.error("Pattern analysis error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to detect patterns";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
