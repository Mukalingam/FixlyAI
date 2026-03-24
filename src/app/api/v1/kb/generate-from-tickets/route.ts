import { NextRequest, NextResponse } from "next/server";
import { anthropic, MODELS } from "@/lib/anthropic";

interface TicketInput {
  subject: string;
  description?: string;
  category?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { tickets } = body as { tickets: TicketInput[] };

    if (!tickets?.length) {
      return NextResponse.json(
        { error: "At least one ticket is required" },
        { status: 400 }
      );
    }

    const ticketSummaries = tickets
      .slice(0, 20)
      .map(
        (t) =>
          `- Subject: ${t.subject}\n  Category: ${t.category || "Uncategorized"}\n  Description: ${(t.description || "N/A").substring(0, 300)}`
      )
      .join("\n\n");

    const response = await anthropic.messages.create({
      model: MODELS.kb_generation,
      max_tokens: 4096,
      system: `You are a technical writer for an IT Service Management platform called Fixly AI.
Your job is to generate knowledge base articles from support tickets.

Generate clear, helpful articles that:
- Have a descriptive title
- Include step-by-step resolution instructions
- Cover common variations of the issue
- Are written for end-users (not too technical)
- Include troubleshooting tips

Respond with ONLY a valid JSON array of articles (no markdown, no code blocks):
[
  {
    "title": "Article title",
    "content": "Full article content in markdown format",
    "category": "Category name",
    "tags": ["tag1", "tag2"]
  }
]`,
      messages: [
        {
          role: "user",
          content: `Generate knowledge base articles from these support tickets:\n\n${ticketSummaries}`,
        },
      ],
    });

    const responseText =
      response.content[0].type === "text" ? response.content[0].text : "";

    let articles;
    try {
      articles = JSON.parse(responseText);
    } catch {
      const jsonMatch = responseText.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        articles = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("Failed to parse KB generation response");
      }
    }

    return NextResponse.json({ articles });
  } catch (error: unknown) {
    console.error("KB generation error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to generate KB articles";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
