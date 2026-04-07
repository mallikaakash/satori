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
      return { text: data.message?.content ?? "" };
    } catch (e) {
      return { text: "", error: String(e) };
    }
  }
}
