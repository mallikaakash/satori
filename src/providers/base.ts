export interface AIMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AIUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface AIResponse {
  text: string;
  error?: string;
  usage?: AIUsage;
}

export abstract class AIProvider {
  abstract name: string;
  abstract complete(messages: AIMessage[]): Promise<AIResponse>;
  abstract stream(messages: AIMessage[], onChunk: (text: string) => void): Promise<AIResponse>;
}

// Pricing per 1M tokens (input, output). null = free/local.
export const PROVIDER_PRICING: Record<string, { input: number; output: number } | null> = {
  anthropic: { input: 0.80, output: 4.00 },
  gemini:    { input: 0.10, output: 0.40 },
  minimax:   { input: 0.30, output: 1.20 },
  ollama:    null,
};

export function estimateCost(providerKey: string, usage: AIUsage): string | null {
  const pricing = PROVIDER_PRICING[providerKey];
  if (!pricing) return null;
  const cost = (usage.inputTokens / 1_000_000) * pricing.input
             + (usage.outputTokens / 1_000_000) * pricing.output;
  if (cost < 0.0001) return "<$0.0001";
  return `$${cost.toFixed(4)}`;
}
