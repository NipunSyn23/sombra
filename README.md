# Subtext — Passive Spanish Immersion Overlay

A free, local-first, zero-backend Manifest V3 Chrome extension for passive Spanish immersion using Chrome's built-in on-device AI APIs (`LanguageDetector`, `Translator`, and `LanguageModel`).

## Architecture

The load-ready Chrome extension lives inside [`subtext/`](./subtext/) with zero build step and zero external dependencies:

- `subtext/manifest.json` — Manifest V3 configuration
- `subtext/background.js` — Service worker (onboarding launch, side panel coordination, default settings)
- `subtext/lib/storage.js` — `chrome.storage.local` wrapper + CSV & Anki TSV exporters
- `subtext/lib/dictionary.js` — Curated ~120-entry English/Spanish dictionary with CEFR (`A2`–`C1`) and regional variants (`neutral`, `spain`, `mexico`, `argentina`)
- `subtext/lib/ai.js` — Feature-detected Chrome built-in AI wrappers with graceful fallbacks
- `subtext/content/content.js` & `subtext/content/tooltip.css` — Safe DOM walker, Decode Mode, Reverse Immersion, Shadow DOM two-tier tooltip, keyboard shortcuts (`S` / `K` / `E`)
- `subtext/popup/` — Quick controls popup
- `subtext/sidepanel/` — Saved vocabulary library with search & CSV/Anki TSV export
- `subtext/welcome/` — Single-screen first-run onboarding & live interactive sandbox

## Loading in Chrome

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** and select the `subtext/` folder

## Running Tests & Validation

```bash
node scripts/validate.js
node --test tests/*.test.js
```
