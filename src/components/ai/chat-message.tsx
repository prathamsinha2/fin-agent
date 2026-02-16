"use client";

import { useState, useEffect, useRef } from "react";
import { Bot } from "lucide-react";
import type { ChatMessage } from "@/types/ai";
import { ToolCallDisplay } from "./tool-call-display";

function BouncingDots() {
  return (
    <div className="flex items-center gap-1">
      <span className="w-1.5 h-1.5 bg-muted-foreground/60 rounded-full animate-bounce [animation-delay:0ms]" />
      <span className="w-1.5 h-1.5 bg-muted-foreground/60 rounded-full animate-bounce [animation-delay:150ms]" />
      <span className="w-1.5 h-1.5 bg-muted-foreground/60 rounded-full animate-bounce [animation-delay:300ms]" />
    </div>
  );
}

/**
 * Self-driven typewriter: reveals text word-by-word whenever fullText grows.
 * Initializes to fullText.length so pre-existing messages render instantly.
 * New streaming messages start with "" so visibleLen = 0, then animate when text arrives.
 */
function useTypewriter(fullText: string) {
  const [visibleLen, setVisibleLen] = useState(fullText.length);
  const textRef = useRef(fullText);
  textRef.current = fullText;

  // Each tick advances one word, then the state change re-triggers this effect
  useEffect(() => {
    if (visibleLen >= fullText.length) return;

    const timer = setTimeout(() => {
      setVisibleLen((prev) => {
        const text = textRef.current;
        if (prev >= text.length) return prev;
        // Advance to next word boundary
        let next = prev + 1;
        while (next < text.length && text[next] !== " " && text[next] !== "\n") {
          next++;
        }
        return next;
      });
    }, 25);

    return () => clearTimeout(timer);
  }, [visibleLen, fullText.length]);

  return fullText.slice(0, visibleLen);
}

function UserMessage({ content }: { content: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[80%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-primary-foreground text-sm whitespace-pre-wrap">
        {content}
      </div>
    </div>
  );
}

function AssistantMessage({ message }: { message: ChatMessage }) {
  const displayedText = useTypewriter(message.content);
  const hasContent = displayedText.length > 0;
  const hasToolCalls = message.toolCalls.length > 0;
  const isLoading = !message.content && !hasToolCalls;

  return (
    <div className="flex gap-2.5 items-start">
      <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
        <Bot className="w-4 h-4 text-primary" />
      </div>
      <div className="max-w-[80%] rounded-2xl rounded-bl-md bg-card border border-border/50 px-4 py-2.5 text-sm">
        {hasToolCalls && <ToolCallDisplay toolCalls={message.toolCalls} />}
        {hasContent ? (
          <div className="whitespace-pre-wrap text-foreground">
            {displayedText}
          </div>
        ) : isLoading ? (
          <BouncingDots />
        ) : null}
      </div>
    </div>
  );
}

export function ChatMessageBubble({ message }: { message: ChatMessage }) {
  if (message.role === "user") {
    return <UserMessage content={message.content} />;
  }
  return <AssistantMessage message={message} />;
}
