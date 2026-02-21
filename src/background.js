const DEFAULT_SETTINGS = {
  enabled: true,
  siteOverrides: {}
};

const ensureSettings = async () => {
  const current = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  if (!current.siteOverrides || typeof current.siteOverrides !== 'object') {
    current.siteOverrides = {};
  }
  await chrome.storage.sync.set(current);
  return current;
};

const getEffectiveState = (settings, host) => {
  if (!host) return Boolean(settings.enabled);
  if (Object.prototype.hasOwnProperty.call(settings.siteOverrides, host)) {
    return Boolean(settings.siteOverrides[host]);
  }
  return Boolean(settings.enabled);
};

const activeTab = async () => {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0];
};

const hostFromUrl = (url) => {
  if (!url) return '';
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
};

const isHttpUrl = (url) => /^https?:/i.test(url || '');

const ensureContentScript = async (tabId) => {
  if (!tabId) return;
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['src/content.js']
    });
  } catch {
    // Ignore restricted pages.
  }
};

const toggleGlobal = async () => {
  const settings = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  const enabled = !Boolean(settings.enabled);
  await chrome.storage.sync.set({ enabled });

  const tab = await activeTab();
  if (isHttpUrl(tab?.url)) {
    await ensureContentScript(tab.id);
  }
};

const toggleSite = async () => {
  const tab = await activeTab();
  if (!isHttpUrl(tab?.url)) return;

  const host = hostFromUrl(tab.url);
  if (!host) return;

  const settings = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  const siteOverrides = settings.siteOverrides && typeof settings.siteOverrides === 'object'
    ? settings.siteOverrides
    : {};
  const current = getEffectiveState({ ...settings, siteOverrides }, host);
  const next = !current;

  const nextOverrides = { ...siteOverrides };
  if (next === Boolean(settings.enabled)) {
    delete nextOverrides[host];
  } else {
    nextOverrides[host] = next;
  }

  await chrome.storage.sync.set({ siteOverrides: nextOverrides });
  await ensureContentScript(tab.id);
};

chrome.runtime.onInstalled.addListener(() => {
  void ensureSettings();
});

chrome.runtime.onStartup.addListener(() => {
  void ensureSettings();
});

chrome.commands.onCommand.addListener((command) => {
  if (command === 'toggle-global') {
    void toggleGlobal();
    return;
  }

  if (command === 'toggle-site') {
    void toggleSite();
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const run = async () => {
    const settings = await chrome.storage.sync.get(DEFAULT_SETTINGS);
    const siteOverrides = settings.siteOverrides && typeof settings.siteOverrides === 'object'
      ? settings.siteOverrides
      : {};

    if (message?.type === 'GET_STATE') {
      const host = message.host || '';
      sendResponse({
        ok: true,
        enabled: Boolean(settings.enabled),
        siteEnabled: getEffectiveState({ ...settings, siteOverrides }, host),
        hasSiteOverride: Object.prototype.hasOwnProperty.call(siteOverrides, host)
      });
      return;
    }

    if (message?.type === 'SET_GLOBAL') {
      const enabled = Boolean(message.enabled);
      await chrome.storage.sync.set({ enabled });
      sendResponse({ ok: true });
      return;
    }

    if (message?.type === 'SET_SITE') {
      const host = message.host || '';
      const enabled = Boolean(message.enabled);
      if (!host) {
        sendResponse({ ok: false, error: 'Missing host.' });
        return;
      }

      const nextOverrides = { ...siteOverrides };
      if (enabled === Boolean(settings.enabled)) {
        delete nextOverrides[host];
      } else {
        nextOverrides[host] = enabled;
      }

      await chrome.storage.sync.set({ siteOverrides: nextOverrides });
      sendResponse({ ok: true });
      return;
    }

    sendResponse({ ok: false, error: 'Unknown message type.' });
  };

  void run();
  return true;
});
