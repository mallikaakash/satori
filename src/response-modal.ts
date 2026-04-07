import { App, Modal, MarkdownRenderer, Component, Editor, Notice } from "obsidian";
import { estimateCost, AIUsage } from "./providers/base";

export class ResponseModal extends Modal {
  private component: Component;
  private bodyEl: HTMLElement | null = null;
  private streamEl: HTMLElement | null = null;
  private costEl: HTMLElement | null = null;
  private rawText = "";
  // Capture insert position at open time so it stays valid after editor focus changes
  private insertLine: number;
  private insertCh: number;

  constructor(
    app: App,
    private command: string,
    private query: string,
    private providerKey: string,
    private editor?: Editor
  ) {
    super(app);
    this.component = new Component();
    // Snapshot cursor position now, before the modal steals focus
    if (editor) {
      const cursor = editor.getCursor("to");
      this.insertLine = cursor.line;
      this.insertCh = editor.getLine(cursor.line).length;
    } else {
      this.insertLine = 0;
      this.insertCh = 0;
    }
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.addClass("ai-slash-modal");
    this.component.load();

    // Header
    contentEl.createEl("div", { cls: "ai-slash-modal-header" }, (header) => {
      header.createEl("span", { cls: "ai-slash-badge", text: command_label(this.command) });
      if (this.query) {
        header.createEl("span", { cls: "ai-slash-query", text: this.query });
      }
      header.createEl("span", { cls: "ai-slash-header-spacer" });
      this.costEl = header.createEl("span", { cls: "ai-slash-cost" });

      // Copy all
      const copyBtn = header.createEl("button", { cls: "ai-slash-icon-btn", attr: { "aria-label": "Copy response" } });
      copyBtn.innerHTML = icon_copy(14);
      copyBtn.addEventListener("click", () => {
        navigator.clipboard.writeText(this.rawText).then(() => {
          copyBtn.innerHTML = icon_check(14);
          setTimeout(() => { copyBtn.innerHTML = icon_copy(14); }, 1500);
        });
      });

      // Insert all into note
      if (this.editor) {
        const insertBtn = header.createEl("button", { cls: "ai-slash-icon-btn", attr: { "aria-label": "Insert into note" } });
        insertBtn.innerHTML = icon_insert(14);
        insertBtn.addEventListener("click", () => {
          this.doInsert(this.rawText);
          new Notice("Inserted into note");
          this.close();
        });
      }
    });

    // Body
    this.bodyEl = contentEl.createEl("div", { cls: "ai-slash-modal-body" });

    // Streaming placeholder — a single <pre> we append to, no repaints
    this.streamEl = this.bodyEl.createEl("pre", { cls: "ai-slash-stream-pre" });
    this.streamEl.createEl("span", { cls: "ai-slash-cursor", text: "▍" });
  }

  appendChunk(chunk: string) {
    this.rawText += chunk;
    if (!this.streamEl) return;
    // Remove the cursor span, append text, re-add cursor — no full repaint
    const cursor = this.streamEl.querySelector(".ai-slash-cursor");
    if (cursor) cursor.remove();
    this.streamEl.appendText(chunk);
    this.streamEl.createEl("span", { cls: "ai-slash-cursor", text: "▍" });
  }

  finalize(usage?: AIUsage) {
    if (!this.bodyEl) return;
    this.bodyEl.empty();

    if (!this.rawText) {
      this.bodyEl.createEl("p", {
        text: "No response received. Check your API key in plugin settings.",
        cls: "ai-slash-error",
      });
      return;
    }

    // Re-render as markdown now that streaming is done
    MarkdownRenderer.render(this.app, this.rawText, this.bodyEl, "", this.component);

    // Token + cost line
    if (usage && this.costEl) {
      const cost = estimateCost(this.providerKey, usage);
      const tokens = usage.inputTokens + usage.outputTokens;
      this.costEl.setText(cost ? `${tokens} tokens · ${cost}` : `${tokens} tokens · free`);
    }
  }

  showError(msg: string) {
    if (!this.bodyEl) return;
    this.bodyEl.empty();
    this.bodyEl.createEl("p", { text: msg, cls: "ai-slash-error" });
  }

  private doInsert(text: string) {
    if (!this.editor) return;
    // Insert at the position we snapshotted when the modal opened
    this.editor.replaceRange("\n" + text, { line: this.insertLine, ch: this.insertCh });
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

function icon_copy(s: number) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
}
function icon_check(s: number) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
}
function icon_insert(s: number) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12l7 7 7-7"/></svg>`;
}
