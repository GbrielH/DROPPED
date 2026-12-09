// Junta as artes da Janete Artes (tools/dados/janete.json) e da Marccos Designer (tools/dados/marccos.json)
// num catálogo só (catalog-data.js), aplicando o filtro de marcas registradas e a lista revisada à mão
// (tools/bloqueados.json). Também apaga as pastas de imagem que ficaram sem modelo.
// Uso: node tools/montar-catalogo.mjs [--listar]
import { readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TRADEMARK, norm, recategorize } from './marcas.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = async (f) => (existsSync(f) ? JSON.parse(await readFile(f, 'utf8')) : []);
const blocked = await read(join(ROOT, 'tools', 'bloqueados.json'));
const fontes = {
  janete: await read(join(ROOT, 'tools', 'dados', 'janete.json')),
  marccos: await read(join(ROOT, 'tools', 'dados', 'marccos.json')),
};

const fora = { nome: [], revisao: [], semImagem: [] };
const limpo = {};
for (const [fonte, lista] of Object.entries(fontes)) {
  limpo[fonte] = [];
  for (const item of lista) {
    if (TRADEMARK.test(norm(item.name))) { fora.nome.push(item); continue; }
    if (blocked[item.id]) { fora.revisao.push(item); continue; }
    if (!existsSync(join(ROOT, item.image))) { fora.semImagem.push(item); continue; }
    const gallery = (item.gallery || []).filter((g) => existsSync(join(ROOT, g)));
    const { id, name, image, categories } = recategorize(item);
    limpo[fonte].push({ id, name, image, gallery, categories, fonte });
  }
}
// Marccos: mais novas primeiro (id maior = publicada depois)
limpo.marccos.sort((a, b) => Number(b.id.slice(1)) - Number(a.id.slice(1)));

// intercala as duas fontes na proporção de cada uma, para o catálogo não ficar "em blocos"
const a = limpo.janete, b = limpo.marccos, out = [];
let i = 0, j = 0;
while (i < a.length || j < b.length) {
  if (j >= b.length || (i < a.length && i / a.length <= j / b.length)) out.push(a[i++]);
  else out.push(b[j++]);
}

await writeFile(join(ROOT, 'catalog-data.js'),
  `// Gerado por tools/montar-catalogo.mjs em ${new Date().toISOString()}\n// Artes: Janete Artes (janeteartes.com) e Marccos Designer (marccosdesigner.com), usadas com autorização.\nwindow.DROPPED_CATALOG = ${JSON.stringify(out)};\n`, 'utf8');

// imagens que não estão mais no catálogo
const usadas = new Set(out.map((m) => m.image.split('/')[2]));
const dir = join(ROOT, 'assets', 'modelos');
let apagadas = 0;
for (const pasta of await readdir(dir)) {
  if (!usadas.has(pasta)) { await rm(join(dir, pasta), { recursive: true, force: true }); apagadas++; }
}

console.log(`Janete: ${a.length} · Marccos: ${b.length} · total no catálogo: ${out.length}`);
console.log(`Fora pelo nome: ${fora.nome.length} · pela revisão: ${fora.revisao.length} · sem imagem: ${fora.semImagem.length} · pastas apagadas: ${apagadas}`);
if (process.argv.includes('--listar')) {
  for (const [motivo, lista] of Object.entries(fora)) lista.forEach((m) => console.log(`  [${motivo}] ${m.id} ${m.name}${blocked[m.id] ? ` — ${blocked[m.id]}` : ''}`));
}
