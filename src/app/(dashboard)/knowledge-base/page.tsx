"use client";

import { useState, useEffect } from "react";
import {
  BookOpen,
  Sparkles,
  Search,
  FileText,
  Clock,
  Tag,
  Loader2,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

interface KBArticle {
  id: string;
  title: string;
  category: string;
  content: string;
  tags: string[];
  createdAt: string;
  status: "published" | "draft";
}

interface Ticket {
  subject: string;
  description: string;
  category?: string;
}

const STORAGE_KEYS: Record<string, string> = {
  freshdesk: "fixly_freshdesk_config",
  zendesk: "fixly_zendesk_config",
  jira: "fixly_jira_config",
  servicenow: "fixly_servicenow_config",
};

const SYNC_URLS: Record<string, (cfg: Record<string, string>) => string> = {
  freshdesk: (cfg) =>
    `/api/v1/freshdesk/sync?domain=${encodeURIComponent(cfg.domain)}&api_key=${encodeURIComponent(cfg.api_key)}`,
  zendesk: (cfg) =>
    `/api/v1/zendesk/sync?subdomain=${encodeURIComponent(cfg.subdomain)}&email=${encodeURIComponent(cfg.email)}&api_token=${encodeURIComponent(cfg.api_token)}`,
  jira: (cfg) =>
    `/api/v1/jira/sync?domain=${encodeURIComponent(cfg.domain)}&email=${encodeURIComponent(cfg.email)}&api_token=${encodeURIComponent(cfg.api_token)}`,
  servicenow: (cfg) =>
    `/api/v1/servicenow/sync?instance=${encodeURIComponent(cfg.instance)}&username=${encodeURIComponent(cfg.username)}&password=${encodeURIComponent(cfg.password)}`,
};

const KB_STORAGE_KEY = "fixly_kb_articles";

const CATEGORY_COLORS: Record<string, string> = {
  "Access Management": "bg-teal-100 text-teal-700",
  Network: "bg-purple-100 text-purple-700",
  Email: "bg-amber-100 text-amber-700",
  Software: "bg-fixly-100 text-fixly-700",
  Hardware: "bg-orange-100 text-orange-700",
  Security: "bg-red-100 text-red-700",
  "Cloud Services": "bg-sky-100 text-sky-700",
  Database: "bg-orange-100 text-orange-700",
};

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function KnowledgeBasePage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [articles, setArticles] = useState<KBArticle[]>([]);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Load saved articles from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(KB_STORAGE_KEY);
      if (stored) setArticles(JSON.parse(stored));
    } catch {
      // ignore
    }
  }, []);

  // Save articles to localStorage when they change
  useEffect(() => {
    if (articles.length > 0) {
      localStorage.setItem(KB_STORAGE_KEY, JSON.stringify(articles));
    }
  }, [articles]);

  async function fetchTickets(): Promise<Ticket[]> {
    const allTickets: Ticket[] = [];

    for (const [provider, storageKey] of Object.entries(STORAGE_KEYS)) {
      const stored = localStorage.getItem(storageKey);
      if (!stored) continue;

      try {
        const config = JSON.parse(stored);
        const buildUrl = SYNC_URLS[provider];
        if (!buildUrl) continue;

        const res = await fetch(buildUrl(config));
        const data = await res.json();
        if (data.tickets) {
          for (const t of data.tickets) {
            allTickets.push({
              subject: t.subject || "",
              description: t.description || "",
              category: t.category || "",
            });
          }
        }
      } catch {
        // skip failed provider
      }
    }

    return allTickets;
  }

  async function handleGenerate() {
    setGenerating(true);
    setError(null);

    try {
      const tickets = await fetchTickets();
      if (tickets.length === 0) {
        setError(
          "No tickets found. Connect an integration and sync tickets first."
        );
        setGenerating(false);
        return;
      }

      const res = await fetch("/api/v1/kb/generate-from-tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tickets }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: "Generation failed" }));
        throw new Error(data.error || "Generation failed");
      }

      const data = await res.json();
      const newArticles: KBArticle[] = (data.articles || []).map(
        (a: { title: string; content: string; category: string; tags: string[] }, i: number) => ({
          id: `kb-${Date.now()}-${i}`,
          title: a.title,
          category: a.category,
          content: a.content,
          tags: a.tags || [],
          createdAt: new Date().toISOString(),
          status: "draft" as const,
        })
      );

      setArticles((prev) => [...newArticles, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed");
    } finally {
      setGenerating(false);
    }
  }

  const filtered = articles.filter((article) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      article.title.toLowerCase().includes(q) ||
      article.category.toLowerCase().includes(q) ||
      article.content.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-fixly-100">
            <BookOpen className="h-5 w-5 text-fixly-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#38240D]">
              Knowledge Base
            </h1>
            <p className="text-sm text-slate-500">
              AI-generated articles from your support tickets
            </p>
          </div>
        </div>

        <Button onClick={handleGenerate} disabled={generating} className="gap-2">
          {generating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          {generating ? "Generating..." : "Generate from Tickets"}
        </Button>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Search Bar */}
      <div className="relative max-w-lg">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          placeholder="Search articles..."
          className="pl-10"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Articles */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 py-16">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
            <FileText className="h-7 w-7 text-slate-400" />
          </div>
          <h3 className="mt-4 text-lg font-semibold text-[#38240D]">
            No articles found
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            {searchQuery
              ? "Try adjusting your search query."
              : "Generate your first knowledge base article from support tickets."}
          </p>
          {!searchQuery && (
            <Button className="mt-4 gap-2" onClick={handleGenerate} disabled={generating}>
              {generating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Generate from Tickets
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((article) => {
            const isExpanded = expandedId === article.id;
            return (
              <Card
                key={article.id}
                className="transition-shadow hover:shadow-md"
              >
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge
                        className={`border-transparent ${
                          CATEGORY_COLORS[article.category] ??
                          "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {article.category}
                      </Badge>
                      {article.tags.map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                    <Badge className="bg-amber-100 text-amber-700 border-amber-200">
                      Draft
                    </Badge>
                  </div>

                  <button
                    onClick={() => setExpandedId(isExpanded ? null : article.id)}
                    className="mt-3 flex items-center gap-2 text-left w-full group"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                    )}
                    <h3 className="text-base font-semibold text-[#38240D] group-hover:text-fixly-600 transition-colors">
                      {article.title}
                    </h3>
                  </button>

                  {isExpanded && (
                    <div className="mt-3 rounded-lg bg-slate-50 border border-slate-200 p-4 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {article.content}
                    </div>
                  )}

                  <div className="mt-4 flex items-center gap-4 text-xs text-slate-400">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {formatDate(article.createdAt)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Tag className="h-3.5 w-3.5" />
                      {article.category}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
