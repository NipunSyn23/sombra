#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const EXT_DIR = path.join(ROOT, 'sombra');

let errors = [];

function walk(dir, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, results);
    } else {
      results.push(full);
    }
  }
  return results;
}

const files = walk(EXT_DIR);
const jsFiles = files.filter((f) => f.endsWith('.js'));

// 1. Syntax check all JS files
for (const file of jsFiles) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    errors.push(`Syntax error in ${path.relative(ROOT, file)}: ${err.stderr?.toString() || err.message}`);
  }
}

// 2. Check for leftover TODO/FIXME/stub markers in extension files
const forbiddenPatterns = [/\bTODO\b/, /\bFIXME\b/, /\bPLACEHOLDER\b/i];
for (const file of files) {
  if (!/\.(js|html|css|json)$/.test(file)) continue;
  const content = fs.readFileSync(file, 'utf8');
  for (const pattern of forbiddenPatterns) {
    if (pattern.test(content)) {
      errors.push(`Forbidden marker ${pattern} found in ${path.relative(ROOT, file)}`);
    }
  }
}

// 3. Validate manifest.json if present
const manifestPath = path.join(EXT_DIR, 'manifest.json');
if (fs.existsSync(manifestPath)) {
  try {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    if (manifest.manifest_version !== 3) {
      errors.push(`Expected manifest_version 3, got ${manifest.manifest_version}`);
    }

    const referencedPaths = [];
    if (manifest.background?.service_worker) referencedPaths.push(manifest.background.service_worker);
    if (manifest.action?.default_popup) referencedPaths.push(manifest.action.default_popup);
    if (manifest.action?.default_icon) {
      const icons = manifest.action.default_icon;
      if (typeof icons === 'string') referencedPaths.push(icons);
      else referencedPaths.push(...Object.values(icons));
    }
    if (manifest.icons) referencedPaths.push(...Object.values(manifest.icons));
    if (manifest.side_panel?.default_path) referencedPaths.push(manifest.side_panel.default_path);
    for (const cs of manifest.content_scripts || []) {
      for (const p of cs.js || []) referencedPaths.push(p);
      for (const p of cs.css || []) referencedPaths.push(p);
    }
    for (const war of manifest.web_accessible_resources || []) {
      for (const p of war.resources || []) {
        if (!p.includes('*')) referencedPaths.push(p);
      }
    }

    for (const rel of referencedPaths) {
      const target = path.join(EXT_DIR, rel);
      if (!fs.existsSync(target)) {
        errors.push(`manifest.json references missing file: sombra/${rel}`);
      }
    }
  } catch (err) {
    errors.push(`Failed to parse manifest.json: ${err.message}`);
  }
}

if (errors.length > 0) {
  console.error('Validation failed:');
  for (const e of errors) console.error('  -', e);
  process.exit(1);
}

console.log(`Validation passed (${files.length} extension files, ${jsFiles.length} JS files checked).`);
