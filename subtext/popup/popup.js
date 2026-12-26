(function () {
  'use strict';

  const masterToggle = document.getElementById('master-toggle');
  const pauseDomainToggle = document.getElementById('pause-domain-toggle');
  const currentDomainEl = document.getElementById('current-domain');
  const controlsContainer = document.getElementById('controls-container');
  const modeButtons = Array.from(document.querySelectorAll('.seg-btn'));
  const regionSelect = document.getElementById('region-select');
  const cefrSelect = document.getElementById('cefr-select');
  const densitySlider = document.getElementById('density-slider');
  const densityValue = document.getElementById('density-value');
  const openSidepanelBtn = document.getElementById('open-sidepanel-btn');

  let activeDomain = '';
  let activeWindowId = null;

  function setModeUi(mode) {
    for (const btn of modeButtons) {
      const isSelected = btn.getAttribute('data-mode') === mode;
      btn.setAttribute('aria-pressed', String(isSelected));
    }
  }

  function updateDisabledState(enabled) {
    controlsContainer.classList.toggle('is-disabled', !enabled);
  }

  async function broadcastState(payload) {
    try {
      await chrome.runtime.sendMessage(
        Object.assign({ type: 'SUBTEXT_BROADCAST_STATE' }, payload)
      );
    } catch (_) {
      // Tabs also react via chrome.storage.onChanged
    }
  }

  async function saveAndBroadcast(partial) {
    const updated = await SubtextStorage.saveSettings(partial);
    updateDisabledState(updated.enabled);
    await broadcastState({ settings: updated });
  }

  async function init() {
    const [settings, pausedDomains, tabs] = await Promise.all([
      SubtextStorage.getSettings(),
      SubtextStorage.getPausedDomains(),
      chrome.tabs.query({ active: true, currentWindow: true }),
    ]);

    const activeTab = tabs && tabs[0];
    if (activeTab) {
      activeWindowId = activeTab.windowId;
      try {
        const parsedUrl = new URL(activeTab.url || '');
        if (parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:') {
          activeDomain = SubtextStorage.normalizeDomain(parsedUrl.hostname);
        }
      } catch (_) {
        activeDomain = '';
      }
    }

    if (activeDomain) {
      currentDomainEl.textContent = activeDomain;
      pauseDomainToggle.disabled = false;
      pauseDomainToggle.checked = pausedDomains.includes(activeDomain);
    } else {
      currentDomainEl.textContent = 'Unavailable on this page';
      pauseDomainToggle.disabled = true;
      pauseDomainToggle.checked = false;
    }

    masterToggle.checked = settings.enabled;
    updateDisabledState(settings.enabled);
    setModeUi(settings.mode);
    regionSelect.value = settings.region;
    cefrSelect.value = settings.cefrLevel;
    densitySlider.value = String(settings.density);
    densityValue.textContent = `${settings.density}%`;
  }

  masterToggle.addEventListener('change', () => {
    saveAndBroadcast({ enabled: masterToggle.checked });
  });

  pauseDomainToggle.addEventListener('change', async () => {
    if (!activeDomain) return;
    const result = await SubtextStorage.toggleDomainPause(activeDomain);
    pauseDomainToggle.checked = result.paused;
    await broadcastState({ pausedDomains: result.domains });
  });

  for (const btn of modeButtons) {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-mode');
      setModeUi(mode);
      saveAndBroadcast({ mode });
    });
  }

  regionSelect.addEventListener('change', () => {
    saveAndBroadcast({ region: regionSelect.value });
  });

  cefrSelect.addEventListener('change', () => {
    saveAndBroadcast({ cefrLevel: cefrSelect.value });
  });

  densitySlider.addEventListener('input', () => {
    densityValue.textContent = `${densitySlider.value}%`;
  });

  densitySlider.addEventListener('change', () => {
    saveAndBroadcast({ density: Number(densitySlider.value) });
  });

  openSidepanelBtn.addEventListener('click', async () => {
    try {
      if (chrome.sidePanel && typeof chrome.sidePanel.open === 'function' && activeWindowId) {
        await chrome.sidePanel.open({ windowId: activeWindowId });
      } else {
        // Safari and browsers without sidePanel open the library in a dedicated tab
        await chrome.tabs.create({ url: chrome.runtime.getURL('sidepanel/index.html') });
      }
      window.close();
    } catch (_) {
      try {
        await chrome.tabs.create({ url: chrome.runtime.getURL('sidepanel/index.html') });
        window.close();
      } catch (err) {
        console.error('[Subtext] Could not open vocabulary library:', err);
      }
    }
  });

  init();
})();
