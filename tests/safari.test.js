'use strict';

const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');

require('../subtext/lib/dictionary.js');
const SubtextAI = require('../subtext/lib/ai.js');

describe('Safari Compatibility & Fallbacks', () => {
  beforeEach(() => {
    SubtextAI.resetSessions();
    delete global.LanguageDetector;
    delete global.Translator;
    delete global.LanguageModel;
    delete global.browser;
  });

  afterEach(() => {
    SubtextAI.resetSessions();
    delete global.browser;
  });

  it('uses Safari native messaging bridge when available and Chrome Translator is absent', async () => {
    let capturedAppId = null;
    let capturedPayload = null;
    global.browser = {
      runtime: {
        sendNativeMessage: async (appId, payload) => {
          capturedAppId = appId;
          capturedPayload = payload;
          return { translation: 'neighborhood' };
        },
      },
    };

    const res = await SubtextAI.translate('vecindario', 'es', 'en', { region: 'neutral' });
    assert.equal(capturedAppId, 'com.subtext.extension');
    assert.equal(capturedPayload.action, 'translate');
    assert.equal(res.source, 'safari-native');
    assert.equal(res.translation, 'neighborhood');
  });

  it('falls back cleanly to built-in dictionary when Safari native bridge throws', async () => {
    global.browser = {
      runtime: {
        sendNativeMessage: async () => {
          throw new Error('Native host not available');
        },
      },
    };

    const res = await SubtextAI.translate('dar en el clavo', 'es', 'en', { region: 'spain' });
    assert.equal(res.source, 'dictionary');
    assert.equal(res.translation, 'hit the nail on the head');
  });
});
