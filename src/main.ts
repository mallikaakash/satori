import {
  App,
  Editor,
  EditorPosition,
  EditorSuggest,
  EditorSuggestContext,
  EditorSuggestTriggerInfo,
  MarkdownView,
  Modal,
  Notice,
  Plugin,
  TFile,
} from "obsidian";

import {
  AISlashSettings,
  AISlashSettingTab,
  DEFAULT_SETTINGS,
} from "./settings";
import {
  AIProvider,
  AnthropicProvider,
  GeminiProvider,
  MinimaxProvider,
  OllamaProvider,
} from "./providers";
import { tavilySearch, formatSearchContext } from "./search";
import { ResponseModal } from "./response-modal";

// ---------------------------------------------------------------------------
// Command suggestion items shown in the slash-command dropdown
// ---------------------------------------------------------------------------
interface SlashItem {
  id: "explain" | "search" | "ask";
  label: string;
  hint: string;
}

const SLASH_ITEMS: SlashItem[] = [
  { id: "explain", label: "/explain", hint: "Explain selected text or paragraph" },
  { id: "search",  label: "/search",  hint: "Web-search a query and summarise" },
  { id: "ask",     label: "/ask",     hint: "Ask the AI anything" },
];

// ---------------------------------------------------------------------------
// EditorSuggest — fires when the user types /e, /s, or /a
// ---------------------------------------------------------------------------
class AIEditorSuggest extends EditorSuggest<SlashItem> {
  constructor(app: App, private plugin: AISlashPlugin) {
    super(app);
  }

  onTrigger(
    cursor: EditorPosition,
    editor: Editor,
    _file: TFile | null
  ): EditorSuggestTriggerInfo | null {
    const line = editor.getLine(cursor.line);
    const sub = line.substring(0, cursor.ch);

    // Trigger if user typed a "/" possibly preceded by whitespace
    const match = sub.match(/(?:^|\s)(\/\w*)$/);
    if (!match) return null;

    const word = match[1]; // e.g. "/exp"
    const start = sub.lastIndexOf(word);
    return { start: { line: cursor.line, ch: start }, end: cursor, query: word.slice(1) };
  }

  getSuggestions(ctx: EditorSuggestContext): SlashItem[] {
    const q = ctx.query.toLowerCase();
    return SLASH_ITEMS.filter((i) => i.id.startsWith(q));
  }

  renderSuggestion(item: SlashItem, el: HTMLElement): void {
    el.addClass("ai-slash-suggest-item");
    el.createEl("span", { cls: "ai-slash-suggest-label", text: item.label });
    el.createEl("small", { cls: "ai-slash-suggest-hint", text: item.hint });
  }

  selectSuggestion(item: SlashItem, _evt: MouseEvent | KeyboardEvent): void {
    const { editor, start, end } = this.context!;
    // Remove the typed /... text
    editor.replaceRange("", start, end);
    // Delegate to plugin
    this.plugin.runCommand(item.id, editor);
  }
}

// ---------------------------------------------------------------------------
// Ask-modal: prompts the user for a question when no text is selected
// ---------------------------------------------------------------------------
class AskModal extends Modal {
  result = "";
  onSubmit: (q: string) => void;

  constructor(app: App, onSubmit: (q: string) => void) {
    super(app);
    this.onSubmit = onSubmit;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.createEl("h3", { text: "Ask the AI" });

    const input = contentEl.createEl("input", {
      type: "text",
      cls: "ai-slash-ask-input",
      attr: { placeholder: "Type your question…" },
    });
    input.style.width = "100%";
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && input.value.trim()) {
        this.result = input.value.trim();
        this.close();
        this.onSubmit(this.result);
      }
    });

    const btn = contentEl.createEl("button", { text: "Ask" });
    btn.style.marginTop = "8px";
    btn.addEventListener("click", () => {
      if (input.value.trim()) {
        this.result = input.value.trim();
        this.close();
        this.onSubmit(this.result);
      }
    });

    // Focus input after modal opens
    setTimeout(() => input.focus(), 50);
  }

  onClose() {
    this.contentEl.empty();
  }
}

// ---------------------------------------------------------------------------
// Main plugin
// ---------------------------------------------------------------------------
export default class AISlashPlugin extends Plugin {
  settings!: AISlashSettings;

  async onload() {
    await this.loadSettings();

    // Register EditorSuggest for slash commands
    this.registerEditorSuggest(new AIEditorSuggest(this.app, this));

    // Also expose as command-palette entries
    this.addCommand({
      id: "ai-explain",
      name: "Explain selection / paragraph",
      editorCallback: (editor) => this.runCommand("explain", editor),
    });
    this.addCommand({
      id: "ai-search",
      name: "Web search",
      editorCallback: (editor) => this.runCommand("search", editor),
    });
    this.addCommand({
      id: "ai-ask",
      name: "Ask AI",
      editorCallback: (editor) => this.runCommand("ask", editor),
    });

    this.addSettingTab(new AISlashSettingTab(this.app, this));
  }

  // -----------------------------------------------------------------------
  // Central dispatcher
  // -----------------------------------------------------------------------
  async runCommand(
    command: "explain" | "search" | "ask",
    editor: Editor
  ): Promise<void> {
    const selection = editor.getSelection().trim();

    if (command === "explain") {
      const text = selection || this.getParagraphUnderCursor(editor);
      if (!text) {
        new Notice("Select some text first, or place the cursor in a paragraph.");
        return;
      }
      await this.handleExplain(text, editor);
    } else if (command === "search") {
      if (selection) {
        await this.handleSearch(selection, editor);
      } else {
        new AskModal(this.app, (q) => this.handleSearch(q, editor)).open();
      }
    } else {
      // ask
      if (selection) {
        await this.handleAsk(selection, editor);
      } else {
        new AskModal(this.app, (q) => this.handleAsk(q, editor)).open();
      }
    }
  }

