// Lê do stdin uma lista JSON [{id, name}] e devolve no stdout a lista dos ids liberados
// (sem marca registrada no nome e fora de tools/bloqueados.json).
import { readFileSync } from 'node:fs';
import { TRADEMARK, norm } from './marcas.mjs';

const blocked = new Set(Object.keys(JSON.parse(readFileSync(new URL('./bloqueados.json', import.meta.url), 'utf8'))));
const list = JSON.parse(readFileSync(0, 'utf8'));
const ok = list.filter((i) => !TRADEMARK.test(norm(i.name)) && !blocked.has(String(i.id))).map((i) => String(i.id));
process.stdout.write(JSON.stringify(ok));
