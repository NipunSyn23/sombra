'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const SombraDictionary = require('../sombra/lib/dictionary.js');

describe('SombraDictionary', () => {
  it('contains at least 100 curated entries across A2-C1', () => {
    assert.ok(SombraDictionary.ENTRIES.length >= 100, `Expected >=100 entries, got ${SombraDictionary.ENTRIES.length}`);
    for (const level of ['A2', 'B1', 'B2', 'C1']) {
      const count = SombraDictionary.ENTRIES.filter((e) => e.cefr === level).length;
      assert.ok(count > 0, `Expected entries for CEFR ${level}`);
    }
  });

  it('resolves regional variants for neutral, spain, mexico, and argentina', () => {
    assert.equal(SombraDictionary.lookupEnglish('car', 'spain').spanish, 'coche');
    assert.equal(SombraDictionary.lookupEnglish('car', 'mexico').spanish, 'carro');
    assert.equal(SombraDictionary.lookupEnglish('car', 'argentina').spanish, 'auto');

    assert.equal(SombraDictionary.lookupEnglish('cool', 'spain').spanish, 'guay');
    assert.equal(SombraDictionary.lookupEnglish('cool', 'mexico').spanish, 'chido');
    assert.equal(SombraDictionary.lookupEnglish('cool', 'argentina').spanish, 'copado');
  });

  it('finds "dar en el clavo" and regional idiom variants', () => {
    const match = SombraDictionary.lookupSpanish('dar en el clavo', 'spain');
    assert.ok(match);
    assert.equal(match.translation, 'hit the nail on the head');
    assert.equal(match.partOfSpeech, 'idiom');
    assert.equal(match.isColloquial, true);
    assert.equal(match.literalMeaning, 'to hit the nail');

    const mxMatch = SombraDictionary.lookupSpanish('darle al clavo', 'mexico');
    assert.ok(mxMatch);
    assert.equal(mxMatch.translation, 'hit the nail on the head');
  });

  it('filters entries cleanly by CEFR level', () => {
    const a2 = SombraDictionary.getEntriesUpToLevel('A2');
    const c1 = SombraDictionary.getEntriesUpToLevel('C1');
    assert.ok(a2.every((e) => e.cefr === 'A2'));
    assert.equal(c1.length, SombraDictionary.ENTRIES.length);
    assert.ok(c1.length > a2.length);
  });
});
