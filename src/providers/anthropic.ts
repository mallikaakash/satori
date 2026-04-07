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
      return {
        text: data.content?.[0]?.text ?? "",
        usage: {
          inputTokens: data.usage?.input_tokens ?? 0,
          outputTokens: data.usage?.output_tokens ?? 0,
        },
      };
    } catch (e) {
      return { text: "", error: String(e) };
    }
  }

  async stream(messages: AIMessage[], onChunk: (text: string) => void): Promise<AIResponse> {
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
          stream: true,
          messages,
        }),
      });
      if (!res.ok) {
        const err = await res.text();
        return { text: "", error: `Anthropic error ${res.status}: ${err}` };
      }

      const reader = res.body!.getReader();
      const dec = new TextDecoder();
      let buf = "";
      let full = "";
      let inputTokens = 0;
      let outputTokens = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const json = JSON.parse(line.slice(6));
            if (json.type === "content_block_delta" && json.delta?.type === "text_delta") {
              full += json.delta.text;
              onChunk(json.delta.text);
            }
            if (json.type === "message_start") {
              inputTokens = json.message?.usage?.input_tokens ?? 0;
            }
            if (json.type === "message_delta") {
              outputTokens = json.usage?.output_tokens ?? 0;
            }
          } catch { /* skip malformed */ }
        }
      }

      return { text: full, usage: { inputTokens, outputTokens } };
    } catch (e) {
      return { text: "", error: String(e) };
    }
  }
}
