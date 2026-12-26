'use strict';

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');

function installMockChromeStorage() {
  const store = {};
  global.chrome = {
    runtime: { lastError: null },
    storage: {
      local: {
        get(keys, cb) {
          const out = {};
          const list = Array.isArray(keys) ? keys : [keys];
          for (const k of list) {
            if (Object.prototype.hasOwnProperty.call(store, k)) {
              out[k] = structuredClone(store[k]);
            }
          }
          cb(out);
        },
        set(items, cb) {
          for (const [k, v] of Object.entries(items)) {
            store[k] = structuredClone(v);
          }
          cb();
        },
      },
    },
  };
  return store;
}

const SubtextStorage = require('../subtext/lib/storage.js');

describe('SubtextStorage', () => {
  beforeEach(() => {
    installMockChromeStorage();
  });

  it('initializes default settings and sanitizes invalid values', async () => {
    await SubtextStorage.initializeDefaults();
    const settings = await SubtextStorage.getSettings();
    assert.deepEqual(settings, {
      enabled: true,
      mode: 'both',
      region: 'neutral',
      cefrLevel: 'B1',
      density: 12,
    });

    const updated = await SubtextStorage.saveSettings({
      region: 'mexico',
      density: 99,
      cefrLevel: 'INVALID',
    });
    assert.equal(updated.region, 'mexico');
    assert.equal(updated.density, 40);
    assert.equal(updated.cefrLevel, 'B1');
  });

  it('saves, deduplicates, and deletes vocab items', async () => {
    const saved1 = await SubtextStorage.saveVocabItem({
      word: 'dar en el clavo',
      translation: 'hit the nail on the head',
      partOfSpeech: 'idiom',
      contextSentence: 'Con ese comentario lograste dar en el clavo.',
      url: 'https://example.com/article',
      region: 'spain',
      isColloquial: true,
      literalMeaning: 'to hit the nail',
      idiomaticMeaning: 'to get something exactly right',
    });
    assert.equal(saved1.word, 'dar en el clavo');

    // Deduplicate same word case-insensitively
    await SubtextStorage.saveVocabItem({
      word: 'Dar en el clavo',
      translation: 'hit the nail on the head',
      region: 'mexico',
    });
    const list = await SubtextStorage.getVocab();
    assert.equal(list.length, 1);
    assert.equal(list[0].region, 'mexico');

    const remaining = await SubtextStorage.deleteVocabItem(list[0].id);
    assert.equal(remaining.length, 0);
  });

  it('tracks known words and paused domains', async () => {
    const known = await SubtextStorage.markWordKnown('Coche', ['car']);
    assert.ok(known.includes('coche'));
    assert.ok(known.includes('car'));

    const p1 = await SubtextStorage.toggleDomainPause('https://www.bank.example.com/login');
    assert.equal(p1.paused, true);
    assert.equal(await SubtextStorage.isDomainPaused('www.bank.example.com'), true);

    const p2 = await SubtextStorage.toggleDomainPause('bank.example.com');
    assert.equal(p2.paused, false);
    assert.equal(await SubtextStorage.isDomainPaused('bank.example.com'), false);
  });

  it('exports valid RFC-4180 CSV and Anki TSV', () => {
    const items = [
      {
        word: 'dar en el clavo',
        translation: 'hit the nail on the head',
        partOfSpeech: 'idiom',
        region: 'spain',
        isColloquial: true,
        literalMeaning: 'to hit the nail',
        idiomaticMeaning: 'to get something right',
        regionalNote: 'Common in Spain.',
        contextSentence: 'Ella dijo: "lograste dar en el clavo", y sonrió.',
        url: 'https://example.es/news',
        timestamp: Date.UTC(2026, 0, 15, 12, 0, 0),
      },
    ];

    const csv = SubtextStorage.exportCsv(items);
    assert.ok(csv.startsWith('Word,Translation,Part of Speech,Region,'));
    assert.ok(csv.includes('""lograste dar en el clavo""'));

    const tsv = SubtextStorage.exportAnkiTsv(items);
    const lines = tsv.split('\n');
    assert.equal(lines.length, 2);
    assert.equal(lines[0], 'Front\tBack\tContext Sentence\tRegion/Notes\tSource URL');
    const cols = lines[1].split('\t');
    assert.equal(cols.length, 5);
    assert.equal(cols[0], 'dar en el clavo');
    assert.equal(cols[1], 'hit the nail on the head');
    assert.ok(cols[3].includes('Literally: to hit the nail'));
  });
});
