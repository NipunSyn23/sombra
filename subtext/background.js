'use strict';

importScripts('lib/storage.js');

chrome.runtime.onInstalled.addListener(async (details) => {
  try {
    await SubtextStorage.initializeDefaults();
  } catch (err) {
    console.error('[Subtext] Failed to initialize default storage:', err);
  }

  if (chrome.sidePanel && typeof chrome.sidePanel.setPanelBehavior === 'function') {
    try {
      await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false });
    } catch (err) {
      console.warn('[Subtext] Side panel behavior setup skipped:', err);
    }
  }

  if (details && details.reason === 'install') {
    try {
      await chrome.tabs.create({
        url: chrome.runtime.getURL('welcome/welcome.html'),
      });
    } catch (err) {
      console.error('[Subtext] Failed to open onboarding page:', err);
    }
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message.type !== 'string') {
    return false;
  }

  if (message.type === 'SUBTEXT_OPEN_SIDEPANEL') {
    (async () => {
      try {
        let windowId = message.windowId;
        if (!windowId && sender && sender.tab && sender.tab.windowId) {
          windowId = sender.tab.windowId;
        }
        if (!windowId) {
          const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
          if (activeTab) windowId = activeTab.windowId;
        }
        if (chrome.sidePanel && typeof chrome.sidePanel.open === 'function' && windowId) {
          await chrome.sidePanel.open({ windowId });
          sendResponse({ ok: true, mode: 'sidepanel' });
        } else {
          // Safari & browsers without chrome.sidePanel: open vocabulary library in a tab
          await chrome.tabs.create({ url: chrome.runtime.getURL('sidepanel/index.html') });
          sendResponse({ ok: true, mode: 'tab' });
        }
      } catch (err) {
        try {
          await chrome.tabs.create({ url: chrome.runtime.getURL('sidepanel/index.html') });
          sendResponse({ ok: true, mode: 'tab' });
        } catch (fallbackErr) {
          sendResponse({
            ok: false,
            error: fallbackErr && fallbackErr.message ? fallbackErr.message : String(fallbackErr),
          });
        }
      }
    })();
    return true;
  }

  if (message.type === 'SUBTEXT_OPEN_WELCOME') {
    (async () => {
      try {
        await chrome.tabs.create({ url: chrome.runtime.getURL('welcome/welcome.html') });
        sendResponse({ ok: true });
      } catch (err) {
        sendResponse({ ok: false, error: err && err.message ? err.message : String(err) });
      }
    })();
    return true;
  }

  if (message.type === 'SUBTEXT_BROADCAST_STATE') {
    (async () => {
      try {
        const tabs = await chrome.tabs.query({});
        const payload = {
          type: 'SUBTEXT_STATE_UPDATED',
          settings: message.settings,
          pausedDomains: message.pausedDomains,
          knownWords: message.knownWords,
        };
        await Promise.allSettled(
          tabs
            .filter((t) => typeof t.id === 'number')
            .map((t) => chrome.tabs.sendMessage(t.id, payload))
        );
        sendResponse({ ok: true });
      } catch (err) {
        sendResponse({ ok: false, error: err && err.message ? err.message : String(err) });
      }
    })();
    return true;
  }

  return false;
});
