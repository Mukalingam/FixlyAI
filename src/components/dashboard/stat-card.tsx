"use client";

import type { LucideIcon } from "lucide-react";
import { TrendingUp, TrendingDown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string;
  change: number;
  changeLabel: string;
  icon: LucideIcon;
  iconColor?: string;
}

export function StatCard({
  title,
  value,
  change,
  changeLabel,
  icon: Icon,
  iconColor = "bg-fixly-100 text-fixly-600",
}: StatCardProps) {
  const isPositive = change >= 0;

  return (
    <Card className="relative overflow-hidden p-5 transition-shadow hover:shadow-md">
      {/* Header row: title + icon */}
      <div className="flex items-start justify-between">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
          {title}
        </p>
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
            iconColor
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>

      {/* Value */}
      <p className="mt-2 text-3xl font-bold tracking-tight text-[#38240D]">
        {value}
      </p>

      {/* Trend indicator */}
      <div className="mt-3 flex items-center gap-1.5">
        <span
          className={cn(
            "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold",
            isPositive
              ? "bg-orange-50 text-orange-700"
              : "bg-red-50 text-red-700"
          )}
        >
          {isPositive ? (
            <TrendingUp className="h-3 w-3" />
          ) : (
            <TrendingDown className="h-3 w-3" />
          )}
          {isPositive ? "+" : ""}
          {change}%
        </span>
        <span className="text-xs text-slate-400">{changeLabel}</span>
      </div>
    </Card>
  );
}
