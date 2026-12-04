// Versão do cache do service worker calculada pelo conteúdo dos arquivos (BL-14).
// Uso: `npm run sw:version` depois de mudar qualquer arquivo servido.
// O tests/sw.test.js falha se a VERSION do sw.js não corresponder aos arquivos,
// então nunca se publica uma versão nova com o cache antigo.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SW_PATH = join(ROOT, 'sw.js');
const TEXT = /\.(html|js|css|webmanifest|svg|json)$/;
const VERSION_RE = /const VERSION = '([^']+)';/;

/** Caminhos relativos ('./x') citados no sw.js, sem repetição. */
export function listedAssets(swSource) {
  return [...new Set([...swSource.matchAll(/'\.\/([^']*)'/g)].map((m) => m[1]).filter(Boolean))];
}

/** Hash do conteúdo de todos os arquivos do cache. CRLF vira LF nos arquivos de texto. */
export function computeVersion(swSource, root = ROOT) {
  const hash = createHash('sha256');
  for (const path of listedAssets(swSource).sort()) {
    let data = readFileSync(join(root, path));
    if (TEXT.test(path)) data = Buffer.from(data.toString('utf8').replace(/\r\n/g, '\n'));
    hash.update(path).update('\0').update(data).update('\0');
  }
  return `pe-${hash.digest('hex').slice(0, 10)}`;
}

export function readVersion(swSource) {
  return swSource.match(VERSION_RE)?.[1];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const source = readFileSync(SW_PATH, 'utf8');
  const version = computeVersion(source);
  if (readVersion(source) === version) {
    console.log(`sw.js já está em ${version}`);
  } else {
    writeFileSync(SW_PATH, source.replace(VERSION_RE, `const VERSION = '${version}';`));
    console.log(`sw.js atualizado para ${version}`);
  }
}
