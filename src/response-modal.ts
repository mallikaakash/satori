import { App, Modal, MarkdownRenderer, Component } from "obsidian";

export class ResponseModal extends Modal {
  private component: Component;

  constructor(
    app: App,
    private command: string,
    private query: string,
    private response: string
  ) {
    super(app);
    this.component = new Component();
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.addClass("ai-slash-modal");

    contentEl.createEl("div", { cls: "ai-slash-modal-header" }, (header) => {
      header.createEl("span", { cls: "ai-slash-badge", text: command_label(this.command) });
      if (this.query) {
        header.createEl("span", { cls: "ai-slash-query", text: this.query });
      }
    });

    const body = contentEl.createEl("div", { cls: "ai-slash-modal-body" });
    MarkdownRenderer.render(this.app, this.response, body, "", this.component);
  }

  onClose() {
    this.component.unload();
    this.contentEl.empty();
  }
}

function command_label(cmd: string): string {
  switch (cmd) {
    case "explain": return "Explain";
    case "search": return "Web Search";
    case "ask": return "Ask AI";
    default: return cmd;
  }
}
