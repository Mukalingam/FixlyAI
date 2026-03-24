import { NextRequest, NextResponse } from "next/server";
import { anthropic, MODELS } from "@/lib/anthropic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ticket_id, subject, description, agent_type } = body;

    if (!subject) {
      return NextResponse.json(
        { error: "Ticket subject is required" },
        { status: 400 }
      );
    }

    const ticketContent = `Ticket ID: ${ticket_id}\nSubject: ${subject}\nDescription: ${description || "No description provided"}`;

    const systemPrompts: Record<string, string> = {
      resolution: `You are Fixly AI Resolution Agent, an expert IT support resolution engine.

Your job is to analyze IT support tickets and generate accurate, actionable resolutions.

Analyze the ticket and provide a thorough resolution. You MUST respond with ONLY a valid JSON object (no markdown, no code blocks) with this exact structure:
{
  "resolution": "<detailed step-by-step resolution for the issue>",
  "confidence": <float between 0 and 1>,
  "suggested_response": "<professional customer-facing response that explains the resolution and next steps>",
  "root_cause": "<likely root cause of the issue>"
}

Guidelines:
- Provide clear, actionable resolution steps
- Be specific about commands, settings, or configurations to change
- Include verification steps so the user can confirm the fix worked
- The suggested_response MUST be formatted as HTML for email delivery. Use <p> for paragraphs, <ul>/<li> for bullet lists, <ol>/<li> for numbered steps, <strong> for emphasis, and <br> for line breaks. Do NOT use plain text bullets like "•" or markdown. Every distinct section should be wrapped in its own <p> tag.
- The suggested_response should be warm, professional, and ready to send to a customer
- Confidence should reflect how certain you are this resolution will fix the issue`,

      triage: `You are Fixly AI Triage Agent, an intelligent ticket classification and routing engine.

Your job is to analyze IT support tickets and determine the best team/group to handle them, along with priority assessment.

Analyze the ticket and provide triage recommendations. You MUST respond with ONLY a valid JSON object (no markdown, no code blocks) with this exact structure:
{
  "resolution": "<triage recommendation including suggested team, priority level, and reasoning>",
  "confidence": <float between 0 and 1>,
  "suggested_response": "<professional acknowledgment response to send to the customer confirming receipt and routing>",
  "root_cause": "<preliminary assessment of the issue category and likely cause>"
}

Guidelines:
- Identify the correct team: Desktop Support, Network Team, Security Team, Cloud Ops, Application Support, or General IT
- Assess urgency and business impact
- Flag any potential security concerns
- The suggested_response MUST be formatted as HTML for email delivery. Use <p> for paragraphs, <ul>/<li> for bullet lists, <strong> for emphasis. Do NOT use plain text bullets like "•" or markdown.
- The suggested_response should set proper expectations for response time`,

      response: `You are Fixly AI Response Agent, a professional IT communication specialist.

Your job is to draft polished, empathetic customer responses for IT support tickets.

Analyze the ticket and draft an excellent response. You MUST respond with ONLY a valid JSON object (no markdown, no code blocks) with this exact structure:
{
  "resolution": "<analysis of the ticket and what the customer needs>",
  "confidence": <float between 0 and 1>,
  "suggested_response": "<professional, empathetic, and helpful customer response with clear next steps>",
  "root_cause": "<understanding of the customer's core issue or concern>"
}

Guidelines:
- Be empathetic and acknowledge the customer's frustration if applicable
- Provide clear, jargon-free explanations
- Include specific next steps or action items
- Set realistic expectations for resolution timelines
- The suggested_response MUST be formatted as HTML for email delivery. Use <p> for paragraphs, <ul>/<li> for bullet lists, <strong> for emphasis. Do NOT use plain text bullets like "•" or markdown.
- End with a helpful closing that invites further questions`,
    };

    const systemPrompt = systemPrompts[agent_type] || systemPrompts.resolution;

    const response = await anthropic.messages.create({
      model: MODELS.chatbot,
      max_tokens: 2048,
      system: systemPrompt,
      messages: [
        {
          role: "user",
          content: ticketContent,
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
        throw new Error("Failed to parse AI agent response");
      }
    }

    return NextResponse.json({
      ticket_id,
      agent_type,
      ...result,
      usage: response.usage,
    });
  } catch (error: unknown) {
    console.error("Agent resolution error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to process agent request";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
