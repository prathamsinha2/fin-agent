"use client";

import { useState, useRef, useCallback } from "react";
import type { ChatMessage, StreamEvent, HistoryMessage } from "@/types/ai";

export function useAIChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const sendMessage = useCallback(
    async (content: string) => {
      if (isStreaming || !content.trim()) return;

      const userMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content: content.trim(),
        toolCalls: [],
        timestamp: new Date(),
      };

      const assistantId = crypto.randomUUID();
      const assistantMsg: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        toolCalls: [],
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, userMsg, assistantMsg]);
      setIsStreaming(true);

      // Build history from existing messages (exclude the new ones)
      const history: HistoryMessage[] = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: content.trim(), history }),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          throw new Error(`Request failed: ${res.status}`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          // Keep the last potentially incomplete line in buffer
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || !trimmed.startsWith("data: ")) continue;

            const payload = trimmed.slice(6);
            if (payload === "[DONE]") continue;

            try {
              const event: StreamEvent = JSON.parse(payload);

              setMessages((prev) => {
                const updated = [...prev];
                const lastIdx = updated.length - 1;
                const last = { ...updated[lastIdx] };

                if (event.type === "text") {
                  last.content += event.content;
                } else if (event.type === "tool_call") {
                  last.toolCalls = [
                    ...last.toolCalls,
                    { name: event.name, status: "running" },
                  ];
                } else if (event.type === "tool_result") {
                  last.toolCalls = last.toolCalls.map((tc) =>
                    tc.name === event.name && tc.status === "running"
                      ? { ...tc, status: "done" as const }
                      : tc,
                  );
                }

                updated[lastIdx] = last;
                return updated;
              });
            } catch {
              // Skip malformed JSON lines
            }
          }
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") return;

        setMessages((prev) => {
          const updated = [...prev];
          const lastIdx = updated.length - 1;
          const last = { ...updated[lastIdx] };
          if (!last.content) {
            last.content =
              "Sorry, something went wrong. Please try again.";
          }
          updated[lastIdx] = last;
          return updated;
        });
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [isStreaming, messages],
  );

  const clearMessages = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    setMessages([]);
    setIsStreaming(false);
  }, []);

  return { messages, sendMessage, isStreaming, clearMessages };
}
