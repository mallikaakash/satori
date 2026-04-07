import { AIProvider, AIMessage, AIResponse } from "./base";

export class MinimaxProvider extends AIProvider {
  name = "Minimax";

  constructor(private apiKey: string, private model: string) {
    super();
  }

  async complete(messages: AIMessage[]): Promise<AIResponse> {
    try {
      const res = await fetch("https://api.minimax.chat/v1/text/chatcompletion_v2", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: this.model || "MiniMax-Text-01",
          messages,
        }),
      });
      if (!res.ok) {
        const err = await res.text();
        return { text: "", error: `Minimax error ${res.status}: ${err}` };
      }
      const data = await res.json();
      return { text: data.choices?.[0]?.message?.content ?? "" };
    } catch (e) {
      return { text: "", error: String(e) };
    }
  }
}