  // -----------------------------------------------------------------------
  // Explain
  // -----------------------------------------------------------------------
  private async handleExplain(text: string, editor: Editor): Promise<void> {
    const messages = [{
      role: "user" as const,
      content: `Please explain the following in a clear, concise way. Use markdown formatting where helpful.\n\n---\n${text}\n---`,
    }];
    await this.streamResponse("explain", text, messages, editor);
  }

  // -----------------------------------------------------------------------
  // Search
  // -----------------------------------------------------------------------
  private async handleSearch(query: string, editor: Editor): Promise<void> {
    if (!this.settings.tavilyKey) {
      const messages = [{
        role: "user" as const,
        content: `Answer this question to the best of your knowledge. Note that you do not have access to live web results.\n\nQuestion: ${query}`,
      }];
      await this.streamResponse("search", query, messages, editor, "> [!warning] No Tavily key — answer from model knowledge only\n\n");
      return;
    }

    const notice = new Notice("Searching the web…", 0);
    try {
      const results = await tavilySearch(query, this.settings.tavilyKey);
      notice.hide();
      const context = formatSearchContext(results);
      const messages = [{
        role: "user" as const,
        content: `Use the following web search results to answer the question. Cite sources with markdown links.\n\nSearch results:\n${context}\n\nQuestion: ${query}`,
      }];
      await this.streamResponse("search", query, messages, editor);
    } catch (e) {
      notice.hide();
      new Notice(`Search error: ${e}`, 5000);
    }
  }

  // -----------------------------------------------------------------------
  // Ask
  // -----------------------------------------------------------------------
  private async handleAsk(question: string, editor: Editor): Promise<void> {
    const messages = [{ role: "user" as const, content: question }];
    await this.streamResponse("ask", question, messages, editor);
  }

  // -----------------------------------------------------------------------
  // Core streaming dispatcher
  // -----------------------------------------------------------------------
  private async streamResponse(
    command: string,
    query: string,
    messages: { role: "user" | "assistant"; content: string }[],
    editor: Editor,
    prefix = ""
  ): Promise<void> {
    const provider = this.getProvider();

    if (this.settings.insertMode === "modal") {
      const modal = new ResponseModal(this.app, command, query, this.settings.provider, editor);
      modal.open();

      const { error, usage } = await provider.stream(messages, (chunk) => {
        modal.appendChunk(chunk);
      });

      if (error) {
        modal.showError(`Error: ${error}`);
        return;
      }
      modal.finalize(usage);
      return;
    }

    // Inline callout — stream into the note directly
    const calloutType = command === "explain" ? "info" : command === "search" ? "note" : "tip";
    const title = command === "explain" ? "Explanation" : command === "search" ? `Search: ${query}` : `Ask: ${query}`;
    const header = `\n> [!${calloutType}]+ ${title}\n`;

    const cursor = editor.getCursor("to");
    const insertPos: EditorPosition = { line: cursor.line, ch: editor.getLine(cursor.line).length };

    // Insert the callout header + prefix immediately
    editor.replaceRange(header + (prefix ? `> ${prefix}\n` : ""), insertPos);

    let currentLine = insertPos.line + (prefix ? 2 : 1);
    let lineBuffer = "> ";

    const { error } = await provider.stream(messages, (chunk) => {
      // Split chunks on newlines to keep callout `>` prefixes correct
      const parts = chunk.split("\n");
      lineBuffer += parts[0];
      if (parts.length > 1) {
        for (let i = 0; i < parts.length - 1; i++) {
          const line = i === 0 ? lineBuffer : `> ${parts[i]}`;
          const pos: EditorPosition = { line: currentLine, ch: editor.getLine(currentLine)?.length ?? 0 };
          if (i === 0) {
            editor.replaceRange(lineBuffer + "\n", { line: currentLine, ch: editor.getLine(currentLine)?.length ?? 0 });
          } else {
            editor.replaceRange(line + "\n", { line: currentLine, ch: editor.getLine(currentLine)?.length ?? 0 });
          }
          currentLine++;
          void line; void pos;
        }
        lineBuffer = `> ${parts[parts.length - 1]}`;
      }
    });

    // Flush remaining buffer
    if (lineBuffer.trim() !== ">") {
      const pos: EditorPosition = { line: currentLine, ch: editor.getLine(currentLine)?.length ?? 0 };
      editor.replaceRange(lineBuffer + "\n", pos);
    }

    if (error) new Notice(`Error: ${error}`, 5000);
  }

  // -----------------------------------------------------------------------
  // Helpers
  // -----------------------------------------------------------------------
  private getParagraphUnderCursor(editor: Editor): string {
    const cursor = editor.getCursor();
    const totalLines = editor.lineCount();
    let start = cursor.line;
    let end = cursor.line;

    while (start > 0 && editor.getLine(start - 1).trim() !== "") start--;
    while (end < totalLines - 1 && editor.getLine(end + 1).trim() !== "") end++;

    return Array.from({ length: end - start + 1 }, (_, i) => editor.getLine(start + i)).join("\n").trim();
  }

  getProvider(): AIProvider {
    const s = this.settings;
    switch (s.provider) {
      case "anthropic":
        return new AnthropicProvider(s.anthropicKey, s.anthropicModel);
      case "gemini":
        return new GeminiProvider(s.geminiKey, s.geminiModel);
      case "minimax":
        return new MinimaxProvider(s.minimaxKey, s.minimaxModel);
      case "ollama":
        return new OllamaProvider(s.ollamaBaseUrl, s.ollamaModel);
    }
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }
}
