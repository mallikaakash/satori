import { AIProvider, AIMessage, AIResponse } from "./base";

export class OllamaProvider extends AIProvider {
  name = "Ollama";

  constructor(private baseUrl: string, private model: string) {
    super();
  }

  async complete(messages: AIMessage[]): Promise<AIResponse> {
    try {
      const url = `${this.baseUrl || "http://localhost:11434"}/api/chat`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model: this.model || "llama3.2",
          messages,
          stream: false,
        }),
      });
      if (!res.ok) {
        const err = await res.text();
        return { text: "", error: `Ollama error ${res.status}: ${err}` };
      }
      const data = await res.json();
      return {
        text: data.message?.content ?? "",
        usage: {
          inputTokens: data.prompt_eval_count ?? 0,
          outputTokens: data.eval_count ?? 0,
        },
      };
    } catch (e) {
      return { text: "", error: String(e) };
    }
  }

  async stream(messages: AIMessage[], onChunk: (text: string) => void): Promise<AIResponse> {
    try {
      const url = `${this.baseUrl || "http://localhost:11434"}/api/chat`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model: this.model || "llama3.2",
          messages,
          stream: true,
        }),
      });
      if (!res.ok) {
        const err = await res.text();
        return { text: "", error: `Ollama error ${res.status}: ${err}` };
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
          if (!line.trim()) continue;
          try {
            const json = JSON.parse(line);
            if (!json.done && json.message?.content) {
              full += json.message.content;
              onChunk(json.message.content);
            }
            if (json.done) {
              inputTokens = json.prompt_eval_count ?? 0;
              outputTokens = json.eval_count ?? 0;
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
