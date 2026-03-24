"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { ConversationList, StoredConversation } from "@/components/chat/conversation-list";
import { ChatInterface, Message } from "@/components/chat/chat-interface";

interface ConversationMeta {
  id: string;
  title: string;
  preview: string;
  updatedAt: number;
}

function generateTitle(messages: Message[]): string {
  const firstUserMsg = messages.find((m) => m.role === "user");
  if (!firstUserMsg) return "New Chat";
  const text = firstUserMsg.content;
  return text.length > 50 ? text.slice(0, 50) + "..." : text;
}

function parseApiMessages(
  msgs: { id: string; role: string; content: string; feedback?: string; created_at: string }[]
): Message[] {
  return msgs.map((m) => ({
    id: m.id,
    role: m.role as "user" | "assistant",
    content: m.content,
    timestamp: new Date(m.created_at),
    feedback: (m.feedback as "up" | "down" | null) ?? null,
  }));
}

export default function ChatbotPage() {
  const [conversations, setConversations] = useState<ConversationMeta[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [activeMessages, setActiveMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const isNewChat = useRef(false);

  // Use refs to avoid stale closures in callbacks
  const activeMessagesRef = useRef<Message[]>([]);
  const activeIdRef = useRef<string>("");
  const conversationsRef = useRef<ConversationMeta[]>([]);
  activeMessagesRef.current = activeMessages;
  activeIdRef.current = activeId;
  conversationsRef.current = conversations;

  // Load conversation list from Supabase on mount
  useEffect(() => {
    fetch("/api/v1/chat/conversations", { credentials: "include" })
      .then((res) => res.json())
      .then(async (data) => {
        if (data.conversations && data.conversations.length > 0) {
          setConversations(data.conversations);
          const firstId = data.conversations[0].id;
          setActiveId(firstId);
          try {
            const msgRes = await fetch(`/api/v1/chat/conversations/${firstId}`, { credentials: "include" });
            const msgData = await msgRes.json();
            if (msgData.messages) {
              setActiveMessages(parseApiMessages(msgData.messages));
            }
          } catch (err) {
            console.error("Failed to load messages:", err);
          }
        } else if (data.conversations) {
          setConversations(data.conversations);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleSelectConversation = useCallback(async (id: string) => {
    if (id === activeIdRef.current) return; // Already selected
    isNewChat.current = false;
    setActiveId(id);
    setMessagesLoading(true);
    setActiveMessages([]);
    try {
      const res = await fetch(`/api/v1/chat/conversations/${id}`, { credentials: "include" });
      const data = await res.json();
      if (data.messages) {
        setActiveMessages(parseApiMessages(data.messages));
      }
    } catch (err) {
      console.error("Failed to load messages:", err);
    } finally {
      setMessagesLoading(false);
    }
  }, []);

  const handleMessagesChange = useCallback(
    async (newMessages: Message[]) => {
      // Use refs for current state to avoid stale closures
      const currentActiveId = activeIdRef.current;
      const currentMessages = activeMessagesRef.current;
      const currentConversations = conversationsRef.current;

      setActiveMessages(newMessages);

      const title = generateTitle(newMessages);
      const prevCount = currentMessages.length;
      const newOnes = newMessages.slice(prevCount);

      if (isNewChat.current || !currentConversations.find((c) => c.id === currentActiveId)) {
        // Create new conversation in Supabase
        isNewChat.current = false;
        try {
          const res = await fetch("/api/v1/chat/conversations", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ title, messages: newMessages }),
          });
          const data = await res.json();
          if (data.id) {
            const newConv: ConversationMeta = {
              id: data.id,
              title,
              preview: newMessages[newMessages.length - 1]?.content.slice(0, 100) || "",
              updatedAt: Date.now(),
            };
            setActiveId(data.id);
            setConversations((prev) => [newConv, ...prev]);
          }
        } catch (err) {
          console.error("Failed to create conversation:", err);
        }
      } else if (newOnes.length > 0) {
        // Append new messages to existing conversation
        try {
          await fetch(`/api/v1/chat/conversations/${currentActiveId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({
              title,
              messages: newOnes.map((m) => ({ role: m.role, content: m.content })),
            }),
          });
          setConversations((prev) =>
            prev
              .map((c) =>
                c.id === currentActiveId
                  ? { ...c, title, preview: newMessages[newMessages.length - 1]?.content.slice(0, 100) || c.preview, updatedAt: Date.now() }
                  : c
              )
              .sort((a, b) => b.updatedAt - a.updatedAt)
          );
        } catch (err) {
          console.error("Failed to update conversation:", err);
        }
      } else {
        // Feedback update
        for (let i = 0; i < newMessages.length; i++) {
          if (i < currentMessages.length && newMessages[i].feedback !== currentMessages[i].feedback) {
            try {
              await fetch(`/api/v1/chat/conversations/${currentActiveId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({
                  feedback: { messageId: newMessages[i].id, type: newMessages[i].feedback || null },
                }),
              });
            } catch (err) {
              console.error("Failed to update feedback:", err);
            }
            break;
          }
        }
      }
    },
    [] // No dependencies needed — we use refs for current values
  );

  const handleNewChat = useCallback(() => {
    isNewChat.current = true;
    setActiveId(`new-${Date.now()}`);
    setActiveMessages([]);
    setMessagesLoading(false);
  }, []);

  const handleDeleteConversation = useCallback(async (id: string) => {
    try {
      await fetch("/api/v1/chat/conversations", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ id }),
      });

      setConversations((prev) => {
        const updated = prev.filter((c) => c.id !== id);
        if (id === activeIdRef.current) {
          if (updated.length > 0) {
            setActiveId(updated[0].id);
            isNewChat.current = false;
          } else {
            isNewChat.current = true;
            setActiveId(`new-${Date.now()}`);
            setActiveMessages([]);
          }
        }
        return updated;
      });
    } catch (err) {
      console.error("Failed to delete conversation:", err);
    }
  }, []);

  const sidebarConversations: StoredConversation[] = conversations.map((c) => ({
    id: c.id,
    title: c.title,
    preview: c.preview,
    updatedAt: c.updatedAt,
  }));

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-64px)] items-center justify-center">
        <div className="flex items-center gap-3 text-slate-400">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-fixly-600" />
          <span className="text-sm">Loading chats...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-64px)] overflow-hidden">
      <ConversationList
        conversations={sidebarConversations}
        activeId={activeId}
        onSelect={handleSelectConversation}
        onNewChat={handleNewChat}
        onDelete={handleDeleteConversation}
      />
      <ChatInterface
        messages={activeMessages}
        onMessagesChange={handleMessagesChange}
        loading={messagesLoading}
      />
    </div>
  );
}
