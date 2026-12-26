'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const helpers = require('../subtext/content/content.js');

describe('SubtextContentHelpers', () => {
  it('preserves capitalization when swapping words', () => {
    assert.equal(helpers.matchCase('car', 'coche'), 'coche');
    assert.equal(helpers.matchCase('Car', 'coche'), 'Coche');
    assert.equal(helpers.matchCase('CAR', 'coche'), 'COCHE');
  });

  it('extracts surrounding context sentence and bolds target phrase safely', () => {
    const paragraph =
      'Ayer hablamos del proyecto. Con ese comentario lograste dar en el clavo! Todos estuvieron de acuerdo.';
    const sentence = helpers.extractContextSentence(paragraph, 'dar en el clavo');
    assert.equal(sentence, 'Con ese comentario lograste dar en el clavo!');

    const html = helpers.formatContextWithBold(sentence, 'dar en el clavo');
    assert.equal(html, 'Con ese comentario lograste <strong>dar en el clavo</strong>!');

    // Escapes HTML injection safely
    const escaped = helpers.formatContextWithBold('<script>alert(1)</script> coche', 'coche');
    assert.ok(!escaped.includes('<script>'));
    assert.ok(escaped.includes('<strong>coche</strong>'));
  });

  it('positions tooltip viewport-aware (flips below when near top, clamps horizontally)', () => {
    const viewport = { width: 1000, height: 800 };
    const tooltipRect = { width: 300, height: 120 };

    // Near top edge -> flips below
    const nearTop = helpers.computeTooltipPosition(
      { left: 400, top: 20, bottom: 40, width: 60 },
      tooltipRect,
      viewport
    );
    assert.equal(nearTop.placement, 'bottom');
    assert.equal(nearTop.top, 48);

    // Near left edge -> clamped to margin 12
    const nearLeft = helpers.computeTooltipPosition(
      { left: 10, top: 300, bottom: 320, width: 40 },
      tooltipRect,
      viewport
    );
    assert.equal(nearLeft.placement, 'top');
    assert.equal(nearLeft.left, 12);

    // Near right edge -> clamped within viewport
    const nearRight = helpers.computeTooltipPosition(
      { left: 950, top: 300, bottom: 320, width: 40 },
      tooltipRect,
      viewport
    );
    assert.equal(nearRight.left, 1000 - 300 - 12);
  });

  it('enforces safe DOM skip tags, hover delay, and editable target guards', () => {
    assert.equal(helpers.HOVER_DELAY_MS, 250);
    assert.equal(helpers.LANG_CONFIDENCE_THRESHOLD, 0.6);
    for (const tag of ['INPUT', 'TEXTAREA', 'CODE', 'PRE', 'NAV', 'HEADER', 'FOOTER', 'BUTTON', 'A']) {
      assert.ok(helpers.SKIP_TAGS.has(tag), `Expected SKIP_TAGS to include ${tag}`);
    }
    assert.equal(helpers.isEditableTarget({ tagName: 'INPUT' }), true);
    assert.equal(helpers.isEditableTarget({ tagName: 'DIV', isContentEditable: true }), true);
    assert.equal(helpers.isEditableTarget({ tagName: 'P', isContentEditable: false }), false);
  });
});
