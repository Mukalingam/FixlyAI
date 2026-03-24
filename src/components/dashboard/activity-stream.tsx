"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  CircleDot,
  CircleCheckBig,
  Hourglass,
  OctagonAlert,
  CircleX,
  Inbox,
  Loader2,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn, getPriorityColor } from "@/lib/utils";

type ActivityStatus = "open" | "pending" | "resolved" | "closed" | "escalated";

interface ActivityItem {
  id: string;
  ticketId: string;
  title: string;
  status: ActivityStatus;
  priority: string;
  timeAgo: string;
  createdAt: string;
}

const statusConfig: Record<
  ActivityStatus,
  { icon: typeof CircleDot; color: string }
> = {
  open: { icon: CircleDot, color: "text-fixly-500" },
  pending: { icon: Hourglass, color: "text-amber-500" },
  resolved: { icon: CircleCheckBig, color: "text-orange-500" },
  closed: { icon: CircleX, color: "text-slate-400" },
  escalated: { icon: OctagonAlert, color: "text-red-500" },
};

function relativeTime(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = now - then;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

interface SyncSource {
  storageKey: string;
  buildUrl: (cfg: Record<string, string>) => string;
}

const SYNC_SOURCES: SyncSource[] = [
  {
    storageKey: "fixly_freshdesk_config",
    buildUrl: (cfg) =>
      `/api/v1/freshdesk/sync?domain=${encodeURIComponent(cfg.domain)}&api_key=${encodeURIComponent(cfg.api_key)}`,
  },
  {
    storageKey: "fixly_zendesk_config",
    buildUrl: (cfg) =>
      `/api/v1/zendesk/sync?subdomain=${encodeURIComponent(cfg.subdomain)}&email=${encodeURIComponent(cfg.email)}&api_token=${encodeURIComponent(cfg.api_token)}`,
  },
  {
    storageKey: "fixly_jira_config",
    buildUrl: (cfg) =>
      `/api/v1/jira/sync?domain=${encodeURIComponent(cfg.domain)}&email=${encodeURIComponent(cfg.email)}&api_token=${encodeURIComponent(cfg.api_token)}`,
  },
  {
    storageKey: "fixly_servicenow_config",
    buildUrl: (cfg) =>
      `/api/v1/servicenow/sync?instance=${encodeURIComponent(cfg.instance)}&username=${encodeURIComponent(cfg.username)}&password=${encodeURIComponent(cfg.password)}`,
  },
];

export function ActivityStream() {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetches: Promise<ActivityItem[]>[] = [];

    for (const source of SYNC_SOURCES) {
      const stored = localStorage.getItem(source.storageKey);
      if (!stored) continue;

      try {
        const config = JSON.parse(stored);
        const url = source.buildUrl(config);

        fetches.push(
          fetch(url)
            .then((res) => res.json())
            .then((data) => {
              if (data.tickets) {
                return data.tickets.map((t: Record<string, unknown>) => ({
                  id: t.id as string,
                  ticketId: t.id as string,
                  title: t.subject as string,
                  status: (t.status as ActivityStatus) || "open",
                  priority: (t.priority as string) || "p3",
                  timeAgo: relativeTime(t.created_at as string),
                  createdAt: t.created_at as string,
                }));
              }
              return [];
            })
            .catch(() => [] as ActivityItem[])
        );
      } catch {
        // skip invalid config
      }
    }

    if (fetches.length === 0) {
      setLoading(false);
      return;
    }

    Promise.all(fetches)
      .then((results) => {
        const merged = results.flat();
        // Sort by creation date descending, take 10 most recent
        merged.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setActivities(merged.slice(0, 10));
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <Card className="flex flex-col">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-fixly-500" />
            <CardTitle>Activity Stream</CardTitle>
          </div>
          <div className="flex items-center gap-1.5 rounded-full bg-orange-50 px-2.5 py-1 text-xs font-medium text-orange-700">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-orange-500" />
            </span>
            Live
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto pt-0">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-fixly-500" />
            <p className="mt-2 text-sm text-slate-500">Loading activity...</p>
          </div>
        ) : activities.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
              <Inbox className="h-7 w-7 text-slate-400" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-[#38240D]">
              No recent activity
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Connect an integration to start syncing tickets and seeing activity here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {activities.map((activity) => {
              const statusInfo =
                statusConfig[activity.status] || statusConfig.open;
              const StatusIcon = statusInfo.icon;

              return (
                <div
                  key={activity.id}
                  className="group flex items-center gap-3 py-3 transition-colors hover:bg-slate-50 -mx-6 px-6 cursor-pointer"
                >
                  <StatusIcon
                    className={cn("h-4 w-4 shrink-0", statusInfo.color)}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-fixly-600">
                        {activity.ticketId}
                      </span>
                      <span className="text-xs text-slate-400">
                        {activity.timeAgo}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-sm text-slate-700">
                      {activity.title}
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className={cn(
                      "shrink-0 text-[10px] uppercase",
                      getPriorityColor(activity.priority)
                    )}
                  >
                    {activity.priority}
                  </Badge>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
