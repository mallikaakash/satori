# Satori

Inline AI slash commands for Obsidian. Type `/explain`, `/ask`, or `/search` anywhere in a note to get answers without leaving your editor.

Bring your own API key — no accounts, no subscriptions, no data leaves your vault except to the provider you choose.

---

## Commands

| Command | What it does |
|---|---|
| `/explain` | Explains the selected text or the paragraph under your cursor |
| `/ask` | Opens a prompt — ask the AI anything |
| `/search` | Searches the web via Tavily and summarises the results with your AI provider |

Responses can be inserted inline as a callout block, or shown in a popup modal — your choice.

---

## Installation

Satori is not yet in the Obsidian Community Plugin directory. Install it manually:

1. Download `main.js`, `manifest.json`, and `styles.css` from the [latest release](../../releases/latest)
2. In your vault, create the folder `.obsidian/plugins/satori/`
3. Copy the three files into that folder
4. Open Obsidian → Settings → Community plugins
5. Make sure **Restricted mode** is off
6. Click the reload icon next to "Installed plugins"
7. Find **Satori** and toggle it on

> The `.obsidian` folder is hidden by default. On Mac, press `Cmd+Shift+.` in Finder to show hidden files.

---

## Setup

Go to **Settings → Satori** after enabling the plugin.

### 1. Choose a provider

Select your AI backend from the **Active provider** dropdown at the top. Options: Gemini, Anthropic, Minimax, Ollama.

### 2. Add your API key

Get a key from your chosen provider and paste it into the corresponding field:

**Gemini**
- Get a key at [aistudio.google.com](https://aistudio.google.com)
- Key format: `AIza...`
- Default model: `gemini-2.0-flash`

**Anthropic**
- Get a key at [console.anthropic.com](https://console.anthropic.com)
- Key format: `sk-ant-...`
- Default model: `claude-3-5-haiku-latest`

**Minimax**
- Get a key at [platform.minimaxi.com](https://platform.minimaxi.com)
- Default model: `minimax-m2.5`

**Ollama (local)**
- No key needed — runs entirely on your machine
- Install Ollama from [ollama.com](https://ollama.com) and pull a model: `ollama pull llama3.2`
- Default base URL: `http://localhost:11434`
- Default model: `llama3.2`
- **Required:** Obsidian needs CORS permission to talk to Ollama. Set this environment variable before starting Ollama:
  ```
  OLLAMA_ORIGINS=app://obsidian.md ollama serve
  ```
  On Mac you can set this permanently via `launchctl setenv OLLAMA_ORIGINS "app://obsidian.md"` and restart Ollama.

### 3. (Optional) Enable web search

The `/search` command uses [Tavily](https://tavily.com) to fetch live web results before summarising. Without a Tavily key it falls back to the AI's training knowledge.

- Get a free key at [tavily.com](https://tavily.com)
- Key format: `tvly-...`
- Paste it into **Web Search (Tavily)** at the bottom of the settings tab

### 4. Choose response mode

- **Insert as callout block** — answer appears inline in your note below the cursor
- **Show in modal** — answer pops up in a panel without touching your note

---

## Usage

**Using the slash menu**

Type `/` anywhere in a note. A suggestion dropdown appears — keep typing (`/exp`, `/as`, `/se`) to filter, then press Enter or click to run the command.

**Using the command palette**

Press `Cmd+P` (Mac) or `Ctrl+P` (Windows/Linux) and search for:
- `Satori: Explain selection / paragraph`
- `Satori: Ask AI`
- `Satori: Web search`

**Tips**

- For `/explain` — select a specific passage first, or just place your cursor in a paragraph and it will use the whole paragraph
- For `/ask` and `/search` — select text to use it as the query directly, or run without a selection to get a prompt box

---

## Building from source

Requirements: Node.js 18+

```bash
git clone https://github.com/mallikaakash/satori
cd satori
npm install
npm run build
```

Copy `main.js`, `manifest.json`, and `styles.css` into your vault's `.obsidian/plugins/satori/` folder.

---

## License

MIT
