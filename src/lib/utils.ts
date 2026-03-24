import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(date));
}

export function timeAgo(date: string | Date) {
  const now = new Date();
  const then = new Date(date);
  const seconds = Math.floor((now.getTime() - then.getTime()) / 1000);

  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return formatDate(date);
}

export function getPriorityColor(priority: string) {
  switch (priority) {
    case "p1":
      return "bg-red-100 text-red-700 border-red-200";
    case "p2":
      return "bg-amber-100 text-amber-700 border-amber-200";
    case "p3":
      return "bg-teal-100 text-teal-700 border-teal-200";
    case "p4":
      return "bg-slate-100 text-slate-700 border-slate-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}

export function getStatusColor(status: string) {
  switch (status) {
    case "open":
      return "bg-fixly-100 text-fixly-700";
    case "pending":
      return "bg-amber-100 text-amber-700";
    case "resolved":
      return "bg-orange-100 text-orange-700";
    case "closed":
      return "bg-slate-100 text-slate-700";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

export function getConfidenceColor(confidence: number) {
  if (confidence >= 0.85) return "text-orange-600";
  if (confidence >= 0.6) return "text-amber-600";
  return "text-red-600";
}

export function getConfidenceBgColor(confidence: number) {
  if (confidence >= 0.85) return "bg-orange-500";
  if (confidence >= 0.6) return "bg-amber-500";
  return "bg-red-500";
}
