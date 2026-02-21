const globalToggle = document.getElementById('globalToggle');
const siteToggle = document.getElementById('siteToggle');
const siteLabel = document.getElementById('siteLabel');
const hint = document.getElementById('hint');

const send = (message) => chrome.runtime.sendMessage(message);

const activeTab = async () => {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0];
};

const ensureContentScript = async (tabId) => {
  if (!tabId) return;
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['src/content.js']
    });
  } catch {
    // Ignore restricted pages (chrome://, edge://, etc.).
  }
};

const hostFromUrl = (url) => {
  if (!url) return '';
  try {
    return new URL(url).hostname;
  } catch {
    return '';
  }
};

const setEnabled = (el, enabled) => {
  el.disabled = !enabled;
};

const init = async () => {
  const tab = await activeTab();
  const host = hostFromUrl(tab?.url);

  if (!host || !/^https?:/.test(tab?.url || '')) {
    setEnabled(globalToggle, true);
    setEnabled(siteToggle, false);
    siteLabel.textContent = 'Unavailable on this page';
    hint.textContent = 'Open an HTTP(S) page to toggle per-site mode.';

    const state = await send({ type: 'GET_STATE', host: '' });
    globalToggle.checked = Boolean(state?.enabled);
    return;
  }

  await ensureContentScript(tab?.id);

  siteLabel.textContent = `Enable on ${host}`;
  const state = await send({ type: 'GET_STATE', host });
  globalToggle.checked = Boolean(state?.enabled);
  siteToggle.checked = Boolean(state?.siteEnabled);
  setEnabled(globalToggle, true);
  setEnabled(siteToggle, true);

  hint.textContent = state?.hasSiteOverride
    ? 'Site has custom override.'
    : 'Site follows global setting.';

  globalToggle.addEventListener('change', async () => {
    await send({ type: 'SET_GLOBAL', enabled: globalToggle.checked });
    const fresh = await send({ type: 'GET_STATE', host });
    siteToggle.checked = Boolean(fresh?.siteEnabled);
    hint.textContent = fresh?.hasSiteOverride
      ? 'Site has custom override.'
      : 'Site follows global setting.';
  });

  siteToggle.addEventListener('change', async () => {
    await send({ type: 'SET_SITE', host, enabled: siteToggle.checked });
    const fresh = await send({ type: 'GET_STATE', host });
    siteToggle.checked = Boolean(fresh?.siteEnabled);
    hint.textContent = fresh?.hasSiteOverride
      ? 'Site has custom override.'
      : 'Site follows global setting.';
  });
};

void init();
