(function () {
  'use strict';

  const vocabListEl = document.getElementById('vocab-list');
  const vocabCountEl = document.getElementById('vocab-count');
  const searchInput = document.getElementById('search-input');
  const exportCsvBtn = document.getElementById('export-csv-btn');
  const exportAnkiBtn = document.getElementById('export-anki-btn');
  const emptyStateEl = document.getElementById('empty-state');
  const emptyTitleEl = document.getElementById('empty-title');
  const emptyBodyEl = document.getElementById('empty-body');
  const openSandboxBtn = document.getElementById('open-sandbox-btn');

  let allVocab = [];

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function boldWordInSentence(sentence, word) {
    const safeSentence = escapeHtml(sentence || '');
    const cleanWord = String(word || '').trim();
    if (!cleanWord) return safeSentence;
    const escapedWord = escapeHtml(cleanWord).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return safeSentence.replace(new RegExp(`(${escapedWord})`, 'i'), '<strong>$1</strong>');
  }

  function formatDisplayUrl(url) {
    try {
      const parsed = new URL(url);
      const path = parsed.pathname === '/' ? '' : parsed.pathname;
      return `${parsed.hostname}${path}`;
    } catch (_) {
      return url;
    }
  }

  function triggerDownload(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }

  function getFilteredVocab() {
    const q = searchInput.value.trim().toLowerCase();
    if (!q) return allVocab;
    return allVocab.filter((item) => {
      const haystack = [
        item.word,
        item.translation,
        item.contextSentence,
        item.region,
        item.literalMeaning,
        item.idiomaticMeaning,
        item.regionalNote,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }

  function render() {
    const items = getFilteredVocab();
    vocabCountEl.textContent = String(allVocab.length);

    const hasAny = allVocab.length > 0;
    exportCsvBtn.disabled = !hasAny;
    exportAnkiBtn.disabled = !hasAny;

    if (items.length === 0) {
      vocabListEl.innerHTML = '';
      emptyStateEl.classList.remove('is-hidden');
      if (hasAny) {
        emptyTitleEl.textContent = 'No matching words';
        emptyBodyEl.textContent = 'Try a different search term or clear the filter.';
        openSandboxBtn.style.display = 'none';
      } else {
        emptyTitleEl.textContent = 'No saved words yet';
        emptyBodyEl.innerHTML =
          'Hover over any underlined Spanish word or phrase and press <kbd>S</kbd> to save it here with its full sentence context.';
        openSandboxBtn.style.display = '';
      }
      return;
    }

    emptyStateEl.classList.add('is-hidden');
    vocabListEl.innerHTML = items
      .map((item) => {
        const regionLabel = SubtextDictionary.getRegionLabel(item.region || 'neutral');
        const notesParts = [];
        if (item.literalMeaning) {
          notesParts.push(`Literally: <em>&ldquo;${escapeHtml(item.literalMeaning)}&rdquo;</em>`);
        }
        if (item.idiomaticMeaning) {
          notesParts.push(escapeHtml(item.idiomaticMeaning));
        }

        const safeUrl =
          item.url && /^https?:\/\//i.test(item.url) ? item.url : '';

        return [
          `<article class="vocab-card" data-id="${escapeHtml(item.id)}">`,
          '  <div class="card-top">',
          '    <div class="word-group">',
          '      <div class="word-line">',
          `        <span class="card-word">${escapeHtml(item.word)}</span>`,
          item.partOfSpeech
            ? `<span class="card-pos">${escapeHtml(item.partOfSpeech)}</span>`
            : '',
          '      </div>',
          `      <div class="card-translation">${escapeHtml(item.translation || '—')}</div>`,
          '    </div>',
          '    <div class="card-actions">',
          `      <span class="region-tag">${escapeHtml(regionLabel)}</span>`,
          `      <button type="button" class="delete-btn" data-delete-id="${escapeHtml(item.id)}" title="Delete word" aria-label="Delete ${escapeHtml(item.word)}">×</button>`,
          '    </div>',
          '  </div>',
          notesParts.length > 0
            ? `  <div class="card-notes">${notesParts.join(' · ')}</div>`
            : '',
          item.contextSentence
            ? `  <div class="card-context">${boldWordInSentence(item.contextSentence, item.word)}</div>`
            : '',
          safeUrl
            ? `  <a class="card-source" href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(formatDisplayUrl(safeUrl))}</a>`
            : '',
          '</article>',
        ].join('\n');
      })
      .join('\n');
  }

  async function loadVocab() {
    allVocab = await SubtextStorage.getVocab();
    render();
  }

  vocabListEl.addEventListener('click', async (event) => {
    const btn = event.target.closest('[data-delete-id]');
    if (!btn) return;
    const id = btn.getAttribute('data-delete-id');
    allVocab = await SubtextStorage.deleteVocabItem(id);
    render();
  });

  searchInput.addEventListener('input', render);

  exportCsvBtn.addEventListener('click', () => {
    const items = getFilteredVocab();
    if (items.length === 0) return;
    const csv = SubtextStorage.exportCsv(items);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerDownload(`subtext-vocab-${stamp}.csv`, csv, 'text/csv;charset=utf-8');
  });

  exportAnkiBtn.addEventListener('click', () => {
    const items = getFilteredVocab();
    if (items.length === 0) return;
    const tsv = SubtextStorage.exportAnkiTsv(items);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerDownload(`subtext-anki-${stamp}.tsv`, tsv, 'text/tab-separated-values;charset=utf-8');
  });

  openSandboxBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'SUBTEXT_OPEN_WELCOME' });
  });

  if (chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'local' && changes.vocab) {
        loadVocab();
      }
    });
  }

  loadVocab();
})();
