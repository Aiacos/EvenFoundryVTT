#!/usr/bin/env node
/**
 * Stamps the Foundry module in the current directory for publication (release and preview
 * workflows): sets `version` and `download` (and `manifest`, for a channel other than the
 * latest release) in module.json, and version-stamps the esmodule and stylesheet file names.
 *
 * Why the file names: Foundry / The Forge load `dist/module.js` and `styles/pair-g2.css` by
 * stable URLs, so an HTTP cache kept serving the old bundle after an upgrade (REL-05). The
 * committed module.json keeps the plain names for local development. Only the entry files
 * are stamped: the chunks `module.js` imports are content-hashed by tsup.
 *
 * Usage (in packages/foundry-module, after the build):
 *   VERSION=1.2.3 DOWNLOAD=https://…/evenfoundryvtt.zip [MANIFEST=https://…/module.json] \
 *     node ../../scripts/stamp-module.mjs
 */
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';

const { VERSION: version, DOWNLOAD: download, MANIFEST: manifest } = process.env;
if (!version || !download) {
  console.error('::error::stamp-module.mjs needs VERSION and DOWNLOAD');
  process.exit(2);
}

/** Renames `file` to `<name>-<version>.<ext>` (with its source map) and returns the new name. */
function stamp(file) {
  const dot = file.lastIndexOf('.');
  const stamped = `${file.slice(0, dot)}-${version}${file.slice(dot)}`;
  if (!existsSync(file)) {
    console.error(`::error::missing ${file}`);
    process.exit(1);
  }
  renameSync(file, stamped);
  if (existsSync(`${file}.map`)) renameSync(`${file}.map`, `${stamped}.map`);
  return stamped;
}

const path = 'module.json';
const module = JSON.parse(readFileSync(path, 'utf8'));
module.version = version;
module.download = download;
if (manifest) module.manifest = manifest;
module.esmodules = (module.esmodules ?? []).map(stamp);
module.styles = (module.styles ?? []).map(stamp);
writeFileSync(path, `${JSON.stringify(module, null, 2)}\n`);
console.log(
  `Patched module.json → version=${module.version}, esmodules=${JSON.stringify(module.esmodules)}, ` +
    `styles=${JSON.stringify(module.styles)}, download=${module.download}, manifest=${module.manifest}`,
);
