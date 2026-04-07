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

      // Gemini uses a different message format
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
      return { text };
    } catch (e) {
      return { text: "", error: String(e) };
    }
  }
}
