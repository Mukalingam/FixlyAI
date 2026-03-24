"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  Send,
  Sparkles,
  ThumbsUp,
  ThumbsDown,
  Paperclip,
  Bot,
  User,
  Database,
  Ticket,
  BarChart3,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  feedback?: "up" | "down" | null;
}

interface ChatInterfaceProps {
  messages: Message[];
  onMessagesChange: (messages: Message[]) => void;
  loading?: boolean;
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

const CHART_COLORS = [
  "#C05800", "#713600", "#D4A05A", "#38240D",
  "#F59E0B", "#E8C88A", "#9A4600", "#B8860B",
  "#CD853F", "#DEB887",
];

const SUGGESTIONS = [
  { icon: Ticket, label: "Summarize open tickets", prompt: "Give me a summary of all open tickets" },
  { icon: BarChart3, label: "Ticket analytics", prompt: "Show me ticket analytics and trends" },
  { icon: ShieldCheck, label: "SLA compliance", prompt: "How is our SLA compliance looking?" },
  { icon: Zap, label: "Quick troubleshoot", prompt: "Help me troubleshoot a common IT issue" },
];

function InlineChart({
  type,
  data,
}: {
  type: "pie" | "bar";
  data: { name: string; value: number }[];
}) {
  if (!data || data.length === 0) return null;

  if (type === "pie") {
    return (
      <div className="my-4 flex items-center gap-6 rounded-xl bg-slate-50/80 p-4">
        <ResponsiveContainer width={160} height={160}>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={38}
              outerRadius={65}
              paddingAngle={3}
              dataKey="value"
            >
              {data.map((_, i) => (
                <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
        <div className="flex flex-col gap-2 text-xs">
          {data.map((entry, i) => (
            <div key={i} className="flex items-center gap-2">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
              />
              <span className="text-slate-600">
                {entry.name}: <strong className="text-slate-800">{entry.value}</strong>
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="my-4 rounded-xl bg-slate-50/80 p-4">
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={data}>
          <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={30} />
          <Tooltip />
          <Bar dataKey="value" radius={[6, 6, 0, 0]}>
            {data.map((_, i) => (
              <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ChatInterface({ messages, onMessagesChange, loading: externalLoading }: ChatInterfaceProps) {
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [ticketContext, setTicketContext] = useState<Record<string, unknown>[]>([]);
  const [ticketCount, setTicketCount] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const fetches: Promise<Record<string, unknown>[]>[] = [];
    for (const source of SYNC_SOURCES) {
      const stored = localStorage.getItem(source.storageKey);
      if (!stored) continue;
      try {
        const config = JSON.parse(stored);
        const url = source.buildUrl(config);
        fetches.push(
          fetch(url)
            .then((res) => res.json())
            .then((data) => (data.tickets ? data.tickets : []))
            .catch(() => [] as Record<string, unknown>[])
        );
      } catch {
        // skip
      }
    }
    if (fetches.length > 0) {
      Promise.all(fetches).then((results) => {
        const merged = results.flat();
        setTicketContext(merged);
        setTicketCount(merged.length);
      });
    }
  }, []);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${Math.min(textarea.scrollHeight, 160)}px`;
    }
  }, [input]);

  const sendMessage = useCallback(
    async (content: string) => {
      if (!content.trim() || isTyping) return;

      const userMessage: Message = {
        id: `user-${Date.now()}`,
        role: "user",
        content: content.trim(),
        timestamp: new Date(),
      };

      const updatedMessages = [...messages, userMessage];
      onMessagesChange(updatedMessages);
      setInput("");
      setIsTyping(true);

      try {
        const history = messages.map((m) => ({ role: m.role, content: m.content }));

        const res = await fetch("/api/v1/chat/message", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: content.trim(),
            history,
            ticketContext,
          }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to get response");

        const aiMessage: Message = {
          id: `ai-${Date.now()}`,
          role: "assistant",
          content: data.message,
          timestamp: new Date(),
          feedback: null,
        };

        onMessagesChange([...updatedMessages, aiMessage]);
      } catch {
        const errorMessage: Message = {
          id: `error-${Date.now()}`,
          role: "assistant",
          content: "I'm sorry, I encountered an error processing your request. Please try again.",
          timestamp: new Date(),
          feedback: null,
        };
        onMessagesChange([...updatedMessages, errorMessage]);
      } finally {
        setIsTyping(false);
      }
    },
    [isTyping, messages, ticketContext, onMessagesChange]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const handleFeedback = (messageId: string, type: "up" | "down") => {
    onMessagesChange(
      messages.map((m) =>
        m.id === messageId ? { ...m, feedback: m.feedback === type ? null : type } : m
      )
    );
  };

  const renderContent = (text: string) => {
    const chartPattern = /```chart:(pie|bar)\s*\n([\s\S]*?)```/g;
    const parts: { type: "text" | "chart"; content: string; chartType?: "pie" | "bar" }[] = [];
    let lastIndex = 0;
    let match;

    while ((match = chartPattern.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push({ type: "text", content: text.slice(lastIndex, match.index) });
      }
      parts.push({ type: "chart", content: match[2].trim(), chartType: match[1] as "pie" | "bar" });
      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
      parts.push({ type: "text", content: text.slice(lastIndex) });
    }

    return parts.map((part, idx) => {
      if (part.type === "chart" && part.chartType) {
        try {
          const data = JSON.parse(part.content);
          return <InlineChart key={idx} type={part.chartType} data={data} />;
        } catch {
          return <span key={idx} className="text-red-400 text-xs">[Chart data error]</span>;
        }
      }
      return <span key={idx}>{renderMarkdown(part.content)}</span>;
    });
  };

  const renderMarkdown = (text: string) => {
    const lines = text.split("\n");
    return lines.map((line, i) => {
      // Horizontal rule
      if (line.match(/^\s*[-*_]{3,}\s*$/)) {
        return <hr key={i} className="my-3 border-slate-200" />;
      }

      let processed = line
        .replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-[#38240D]">$1</strong>')
        .replace(
          /`(.*?)`/g,
          '<code class="rounded-md bg-slate-100 px-1.5 py-0.5 text-xs font-mono text-fixly-700">$1</code>'
        );

      // Headings: #, ##, ###
      const headingMatch = line.match(/^(#{1,3})\s+(.*)$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const headingText = processed.replace(/^#{1,3}\s+/, "");
        const sizeClass = level === 1 ? "text-base" : level === 2 ? "text-[15px]" : "text-sm";
        return (
          <div key={i} className={`font-semibold text-[#38240D] mt-3 mb-1 ${sizeClass}`}>
            <span dangerouslySetInnerHTML={{ __html: headingText }} />
          </div>
        );
      }

      // Bullet list
      if (line.match(/^\s*[-*]\s/)) {
        processed = processed.replace(
          /^\s*[-*]\s/,
          '<span class="text-fixly-500 mr-1.5">&#8226;</span>'
        );
        return (
          <div key={i} className="flex pl-3 py-0.5">
            <span dangerouslySetInnerHTML={{ __html: processed }} />
          </div>
        );
      }

      // Numbered list
      if (line.match(/^\s*\d+\.\s/)) {
        return (
          <div key={i} className="pl-3 py-0.5">
            <span dangerouslySetInnerHTML={{ __html: processed }} />
          </div>
        );
      }

      // Empty line = paragraph break
      if (line.trim() === "") {
        return <div key={i} className="h-2" />;
      }

      return (
        <span key={i}>
          <span dangerouslySetInnerHTML={{ __html: processed }} />
          {i < lines.length - 1 && <br />}
        </span>
      );
    });
  };

  const hasMessages = messages.length > 0;

  return (
    <div className="relative flex flex-1 flex-col h-full bg-gradient-to-b from-slate-50 to-white">
      {/* Header bar */}
      <div className="flex items-center justify-between border-b border-slate-200/80 bg-white/80 backdrop-blur-sm px-6 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-fixly-500 to-fixly-700 shadow-sm">
            <Sparkles className="h-4.5 w-4.5 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-[#38240D]">Fixly AI</h1>
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-orange-500 animate-pulse" />
              <span className="text-xs text-slate-400">Ready to help</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {ticketCount > 0 && (
            <div className="flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1.5">
              <Database className="h-3.5 w-3.5 text-orange-600" />
              <span className="text-xs font-medium text-orange-700">
                {ticketCount} ticket{ticketCount !== 1 ? "s" : ""} loaded
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto">
        {externalLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="flex items-center gap-3 text-slate-400">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-fixly-600" />
              <span className="text-sm">Loading conversation...</span>
            </div>
          </div>
        ) : !hasMessages ? (
          <div className="flex flex-col items-center justify-center h-full px-6">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-fixly-500 to-fixly-700 shadow-lg shadow-fixly-200 mb-6">
              <Sparkles className="h-8 w-8 text-white" />
            </div>
            <h2 className="text-2xl font-semibold text-[#38240D] mb-2">
              How can I help you today?
            </h2>
            <p className="text-sm text-slate-500 mb-8 max-w-md text-center">
              I can help with ticket management, troubleshooting, analytics, SLA tracking, and more.
            </p>
            <div className="grid grid-cols-2 gap-3 w-full max-w-lg">
              {SUGGESTIONS.map((s, i) => (
                <button
                  key={i}
                  onClick={() => sendMessage(s.prompt)}
                  className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-left hover:border-fixly-300 hover:bg-fixly-50/50 hover:shadow-sm transition-all"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 group-hover:bg-fixly-100 transition-colors">
                    <s.icon className="h-4.5 w-4.5 text-slate-500 group-hover:text-fixly-600 transition-colors" />
                  </div>
                  <span className="text-sm font-medium text-slate-700 group-hover:text-[#38240D]">
                    {s.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="px-4 py-6">
            <div className="mx-auto max-w-2xl space-y-1">
              {messages.map((message) => (
                <div key={message.id}>
                  {message.role === "user" ? (
                    <div className="flex justify-end mb-6">
                      <div className="flex items-start gap-3 max-w-[85%]">
                        <div className="rounded-2xl rounded-tr-md bg-fixly-600 px-4 py-3 text-sm leading-relaxed text-white shadow-sm">
                          {message.content}
                        </div>
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 mt-0.5">
                          <User className="h-4 w-4 text-slate-600" />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex mb-6">
                      <div className="flex items-start gap-3 max-w-[85%]">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-fixly-500 to-fixly-700 mt-0.5 shadow-sm">
                          <Bot className="h-4 w-4 text-white" />
                        </div>
                        <div className="flex flex-col">
                          <div className="rounded-2xl rounded-tl-md bg-white border border-slate-200/80 px-4 py-3 text-sm leading-relaxed text-slate-700 shadow-sm">
                            {message.content ? (
                              renderContent(message.content)
                            ) : (
                              <span className="text-slate-300">...</span>
                            )}
                          </div>
                          {message.content && (
                            <div className="flex items-center gap-0.5 mt-1.5 ml-1">
                              <button
                                onClick={() => handleFeedback(message.id, "up")}
                                className={cn(
                                  "p-1.5 rounded-lg transition-all",
                                  message.feedback === "up"
                                    ? "text-orange-600 bg-orange-50"
                                    : "text-slate-300 hover:text-slate-500 hover:bg-slate-100"
                                )}
                              >
                                <ThumbsUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => handleFeedback(message.id, "down")}
                                className={cn(
                                  "p-1.5 rounded-lg transition-all",
                                  message.feedback === "down"
                                    ? "text-red-500 bg-red-50"
                                    : "text-slate-300 hover:text-slate-500 hover:bg-slate-100"
                                )}
                              >
                                <ThumbsDown className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {isTyping && (
                <div className="flex mb-6">
                  <div className="flex items-start gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-fixly-500 to-fixly-700 mt-0.5 shadow-sm">
                      <Bot className="h-4 w-4 text-white" />
                    </div>
                    <div className="rounded-2xl rounded-tl-md bg-white border border-slate-200/80 px-5 py-4 shadow-sm">
                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-fixly-400 animate-bounce [animation-delay:0ms]" />
                        <span className="h-2 w-2 rounded-full bg-fixly-400 animate-bounce [animation-delay:150ms]" />
                        <span className="h-2 w-2 rounded-full bg-fixly-400 animate-bounce [animation-delay:300ms]" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </div>
        )}
      </div>

      {/* Floating input area */}
      <div className={cn("px-4 pb-4", !hasMessages ? "pt-0" : "pt-2")}>
        <div className="mx-auto max-w-2xl">
          <div className="flex items-end gap-2 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-lg shadow-slate-200/50 focus-within:border-fixly-300 focus-within:shadow-fixly-100/50 transition-all">
            <button
              className="flex-shrink-0 p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-all mb-0.5"
              title="Attach file"
            >
              <Paperclip className="h-5 w-5" />
            </button>
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Message Fixly AI..."
              rows={1}
              className="flex-1 resize-none bg-transparent text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none leading-6 py-1"
              style={{ maxHeight: "160px" }}
            />
            <button
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || isTyping}
              className={cn(
                "flex-shrink-0 flex h-9 w-9 items-center justify-center rounded-xl transition-all mb-0.5",
                input.trim() && !isTyping
                  ? "bg-fixly-600 text-white hover:bg-fixly-700 shadow-sm"
                  : "bg-slate-100 text-slate-400 cursor-not-allowed"
              )}
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-center text-[11px] text-slate-400">
            Fixly AI can make mistakes. Verify important information.
          </p>
        </div>
      </div>
    </div>
  );
}
