(function (global) {
  'use strict';

  const REGION_NAMES = Object.freeze({
    neutral: 'Neutral Spanish',
    spain: 'Spain (Castilian Spanish)',
    mexico: 'Mexico (Mexican Spanish)',
    argentina: 'Argentina (Rioplatense Spanish)',
  });

  // Cached AI sessions & download progress state
  const state = {
    detector: null,
    translators: new Map(),
    languageModel: null,
    downloads: {
      detector: null,
      translator: null,
      languageModel: null,
    },
  };

  function hasUserActivation() {
    if (typeof navigator !== 'undefined' && navigator.userActivation) {
      return Boolean(navigator.userActivation.isActive);
    }
    return false;
  }

  function isAvailableStatus(status) {
    return status === 'available' || status === 'readily';
  }

  function isDownloadableStatus(status) {
    return status === 'downloadable' || status === 'after-download' || status === 'downloading';
  }

  function createMonitor(kind, onProgress) {
    return function monitor(m) {
      if (!m || typeof m.addEventListener !== 'function') return;
      m.addEventListener('downloadprogress', (event) => {
        const loaded = typeof event.loaded === 'number' ? event.loaded : 0;
        const total = typeof event.total === 'number' && event.total > 0 ? event.total : 1;
        const ratio = loaded <= 1 && total === 1 ? loaded : loaded / total;
        const percent = Math.max(0, Math.min(100, Math.round(ratio * 100)));
        state.downloads[kind] = percent;
        if (typeof onProgress === 'function') {
          try {
            onProgress({ kind, percent });
          } catch (_) {
            // Never let progress callbacks break page execution
          }
        }
      });
    };
  }

  async function getCapabilities() {
    const result = {
      languageDetector: { supported: 'LanguageDetector' in global, availability: 'unavailable' },
      translatorEsEn: { supported: 'Translator' in global, availability: 'unavailable' },
      translatorEnEs: { supported: 'Translator' in global, availability: 'unavailable' },
      languageModel: { supported: 'LanguageModel' in global, availability: 'unavailable' },
      downloads: Object.assign({}, state.downloads),
    };

    if (result.languageDetector.supported && typeof global.LanguageDetector.availability === 'function') {
      try {
        result.languageDetector.availability = await global.LanguageDetector.availability();
      } catch (_) {
        result.languageDetector.availability = 'unavailable';
      }
    }

    if (result.translatorEsEn.supported && typeof global.Translator.availability === 'function') {
      try {
        result.translatorEsEn.availability = await global.Translator.availability({
          sourceLanguage: 'es',
          targetLanguage: 'en',
        });
      } catch (_) {
        result.translatorEsEn.availability = 'unavailable';
      }
      try {
        result.translatorEnEs.availability = await global.Translator.availability({
          sourceLanguage: 'en',
          targetLanguage: 'es',
        });
      } catch (_) {
        result.translatorEnEs.availability = 'unavailable';
      }
    }

    if (result.languageModel.supported && typeof global.LanguageModel.availability === 'function') {
      try {
        result.languageModel.availability = await global.LanguageModel.availability({
          expectedInputs: [{ type: 'text', languages: ['en', 'es'] }],
          expectedOutputs: [{ type: 'text', languages: ['en', 'es'] }],
        });
      } catch (_) {
        result.languageModel.availability = 'unavailable';
      }
    }

    return result;
  }

  // Lightweight deterministic fallback when Chrome LanguageDetector is unavailable
  function heuristicDetectLanguage(text) {
    const sample = String(text || '').toLowerCase();
    if (!sample.trim()) {
      return { language: 'und', confidence: 0, source: 'heuristic' };
    }

    const words = sample.match(/[a-záéíóúüñ]+/gi) || [];
    if (words.length < 3) {
      return { language: 'und', confidence: 0.2, source: 'heuristic' };
    }

    const esMarkers = new Set([
      'el', 'la', 'los', 'las', 'de', 'del', 'que', 'en', 'un', 'una', 'por',
      'para', 'con', 'como', 'pero', 'más', 'este', 'esta', 'esto', 'muy',
      'sin', 'sobre', 'también', 'entre', 'cuando', 'todo', 'todos', 'puede',
      'está', 'son', 'fue', 'ser', 'tiene', 'hacer', 'desde', 'donde', 'quien',
    ]);
    const enMarkers = new Set([
      'the', 'and', 'that', 'have', 'for', 'not', 'with', 'you', 'this', 'but',
      'from', 'they', 'say', 'her', 'she', 'will', 'one', 'all', 'would', 'there',
      'their', 'what', 'about', 'which', 'when', 'make', 'can', 'like', 'time',
      'just', 'know', 'take', 'into', 'your', 'some', 'could', 'them', 'other',
    ]);

    let esScore = 0;
    let enScore = 0;
    for (const w of words) {
      if (esMarkers.has(w)) esScore += 1;
      if (enMarkers.has(w)) enScore += 1;
      if (/[áéíóúüñ¿¡]/.test(w)) esScore += 1.5;
    }

    const total = esScore + enScore;
    if (total === 0) {
      return { language: 'und', confidence: 0.3, source: 'heuristic' };
    }

    if (esScore > enScore) {
      const confidence = Math.min(0.95, 0.5 + (esScore - enScore) / (total + 4));
      return { language: 'es', confidence, source: 'heuristic' };
    }
    if (enScore > esScore) {
      const confidence = Math.min(0.95, 0.5 + (enScore - esScore) / (total + 4));
      return { language: 'en', confidence, source: 'heuristic' };
    }
    return { language: 'und', confidence: 0.4, source: 'heuristic' };
  }

  async function detectLanguage(text, options) {
    const sample = String(text || '').trim().slice(0, 2000);
    if (!sample) {
      return { language: 'und', confidence: 0, source: 'none' };
    }

    const opts = options || {};
    if ('LanguageDetector' in global && typeof global.LanguageDetector.availability === 'function') {
      try {
        if (!state.detector) {
          const status = await global.LanguageDetector.availability();
          if (isAvailableStatus(status) || (isDownloadableStatus(status) && hasUserActivation())) {
            state.detector = await global.LanguageDetector.create({
              monitor: createMonitor('detector', opts.onProgress),
            });
          }
        }
        if (state.detector && typeof state.detector.detect === 'function') {
          const results = await state.detector.detect(sample);
          if (Array.isArray(results) && results.length > 0) {
            const top = results[0];
            return {
              language: top.detectedLanguage || 'und',
              confidence: typeof top.confidence === 'number' ? top.confidence : 0,
              source: 'chrome-ai',
            };
          }
        }
      } catch (_) {
        // Fall back cleanly to heuristic detection
      }
    }

    return heuristicDetectLanguage(sample);
  }

  async function getTranslator(sourceLanguage, targetLanguage, onProgress) {
    const key = `${sourceLanguage}->${targetLanguage}`;
    if (state.translators.has(key)) {
      return state.translators.get(key);
    }

    if (!('Translator' in global) || typeof global.Translator.availability !== 'function') {
      return null;
    }

    try {
      const status = await global.Translator.availability({ sourceLanguage, targetLanguage });
      if (isAvailableStatus(status) || (isDownloadableStatus(status) && hasUserActivation())) {
        const translator = await global.Translator.create({
          sourceLanguage,
          targetLanguage,
          monitor: createMonitor('translator', onProgress),
        });
        state.translators.set(key, translator);
        return translator;
      }
    } catch (_) {
      return null;
    }
    return null;
  }

  function isSafariNativeBridgeAvailable() {
    return Boolean(
      typeof global.browser !== 'undefined' &&
        global.browser &&
        global.browser.runtime &&
        typeof global.browser.runtime.sendNativeMessage === 'function'
    );
  }

  async function querySafariNativeAI(payload) {
    if (!isSafariNativeBridgeAvailable()) return null;
    try {
      const response = await global.browser.runtime.sendNativeMessage(
        'com.subtext.extension',
        payload
      );
      if (response && typeof response === 'object' && !response.error) {
        return response;
      }
    } catch (_) {
      // Native host unavailable or not configured; fall back cleanly to dictionary/heuristic
    }
    return null;
  }

  async function translate(text, sourceLang, targetLang, options) {
    const clean = String(text || '').trim();
    const src = sourceLang || 'es';
    const tgt = targetLang || 'en';
    const opts = options || {};
    const region = opts.region || 'neutral';

    if (!clean) {
      return { translation: '', source: 'none', dictionaryMatch: null };
    }

    const dict = global.SubtextDictionary || null;
    let dictMatch = null;
    if (dict) {
      dictMatch =
        src === 'es'
          ? dict.lookupSpanish(clean, region)
          : dict.lookupEnglish(clean, region);
    }

    // Try Chrome's built-in Translator API first for live contextual accuracy
    const translator = await getTranslator(src, tgt, opts.onProgress);
    if (translator && typeof translator.translate === 'function') {
      try {
        const translated = String(await translator.translate(clean)).trim();
        if (translated) {
          return {
            translation: translated,
            source: 'chrome-ai',
            dictionaryMatch: dictMatch,
          };
        }
      } catch (_) {
        // Fall through to Safari native bridge / dictionary fallback
      }
    }

    // Optional Safari native Apple Translation bridge when packaged in Xcode
    const nativeRes = await querySafariNativeAI({
      action: 'translate',
      text: clean,
      sourceLanguage: src,
      targetLanguage: tgt,
    });
    if (nativeRes && nativeRes.translation) {
      return {
        translation: String(nativeRes.translation).trim(),
        source: 'safari-native',
        dictionaryMatch: dictMatch,
      };
    }

    if (dictMatch) {
      return {
        translation: src === 'es' ? dictMatch.translation : dictMatch.spanish,
        source: 'dictionary',
        dictionaryMatch: dictMatch,
      };
    }

    return {
      translation: clean,
      source: 'fallback-unavailable',
      dictionaryMatch: null,
      unavailableReason:
        'On-device Translator is still downloading or unavailable on this browser.',
    };
  }

  function extractJsonObject(rawText) {
    const text = String(rawText || '').trim();
    if (!text) return null;

    // Strip markdown code fences if present
    const unfenced = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    try {
      return JSON.parse(unfenced);
    } catch (_) {
      // Try finding the outermost JSON object
      const start = unfenced.indexOf('{');
      const end = unfenced.lastIndexOf('}');
      if (start !== -1 && end > start) {
        try {
          return JSON.parse(unfenced.slice(start, end + 1));
        } catch (__) {
          return null;
        }
      }
      return null;
    }
  }

  function normalizeBreakdown(parsed, fallback) {
    const base = fallback || {};
    const obj = parsed && typeof parsed === 'object' ? parsed : {};
    return {
      translation: String(obj.translation || base.translation || '').trim(),
      partOfSpeech: String(obj.partOfSpeech || base.partOfSpeech || '').trim(),
      isColloquial:
        typeof obj.isColloquial === 'boolean'
          ? obj.isColloquial
          : Boolean(base.isColloquial),
      literalMeaning: String(obj.literalMeaning || base.literalMeaning || '').trim(),
      idiomaticMeaning: String(obj.idiomaticMeaning || base.idiomaticMeaning || '').trim(),
      regionalNote: String(obj.regionalNote || base.regionalNote || '').trim(),
      regionalEquivalent: String(obj.regionalEquivalent || base.regionalEquivalent || '').trim(),
    };
  }

  async function getLanguageModel(onProgress) {
    if (state.languageModel) return state.languageModel;
    if (!('LanguageModel' in global) || typeof global.LanguageModel.availability !== 'function') {
      return null;
    }

    const modelOptions = {
      expectedInputs: [{ type: 'text', languages: ['en', 'es'] }],
      expectedOutputs: [{ type: 'text', languages: ['en', 'es'] }],
    };

    try {
      const status = await global.LanguageModel.availability(modelOptions);
      if (isAvailableStatus(status) || (isDownloadableStatus(status) && hasUserActivation())) {
        state.languageModel = await global.LanguageModel.create(
          Object.assign({}, modelOptions, {
            initialPrompts: [
              {
                role: 'system',
                content:
                  'You are a concise Spanish-English linguist. Always respond with ONLY a valid JSON object matching the keys: translation, partOfSpeech, isColloquial, literalMeaning, idiomaticMeaning, regionalNote, regionalEquivalent. Never wrap in prose.',
              },
            ],
            monitor: createMonitor('languageModel', onProgress),
          })
        );
        return state.languageModel;
      }
    } catch (_) {
      return null;
    }
    return null;
  }

  async function analyzePhrase(phrase, contextSentence, region, options) {
    const cleanPhrase = String(phrase || '').trim();
    const cleanContext = String(contextSentence || '').trim();
    const reg = REGION_NAMES[region] ? region : 'neutral';
    const opts = options || {};
    const dict = global.SubtextDictionary || null;

    // Build best local fallback first (dictionary + translator)
    const dictMatch = dict ? dict.lookupSpanish(cleanPhrase, reg) : null;
    const translatedRes = await translate(cleanPhrase, 'es', 'en', {
      region: reg,
      onProgress: opts.onProgress,
    });

    const fallback = {
      translation: (dictMatch && dictMatch.translation) || translatedRes.translation || cleanPhrase,
      partOfSpeech: (dictMatch && dictMatch.partOfSpeech) || (cleanPhrase.includes(' ') ? 'idiom' : ''),
      isColloquial: Boolean(dictMatch && dictMatch.isColloquial),
      literalMeaning: (dictMatch && dictMatch.literalMeaning) || '',
      idiomaticMeaning: (dictMatch && dictMatch.idiomaticMeaning) || '',
      regionalNote: (dictMatch && dictMatch.regionalNote) || '',
      regionalEquivalent: (dictMatch && dictMatch.regionalEquivalent) || cleanPhrase,
    };

    // Attempt Chrome Prompt API (LanguageModel) for rich contextual breakdown
    const model = await getLanguageModel(opts.onProgress);
    if (model && typeof model.prompt === 'function') {
      try {
        const prompt = [
          `Analyze the Spanish word or phrase: "${cleanPhrase}"`,
          cleanContext ? `Context sentence: "${cleanContext}"` : '',
          `Target Spanish region: ${REGION_NAMES[reg]}.`,
          'Return ONLY strict JSON with these exact keys:',
          '{',
          '  "translation": "concise English meaning in context",',
          '  "partOfSpeech": "n. | v. | adj. | adv. | idiom",',
          '  "isColloquial": true or false,',
          '  "literalMeaning": "word-for-word literal English gloss if idiomatic, else empty string",',
          '  "idiomaticMeaning": "clear everyday English explanation",',
          '  "regionalNote": "one concise sentence on how locals use or perceive this in the target region",',
          '  "regionalEquivalent": "how a local in the target region would naturally say it"',
          '}',
        ]
          .filter(Boolean)
          .join('\n');

        const response = await model.prompt(prompt);
        const parsed = extractJsonObject(response);
        if (parsed) {
          return Object.assign(normalizeBreakdown(parsed, fallback), {
            source: 'chrome-ai',
          });
        }
      } catch (_) {
        // Gracefully use dictionary/translator fallback
      }
    }

    // Optional Safari native FoundationModels bridge when packaged in Xcode
    const nativeAnalysis = await querySafariNativeAI({
      action: 'analyzePhrase',
      phrase: cleanPhrase,
      contextSentence: cleanContext,
      region: reg,
    });
    if (nativeAnalysis && nativeAnalysis.translation) {
      return Object.assign(normalizeBreakdown(nativeAnalysis, fallback), {
        source: 'safari-native',
      });
    }

    return Object.assign(fallback, {
      source: dictMatch ? 'dictionary' : translatedRes.source,
    });
  }

  function resetSessions() {
    state.detector = null;
    state.translators.clear();
    state.languageModel = null;
    state.downloads.detector = null;
    state.downloads.translator = null;
    state.downloads.languageModel = null;
  }

  const api = {
    getCapabilities,
    detectLanguage,
    translate,
    analyzePhrase,
    extractJsonObject,
    resetSessions,
  };

  global.SubtextAI = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : self);
