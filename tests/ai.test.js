'use strict';

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');

// Ensure dictionary is attached for AI fallback tests
require('../subtext/lib/dictionary.js');
const SubtextAI = require('../subtext/lib/ai.js');

describe('SubtextAI', () => {
  beforeEach(() => {
    SubtextAI.resetSessions();
    delete global.LanguageDetector;
    delete global.Translator;
    delete global.LanguageModel;
  });

  afterEach(() => {
    SubtextAI.resetSessions();
    delete global.LanguageDetector;
    delete global.Translator;
    delete global.LanguageModel;
  });

  it('falls back gracefully when Chrome built-in AI APIs are absent', async () => {
    const caps = await SubtextAI.getCapabilities();
    assert.equal(caps.languageDetector.supported, false);
    assert.equal(caps.translatorEsEn.supported, false);
    assert.equal(caps.languageModel.supported, false);

    const esDetect = await SubtextAI.detectLanguage(
      'Esta mañana el presidente explicó que la reforma también incluye más inversión para la ciudad.'
    );
    assert.equal(esDetect.language, 'es');
    assert.ok(esDetect.confidence >= 0.6);

    const enDetect = await SubtextAI.detectLanguage(
      'This morning the committee announced that the new policy will improve traffic across the city.'
    );
    assert.equal(enDetect.language, 'en');
    assert.ok(enDetect.confidence >= 0.6);

    const analysis = await SubtextAI.analyzePhrase(
      'dar en el clavo',
      'Con esa idea lograste dar en el clavo.',
      'mexico'
    );
    assert.equal(analysis.translation, 'hit the nail on the head');
    assert.equal(analysis.literalMeaning, 'to hit the nail');
    assert.equal(analysis.source, 'dictionary');
  });

  it('uses Chrome built-in AI APIs with expectedInputs/expectedOutputs when available', async () => {
    let capturedCreateArgs = null;

    global.LanguageDetector = {
      availability: async () => 'available',
      create: async () => ({
        detect: async () => [{ detectedLanguage: 'es', confidence: 0.94 }],
      }),
    };

    global.Translator = {
      availability: async () => 'available',
      create: async () => ({
        translate: async (text) => `translated:${text}`,
      }),
    };

    global.LanguageModel = {
      availability: async () => 'available',
      create: async (opts) => {
        capturedCreateArgs = opts;
        return {
          prompt: async () =>
            '```json\n{"translation":"hit the nail on the head","partOfSpeech":"idiom","isColloquial":true,"literalMeaning":"to hit the nail","idiomaticMeaning":"to be spot on","regionalNote":"Common in Mexico.","regionalEquivalent":"darle al clavo"}\n```',
        };
      },
    };

    const det = await SubtextAI.detectLanguage('Hola mundo');
    assert.equal(det.language, 'es');
    assert.equal(det.source, 'chrome-ai');

    const res = await SubtextAI.analyzePhrase('dar en el clavo', 'Lograste dar en el clavo.', 'mexico');
    assert.equal(res.source, 'chrome-ai');
    assert.equal(res.translation, 'hit the nail on the head');
    assert.equal(res.regionalEquivalent, 'darle al clavo');
    assert.deepEqual(capturedCreateArgs.expectedInputs, [{ type: 'text', languages: ['en', 'es'] }]);
    assert.deepEqual(capturedCreateArgs.expectedOutputs, [{ type: 'text', languages: ['en', 'es'] }]);
  });
});
