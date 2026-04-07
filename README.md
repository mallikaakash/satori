# Satori — AI slash commands for Obsidian

Ask AI, explain concepts, and search the web without ever leaving your note. Just type `/ask`, `/explain`, or `/search` anywhere.

Responses stream in word by word, right inside Obsidian. No middleman — your API key talks directly to the AI provider of your choice.

---

## What it does

| Type this | What happens |
|---|---|
| `/explain` | Explains the selected text (or the paragraph your cursor is in) |
| `/ask` | Asks the AI anything — type a question in the prompt that appears |
| `/search` | Searches the web and summarises the results using your AI |

Responses either appear **inline in your note** as a collapsible callout, or in a **popup modal** — you choose in settings. When inserting inline, an **Undo** link appears for 6 seconds so you can remove it instantly if you don't want it.

---

## Installation

Satori isn't in the Community Plugin directory yet, so you install it manually. It takes about 2 minutes.

**Step 1 — Download the plugin files**

Go to the [Releases page](https://github.com/mallikaakash/satori/releases/latest) and download these three files:
- `main.js`
- `manifest.json`
- `styles.css`

**Step 2 — Add them to your vault**

Create this folder inside your vault (replace `YourVault` with your actual vault folder):

```
YourVault/.obsidian/plugins/satori/
```

Then copy the three downloaded files into that folder.

> **Can't see the `.obsidian` folder?** It's hidden. On Mac: open Finder, navigate to your vault, and press `Cmd + Shift + .` to show hidden files. On Windows: enable "Show hidden items" in File Explorer's View menu.

**Step 3 — Enable it in Obsidian**

1. Open Obsidian
2. Go to **Settings** (gear icon, bottom left)
3. Click **Community plugins** in the left sidebar
4. Make sure **Restricted mode is turned OFF**
5. Click the ↺ reload icon next to "Installed plugins"
6. Find **Satori** in the list and toggle it on

---

## Setup — pick your AI provider

Open **Settings → Satori**. You'll see a dropdown at the top — pick one of the four providers below, then paste in your API key.

---

### Option A — Gemini (Google) — recommended for beginners, has a free tier

1. Go to [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
2. Click **Create API key**
3. Copy the key (it starts with `AIza...`)
4. In Satori settings: set provider to **Gemini**, paste the key into the Gemini API key field
5. Leave the model as `gemini-2.0-flash` unless you want to change it

---

### Option B — Anthropic (Claude)

1. Go to [console.anthropic.com/settings/keys](https://console.anthropic.com/settings/keys)
2. Click **Create Key**, give it a name, copy it (starts with `sk-ant-...`)
3. In Satori settings: set provider to **Anthropic**, paste the key into the Anthropic API key field
4. Default model is `claude-3-5-haiku-latest` — fast and cheap

---

### Option C — Minimax

1. Go to [platform.minimaxi.com](https://platform.minimaxi.com) and sign in
2. Navigate to **API Keys** and create one
3. In Satori settings: set provider to **Minimax**, paste the key in
4. Default model is `minimax-m2.5`

---

### Option D — Ollama (fully local, no API key needed)

Ollama runs AI models entirely on your own computer — nothing leaves your machine.

1. Download and install Ollama from [ollama.com](https://ollama.com/download)
2. Open Terminal and pull a model:
   ```
   ollama pull llama3.2
   ```
3. Start Ollama with Obsidian's CORS permission (required or it won't connect):
   ```
   OLLAMA_ORIGINS=app://obsidian.md ollama serve
   ```
   > **To make this permanent on Mac**, run: `launchctl setenv OLLAMA_ORIGINS "app://obsidian.md"` then restart Ollama.
4. In Satori settings: set provider to **Ollama**. No key needed. Leave the base URL as `http://localhost:11434`.

---

### Optional — Enable live web search for `/search`

Without this, `/search` answers from the AI's training data only. With a Tavily key it fetches real, current web results first.

1. Go to [app.tavily.com](https://app.tavily.com) and sign up — the free tier gives you 1,000 searches/month
2. Copy your API key (starts with `tvly-...`)
3. Paste it into the **Tavily API key** field at the bottom of Satori settings

---

## How to use it

**Slash menu (easiest)**

Just start typing `/` in any note. A dropdown appears with the three commands. Keep typing to filter — `/ex` selects explain, `/as` selects ask, `/se` selects search. Hit Enter to run.

**Command palette**

Press `Cmd+P` (Mac) or `Ctrl+P` (Windows/Linux) and search for "Satori".

**Tips**
- `/explain` with text **selected** → explains exactly that selection
- `/explain` with nothing selected → explains the whole paragraph your cursor is in
- `/ask` or `/search` with text **selected** → uses that text as the query, skips the prompt box
- After an inline response is inserted, click **Undo** in the bottom-right notice to remove it

---

## Building from source

You only need this if you want to modify the plugin yourself.

Requirements: Node.js 18+

```bash
git clone https://github.com/mallikaakash/satori
cd satori
npm install
npm run build
```

Then copy `main.js`, `manifest.json`, and `styles.css` into your vault's `.obsidian/plugins/satori/` folder.

---

## License

MIT
