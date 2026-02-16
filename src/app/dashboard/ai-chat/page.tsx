"use client";

import { Bot } from "lucide-react";
import { ChatWindow } from "@/components/ai/chat-window";

export default function AIChatPage() {
  return (
    <div className="p-6 lg:p-8 flex flex-col h-[calc(100vh-5rem)] lg:h-screen">
      <div className="flex items-center gap-3 mb-6">
        <Bot className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold text-foreground">AI Agent</h1>
      </div>

      <ChatWindow />
    </div>
  );
}
