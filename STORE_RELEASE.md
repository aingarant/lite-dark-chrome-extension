# Chrome Web Store Release Guide (MV3)

## 1) Build installer package (.zip)

Run:

```bash
node ./scripts/generate-icons.mjs
./scripts/build-zip.sh
```

Output:

- `dist/litedark-mv3-v<version>.zip`

## 2) Pre-upload checklist

- Bump `version` in `manifest.json` for every new upload.
- Confirm extension works after reloading locally.
- Verify permissions are minimal and accurate.
- Ensure your Google account has 2-step verification enabled.

## 3) Upload in Chrome Web Store

1. Open Chrome Developer Dashboard: https://chrome.google.com/webstore/devconsole
2. Click **Add new item**.
3. Upload `dist/litedark-mv3-v<version>.zip`.
4. Complete required tabs:
   - Store listing
   - Privacy
   - Distribution
5. Submit for review.

## 4) Keyboard shortcut docs for reviewers/users

- Global toggle: `Ctrl+Shift+L` (`Cmd+Shift+L` on macOS)
- Site toggle: `Ctrl+Shift+S` (`Cmd+Shift+S` on macOS)

## 5) Update flow for next versions

1. Change code.
2. Increase `manifest.json` version (for example `0.1.1`).
3. Re-run `./scripts/build-zip.sh`.
4. Upload the new zip as an update in the existing store item.
