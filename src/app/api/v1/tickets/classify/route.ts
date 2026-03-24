import { NextRequest, NextResponse } from "next/server";
import { anthropic, MODELS } from "@/lib/anthropic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { subject, description } = body;

    if (!subject) {
      return NextResponse.json(
        { error: "Ticket subject is required" },
        { status: 400 }
      );
    }

    const ticketContent = `Subject: ${subject}\n\nDescription: ${description || "No description provided"}`;

    // Call Claude API for classification
    const response = await anthropic.messages.create({
      model: MODELS.classification,
      max_tokens: 1024,
      system: `You are an AI ticket classification engine for an IT Service Management platform called Fixly AI.

Your job is to analyze IT support tickets and classify them with high accuracy.

You MUST respond with ONLY a valid JSON object (no markdown, no code blocks, no explanation outside the JSON) with this exact structure:
{
  "category": "<one of: Hardware, Software, Network, Access & Permissions, Email & Communication, Security, Database, Cloud Services, Other>",
  "subcategory": "<specific subcategory within the main category>",
  "priority": "<one of: p1, p2, p3, p4>",
  "urgency": "<one of: critical, high, medium, low>",
  "suggested_group": "<one of: Desktop Support, Network Team, Security Team, Cloud Ops, Application Support, General IT>",
  "confidence": <float between 0 and 1>,
  "reasoning": "<brief explanation of why you classified it this way>",
  "sentiment": "<one of: frustrated, neutral, urgent, positive>",
  "suggested_resolution": "<brief suggested resolution steps if this is a common issue, otherwise null>",
  "is_duplicate_likely": <boolean>,
  "estimated_resolution_hours": <number>
}

Priority guidelines:
- p1 (Critical): System-wide outages, security breaches, executive-level blockers
- p2 (High): Individual productivity blocked, time-sensitive issues
- p3 (Medium): Degraded functionality, workaround available
- p4 (Low): Feature requests, general questions, minor issues`,
      messages: [
        {
          role: "user",
          content: ticketContent,
        },
      ],
    });

    const responseText =
      response.content[0].type === "text" ? response.content[0].text : "";

    // Parse the JSON response
    let classification;
    try {
      classification = JSON.parse(responseText);
    } catch {
      // Try to extract JSON from the response if it contains extra text
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        classification = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("Failed to parse AI classification response");
      }
    }

    return NextResponse.json({
      classification,
      usage: response.usage,
    });
  } catch (error: unknown) {
    console.error("Classification error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to classify ticket";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
