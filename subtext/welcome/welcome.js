(function () {
  'use strict';

  const regionBtns = Array.from(document.querySelectorAll('#region-options .option-btn'));
  const levelBtns = Array.from(document.querySelectorAll('#level-options .option-btn'));
  const aiStatusEl = document.getElementById('ai-status');
  const openLibraryBtn = document.getElementById('open-library-btn');
  const resetSandboxBtn = document.getElementById('reset-sandbox-btn');
  const checkSave = document.getElementById('check-save');
  const checkKnown = document.getElementById('check-known');
  const checkExpand = document.getElementById('check-expand');

  function setPressed(buttons, attr, value) {
    for (const btn of buttons) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute(attr) === value));
    }
  }

  function markDone(el) {
    if (!el) return;
    el.classList.add('is-done');
    const icon = el.querySelector('.check-icon');
    if (icon) icon.textContent = '✓';
  }

  async function init() {
    await SubtextStorage.initializeDefaults();
    await SubtextStorage.setOnboardingComplete(true);

    const settings = await SubtextStorage.getSettings();
    setPressed(regionBtns, 'data-region', settings.region);
    setPressed(levelBtns, 'data-level', settings.cefrLevel);

    // Report on-device Chrome AI capability cleanly without blocking
    try {
      const caps = await SubtextAI.getCapabilities();
      const parts = [
        `Detector: ${caps.languageDetector.supported ? caps.languageDetector.availability : 'fallback'}`,
        `Translator: ${caps.translatorEsEn.supported ? caps.translatorEsEn.availability : 'fallback'}`,
        `Prompt AI: ${caps.languageModel.supported ? caps.languageModel.availability : 'fallback'}`,
      ];
      aiStatusEl.textContent = `On-device AI — ${parts.join(' · ')}`;
    } catch (_) {
      aiStatusEl.textContent = 'Running with built-in offline dictionary fallback.';
    }
  }

  for (const btn of regionBtns) {
    btn.addEventListener('click', async () => {
      const region = btn.getAttribute('data-region');
      setPressed(regionBtns, 'data-region', region);
      const updated = await SubtextStorage.saveSettings({ region });
      chrome.runtime.sendMessage({ type: 'SUBTEXT_BROADCAST_STATE', settings: updated }).catch(() => {});
    });
  }

  for (const btn of levelBtns) {
    btn.addEventListener('click', async () => {
      const cefrLevel = btn.getAttribute('data-level');
      setPressed(levelBtns, 'data-level', cefrLevel);
      const updated = await SubtextStorage.saveSettings({ cefrLevel });
      chrome.runtime.sendMessage({ type: 'SUBTEXT_BROADCAST_STATE', settings: updated }).catch(() => {});
    });
  }

  document.addEventListener('subtext:word-saved', () => markDone(checkSave));
  document.addEventListener('subtext:word-known', () => markDone(checkKnown));
  document.addEventListener('keydown', (e) => {
    if ((e.key || '').toLowerCase() === 'e') {
      markDone(checkExpand);
    }
  });

  resetSandboxBtn.addEventListener('click', async () => {
    // Clear sandbox words from knownWords if the user marked them known during testing
    const currentKnown = await SubtextStorage.getKnownWords();
    const sandboxWords = new Set(['dar en el clavo', 'desafío', 'car', 'coche', 'carro', 'auto', 'apartment', 'piso', 'departamento', 'cool', 'guay', 'chido', 'copado', 'genial', 'friend', 'amigo', 'coffee', 'café']);
    const filtered = currentKnown.filter((w) => !sandboxWords.has(w));
    await new Promise((resolve) => chrome.storage.local.set({ knownWords: filtered }, resolve));
    window.location.reload();
  });

  openLibraryBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'SUBTEXT_OPEN_SIDEPANEL' }).catch(() => {});
  });

  init();
})();
