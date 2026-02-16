"use client";

import { useRef, useEffect } from "react";
import { Bot, Trash2 } from "lucide-react";
import { useAIChat } from "@/hooks/use-ai-chat";
import { ChatMessageBubble } from "./chat-message";
import { ChatInput } from "./chat-input";
import { Button } from "@/components/ui/button";

const suggestions = [
  "How much did I spend this month?",
  "Show my active subscriptions",
  "Where can I save money?",
  "What are my upcoming charges?",
];

export function ChatWindow() {
  const { messages, sendMessage, isStreaming, clearMessages } = useAIChat();
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll whenever content inside the messages area changes
  // (new messages, typewriter animation growing text, tool call status updates)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const observer = new MutationObserver(() => {
      el.scrollTop = el.scrollHeight;
    });

    observer.observe(el, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => observer.disconnect();
  }, []);

  const isEmpty = messages.length === 0;

  return (
    <div className="flex-1 glass-card flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-border/50">
        <div className="flex items-center gap-2">
          <Bot className="w-5 h-5 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">FinTrack AI</h2>
        </div>
        {!isEmpty && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={clearMessages}
            className="text-muted-foreground hover:text-foreground"
            title="Clear chat"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        )}
      </div>

      {/* Messages area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-5">
        {isEmpty ? (
          <div className="h-full flex items-center justify-center">
            <div className="text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
                <Bot className="w-7 h-7 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">
                Financial AI Assistant
              </h3>
              <p className="text-sm text-muted-foreground max-w-sm">
                Ask me anything about your finances. I can analyze spending
                patterns, suggest savings, and help you manage subscriptions.
              </p>
              <div className="flex flex-wrap gap-2 justify-center pt-2">
                {suggestions.map((chip) => (
                  <button
                    key={chip}
                    onClick={() => sendMessage(chip)}
                    className="suggestion-chip cursor-pointer"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg) => (
              <ChatMessageBubble key={msg.id} message={msg} />
            ))}
          </div>
        )}
      </div>

      {/* Input */}
      <div className="border-t border-border/50 p-4">
        <ChatInput onSend={sendMessage} disabled={isStreaming} />
      </div>
    </div>
  );
}
