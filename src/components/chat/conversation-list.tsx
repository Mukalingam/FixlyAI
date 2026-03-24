"use client";

import { useState } from "react";
import { Plus, Search, MessageSquareText, Trash2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StoredConversation {
  id: string;
  title: string;
  preview: string;
  updatedAt: number;
}

interface ConversationListProps {
  conversations: StoredConversation[];
  activeId: string;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onDelete: (id: string) => void;
}

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function ConversationList({
  conversations,
  activeId,
  onSelect,
  onNewChat,
  onDelete,
}: ConversationListProps) {
  const [search, setSearch] = useState("");

  const filtered = conversations.filter(
    (c) =>
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.preview.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex h-full w-[280px] flex-col border-r border-slate-200 bg-slate-50/50">
      {/* Header */}
      <div className="flex flex-col gap-3 p-4 border-b border-slate-200/80">
        <button
          onClick={onNewChat}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-fixly-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-fixly-700 transition-colors shadow-sm"
        >
          <Plus className="h-4 w-4" />
          New Chat
        </button>
        {conversations.length > 0 && (
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              placeholder="Search chats..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-fixly-300 focus:ring-1 focus:ring-fixly-100 transition-all"
            />
          </div>
        )}
      </div>

      {/* Conversation list */}
      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 p-8 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100">
              {conversations.length === 0 ? (
                <Sparkles className="h-5 w-5 text-slate-400" />
              ) : (
                <MessageSquareText className="h-5 w-5 text-slate-400" />
              )}
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">
                {conversations.length === 0 ? "No chats yet" : "No results"}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {conversations.length === 0
                  ? "Start a new conversation"
                  : "Try a different search term"}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col py-2 px-2 gap-0.5">
            {filtered.map((conversation) => (
              <div
                key={conversation.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelect(conversation.id)}
                onKeyDown={(e) => { if (e.key === "Enter") onSelect(conversation.id); }}
                className={cn(
                  "group flex flex-col gap-1 rounded-lg px-3 py-2.5 text-left transition-all relative cursor-pointer",
                  activeId === conversation.id
                    ? "bg-white shadow-sm border border-slate-200/80"
                    : "hover:bg-white/80"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "text-sm font-medium truncate",
                      activeId === conversation.id ? "text-fixly-700" : "text-slate-700"
                    )}
                  >
                    {conversation.title}
                  </span>
                  <span className="text-[10px] text-slate-400 whitespace-nowrap flex-shrink-0">
                    {timeAgo(conversation.updatedAt)}
                  </span>
                </div>
                <p className="text-xs text-slate-400 truncate pr-6">
                  {conversation.preview}
                </p>
                {/* Delete button on hover */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(conversation.id);
                  }}
                  className="absolute right-2 bottom-2.5 p-1 rounded-md text-slate-300 hover:text-red-500 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-all"
                  title="Delete conversation"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
