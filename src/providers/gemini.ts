import { AIProvider, AIMessage, AIResponse } from "./base";

export class GeminiProvider extends AIProvider {
  name = "Gemini";

  constructor(private apiKey: string, private model: string) {
    super();
  }

  async complete(messages: AIMessage[]): Promise<AIResponse> {
    try {
      const model = this.model || "gemini-2.0-flash";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${this.apiKey}`;
      const contents = messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ contents }),
      });
      if (!res.ok) {
        const err = await res.text();
        return { text: "", error: `Gemini error ${res.status}: ${err}` };
      }
      const data = await res.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      const usage = data.usageMetadata;
      return {
        text,
        usage: {
          inputTokens: usage?.promptTokenCount ?? 0,
          outputTokens: usage?.candidatesTokenCount ?? 0,
        },
      };
    } catch (e) {
      return { text: "", error: String(e) };
    }
  }

  async stream(messages: AIMessage[], onChunk: (text: string) => void): Promise<AIResponse> {
    try {
      const model = this.model || "gemini-2.0-flash";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${this.apiKey}`;
      const contents = messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ contents }),
      });
      if (!res.ok) {
        const err = await res.text();
        return { text: "", error: `Gemini error ${res.status}: ${err}` };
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
            const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
            if (text) { full += text; onChunk(text); }
            const usage = json.usageMetadata;
            if (usage) {
              inputTokens = usage.promptTokenCount ?? inputTokens;
              outputTokens = usage.candidatesTokenCount ?? outputTokens;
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
