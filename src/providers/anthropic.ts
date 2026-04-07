import { AIProvider, AIMessage, AIResponse } from "./base";

export class AnthropicProvider extends AIProvider {
  name = "Anthropic";

  constructor(private apiKey: string, private model: string) {
    super();
  }

  async complete(messages: AIMessage[]): Promise<AIResponse> {
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": this.apiKey,
          "anthropic-version": "2023-06-01",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: this.model || "claude-3-5-haiku-latest",
          max_tokens: 1024,
          messages,
        }),
      });
      if (!res.ok) {
        const err = await res.text();
        return { text: "", error: `Anthropic error ${res.status}: ${err}` };
      }
      const data = await res.json();
      return { text: data.content?.[0]?.text ?? "" };
    } catch (e) {
      return { text: "", error: String(e) };
    }
  }
}
