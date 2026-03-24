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

    // Fetch ticket statistics
    const { count: totalTickets } = await supabase
      .from("tickets")
      .select("*", { count: "exact", head: true })
      .eq("organization_id", organization_id);

    const { count: openTickets } = await supabase
      .from("tickets")
      .select("*", { count: "exact", head: true })
      .eq("organization_id", organization_id)
      .eq("status", "open");

    const { count: resolvedTickets } = await supabase
      .from("tickets")
      .select("*", { count: "exact", head: true })
      .eq("organization_id", organization_id)
      .eq("status", "resolved");

    const { count: aiClassifiedTickets } = await supabase
      .from("tickets")
      .select("*", { count: "exact", head: true })
      .eq("organization_id", organization_id)
      .not("ai_classification", "is", null);

    // Get category distribution
    const { data: categoryData } = await supabase
      .from("tickets")
      .select("category")
      .eq("organization_id", organization_id)
      .not("category", "is", null) as { data: { category: string }[] | null };

    const categoryDistribution: Record<string, number> = {};
    categoryData?.forEach((t) => {
      if (t.category) {
        categoryDistribution[t.category] =
          (categoryDistribution[t.category] || 0) + 1;
      }
    });

    // Get priority distribution
    const { data: priorityData } = await supabase
      .from("tickets")
      .select("priority")
      .eq("organization_id", organization_id) as { data: { priority: string }[] | null };

    const priorityDistribution: Record<string, number> = {};
    priorityData?.forEach((t) => {
      priorityDistribution[t.priority] =
        (priorityDistribution[t.priority] || 0) + 1;
    });

    return NextResponse.json({
      kpis: {
        total_tickets: totalTickets || 0,
        open_tickets: openTickets || 0,
        resolved_tickets: resolvedTickets || 0,
        ai_classified: aiClassifiedTickets || 0,
        resolution_rate:
          totalTickets && totalTickets > 0
            ? Math.round(((resolvedTickets || 0) / totalTickets) * 100)
            : 0,
        ai_classification_rate:
          totalTickets && totalTickets > 0
            ? Math.round(
                ((aiClassifiedTickets || 0) / totalTickets) * 100
              )
            : 0,
      },
      category_distribution: categoryDistribution,
      priority_distribution: priorityDistribution,
    });
  } catch (error: unknown) {
    console.error("Analytics error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to fetch analytics";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
