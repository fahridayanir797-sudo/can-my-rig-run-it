import { analyze } from './analyzer.js';

const MENU_ID = 'system-matcher-analyze';

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_ID,
      title: 'Sistemim Bu Oyunu Kaldırır mı?',
      contexts: ['selection']
    });
  });
});

// Chrome, selectionText değerini kısaltabilir; bu yüzden tam seçimi sayfadan okuyoruz.
async function getFullSelection(info, tab) {
  let text = info.selectionText || '';
  if (!tab || tab.id == null) return text;
  try {
    const target = { tabId: tab.id };
    if (typeof info.frameId === 'number') target.frameIds = [info.frameId];
    const results = await chrome.scripting.executeScript({
      target,
      func: () => String(window.getSelection ? window.getSelection() : '')
    });
    const full = results && results[0] && results[0].result;
    if (full && full.length > text.length) text = full;
  } catch (e) {
    // chrome:// sayfaları vb. yerlerde okunamazsa selectionText ile devam edilir
  }
  return text;
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU_ID) return;
  const text = await getFullSelection(info, tab);
  await runAnalysis(text);
});

async function runAnalysis(text) {
  const { profile } = await chrome.storage.local.get('profile');
  const result = analyze(text, profile);

  if (result.level !== 'noprofile') {
    await chrome.storage.local.set({ lastResult: result });
  }
  setBadge(result.level);
  notify(result);
}

function setBadge(level) {
  const map = {
    yes:  { text: '✓', color: '#5fd3a0' },
    hard: { text: '!', color: '#f0b84a' },
    no:   { text: '✕', color: '#ff6f6f' },
    unknown:   { text: '?', color: '#98a0b6' },
    noprofile: { text: '?', color: '#98a0b6' }
  };
  const b = map[level] || map.unknown;
  chrome.action.setBadgeText({ text: b.text });
  chrome.action.setBadgeBackgroundColor({ color: b.color });
}

function notify(result) {
  const extra = result.warnings[0] || result.notes[0] || '';
  const message = [result.headline, extra].filter(Boolean).join('\n').slice(0, 300);
  chrome.notifications.create(`sm-${Date.now()}`, {
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: 'Sistemim Kaldırır mı?',
    message,
    priority: 1
  });
}

// Bildirime tıklanınca ayrıntılar için popup'ı açmayı dene
chrome.notifications.onClicked.addListener(async id => {
  chrome.notifications.clear(id);
  try {
    await chrome.action.openPopup();
  } catch (e) {
    // Bazı Chrome sürümlerinde izin verilmez; simgeye tıklamak yeterli
  }
});
