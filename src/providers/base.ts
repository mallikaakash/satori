export interface AIMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AIResponse {
  text: string;
  error?: string;
}

export abstract class AIProvider {
  abstract name: string;
  abstract complete(messages: AIMessage[]): Promise<AIResponse>;
}
