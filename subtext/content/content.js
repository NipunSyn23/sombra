(function (global) {
  'use strict';

  const HOVER_DELAY_MS = 250;
  const HIDE_GRACE_MS = 220;
  const MUTATION_DEBOUNCE_MS = 350;
  const LANG_CONFIDENCE_THRESHOLD = 0.6;
  const MAX_SELECTION_WORDS = 6;

  const SKIP_TAGS = new Set([
    'INPUT',
    'TEXTAREA',
    'SELECT',
    'OPTION',
    'CODE',
    'PRE',
    'SCRIPT',
    'STYLE',
    'NOSCRIPT',
    'NAV',
    'HEADER',
    'FOOTER',
    'BUTTON',
    'A',
    'SVG',
    'CANVAS',
    'IFRAME',
    'OBJECT',
    'EMBED',
    'KBD',
    'SAMP',
    'VAR',
  ]);

  const SPANISH_STOP_WORDS = new Set([
    'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'de', 'del', 'al',
    'a', 'en', 'con', 'por', 'para', 'sin', 'sobre', 'entre', 'hacia', 'hasta',
    'que', 'y', 'o', 'u', 'e', 'ni', 'pero', 'mas', 'si', 'no', 'es', 'son',
    'fue', 'ser', 'se', 'su', 'sus', 'mi', 'mis', 'tu', 'tus', 'le', 'les',
    'lo', 'me', 'te', 'nos', 'os', 'ya', 'muy', 'más', 'como', 'este', 'esta',
    'esto', 'ese', 'esa', 'eso', 'hay', 'todo', 'toda', 'todos', 'todas',
  ]);

  // --- Pure utility helpers (exported for unit testing) ---

  function matchCase(sourceWord, targetWord) {
    if (!sourceWord || !targetWord) return targetWord;
    if (sourceWord === sourceWord.toUpperCase() && sourceWord !== sourceWord.toLowerCase()) {
      return targetWord.toUpperCase();
    }
    if (
      sourceWord[0] === sourceWord[0].toUpperCase() &&
      sourceWord[0] !== sourceWord[0].toLowerCase()
    ) {
      return targetWord[0].toUpperCase() + targetWord.slice(1);
    }
    return targetWord;
  }

  function extractContextSentence(fullText, targetPhrase) {
    const clean = String(fullText || '').replace(/\s+/g, ' ').trim();
    if (!clean) return targetPhrase || '';
    if (!targetPhrase) return clean.slice(0, 220);

    const lowerClean = clean.toLowerCase();
    const lowerTarget = String(targetPhrase).toLowerCase();
    const idx = lowerClean.indexOf(lowerTarget);
    if (idx === -1) {
      return clean.slice(0, 220);
    }

    // Find sentence boundaries around idx
    let start = 0;
    for (let i = idx - 1; i >= 0; i--) {
      if (/[.!?¡¿\n]/.test(clean[i])) {
        start = i + 1;
        break;
      }
    }
    let end = clean.length;
    for (let i = idx + lowerTarget.length; i < clean.length; i++) {
      if (/[.!?]/.test(clean[i])) {
        end = i + 1;
        break;
      }
    }

    const sentence = clean.slice(start, end).trim();
    if (sentence.length <= 240) return sentence;
    const sliceStart = Math.max(0, idx - start - 90);
    const sliceEnd = Math.min(sentence.length, idx - start + lowerTarget.length + 110);
    return (sliceStart > 0 ? '…' : '') + sentence.slice(sliceStart, sliceEnd).trim() + (sliceEnd < sentence.length ? '…' : '');
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatContextWithBold(sentence, target) {
    const safeSentence = escapeHtml(sentence || '');
    const cleanTarget = String(target || '').trim();
    if (!cleanTarget) return safeSentence;
    const escapedTarget = escapeHtml(cleanTarget).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escapedTarget})`, 'i');
    return safeSentence.replace(regex, '<strong>$1</strong>');
  }

  function isEditableTarget(el) {
    if (!el || typeof el !== 'object') return false;
    const tag = el.tagName ? el.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (el.isContentEditable) return true;
    if (typeof el.getAttribute === 'function' && el.getAttribute('contenteditable') === 'true') {
      return true;
    }
    return false;
  }

  function isSafeElement(el) {
    let curr = el;
    while (curr && curr.nodeType === 1) {
      if (SKIP_TAGS.has(curr.tagName)) return false;
      if (curr.isContentEditable || curr.getAttribute('contenteditable') === 'true') return false;
      if (curr.hasAttribute('data-subtext-ignore')) return false;
      if (curr.classList && curr.classList.contains('subtext-word')) return false;
      if (curr.id === 'subtext-tooltip-host') return false;
      curr = curr.parentElement;
    }
    return true;
  }

  function computeTooltipPosition(anchorRect, tooltipRect, viewport) {
    const margin = 12;
    const gap = 8;
    const vw = viewport.width;
    const vh = viewport.height;

    // Default: centered horizontally above anchor
    let left = anchorRect.left + anchorRect.width / 2 - tooltipRect.width / 2;
    left = Math.max(margin, Math.min(vw - tooltipRect.width - margin, left));

    let top = anchorRect.top - tooltipRect.height - gap;
    let placement = 'top';
    if (top < margin) {
      top = anchorRect.bottom + gap;
      placement = 'bottom';
      if (top + tooltipRect.height > vh - margin) {
        top = Math.max(margin, vh - tooltipRect.height - margin);
      }
    }

    return { left: Math.round(left), top: Math.round(top), placement };
  }

  // Deterministic hash for stable density sampling per word occurrence
  function stableHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) % 100;
  }

  const exportedHelpers = {
    SKIP_TAGS,
    HOVER_DELAY_MS,
    LANG_CONFIDENCE_THRESHOLD,
    matchCase,
    extractContextSentence,
    formatContextWithBold,
    isEditableTarget,
    isSafeElement,
    computeTooltipPosition,
    stableHash,
  };

  global.SubtextContentHelpers = exportedHelpers;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exportedHelpers;
  }

  // Stop here when imported in a non-DOM Node test environment
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return;
  }
  if (window.__SUBTEXT_CONTENT_INITIALIZED__) {
    return;
  }
  window.__SUBTEXT_CONTENT_INITIALIZED__ = true;

  // --- Runtime State ---

  const runtime = {
    settings: Object.assign({}, global.SubtextStorage.DEFAULT_SETTINGS),
    knownWords: new Set(),
    pausedDomains: new Set(),
    savedVocab: [],
    pageLanguage: 'und',
    activeMode: 'none', // 'decode' | 'reverse' | 'sandbox' | 'none'
    currentDomain: global.SubtextStorage.normalizeDomain(window.location.hostname),
    observer: null,
    mutationTimer: null,
    isMutatingOwnDom: false,
    tooltip: {
      host: null,
      shadow: null,
      el: null,
      open: false,
      expanded: false,
      hoverTimer: null,
      hideTimer: null,
      activeAnchor: null,
      activeData: null,
      activeRegion: 'neutral',
      cssLoaded: false,
    },
  };

  // --- Inline Whisper-Quiet Styling ---

  function ensureInlineStyles() {
    if (document.getElementById('subtext-inline-style')) return;
    const style = document.createElement('style');
    style.id = 'subtext-inline-style';
    style.textContent = [
      '.subtext-word {',
      '  font: inherit;',
      '  font-family: inherit;',
      '  font-size: inherit;',
      '  font-weight: inherit;',
      '  line-height: inherit;',
      '  color: inherit;',
      '  background: transparent;',
      '  padding: 0;',
      '  margin: 0;',
      '  border: none;',
      '  text-decoration: underline dotted;',
      '  text-decoration-color: rgba(20, 148, 136, 0.65);',
      '  text-underline-offset: 3px;',
      '  text-decoration-thickness: 1.5px;',
      '  cursor: help;',
      '  transition: text-decoration-color 260ms ease;',
      '}',
      '.subtext-word:hover {',
      '  text-decoration-color: rgba(20, 148, 136, 0.95);',
      '}',
      '.subtext-word.subtext-word--known {',
      '  text-decoration: none !important;',
      '  text-decoration-color: transparent !important;',
      '  cursor: inherit !important;',
      '}',
    ].join('\n');
    (document.head || document.documentElement).appendChild(style);
  }

  // --- Shadow DOM Tooltip ---

  async function ensureTooltipHost() {
    if (runtime.tooltip.host && runtime.tooltip.el) {
      return runtime.tooltip.el;
    }

    const host = document.createElement('div');
    host.id = 'subtext-tooltip-host';
    host.setAttribute('data-subtext-ignore', 'true');
    const shadow = host.attachShadow({ mode: 'open' });

    const styleEl = document.createElement('style');
    let cssText = '';
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) {
      try {
        const res = await fetch(chrome.runtime.getURL('content/tooltip.css'));
        if (res.ok) cssText = await res.text();
      } catch (_) {
        // Fallback minimal styling below
      }
    }
    if (!cssText) {
      cssText =
        '.subtext-tooltip{position:fixed;background:#fff;color:#111;border:1px solid #d1d5db;border-radius:10px;padding:10px 12px;box-shadow:0 8px 24px rgba(0,0,0,.15);font:13px/1.4 system-ui,sans-serif;max-width:340px;pointer-events:auto}.subtext-tooltip.is-hidden,.subtext-tier2.is-hidden{display:none}';
    }
    styleEl.textContent = cssText;
    shadow.appendChild(styleEl);

    const card = document.createElement('div');
    card.className = 'subtext-tooltip is-hidden';
    card.setAttribute('role', 'tooltip');
    card.innerHTML = [
      '<div class="subtext-header">',
      '  <div class="subtext-primary">',
      '    <span class="subtext-translation"></span>',
      '    <span class="subtext-pos"></span>',
      '  </div>',
      '  <span class="subtext-saved-flash" aria-live="polite">✓ Saved</span>',
      '</div>',
      '<div class="subtext-colloquial-row is-hidden">',
      '  <span class="subtext-badge"></span>',
      '  <span class="subtext-colloquial-text"></span>',
      '</div>',
      '<div class="subtext-tier2 is-hidden"></div>',
      '<div class="subtext-footer">',
      '  <button type="button" class="subtext-action-btn" data-action="save"><span class="subtext-kbd">S</span> Save</button>',
      '  <span class="subtext-dot">·</span>',
      '  <button type="button" class="subtext-action-btn" data-action="known"><span class="subtext-kbd">K</span> Known</button>',
      '  <span class="subtext-dot">·</span>',
      '  <button type="button" class="subtext-action-btn" data-action="expand"><span class="subtext-kbd">E</span> <span class="subtext-expand-label">Expand</span></button>',
      '</div>',
    ].join('');

    shadow.appendChild(card);

    card.addEventListener('mouseenter', () => {
      cancelHideTooltip();
    });
    card.addEventListener('mouseleave', () => {
      scheduleHideTooltip();
    });
    card.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-action]');
      if (btn) {
        const action = btn.getAttribute('data-action');
        if (action === 'save') handleSaveAction();
        else if (action === 'known') handleKnownAction();
        else if (action === 'expand') handleExpandToggle();
        return;
      }
      const chip = event.target.closest('[data-region]');
      if (chip) {
        const region = chip.getAttribute('data-region');
        if (region) handleRegionSwitch(region);
      }
    });

    runtime.isMutatingOwnDom = true;
    document.documentElement.appendChild(host);
    runtime.isMutatingOwnDom = false;

    runtime.tooltip.host = host;
    runtime.tooltip.shadow = shadow;
    runtime.tooltip.el = card;
    runtime.tooltip.cssLoaded = true;
    return card;
  }

  function positionTooltip(anchorRect) {
    const el = runtime.tooltip.el;
    if (!el || !anchorRect) return;
    const rect = el.getBoundingClientRect();
    const pos = computeTooltipPosition(anchorRect, rect, {
      width: window.innerWidth,
      height: window.innerHeight,
    });
    el.style.left = `${pos.left}px`;
    el.style.top = `${pos.top}px`;
  }

  function renderTooltip() {
    const el = runtime.tooltip.el;
    const data = runtime.tooltip.activeData;
    if (!el || !data) return;

    const transEl = el.querySelector('.subtext-translation');
    const posEl = el.querySelector('.subtext-pos');
    const colRow = el.querySelector('.subtext-colloquial-row');
    const badgeEl = el.querySelector('.subtext-badge');
    const colTextEl = el.querySelector('.subtext-colloquial-text');
    const tier2El = el.querySelector('.subtext-tier2');
    const expandLabel = el.querySelector('.subtext-expand-label');

    transEl.textContent = data.translation || data.word || '…';
    posEl.textContent = data.partOfSpeech || '';

    const regionLabel = global.SubtextDictionary.getRegionLabel(runtime.tooltip.activeRegion);
    const shortNote = data.regionalNote || data.idiomaticMeaning || '';
    if (data.isColloquial || shortNote) {
      colRow.classList.remove('is-hidden');
      badgeEl.textContent = regionLabel;
      colTextEl.textContent =
        shortNote ||
        (data.regionalEquivalent && data.regionalEquivalent !== data.word
          ? `Local: ${data.regionalEquivalent}`
          : 'Colloquial expression');
    } else {
      colRow.classList.add('is-hidden');
    }

    expandLabel.textContent = runtime.tooltip.expanded ? 'Collapse' : 'Expand';

    if (!runtime.tooltip.expanded) {
      tier2El.classList.add('is-hidden');
      tier2El.innerHTML = '';
    } else {
      tier2El.classList.remove('is-hidden');
      if (data.loadingTier2) {
        tier2El.innerHTML = '<div class="subtext-loading">Analyzing idiom &amp; regional usage…</div>';
      } else {
        const regions = ['neutral', 'spain', 'mexico', 'argentina'];
        const chipsHtml = regions
          .map((r) => {
            const active = r === runtime.tooltip.activeRegion ? ' is-active' : '';
            const short = global.SubtextDictionary.getRegionShort(r);
            return `<button type="button" class="subtext-chip${active}" data-region="${r}">${escapeHtml(short)}</button>`;
          })
          .join('');

        const parts = [];
        if (data.literalMeaning || data.idiomaticMeaning) {
          parts.push('<div class="subtext-breakdown">');
          if (data.literalMeaning) {
            parts.push(`<div class="subtext-literal">Literally: &ldquo;${escapeHtml(data.literalMeaning)}&rdquo;</div>`);
          }
          if (data.idiomaticMeaning) {
            parts.push(`<div class="subtext-idiomatic">${escapeHtml(data.idiomaticMeaning)}</div>`);
          }
          parts.push('</div>');
        }

        parts.push('<div class="subtext-regional-box">');
        parts.push('<div class="subtext-regional-header">');
        parts.push('<span class="subtext-regional-title">Regional phrasing</span>');
        parts.push(`<div class="subtext-region-chips">${chipsHtml}</div>`);
        parts.push('</div>');
        if (data.regionalEquivalent) {
          parts.push(`<div class="subtext-regional-equiv">${escapeHtml(data.regionalEquivalent)}</div>`);
        }
        if (data.regionalNote) {
          parts.push(`<div class="subtext-regional-note">${escapeHtml(data.regionalNote)}</div>`);
        } else {
          parts.push(
            `<div class="subtext-regional-note">Standard usage in ${escapeHtml(regionLabel)}.</div>`
          );
        }
        parts.push('</div>');

        if (data.contextSentence) {
          parts.push(
            `<div class="subtext-context">${formatContextWithBold(data.contextSentence, data.displayWord || data.word)}</div>`
          );
        }

        tier2El.innerHTML = parts.join('');
      }
    }

    if (runtime.tooltip.activeRect) {
      requestAnimationFrame(() => positionTooltip(runtime.tooltip.activeRect));
    }
  }

  async function openTooltipForData(data, anchorRect, anchorEl, autoExpand) {
    const el = await ensureTooltipHost();
    cancelHideTooltip();

    runtime.tooltip.activeAnchor = anchorEl || null;
    runtime.tooltip.activeRect = anchorRect;
    runtime.tooltip.activeRegion = runtime.settings.region || 'neutral';
    runtime.tooltip.activeData = Object.assign({}, data);
    runtime.tooltip.expanded = Boolean(autoExpand);
    runtime.tooltip.open = true;

    const flash = el.querySelector('.subtext-saved-flash');
    if (flash) flash.classList.remove('is-active');

    el.classList.remove('is-hidden');
    renderTooltip();
    positionTooltip(anchorRect);
    requestAnimationFrame(() => {
      el.classList.add('is-visible');
      positionTooltip(anchorRect);
    });

    if (runtime.tooltip.expanded && !data.tier2Loaded) {
      await loadTier2ForActive();
    }
  }

  function closeTooltipImmediate() {
    clearTimeout(runtime.tooltip.hoverTimer);
    clearTimeout(runtime.tooltip.hideTimer);
    runtime.tooltip.open = false;
    runtime.tooltip.expanded = false;
    runtime.tooltip.activeAnchor = null;
    runtime.tooltip.activeData = null;
    runtime.tooltip.activeRect = null;
    if (runtime.tooltip.el) {
      runtime.tooltip.el.classList.remove('is-visible');
      runtime.tooltip.el.classList.add('is-hidden');
    }
  }

  function cancelHideTooltip() {
    clearTimeout(runtime.tooltip.hideTimer);
  }

  function scheduleHideTooltip() {
    clearTimeout(runtime.tooltip.hideTimer);
    runtime.tooltip.hideTimer = setTimeout(() => {
      closeTooltipImmediate();
    }, HIDE_GRACE_MS);
  }

  async function loadTier2ForActive() {
    const data = runtime.tooltip.activeData;
    if (!data) return;

    data.loadingTier2 = true;
    renderTooltip();

    const targetWord = data.spanishWord || data.word;
    const region = runtime.tooltip.activeRegion;
    const analysis = await global.SubtextAI.analyzePhrase(
      targetWord,
      data.contextSentence,
      region
    );

    if (!runtime.tooltip.open || runtime.tooltip.activeData !== data) return;

    data.translation = analysis.translation || data.translation;
    data.partOfSpeech = analysis.partOfSpeech || data.partOfSpeech;
    data.isColloquial = Boolean(analysis.isColloquial || data.isColloquial);
    data.literalMeaning = analysis.literalMeaning || data.literalMeaning || '';
    data.idiomaticMeaning = analysis.idiomaticMeaning || data.idiomaticMeaning || '';
    data.regionalNote = analysis.regionalNote || '';
    data.regionalEquivalent = analysis.regionalEquivalent || targetWord;
    data.loadingTier2 = false;
    data.tier2Loaded = true;
    renderTooltip();
  }

  async function handleExpandToggle() {
    if (!runtime.tooltip.open || !runtime.tooltip.activeData) return;
    runtime.tooltip.expanded = !runtime.tooltip.expanded;
    renderTooltip();
    if (runtime.tooltip.expanded && !runtime.tooltip.activeData.tier2Loaded) {
      await loadTier2ForActive();
    }
  }

  async function handleRegionSwitch(region) {
    if (!runtime.tooltip.open || !runtime.tooltip.activeData) return;
    runtime.tooltip.activeRegion = region;
    runtime.tooltip.activeData.tier2Loaded = false;
    await loadTier2ForActive();
  }

  async function handleSaveAction() {
    if (!runtime.tooltip.open || !runtime.tooltip.activeData) return;
    const data = runtime.tooltip.activeData;
    try {
      await global.SubtextStorage.saveVocabItem({
        word: data.spanishWord || data.word,
        translation: data.translation,
        partOfSpeech: data.partOfSpeech || '',
        contextSentence: data.contextSentence || '',
        url: window.location.href,
        region: runtime.tooltip.activeRegion || runtime.settings.region || 'neutral',
        isColloquial: Boolean(data.isColloquial),
        literalMeaning: data.literalMeaning || '',
        idiomaticMeaning: data.idiomaticMeaning || '',
        regionalNote: data.regionalNote || '',
        timestamp: Date.now(),
      });

      const flash = runtime.tooltip.el && runtime.tooltip.el.querySelector('.subtext-saved-flash');
      if (flash) {
        flash.classList.add('is-active');
        setTimeout(() => flash.classList.remove('is-active'), 1600);
      }

      document.dispatchEvent(
        new CustomEvent('subtext:word-saved', {
          detail: { word: data.spanishWord || data.word, translation: data.translation },
        })
      );
    } catch (err) {
      console.error('[Subtext] Failed to save vocab item:', err);
    }
  }

  async function handleKnownAction() {
    if (!runtime.tooltip.open || !runtime.tooltip.activeData) return;
    const data = runtime.tooltip.activeData;
    const primary = global.SubtextStorage.normalizeWord(data.spanishWord || data.word);
    const original = global.SubtextStorage.normalizeWord(data.originalWord || data.translation);

    try {
      const updated = await global.SubtextStorage.markWordKnown(primary, original ? [original] : []);
      runtime.knownWords = new Set(updated);

      // Immediately fade out underlines on matching words across the page
      const spans = document.querySelectorAll('.subtext-word');
      for (const span of spans) {
        const w1 = global.SubtextStorage.normalizeWord(span.dataset.subtextWord);
        const w2 = global.SubtextStorage.normalizeWord(span.dataset.subtextOriginal);
        if ((primary && (w1 === primary || w2 === primary)) || (original && (w1 === original || w2 === original))) {
          span.classList.add('subtext-word--known');
          span.removeAttribute('data-subtext-active');
        }
      }

      document.dispatchEvent(
        new CustomEvent('subtext:word-known', {
          detail: { word: data.spanishWord || data.word },
        })
      );
      closeTooltipImmediate();
    } catch (err) {
      console.error('[Subtext] Failed to mark word known:', err);
    }
  }

  // --- Hover & Selection Handlers ---

  function attachWordListeners(span) {
    span.addEventListener('mouseenter', () => {
      if (span.classList.contains('subtext-word--known')) return;
      clearTimeout(runtime.tooltip.hoverTimer);
      cancelHideTooltip();

      runtime.tooltip.hoverTimer = setTimeout(async () => {
        if (!span.isConnected || span.classList.contains('subtext-word--known')) return;
        const rect = span.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) return;

        const kind = span.dataset.subtextKind;
        const word = span.dataset.subtextWord || span.textContent.trim();
        const original = span.dataset.subtextOriginal || '';
        const region = runtime.settings.region || 'neutral';
        const blockText = (span.closest('p, li, blockquote, article, div, section') || span.parentElement || document.body).textContent || '';
        const contextSentence = extractContextSentence(blockText, span.textContent.trim());

        if (kind === 'reverse') {
          const dictMatch = global.SubtextDictionary.lookupEnglish(original, region);
          const payload = {
            kind: 'reverse',
            word,
            spanishWord: word,
            displayWord: span.textContent.trim(),
            originalWord: original,
            translation: original || (dictMatch && dictMatch.translation) || '',
            partOfSpeech: (dictMatch && dictMatch.partOfSpeech) || span.dataset.subtextPos || '',
            isColloquial: Boolean(dictMatch && dictMatch.isColloquial),
            literalMeaning: (dictMatch && dictMatch.literalMeaning) || '',
            idiomaticMeaning: (dictMatch && dictMatch.idiomaticMeaning) || '',
            regionalNote: (dictMatch && dictMatch.regionalNote) || '',
            regionalEquivalent: word,
            contextSentence,
            tier2Loaded: Boolean(dictMatch),
          };
          await openTooltipForData(payload, rect, span, false);
        } else {
          // Decode mode
          const dictMatch = global.SubtextDictionary.lookupSpanish(word, region);
          let translation = dictMatch ? dictMatch.translation : '';
          let fallbackNote = '';
          if (!translation) {
            const tr = await global.SubtextAI.translate(word, 'es', 'en', { region });
            if (tr.source === 'fallback-unavailable') {
              translation = word;
              fallbackNote = 'Not in offline dictionary — Chrome Built-in AI Translator is unavailable on this browser.';
            } else {
              translation = tr.translation;
            }
          }
          const payload = {
            kind: 'decode',
            word,
            spanishWord: word,
            displayWord: span.textContent.trim(),
            originalWord: translation,
            translation,
            partOfSpeech: (dictMatch && dictMatch.partOfSpeech) || '',
            isColloquial: Boolean((dictMatch && dictMatch.isColloquial) || fallbackNote),
            literalMeaning: (dictMatch && dictMatch.literalMeaning) || '',
            idiomaticMeaning: (dictMatch && dictMatch.idiomaticMeaning) || '',
            regionalNote: (dictMatch && dictMatch.regionalNote) || fallbackNote,
            regionalEquivalent: (dictMatch && dictMatch.regionalEquivalent) || word,
            contextSentence,
            tier2Loaded: false,
          };
          await openTooltipForData(payload, rect, span, false);
        }
      }, HOVER_DELAY_MS);
    });

    span.addEventListener('mouseleave', () => {
      clearTimeout(runtime.tooltip.hoverTimer);
      scheduleHideTooltip();
    });
  }

  let selectionTimer = null;
  function handleSelectionChange() {
    if (!isExtensionActiveOnPage()) return;
    if (runtime.activeMode !== 'decode' && runtime.activeMode !== 'sandbox') return;

    clearTimeout(selectionTimer);
    selectionTimer = setTimeout(async () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
      const text = sel.toString().trim().replace(/\s+/g, ' ');
      if (!text || text.length < 2 || text.length > 80) return;

      const wordCount = text.split(/\s+/).length;
      if (wordCount > MAX_SELECTION_WORDS) return;

      const range = sel.getRangeAt(0);
      const containerEl =
        range.commonAncestorContainer.nodeType === 1
          ? range.commonAncestorContainer
          : range.commonAncestorContainer.parentElement;
      if (!isSafeElement(containerEl)) return;

      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;

      const region = runtime.settings.region || 'neutral';
      const dictMatch = global.SubtextDictionary.lookupSpanish(text, region);
      const blockText =
        (containerEl.closest('p, li, blockquote, article, div, section') || containerEl).textContent || '';
      const contextSentence = extractContextSentence(blockText, text);

      const tr = dictMatch
        ? { translation: dictMatch.translation }
        : await global.SubtextAI.translate(text, 'es', 'en', { region });

      const isMultiWord = wordCount >= 2;
      const payload = {
        kind: 'decode',
        word: text,
        spanishWord: text,
        displayWord: text,
        originalWord: tr.translation,
        translation: tr.translation,
        partOfSpeech: (dictMatch && dictMatch.partOfSpeech) || (isMultiWord ? 'idiom' : ''),
        isColloquial: Boolean((dictMatch && dictMatch.isColloquial) || isMultiWord),
        literalMeaning: (dictMatch && dictMatch.literalMeaning) || '',
        idiomaticMeaning: (dictMatch && dictMatch.idiomaticMeaning) || '',
        regionalNote: (dictMatch && dictMatch.regionalNote) || '',
        regionalEquivalent: (dictMatch && dictMatch.regionalEquivalent) || text,
        contextSentence,
        tier2Loaded: false,
      };

      await openTooltipForData(payload, rect, null, isMultiWord);
    }, HOVER_DELAY_MS);
  }

  function handleKeydown(event) {
    if (!runtime.tooltip.open) return;
    if (isEditableTarget(event.target) || isEditableTarget(document.activeElement)) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    const key = (event.key || '').toLowerCase();
    if (key === 's') {
      event.preventDefault();
      handleSaveAction();
    } else if (key === 'k') {
      event.preventDefault();
      handleKnownAction();
    } else if (key === 'e') {
      event.preventDefault();
      handleExpandToggle();
    } else if (key === 'escape') {
      event.preventDefault();
      closeTooltipImmediate();
    }
  }

  // --- DOM Walking & Safe Processing ---

  function collectTextNodes(root) {
    const nodes = [];
    if (!root) return nodes;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const parent = node.parentElement;
        if (!parent || !isSafeElement(parent)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    let current;
    while ((current = walker.nextNode())) {
      nodes.push(current);
    }
    return nodes;
  }

  function samplePageText() {
    const preferredRoot =
      document.querySelector('#mw-content-text, main, article, [role="main"]') || document.body;
    const nodes = collectTextNodes(preferredRoot);
    let sample = '';
    for (const node of nodes) {
      const txt = node.nodeValue.trim();
      if (txt.length < 3) continue;
      sample += ' ' + txt;
      if (sample.length >= 1600) break;
    }
    if (sample.length < 120 && preferredRoot !== document.body) {
      for (const node of collectTextNodes(document.body)) {
        const txt = node.nodeValue.trim();
        if (txt.length < 3) continue;
        sample += ' ' + txt;
        if (sample.length >= 1600) break;
      }
    }
    return sample.trim();
  }

  function buildSpanishIdiomList() {
    const idioms = [];
    for (const entry of global.SubtextDictionary.ENTRIES) {
      if (entry.pos !== 'idiom' && entry.pos !== 'phrase') continue;
      const phrases = new Set([entry.es]);
      if (entry.variants) {
        for (const v of Object.values(entry.variants)) {
          if (v && v.includes(' ')) phrases.add(v);
        }
      }
      for (const p of phrases) {
        if (p.includes(' ')) idioms.push(p);
      }
    }
    idioms.sort((a, b) => b.length - a.length);
    return idioms;
  }

  const SPANISH_IDIOMS = buildSpanishIdiomList();

  function processDecodeNode(textNode) {
    const text = textNode.nodeValue;
    if (!text || text.trim().length < 3) return;

    // 1. Check multi-word idioms first so "dar en el clavo" is wrapped as one cohesive span
    const lowerText = text.toLowerCase();
    for (const idiom of SPANISH_IDIOMS) {
      const normIdiom = global.SubtextStorage.normalizeWord(idiom);
      if (runtime.knownWords.has(normIdiom)) continue;
      const idx = lowerText.indexOf(idiom.toLowerCase());
      if (idx !== -1) {
        const before = text.slice(0, idx);
        const match = text.slice(idx, idx + idiom.length);
        const after = text.slice(idx + idiom.length);

        const frag = document.createDocumentFragment();
        if (before) frag.appendChild(document.createTextNode(before));

        const span = document.createElement('span');
        span.className = 'subtext-word';
        span.dataset.subtextKind = 'decode';
        span.dataset.subtextWord = match;
        span.dataset.subtextOriginal = match;
        span.textContent = match;
        attachWordListeners(span);
        frag.appendChild(span);

        let afterNode = null;
        if (after) {
          afterNode = document.createTextNode(after);
          frag.appendChild(afterNode);
        }

        textNode.parentNode.replaceChild(frag, textNode);
        if (afterNode) processDecodeNode(afterNode);
        return;
      }
    }

    // 2. Wrap individual Spanish words (skipping stop words & known words)
    // When Chrome's on-device Translator is unavailable (Safari/Brave), only underline words
    // we can genuinely translate from the offline dictionary so hovers are always meaningful.
    const hasLiveTranslator = 'Translator' in global;
    const tokenRegex = /([A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{3,})/g;
    let lastIndex = 0;
    let match;
    let changed = false;
    const frag = document.createDocumentFragment();

    while ((match = tokenRegex.exec(text)) !== null) {
      const word = match[0];
      const norm = global.SubtextStorage.normalizeWord(word);
      if (SPANISH_STOP_WORDS.has(norm) || runtime.knownWords.has(norm)) {
        continue;
      }
      if (!hasLiveTranslator && !global.SubtextDictionary.lookupSpanish(word, runtime.settings.region)) {
        continue;
      }

      if (match.index > lastIndex) {
        frag.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
      }

      const span = document.createElement('span');
      span.className = 'subtext-word';
      span.dataset.subtextKind = 'decode';
      span.dataset.subtextWord = word;
      span.dataset.subtextOriginal = word;
      span.textContent = word;
      attachWordListeners(span);
      frag.appendChild(span);

      lastIndex = match.index + word.length;
      changed = true;
    }

    if (changed) {
      if (lastIndex < text.length) {
        frag.appendChild(document.createTextNode(text.slice(lastIndex)));
      }
      textNode.parentNode.replaceChild(frag, textNode);
    }
  }

  function buildReversePool() {
    const levelEntries = global.SubtextDictionary.getEntriesUpToLevel(runtime.settings.cefrLevel);
    const region = runtime.settings.region || 'neutral';
    const words = new Map();
    const phrases = [];

    for (const entry of levelEntries) {
      const enNorm = global.SubtextStorage.normalizeWord(entry.en);
      const esWord = global.SubtextDictionary.getSpanishForRegion(entry, region);
      const esNorm = global.SubtextStorage.normalizeWord(esWord);
      if (runtime.knownWords.has(enNorm) || runtime.knownWords.has(esNorm)) continue;

      const record = {
        en: entry.en,
        es: esWord,
        pos: entry.pos,
        priority: false,
      };
      if (entry.en.includes(' ')) {
        phrases.push(record);
      } else {
        words.set(enNorm, record);
      }
    }

    // Include previously saved learning words/phrases that aren't marked known
    for (const item of runtime.savedVocab) {
      const enNorm = global.SubtextStorage.normalizeWord(item.translation);
      const esNorm = global.SubtextStorage.normalizeWord(item.word);
      if (!enNorm || !esNorm) continue;
      if (runtime.knownWords.has(enNorm) || runtime.knownWords.has(esNorm)) continue;
      const record = {
        en: item.translation,
        es: item.word,
        pos: item.partOfSpeech || '',
        priority: true,
      };
      if (enNorm.includes(' ')) {
        phrases.push(record);
      } else {
        words.set(enNorm, record);
      }
    }

    // Longest phrases first so "all over the world" matches before shorter sub-phrases
    phrases.sort((a, b) => b.en.length - a.en.length);
    const phraseRegex =
      phrases.length > 0
        ? new RegExp(
            '\\b(' +
              phrases
                .map((p) => p.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
                .join('|') +
              ')\\b',
            'gi'
          )
        : null;
    const phraseMap = new Map(phrases.map((p) => [p.en.toLowerCase(), p]));

    return { words, phraseMap, phraseRegex };
  }

  function pluralizeSpanish(word) {
    if (!word || word.includes(' ')) return word;
    if (/[aeiouáéíóú]$/i.test(word)) return word + 's';
    if (/z$/i.test(word)) return word.slice(0, -1) + 'ces';
    return word + 'es';
  }

  function createReverseSpan(originalText, spanishText, canonicalEs, pos) {
    const span = document.createElement('span');
    span.className = 'subtext-word';
    span.dataset.subtextKind = 'reverse';
    span.dataset.subtextWord = canonicalEs;
    span.dataset.subtextOriginal = originalText;
    span.dataset.subtextPos = pos || '';
    span.textContent = matchCase(originalText, spanishText);
    attachWordListeners(span);
    return span;
  }

  function appendSingleWordSwaps(frag, segment, pool, densityPercent, forceSwap) {
    const tokenRegex = /\b([A-Za-z]{3,})\b/g;
    let lastIndex = 0;
    let match;
    let changed = false;

    while ((match = tokenRegex.exec(segment)) !== null) {
      const word = match[0];
      const norm = word.toLowerCase();
      let candidate = pool.words.get(norm);
      let isPlural = false;

      if (!candidate && norm.length > 4 && norm.endsWith('ies')) {
        const singular = pool.words.get(norm.slice(0, -3) + 'y');
        if (singular && singular.pos === 'n.') {
          candidate = singular;
          isPlural = true;
        }
      }
      if (!candidate && norm.length > 4 && norm.endsWith('es')) {
        const singular = pool.words.get(norm.slice(0, -2));
        if (singular && singular.pos === 'n.') {
          candidate = singular;
          isPlural = true;
        }
      }
      if (!candidate && norm.length > 4 && norm.endsWith('s') && !norm.endsWith('ss')) {
        const singular = pool.words.get(norm.slice(0, -1));
        if (singular && singular.pos === 'n.') {
          candidate = singular;
          isPlural = true;
        }
      }
      if (!candidate) continue;

      // Dense, responsive scaling: 2% -> 20%, 12% default -> 84%, 15%+ -> 100% of dictionary hits
      const threshold = forceSwap
        ? 100
        : candidate.priority
          ? 100
          : Math.min(100, Math.round(densityPercent * 7));
      const bucket = stableHash(`${norm}:${match.index}:${segment.length}`);
      if (bucket >= threshold) continue;

      if (match.index > lastIndex) {
        frag.appendChild(document.createTextNode(segment.slice(lastIndex, match.index)));
      }

      const targetEs = isPlural ? pluralizeSpanish(candidate.es) : candidate.es;
      frag.appendChild(createReverseSpan(word, targetEs, candidate.es, candidate.pos));

      lastIndex = match.index + word.length;
      changed = true;
    }

    if (lastIndex < segment.length) {
      frag.appendChild(document.createTextNode(segment.slice(lastIndex)));
    }
    return changed;
  }

  function processReverseNode(textNode, pool, densityPercent, forceSwap) {
    const text = textNode.nodeValue;
    if (!text || text.trim().length < 3) return;

    const frag = document.createDocumentFragment();
    let changed = false;

    // 1. Match multi-word English phrases first (high value for immersion)
    if (pool.phraseRegex) {
      pool.phraseRegex.lastIndex = 0;
      let lastIndex = 0;
      let match;
      const phraseThreshold = forceSwap ? 100 : Math.min(100, Math.round(densityPercent * 10));

      while ((match = pool.phraseRegex.exec(text)) !== null) {
        const matchedPhrase = match[0];
        const candidate = pool.phraseMap.get(matchedPhrase.toLowerCase());
        if (!candidate) continue;

        const bucket = stableHash(`${matchedPhrase.toLowerCase()}:${match.index}:${text.length}`);
        if (bucket >= phraseThreshold) continue;

        if (match.index > lastIndex) {
          const before = text.slice(lastIndex, match.index);
          if (appendSingleWordSwaps(frag, before, pool, densityPercent, forceSwap)) {
            changed = true;
          }
        }

        frag.appendChild(createReverseSpan(matchedPhrase, candidate.es, candidate.es, candidate.pos));
        lastIndex = match.index + matchedPhrase.length;
        changed = true;
      }

      if (lastIndex < text.length) {
        const tail = text.slice(lastIndex);
        if (appendSingleWordSwaps(frag, tail, pool, densityPercent, forceSwap)) {
          changed = true;
        }
      }
    } else {
      changed = appendSingleWordSwaps(frag, text, pool, densityPercent, forceSwap);
    }

    if (changed) {
      textNode.parentNode.replaceChild(frag, textNode);
    }
  }

  function teardownAllOverlays() {
    closeTooltipImmediate();
    runtime.isMutatingOwnDom = true;
    const spans = document.querySelectorAll('.subtext-word');
    for (const span of spans) {
      const original = span.dataset.subtextOriginal || span.textContent;
      const parent = span.parentNode;
      if (parent) {
        parent.replaceChild(document.createTextNode(original), span);
        parent.normalize();
      }
    }
    runtime.isMutatingOwnDom = false;
  }

  function isExtensionActiveOnPage() {
    if (!runtime.settings.enabled) return false;
    if (runtime.currentDomain && runtime.pausedDomains.has(runtime.currentDomain)) return false;
    return true;
  }

  function processSubtree(root) {
    if (!isExtensionActiveOnPage() || !root) return;
    ensureInlineStyles();

    runtime.isMutatingOwnDom = true;
    try {
      // Special support for welcome interactive sandbox
      const sandboxDecodeEls = root.querySelectorAll
        ? root.querySelectorAll('[data-subtext-sandbox="decode"]')
        : [];
      const sandboxReverseEls = root.querySelectorAll
        ? root.querySelectorAll('[data-subtext-sandbox="reverse"]')
        : [];

      if (sandboxDecodeEls.length > 0 || sandboxReverseEls.length > 0) {
        runtime.activeMode = 'sandbox';
        for (const el of sandboxDecodeEls) {
          for (const node of collectTextNodes(el)) {
            processDecodeNode(node);
          }
        }
        const pool = buildReversePool();
        for (const el of sandboxReverseEls) {
          for (const node of collectTextNodes(el)) {
            processReverseNode(node, pool, runtime.settings.density, true);
          }
        }
        return;
      }

      if (runtime.activeMode === 'decode') {
        const nodes = collectTextNodes(root);
        for (const node of nodes) {
          processDecodeNode(node);
        }
      } else if (runtime.activeMode === 'reverse') {
        const pool = buildReversePool();
        if (pool.words.size === 0 && pool.phraseMap.size === 0) return;
        const nodes = collectTextNodes(root);
        for (const node of nodes) {
          processReverseNode(node, pool, runtime.settings.density, false);
        }
      }
    } finally {
      runtime.isMutatingOwnDom = false;
    }
  }

  async function determineActiveMode() {
    if (document.querySelector('[data-subtext-sandbox]')) {
      runtime.activeMode = 'sandbox';
      return 'sandbox';
    }

    const sample = samplePageText();
    const detected = await global.SubtextAI.detectLanguage(sample);
    if (detected.confidence >= LANG_CONFIDENCE_THRESHOLD) {
      runtime.pageLanguage = detected.language;
    } else {
      const htmlLang = (document.documentElement.lang || '').toLowerCase().slice(0, 2);
      runtime.pageLanguage = htmlLang === 'es' || htmlLang === 'en' ? htmlLang : 'und';
    }

    const mode = runtime.settings.mode;
    if (runtime.pageLanguage === 'es' && (mode === 'decode' || mode === 'both')) {
      runtime.activeMode = 'decode';
    } else if (runtime.pageLanguage === 'en' && (mode === 'reverse' || mode === 'both')) {
      runtime.activeMode = 'reverse';
    } else {
      runtime.activeMode = 'none';
    }
    return runtime.activeMode;
  }

  function startObserver() {
    if (runtime.observer || !document.body) return;
    runtime.observer = new MutationObserver((mutations) => {
      if (runtime.isMutatingOwnDom || !isExtensionActiveOnPage()) return;
      const addedElements = [];
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (node.nodeType === 1 && isSafeElement(node)) {
            addedElements.push(node);
          }
        }
      }
      if (addedElements.length === 0) return;

      clearTimeout(runtime.mutationTimer);
      runtime.mutationTimer = setTimeout(() => {
        for (const el of addedElements) {
          if (el.isConnected) processSubtree(el);
        }
      }, MUTATION_DEBOUNCE_MS);
    });
    runtime.observer.observe(document.body, { childList: true, subtree: true });
  }

  async function refreshAll() {
    teardownAllOverlays();
    if (!isExtensionActiveOnPage()) return;
    await determineActiveMode();
    if (runtime.activeMode !== 'none') {
      processSubtree(document.body);
      startObserver();
    }
  }

  async function bootstrap() {
    try {
      const [settings, known, paused, vocab] = await Promise.all([
        global.SubtextStorage.getSettings(),
        global.SubtextStorage.getKnownWords(),
        global.SubtextStorage.getPausedDomains(),
        global.SubtextStorage.getVocab(),
      ]);

      runtime.settings = settings;
      runtime.knownWords = new Set(known);
      runtime.pausedDomains = new Set(paused);
      runtime.savedVocab = vocab;

      document.addEventListener('keydown', handleKeydown, true);
      document.addEventListener('mouseup', handleSelectionChange, true);
      window.addEventListener('scroll', () => {
        if (runtime.tooltip.open) closeTooltipImmediate();
      }, { passive: true });

      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
        chrome.runtime.onMessage.addListener((msg) => {
          if (!msg || msg.type !== 'SUBTEXT_STATE_UPDATED') return;
          if (msg.settings) runtime.settings = msg.settings;
          if (Array.isArray(msg.pausedDomains)) runtime.pausedDomains = new Set(msg.pausedDomains);
          if (Array.isArray(msg.knownWords)) runtime.knownWords = new Set(msg.knownWords);
          refreshAll();
        });
      }

      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
        chrome.storage.onChanged.addListener((changes, areaName) => {
          if (areaName !== 'local') return;
          let shouldRefresh = false;
          if (changes.settings && changes.settings.newValue) {
            runtime.settings = changes.settings.newValue;
            shouldRefresh = true;
          }
          if (changes.pausedDomains && Array.isArray(changes.pausedDomains.newValue)) {
            runtime.pausedDomains = new Set(changes.pausedDomains.newValue);
            shouldRefresh = true;
          }
          if (changes.knownWords && Array.isArray(changes.knownWords.newValue)) {
            runtime.knownWords = new Set(changes.knownWords.newValue);
            shouldRefresh = true;
          }
          if (changes.vocab && Array.isArray(changes.vocab.newValue)) {
            runtime.savedVocab = changes.vocab.newValue;
          }
          if (shouldRefresh) {
            refreshAll();
          }
        });
      }

      await refreshAll();
    } catch (err) {
      console.error('[Subtext] Content script initialization failed:', err);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  } else {
    bootstrap();
  }
})(typeof globalThis !== 'undefined' ? globalThis : self);
