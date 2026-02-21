# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

LiteDark is a Manifest V3 Chromium extension that applies dark mode to websites using CSS inversion (`filter: invert(1) hue-rotate(180deg)`). It has no build system or external dependencies—all source files are plain JavaScript loaded directly by the browser.

## Build commands

Generate icons from the programmatic renderer (required once, or after modifying `scripts/generate-icons.mjs`):
```bash
node ./scripts/generate-icons.mjs
```

Build the installable zip for Chrome Web Store upload:
```bash
./scripts/build-zip.sh
```

Output: `dist/litedark-mv3-v<version>.zip`

## Loading locally for testing

1. Open `chrome://extensions` (or `brave://extensions`, `edge://extensions`)
2. Enable **Developer mode**
3. Click **Load unpacked** and select this project folder

After any source file change, click the reload button on the extension card to pick up changes. Content scripts on already-open tabs require a page refresh.

## Architecture

The extension has three runtime contexts that communicate via `chrome.storage.sync` and `chrome.runtime.sendMessage`:

| File | Context | Role |
|------|---------|------|
| `src/background.js` | Service worker (ES module) | Single source of truth for settings; handles keyboard commands (`toggle-global`, `toggle-site`) and all `chrome.runtime.onMessage` requests |
| `src/content.js` | Every page (`document_start`, all frames) | Reads settings on load and on `chrome.storage.onChanged`; injects/removes the `<style id="litedark-style">` tag with the inversion CSS |
| `src/popup.html` + `src/popup.js` | Extension popup | UI for the two toggles; sends `GET_STATE`, `SET_GLOBAL`, `SET_SITE` messages to the background; calls `chrome.scripting.executeScript` to ensure the content script is running before reading state |

**Settings schema** (stored in `chrome.storage.sync`):
```js
{ enabled: boolean, siteOverrides: { [hostname]: boolean } }
```

`getEffectiveState` in `background.js`: if a host has an entry in `siteOverrides`, that value wins; otherwise fall back to the global `enabled` flag. A site override is cleaned up (deleted) when it would simply duplicate the global setting.

**CSS strategy**: `html` gets `filter: invert(1) hue-rotate(180deg)`. Media elements (`img`, `video`, `picture`, `canvas`, `svg`, `iframe`, `[style*="background-image"]`, `[role="img"]`) are counter-inverted so they render naturally.

**Content script deduplication**: `content.js` checks `window.__litedarkInitialized` and no-ops on re-injection (which happens when the popup or background calls `chrome.scripting.executeScript` to ensure the script is live).

**Icon pipeline**: `scripts/generate-icons.mjs` is a self-contained Node.js PNG encoder (no npm packages). It renders the moon icon programmatically at sizes 16/32/48/128/256/512 into `icons/`. The source artwork is embedded directly in `generate-icons.mjs`.

## Keyboard shortcuts

Defined in `manifest.json` under `commands`:

| Action | Windows/Linux | macOS |
|--------|--------------|-------|
| Toggle global | `Ctrl+Shift+L` | `Command+Shift+L` |
| Toggle current site | `Ctrl+Shift+S` | `Command+Shift+S` |

Users can remap shortcuts at `chrome://extensions/shortcuts`.

## Releasing

1. Bump `version` in `manifest.json`
2. Run `node ./scripts/generate-icons.mjs && ./scripts/build-zip.sh`
3. Upload `dist/litedark-mv3-v<version>.zip` to the Chrome Developer Dashboard
