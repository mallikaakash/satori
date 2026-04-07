import { App, PluginSettingTab, Setting } from "obsidian";
import type AISlashPlugin from "./main";

export type ProviderName = "anthropic" | "gemini" | "minimax" | "ollama";

export interface AISlashSettings {
  provider: ProviderName;
  anthropicKey: string;
  anthropicModel: string;
  geminiKey: string;
  geminiModel: string;
  minimaxKey: string;
  minimaxModel: string;
  ollamaBaseUrl: string;
  ollamaModel: string;
  tavilyKey: string;
  insertMode: "callout" | "modal";
}

export const DEFAULT_SETTINGS: AISlashSettings = {
  provider: "gemini",
  anthropicKey: "",
  anthropicModel: "claude-3-5-haiku-latest",
  geminiKey: "",
  geminiModel: "gemini-2.0-flash",
  minimaxKey: "",
  minimaxModel: "MiniMax-Text-01",
  ollamaBaseUrl: "http://localhost:11434",
  ollamaModel: "llama3.2",
  tavilyKey: "",
  insertMode: "callout",
};

export class AISlashSettingTab extends PluginSettingTab {
  constructor(app: App, private plugin: AISlashPlugin) {
    super(app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl("h2", { text: "AI Slash Commands" });

    // Active provider
    new Setting(containerEl)
      .setName("Active provider")
      .setDesc("Which AI backend to use")
      .addDropdown((dd) =>
        dd
          .addOption("gemini", "Gemini")
          .addOption("anthropic", "Anthropic")
          .addOption("minimax", "Minimax")
          .addOption("ollama", "Ollama (local)")
          .setValue(this.plugin.settings.provider)
          .onChange(async (v) => {
            this.plugin.settings.provider = v as ProviderName;
            await this.plugin.saveSettings();
            this.display();
          })
      );

    // Insert mode
    new Setting(containerEl)
      .setName("Response mode")
      .setDesc("Inline callout inserts the answer into your note. Modal pops it up without modifying the note.")
      .addDropdown((dd) =>
        dd
          .addOption("callout", "Insert as callout block")
          .addOption("modal", "Show in modal")
          .setValue(this.plugin.settings.insertMode)
          .onChange(async (v) => {
            this.plugin.settings.insertMode = v as "callout" | "modal";
            await this.plugin.saveSettings();
          })
      );

    containerEl.createEl("h3", { text: "Gemini" });
    new Setting(containerEl).setName("API key").addText((t) =>
      t
        .setPlaceholder("AIza...")
        .setValue(this.plugin.settings.geminiKey)
        .onChange(async (v) => {
          this.plugin.settings.geminiKey = v;
          await this.plugin.saveSettings();
        })
    );
    new Setting(containerEl).setName("Model").addText((t) =>
      t
        .setPlaceholder("gemini-2.0-flash")
        .setValue(this.plugin.settings.geminiModel)
        .onChange(async (v) => {
          this.plugin.settings.geminiModel = v;
          await this.plugin.saveSettings();
        })
    );

    containerEl.createEl("h3", { text: "Anthropic" });
    new Setting(containerEl).setName("API key").addText((t) =>
      t
        .setPlaceholder("sk-ant-...")
        .setValue(this.plugin.settings.anthropicKey)
        .onChange(async (v) => {
          this.plugin.settings.anthropicKey = v;
          await this.plugin.saveSettings();
        })
    );
    new Setting(containerEl).setName("Model").addText((t) =>
      t
        .setPlaceholder("claude-3-5-haiku-latest")
        .setValue(this.plugin.settings.anthropicModel)
        .onChange(async (v) => {
          this.plugin.settings.anthropicModel = v;
          await this.plugin.saveSettings();
        })
    );

    containerEl.createEl("h3", { text: "Minimax" });
    new Setting(containerEl).setName("API key").addText((t) =>
      t
        .setPlaceholder("...")
        .setValue(this.plugin.settings.minimaxKey)
        .onChange(async (v) => {
          this.plugin.settings.minimaxKey = v;
          await this.plugin.saveSettings();
        })
    );
    new Setting(containerEl).setName("Model").addText((t) =>
      t
        .setPlaceholder("MiniMax-Text-01")
        .setValue(this.plugin.settings.minimaxModel)
        .onChange(async (v) => {
          this.plugin.settings.minimaxModel = v;
          await this.plugin.saveSettings();
        })
    );

    containerEl.createEl("h3", { text: "Ollama (local)" });
    new Setting(containerEl).setName("Base URL").addText((t) =>
      t
        .setPlaceholder("http://localhost:11434")
        .setValue(this.plugin.settings.ollamaBaseUrl)
        .onChange(async (v) => {
          this.plugin.settings.ollamaBaseUrl = v;
          await this.plugin.saveSettings();
        })
    );
    new Setting(containerEl).setName("Model").addText((t) =>
      t
        .setPlaceholder("llama3.2")
        .setValue(this.plugin.settings.ollamaModel)
        .onChange(async (v) => {
          this.plugin.settings.ollamaModel = v;
          await this.plugin.saveSettings();
        })
    );

    containerEl.createEl("h3", { text: "Web Search (Tavily)" });
    new Setting(containerEl)
      .setName("Tavily API key")
      .setDesc("Get a free key at tavily.com — used for /search to fetch live web results")
      .addText((t) =>
        t
          .setPlaceholder("tvly-...")
          .setValue(this.plugin.settings.tavilyKey)
          .onChange(async (v) => {
            this.plugin.settings.tavilyKey = v;
            await this.plugin.saveSettings();
          })
      );
  }
}
