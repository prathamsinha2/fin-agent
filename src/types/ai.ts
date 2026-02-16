export interface ToolCallStatus {
  name: string;
  status: "running" | "done";
}

export type StreamEvent =
  | { type: "text"; content: string }
  | { type: "tool_call"; name: string }
  | { type: "tool_result"; name: string };

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  toolCalls: ToolCallStatus[];
  timestamp: Date;
}

export interface HistoryMessage {
  role: "user" | "assistant";
  content: string;
}

// OpenAI-compatible types for function calling
export interface OpenAIFunctionDef {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

export interface OpenAIToolCall {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string;
  };
}
