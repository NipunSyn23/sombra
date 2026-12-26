'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const EXT_DIR = path.resolve(__dirname, '../subtext');

describe('Subtext Manifest & File Structure', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(EXT_DIR, 'manifest.json'), 'utf8'));

  it('uses Manifest V3 with all required permissions and surfaces', () => {
    assert.equal(manifest.manifest_version, 3);
    for (const perm of ['storage', 'sidePanel', 'activeTab', 'scripting']) {
      assert.ok(manifest.permissions.includes(perm), `Missing permission: ${perm}`);
    }
    assert.ok(manifest.host_permissions.includes('<all_urls>'));
    assert.equal(manifest.background.service_worker, 'background.js');
    assert.equal(manifest.action.default_popup, 'popup/popup.html');
    assert.equal(manifest.side_panel.default_path, 'sidepanel/index.html');
  });

  it('has every required file on disk', () => {
    const required = [
      'manifest.json',
      'background.js',
      'lib/storage.js',
      'lib/dictionary.js',
      'lib/ai.js',
      'content/content.js',
      'content/tooltip.css',
      'popup/popup.html',
      'popup/popup.css',
      'popup/popup.js',
      'sidepanel/index.html',
      'sidepanel/sidepanel.css',
      'sidepanel/sidepanel.js',
      'welcome/welcome.html',
      'welcome/welcome.css',
      'welcome/welcome.js',
      'icons/icon16.png',
      'icons/icon48.png',
      'icons/icon128.png',
    ];
    for (const rel of required) {
      assert.ok(fs.existsSync(path.join(EXT_DIR, rel)), `Missing required file: subtext/${rel}`);
    }
  });

  it('includes "dar en el clavo" in welcome sandbox and export controls in side panel', () => {
    const welcomeHtml = fs.readFileSync(path.join(EXT_DIR, 'welcome/welcome.html'), 'utf8');
    assert.ok(welcomeHtml.includes('dar en el clavo'));

    const sidepanelHtml = fs.readFileSync(path.join(EXT_DIR, 'sidepanel/index.html'), 'utf8');
    assert.ok(sidepanelHtml.includes('Export CSV'));
    assert.ok(sidepanelHtml.includes('Export Anki (.tsv)'));
  });
});
