"use client";

import Link from "next/link";
import {
  Tags,
  MessageSquareText,
  BarChart3,
  BookOpen,
  TrendingUp,
  Search,
  ArrowRight,
  Lock,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface UseCaseCard {
  id: string;
  code: string;
  title: string;
  description: string;
  icon: LucideIcon;
  href: string;
  iconBg: string;
  iconColor: string;
  comingSoon?: boolean;
}

const useCases: UseCaseCard[] = [
  {
    id: "uc01",
    code: "UC01",
    title: "Intelligent Ticket Classification",
    description:
      "Multi-label classification with confidence scoring and auto-routing.",
    icon: Tags,
    href: "/tickets",
    iconBg: "bg-fixly-100",
    iconColor: "text-fixly-600",
  },
  {
    id: "uc02",
    code: "UC02",
    title: "AI IT Support Chatbot",
    description:
      "Conversational AI assistant for first-line support and knowledge retrieval.",
    icon: MessageSquareText,
    href: "/chatbot",
    iconBg: "bg-orange-100",
    iconColor: "text-orange-600",
  },
  {
    id: "uc03",
    code: "UC03",
    title: "Predictive Analytics",
    description:
      "Forecast ticket volumes, identify trends, and predict SLA breaches proactively.",
    icon: BarChart3,
    href: "/analytics",
    iconBg: "bg-amber-100",
    iconColor: "text-amber-600",
  },
  {
    id: "uc04",
    code: "UC04",
    title: "AI Knowledge Base Generator",
    description:
      "Auto-generate KB articles from resolved tickets and support interactions.",
    icon: BookOpen,
    href: "/knowledge-base",
    iconBg: "bg-teal-100",
    iconColor: "text-teal-600",
  },
  {
    id: "uc05",
    code: "UC05",
    title: "CSI Insights",
    description:
      "Continuous Service Improvement driven by AI analysis of service patterns.",
    icon: TrendingUp,
    href: "#",
    iconBg: "bg-purple-100",
    iconColor: "text-purple-600",
    comingSoon: true,
  },
  {
    id: "uc06",
    code: "UC06",
    title: "RCA Assistant",
    description:
      "AI-assisted Root Cause Analysis with correlation detection and timeline mapping.",
    icon: Search,
    href: "#",
    iconBg: "bg-rose-100",
    iconColor: "text-rose-600",
    comingSoon: true,
  },
];

export function UseCaseCards() {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-[#38240D]">AI Use Cases</h2>
      <div className="grid gap-3">
        {useCases.map((uc) => {
          const IconComp = uc.icon;

          const cardContent = (
            <Card
              className={cn(
                "group relative overflow-hidden p-4 transition-all",
                uc.comingSoon
                  ? "opacity-70"
                  : "cursor-pointer hover:shadow-md hover:border-fixly-200"
              )}
            >
              <div className="flex items-start gap-3">
                {/* Icon */}
                <div
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                    uc.iconBg
                  )}
                >
                  <IconComp className={cn("h-5 w-5", uc.iconColor)} />
                </div>

                {/* Content */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#38240D] leading-tight">
                      {uc.title}
                    </h3>
                    <Badge
                      variant="outline"
                      className="shrink-0 text-[10px] font-mono"
                    >
                      {uc.code}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {uc.description}
                  </p>
                </div>
              </div>

              {/* Footer arrow or coming soon */}
              <div className="mt-3 flex items-center justify-end">
                {uc.comingSoon ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                    <Lock className="h-3 w-3" />
                    Coming Soon
                  </span>
                ) : (
                  <ArrowRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-fixly-500" />
                )}
              </div>
            </Card>
          );

          if (uc.comingSoon) {
            return <div key={uc.id}>{cardContent}</div>;
          }

          return (
            <Link key={uc.id} href={uc.href}>
              {cardContent}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
