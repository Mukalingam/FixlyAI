import { NextRequest, NextResponse } from "next/server";
import { anthropic, MODELS } from "@/lib/anthropic";
import { createServiceRoleClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { organization_id, ticket_ids } = body;

    if (!organization_id) {
      return NextResponse.json(
        { error: "organization_id is required" },
        { status: 400 }
      );
    }

    const supabase = createServiceRoleClient();

    // Fetch resolved tickets to generate KB articles from
    let query = supabase
      .from("tickets")
      .select("id, subject, description, category, ai_classification")
      .eq("organization_id", organization_id)
      .eq("status", "resolved")
      .order("created_at", { ascending: false })
      .limit(20);

    if (ticket_ids?.length) {
      query = query.in("id", ticket_ids);
    }

    const { data: tickets, error } = await query;
    if (error) throw error;
    if (!tickets?.length) {
      return NextResponse.json(
        { error: "No resolved tickets found to generate articles from" },
        { status: 404 }
      );
    }

    // Format tickets for Claude
    const ticketSummaries = tickets
      .map(
        (t) =>
          `- Subject: ${t.subject}\n  Category: ${t.category || "Uncategorized"}\n  Description: ${t.description?.substring(0, 300) || "N/A"}`
      )
      .join("\n\n");

    const response = await anthropic.messages.create({
      model: MODELS.kb_generation,
      max_tokens: 4096,
      system: `You are a technical writer for an IT Service Management platform called Fixly AI.
Your job is to generate knowledge base articles from resolved support tickets.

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
          content: `Generate knowledge base articles from these resolved tickets:\n\n${ticketSummaries}`,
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

    // Save articles to database
    const articlesToInsert = articles.map(
      (a: { title: string; content: string; category: string; tags: string[] }) => ({
        organization_id,
        title: a.title,
        content: a.content,
        category: a.category,
        tags: a.tags || [],
        status: "draft",
        source_ticket_ids: tickets.map((t) => t.id),
      })
    );

    const { data: savedArticles, error: insertError } = await supabase
      .from("kb_articles")
      .insert(articlesToInsert)
      .select();

    if (insertError) throw insertError;

    return NextResponse.json({
      articles: savedArticles,
      generated_count: savedArticles?.length || 0,
    });
  } catch (error: unknown) {
    console.error("KB generation error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to generate KB articles";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
