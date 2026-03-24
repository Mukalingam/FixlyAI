"use client";

import { useState } from "react";
import { Sparkles, Loader2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn, getConfidenceColor } from "@/lib/utils";

interface ClassificationResult {
  category: string;
  subcategory: string;
  priority: string;
  confidence: number;
  reasoning: string;
}

interface ClassifyButtonProps {
  ticketId: string;
  subject: string;
  description: string;
  onClassified?: (result: ClassificationResult) => void;
  className?: string;
}

export function ClassifyButton({
  ticketId,
  subject,
  description,
  onClassified,
  className,
}: ClassifyButtonProps) {
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [result, setResult] = useState<ClassificationResult | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleClassify() {
    setState("loading");
    setErrorMsg("");

    try {
      const res = await fetch("/api/v1/tickets/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticket_id: ticketId, subject, description }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Classification failed" }));
        throw new Error(err.error || "Classification failed");
      }

      const data = await res.json();
      const classification: ClassificationResult = data.classification;
      setResult(classification);
      setState("done");
      onClassified?.(classification);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Classification failed");
      setState("error");
    }
  }

  if (state === "error") {
    return (
      <div className={cn("space-y-2", className)}>
        <p className="text-sm text-red-600">{errorMsg}</p>
        <Button
          onClick={handleClassify}
          variant="outline"
          size="sm"
          className="gap-2 text-red-600 border-red-200 hover:bg-red-50"
        >
          <Sparkles className="h-4 w-4" />
          Retry Classification
        </Button>
      </div>
    );
  }

  if (state === "loading") {
    return (
      <Button
        variant="outline"
        disabled
        className={cn("gap-2", className)}
      >
        <Loader2 className="h-4 w-4 animate-spin" />
        Analyzing ticket...
      </Button>
    );
  }

  if (state === "done" && result) {
    return (
      <div className={cn("space-y-2", className)}>
        <div className="flex items-center gap-2 text-sm text-orange-600">
          <CheckCircle2 className="h-4 w-4" />
          <span className="font-medium">Classification complete</span>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm space-y-1">
          <div className="flex justify-between">
            <span className="text-slate-500">Category</span>
            <span className="font-medium text-[#38240D]">
              {result.category}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Priority</span>
            <span className="font-medium text-[#38240D] uppercase">
              {result.priority}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Confidence</span>
            <span
              className={cn("font-medium", getConfidenceColor(result.confidence))}
            >
              {Math.round(result.confidence * 100)}%
            </span>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setState("idle");
            setResult(null);
          }}
          className="text-xs text-slate-500"
        >
          Re-classify
        </Button>
      </div>
    );
  }

  return (
    <Button
      onClick={handleClassify}
      className={cn(
        "gap-2 bg-fixly-600 text-white hover:bg-fixly-700",
        className
      )}
    >
      <Sparkles className="h-4 w-4" />
      Classify with AI
    </Button>
  );
}
