(function (global) {
  'use strict';

  const STORAGE_KEYS = Object.freeze({
    VOCAB: 'vocab',
    SETTINGS: 'settings',
    KNOWN_WORDS: 'knownWords',
    PAUSED_DOMAINS: 'pausedDomains',
    ONBOARDING_COMPLETE: 'onboardingComplete',
  });

  const DEFAULT_SETTINGS = Object.freeze({
    enabled: true,
    mode: 'both', // 'decode' | 'reverse' | 'both'
    region: 'neutral', // 'neutral' | 'spain' | 'mexico' | 'argentina'
    cefrLevel: 'B1', // 'A2' | 'B1' | 'B2' | 'C1'
    density: 12, // 2..40 percentage
  });

  function getStorageArea() {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      return chrome.storage.local;
    }
    throw new Error('chrome.storage.local is not available in this environment.');
  }

  function storageGet(keys) {
    const area = getStorageArea();
    return new Promise((resolve, reject) => {
      area.get(keys, (result) => {
        if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve(result || {});
      });
    });
  }

  function storageSet(items) {
    const area = getStorageArea();
    return new Promise((resolve, reject) => {
      area.set(items, () => {
        if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve();
      });
    });
  }

  function normalizeWord(word) {
    return String(word || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
  }

  function normalizeDomain(domain) {
    return String(domain || '')
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '')
      .replace(/^www\./, '');
  }

  function sanitizeSettings(raw) {
    const merged = Object.assign({}, DEFAULT_SETTINGS, raw || {});
    const validModes = ['decode', 'reverse', 'both'];
    const validRegions = ['neutral', 'spain', 'mexico', 'argentina'];
    const validLevels = ['A2', 'B1', 'B2', 'C1'];

    merged.enabled = Boolean(merged.enabled);
    if (!validModes.includes(merged.mode)) merged.mode = DEFAULT_SETTINGS.mode;
    if (!validRegions.includes(merged.region)) merged.region = DEFAULT_SETTINGS.region;
    if (!validLevels.includes(merged.cefrLevel)) merged.cefrLevel = DEFAULT_SETTINGS.cefrLevel;

    const numDensity = Number(merged.density);
    merged.density = Number.isFinite(numDensity)
      ? Math.min(40, Math.max(2, Math.round(numDensity)))
      : DEFAULT_SETTINGS.density;

    return merged;
  }

  async function initializeDefaults() {
    const existing = await storageGet(Object.values(STORAGE_KEYS));
    const updates = {};

    if (!existing[STORAGE_KEYS.SETTINGS]) {
      updates[STORAGE_KEYS.SETTINGS] = Object.assign({}, DEFAULT_SETTINGS);
    } else {
      updates[STORAGE_KEYS.SETTINGS] = sanitizeSettings(existing[STORAGE_KEYS.SETTINGS]);
    }
    if (!Array.isArray(existing[STORAGE_KEYS.VOCAB])) {
      updates[STORAGE_KEYS.VOCAB] = [];
    }
    if (!Array.isArray(existing[STORAGE_KEYS.KNOWN_WORDS])) {
      updates[STORAGE_KEYS.KNOWN_WORDS] = [];
    }
    if (!Array.isArray(existing[STORAGE_KEYS.PAUSED_DOMAINS])) {
      updates[STORAGE_KEYS.PAUSED_DOMAINS] = [];
    }
    if (typeof existing[STORAGE_KEYS.ONBOARDING_COMPLETE] !== 'boolean') {
      updates[STORAGE_KEYS.ONBOARDING_COMPLETE] = false;
    }

    if (Object.keys(updates).length > 0) {
      await storageSet(updates);
    }
    return updates;
  }

  async function getSettings() {
    const data = await storageGet([STORAGE_KEYS.SETTINGS]);
    return sanitizeSettings(data[STORAGE_KEYS.SETTINGS]);
  }

  async function saveSettings(partial) {
    const current = await getSettings();
    const next = sanitizeSettings(Object.assign({}, current, partial || {}));
    await storageSet({ [STORAGE_KEYS.SETTINGS]: next });
    return next;
  }

  async function getVocab() {
    const data = await storageGet([STORAGE_KEYS.VOCAB]);
    const list = Array.isArray(data[STORAGE_KEYS.VOCAB]) ? data[STORAGE_KEYS.VOCAB] : [];
    return list.slice().sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  }

  async function saveVocabItem(item) {
    const cleanWord = String(item && item.word ? item.word : '').trim();
    if (!cleanWord) {
      throw new Error('Cannot save vocabulary item without a word.');
    }

    const vocab = await getVocab();
    const norm = normalizeWord(cleanWord);
    const now = Date.now();

    const record = {
      id: (item && item.id) || `${norm}::${now}`,
      word: cleanWord,
      translation: String((item && item.translation) || '').trim(),
      partOfSpeech: String((item && item.partOfSpeech) || '').trim(),
      contextSentence: String((item && item.contextSentence) || '').trim(),
      url: String((item && item.url) || '').trim(),
      region: String((item && item.region) || 'neutral').trim().toLowerCase(),
      isColloquial: Boolean(item && item.isColloquial),
      literalMeaning: String((item && item.literalMeaning) || '').trim(),
      idiomaticMeaning: String((item && item.idiomaticMeaning) || '').trim(),
      regionalNote: String((item && item.regionalNote) || '').trim(),
      timestamp: Number(item && item.timestamp) || now,
    };

    const existingIdx = vocab.findIndex((v) => normalizeWord(v.word) === norm);
    if (existingIdx >= 0) {
      record.id = vocab[existingIdx].id;
      vocab[existingIdx] = record;
    } else {
      vocab.unshift(record);
    }

    await storageSet({ [STORAGE_KEYS.VOCAB]: vocab });
    return record;
  }

  async function deleteVocabItem(idOrWord) {
    const target = String(idOrWord || '').trim();
    const targetNorm = normalizeWord(target);
    const vocab = await getVocab();
    const next = vocab.filter(
      (item) => item.id !== target && normalizeWord(item.word) !== targetNorm
    );
    await storageSet({ [STORAGE_KEYS.VOCAB]: next });
    return next;
  }

  async function getKnownWords() {
    const data = await storageGet([STORAGE_KEYS.KNOWN_WORDS]);
    return Array.isArray(data[STORAGE_KEYS.KNOWN_WORDS]) ? data[STORAGE_KEYS.KNOWN_WORDS] : [];
  }

  async function markWordKnown(word, extraVariants) {
    const known = await getKnownWords();
    const set = new Set(known.map(normalizeWord).filter(Boolean));
    const candidates = [word].concat(Array.isArray(extraVariants) ? extraVariants : []);

    for (const candidate of candidates) {
      const norm = normalizeWord(candidate);
      if (norm) set.add(norm);
    }

    const next = Array.from(set);
    await storageSet({ [STORAGE_KEYS.KNOWN_WORDS]: next });
    return next;
  }

  async function getPausedDomains() {
    const data = await storageGet([STORAGE_KEYS.PAUSED_DOMAINS]);
    return Array.isArray(data[STORAGE_KEYS.PAUSED_DOMAINS]) ? data[STORAGE_KEYS.PAUSED_DOMAINS] : [];
  }

  async function isDomainPaused(domain) {
    const norm = normalizeDomain(domain);
    if (!norm) return false;
    const domains = await getPausedDomains();
    return domains.includes(norm);
  }

  async function toggleDomainPause(domain) {
    const norm = normalizeDomain(domain);
    if (!norm) {
      return { paused: false, domains: await getPausedDomains() };
    }
    const domains = await getPausedDomains();
    const set = new Set(domains.map(normalizeDomain).filter(Boolean));
    let paused;
    if (set.has(norm)) {
      set.delete(norm);
      paused = false;
    } else {
      set.add(norm);
      paused = true;
    }
    const next = Array.from(set).sort();
    await storageSet({ [STORAGE_KEYS.PAUSED_DOMAINS]: next });
    return { paused, domains: next };
  }

  async function getOnboardingComplete() {
    const data = await storageGet([STORAGE_KEYS.ONBOARDING_COMPLETE]);
    return Boolean(data[STORAGE_KEYS.ONBOARDING_COMPLETE]);
  }

  async function setOnboardingComplete(done) {
    await storageSet({ [STORAGE_KEYS.ONBOARDING_COMPLETE]: Boolean(done) });
    return Boolean(done);
  }

  function escapeCsvCell(value) {
    const str = String(value == null ? '' : value);
    if (/[",\r\n]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  function exportCsv(vocabItems) {
    const items = Array.isArray(vocabItems) ? vocabItems : [];
    const headers = [
      'Word',
      'Translation',
      'Part of Speech',
      'Region',
      'Colloquial',
      'Literal Meaning',
      'Idiomatic Meaning',
      'Context Sentence',
      'Source URL',
      'Saved At',
    ];
    const lines = [headers.map(escapeCsvCell).join(',')];

    for (const item of items) {
      const savedAt = item.timestamp ? new Date(item.timestamp).toISOString() : '';
      const row = [
        item.word || '',
        item.translation || '',
        item.partOfSpeech || '',
        item.region || 'neutral',
        item.isColloquial ? 'Yes' : 'No',
        item.literalMeaning || '',
        item.idiomaticMeaning || '',
        item.contextSentence || '',
        item.url || '',
        savedAt,
      ];
      lines.push(row.map(escapeCsvCell).join(','));
    }

    return lines.join('\r\n');
  }

  function escapeTsvCell(value) {
    return String(value == null ? '' : value)
      .replace(/\t/g, ' ')
      .replace(/\r?\n/g, ' ')
      .trim();
  }

  function formatRegionNotesForAnki(item) {
    const parts = [];
    if (item.region) {
      parts.push(`Region: ${item.region}`);
    }
    if (item.partOfSpeech) {
      parts.push(`POS: ${item.partOfSpeech}`);
    }
    if (item.literalMeaning) {
      parts.push(`Literally: ${item.literalMeaning}`);
    }
    if (item.idiomaticMeaning) {
      parts.push(`Meaning: ${item.idiomaticMeaning}`);
    }
    if (item.regionalNote) {
      parts.push(`Note: ${item.regionalNote}`);
    }
    return parts.join(' | ');
  }

  function exportAnkiTsv(vocabItems) {
    const items = Array.isArray(vocabItems) ? vocabItems : [];
    const header = ['Front', 'Back', 'Context Sentence', 'Region/Notes', 'Source URL'].join('\t');
    const lines = [header];

    for (const item of items) {
      const row = [
        escapeTsvCell(item.word),
        escapeTsvCell(item.translation),
        escapeTsvCell(item.contextSentence),
        escapeTsvCell(formatRegionNotesForAnki(item)),
        escapeTsvCell(item.url),
      ];
      lines.push(row.join('\t'));
    }

    return lines.join('\n');
  }

  const api = {
    STORAGE_KEYS,
    DEFAULT_SETTINGS,
    normalizeWord,
    normalizeDomain,
    initializeDefaults,
    getSettings,
    saveSettings,
    getVocab,
    saveVocabItem,
    deleteVocabItem,
    getKnownWords,
    markWordKnown,
    getPausedDomains,
    isDomainPaused,
    toggleDomainPause,
    getOnboardingComplete,
    setOnboardingComplete,
    exportCsv,
    exportAnkiTsv,
  };

  global.SubtextStorage = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : self);
