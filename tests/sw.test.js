// Garante que o service worker não esquece arquivos (senão o app quebra offline).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeVersion, readVersion } from '../scripts/sw-version.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const sw = readFileSync(join(root, 'sw.js'), 'utf8');
const listed = [...sw.matchAll(/'\.\/([^']*)'/g)].map((m) => m[1]).filter(Boolean);

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [relative(root, full).replace(/\\/g, '/')];
  });

test('todo arquivo listado no service worker existe', () => {
  for (const path of listed) assert.ok(existsSync(join(root, path)), `não existe: ${path}`);
});

test('todo módulo JS de src/ está no cache offline', () => {
  const modules = walk(join(root, 'src')).filter((p) => p.endsWith('.js'));
  for (const path of modules) assert.ok(listed.includes(path), `faltou no sw.js: ${path}`);
});

test('fontes e ícones referenciados estão no cache offline', () => {
  const assets = walk(join(root, 'assets')).filter((p) => /\.(woff2|png|css)$/.test(p) || p.endsWith('icon.svg'));
  for (const path of assets) assert.ok(listed.includes(path), `faltou no sw.js: ${path}`);
});

test('ícones do manifest existem', () => {
  const manifest = JSON.parse(readFileSync(join(root, 'manifest.webmanifest'), 'utf8'));
  for (const icon of manifest.icons) assert.ok(existsSync(join(root, icon.src)), icon.src);
});

test('VERSION do sw.js corresponde ao conteúdo dos arquivos (rode npm run sw:version)', () => {
  assert.equal(readVersion(sw), computeVersion(sw, root));
});

test('o service worker novo espera a pessoa pedir para atualizar (BL-14)', () => {
  const install = sw.slice(sw.indexOf("addEventListener('install'"), sw.indexOf("addEventListener('message'"));
  assert.doesNotMatch(install, /skipWaiting/);
  assert.ok(sw.includes("if (event.data === 'skip-waiting') self.skipWaiting();"));
});
