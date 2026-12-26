'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const SubtextDictionary = require('../subtext/lib/dictionary.js');

describe('SubtextDictionary', () => {
  it('contains at least 100 curated entries across A2-C1', () => {
    assert.ok(SubtextDictionary.ENTRIES.length >= 100, `Expected >=100 entries, got ${SubtextDictionary.ENTRIES.length}`);
    for (const level of ['A2', 'B1', 'B2', 'C1']) {
      const count = SubtextDictionary.ENTRIES.filter((e) => e.cefr === level).length;
      assert.ok(count > 0, `Expected entries for CEFR ${level}`);
    }
  });

  it('resolves regional variants for neutral, spain, mexico, and argentina', () => {
    assert.equal(SubtextDictionary.lookupEnglish('car', 'spain').spanish, 'coche');
    assert.equal(SubtextDictionary.lookupEnglish('car', 'mexico').spanish, 'carro');
    assert.equal(SubtextDictionary.lookupEnglish('car', 'argentina').spanish, 'auto');

    assert.equal(SubtextDictionary.lookupEnglish('cool', 'spain').spanish, 'guay');
    assert.equal(SubtextDictionary.lookupEnglish('cool', 'mexico').spanish, 'chido');
    assert.equal(SubtextDictionary.lookupEnglish('cool', 'argentina').spanish, 'copado');
  });

  it('finds "dar en el clavo" and regional idiom variants', () => {
    const match = SubtextDictionary.lookupSpanish('dar en el clavo', 'spain');
    assert.ok(match);
    assert.equal(match.translation, 'hit the nail on the head');
    assert.equal(match.partOfSpeech, 'idiom');
    assert.equal(match.isColloquial, true);
    assert.equal(match.literalMeaning, 'to hit the nail');

    const mxMatch = SubtextDictionary.lookupSpanish('darle al clavo', 'mexico');
    assert.ok(mxMatch);
    assert.equal(mxMatch.translation, 'hit the nail on the head');
  });

  it('filters entries cleanly by CEFR level', () => {
    const a2 = SubtextDictionary.getEntriesUpToLevel('A2');
    const c1 = SubtextDictionary.getEntriesUpToLevel('C1');
    assert.ok(a2.every((e) => e.cefr === 'A2'));
    assert.equal(c1.length, SubtextDictionary.ENTRIES.length);
    assert.ok(c1.length > a2.length);
  });
});
