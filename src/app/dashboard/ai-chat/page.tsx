import { Bot } from "lucide-react";

export default function AIChatPage() {
  return (
    <div className="p-6 lg:p-8 flex flex-col h-[calc(100vh-5rem)] lg:h-screen">
      <div className="flex items-center gap-3 mb-6">
        <Bot className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold text-foreground">AI Agent</h1>
      </div>

      <div className="flex-1 glass-card p-6 flex flex-col">
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
              <Bot className="w-8 h-8 text-primary" />
            </div>
            <h2 className="text-xl font-semibold text-foreground">
              Financial AI Assistant
            </h2>
            <p className="text-sm text-muted-foreground max-w-md">
              Ask me anything about your finances. I can analyze spending
              patterns, suggest savings, and help you manage subscriptions.
            </p>
            <div className="flex flex-wrap gap-2 justify-center pt-2">
              {[
                "Analyze my spending",
                "Find unused subscriptions",
                "Budget recommendations",
                "Upcoming renewals",
              ].map((chip) => (
                <span key={chip} className="suggestion-chip">
                  {chip}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-border/50 pt-4 mt-4">
          <div className="input-dark flex items-center gap-2 opacity-60 cursor-not-allowed">
            <span className="text-muted-foreground text-sm">
              Chat will be available after AI setup...
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
