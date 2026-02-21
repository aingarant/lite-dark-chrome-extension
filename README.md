# LiteDark (Manifest V3)

LiteDark is a minimal Chromium extension that converts light-themed websites into dark mode using a low-overhead CSS inversion strategy.

## Features

- Manifest V3 compatible
- Works on Chromium browsers (Chrome, Brave, Edge, etc.)
- Global on/off toggle
- Per-site override
- Lightweight runtime (single injected stylesheet + sync storage)

## Load locally

1. Open `chrome://extensions` (or `brave://extensions`, `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Select this project folder.

## Build installer zip

```bash
node ./scripts/generate-icons.mjs
./scripts/build-zip.sh
```

Output:

- `dist/litedark-mv3-v<version>.zip`

## Notes

- The extension runs only on HTTP(S) pages.
- `chrome://`, extension pages, and browser-internal pages cannot be modified by extensions.
- This is intentionally lightweight and may not perfectly restyle every site.

## Keyboard shortcuts

- Toggle global: `Ctrl+Shift+L` (macOS: `Command+Shift+L`)
- Toggle current site: `Ctrl+Shift+S` (macOS: `Command+Shift+S`)
- Change shortcuts in browser:
  - Chrome: `chrome://extensions/shortcuts`
  - Brave: `brave://extensions/shortcuts`
  - Edge: `edge://extensions/shortcuts`

## Publish to Chrome Web Store

- Follow `/Users/aingaran/Documents/New project/STORE_RELEASE.md` for the full upload checklist.
