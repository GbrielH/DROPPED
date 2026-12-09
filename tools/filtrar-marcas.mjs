// Gera catalog-data.js da Dropped a partir de uma lista de modelos já baixados (ex.: o catálogo da Obsidian),
// aplicando o mesmo filtro de marcas registradas do sync-catalog.mjs e a lista revisada à mão (tools/bloqueados.json).
// Uso: node tools/filtrar-marcas.mjs caminho/para/catalog-data-origem.js
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TRADEMARK, norm, recategorize } from './marcas.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = process.argv[2];
if (!src) { console.error('Informe o arquivo de origem.'); process.exit(1); }
const raw = await readFile(src, 'utf8');
const list = JSON.parse(raw.slice(raw.indexOf('['), raw.lastIndexOf(']') + 1));
const blockFile = join(ROOT, 'tools', 'bloqueados.json');
const blocked = existsSync(blockFile) ? JSON.parse(await readFile(blockFile, 'utf8')) : {};

const byName = [], byReview = [];
const out = [];
for (const item of list) {
  if (TRADEMARK.test(norm(item.name))) { byName.push(item); continue; }
  if (blocked[item.id]) { byReview.push(item); continue; }
  out.push(recategorize(item));
}
await writeFile(join(ROOT, 'catalog-data.js'), `// Gerado por tools/filtrar-marcas.mjs em ${new Date().toISOString()}\nwindow.DROPPED_CATALOG = ${JSON.stringify(out)};\n`, 'utf8');
console.log(`Origem: ${list.length} · fora pelo nome: ${byName.length} · fora pela revisão: ${byReview.length} · no catálogo: ${out.length}`);
if (process.argv.includes('--listar')) byName.forEach((i) => console.log(`  - ${i.id} ${i.name}`));
