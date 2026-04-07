import { AIProvider, AIMessage, AIResponse } from "./base";

export class MinimaxProvider extends AIProvider {
  name = "Minimax";

  constructor(private apiKey: string, private model: string) {
    super();
  }

  async complete(messages: AIMessage[]): Promise<AIResponse> {
    try {
      const res = await fetch("https://api.minimax.io/v1/text/chatcompletion_v2", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: this.model || "minimax-m2.5",
          messages,
        }),
      });
      if (!res.ok) {
        const err = await res.text();
        return { text: "", error: `Minimax error ${res.status}: ${err}` };
      }
      const data = await res.json();
      return {
        text: data.choices?.[0]?.message?.content ?? "",
        usage: {
          inputTokens: data.usage?.prompt_tokens ?? 0,
          outputTokens: data.usage?.completion_tokens ?? 0,
        },
      };
    } catch (e) {
      return { text: "", error: String(e) };
    }
  }

  async stream(messages: AIMessage[], onChunk: (text: string) => void): Promise<AIResponse> {
    try {
      const res = await fetch("https://api.minimax.io/v1/text/chatcompletion_v2", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: this.model || "minimax-m2.5",
          stream: true,
          messages,
        }),
      });
      if (!res.ok) {
        const err = await res.text();
        return { text: "", error: `Minimax error ${res.status}: ${err}` };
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
          const raw = line.slice(6).trim();
          if (raw === "[DONE]") continue;
          try {
            const json = JSON.parse(raw);
            const text = json.choices?.[0]?.delta?.content;
            if (text) { full += text; onChunk(text); }
            if (json.usage) {
              inputTokens = json.usage.prompt_tokens ?? inputTokens;
              outputTokens = json.usage.completion_tokens ?? outputTokens;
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
