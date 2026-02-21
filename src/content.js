if (window.__litedarkInitialized) {
  // Prevent duplicate listeners/style when script is manually reinjected.
} else {
  window.__litedarkInitialized = true;

  const STYLE_ID = 'litedark-style';

const DARK_CSS = `
:root {
  color-scheme: dark !important;
}

html {
  background: #111 !important;
  filter: invert(1) hue-rotate(180deg) !important;
}

img,
video,
picture,
canvas,
svg,
iframe,
[style*="background-image"],
[role="img"] {
  filter: invert(1) hue-rotate(180deg) !important;
}
`;

  const DEFAULT_SETTINGS = {
    enabled: true,
    siteOverrides: {}
  };

  const host = window.location.hostname;

  const ensureStyle = () => {
    let style = document.getElementById(STYLE_ID);
    if (style) return;

    style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = DARK_CSS;

    const mount = document.head || document.documentElement;
    if (mount) {
      mount.appendChild(style);
      return;
    }

    document.addEventListener(
      'DOMContentLoaded',
      () => {
        const fallbackMount = document.head || document.documentElement;
        if (fallbackMount && !document.getElementById(STYLE_ID)) {
          fallbackMount.appendChild(style);
        }
      },
      { once: true }
    );
  };

  const removeStyle = () => {
    const style = document.getElementById(STYLE_ID);
    if (style) style.remove();
  };

  const effectiveEnabled = (settings) => {
    const overrides = settings.siteOverrides && typeof settings.siteOverrides === 'object'
      ? settings.siteOverrides
      : {};

    if (Object.prototype.hasOwnProperty.call(overrides, host)) {
      return Boolean(overrides[host]);
    }
    return Boolean(settings.enabled);
  };

  const applyFromSettings = (settings) => {
    if (effectiveEnabled(settings)) {
      ensureStyle();
    } else {
      removeStyle();
    }
  };

  const init = async () => {
    const settings = await chrome.storage.sync.get(DEFAULT_SETTINGS);
    applyFromSettings(settings);
  };

  void init();

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'sync') return;
    if (!changes.enabled && !changes.siteOverrides) return;
    void init();
  });
}
