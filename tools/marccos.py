"""Baixa as artes de camisa do Marccos Designer (marccosdesigner.com) para o catálogo da Dropped.

- Só camisas (interclasse, terceirão, nono ano, religiosas, estampas...). Fica de fora futebol de
  clube/seleção, fontes, padrões, moldes, canecas etc.
- Nada de marca registrada: filtro pelo nome (tools/marcas.mjs) + lista revisada (tools/bloqueados.json).
- Usa só a foto principal (a camisa). A imagem que aparece ao passar o mouse no site dele não é usada.
- Tira o selo "Marccos Designer" do canto e a faixa de ícones de baixo (tools/limpar_marccos.py).
- Arte com a etiqueta "@marccosdesigner" no meio fica de fora (vai para tools/bloqueados.json).

Uso: python3 tools/marccos.py            (baixa o que faltar e grava tools/dados/marccos.json)
     python3 tools/marccos.py --so-lista (só atualiza a lista, sem baixar imagens)
Depois: node tools/montar-catalogo.mjs
Precisa de: pip install opencv-python-headless pillow numpy
"""
import json, os, re, subprocess, sys, html, time, urllib.request, concurrent.futures as cf
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
from limpar_marccos import clean, tem_selo, SELO_LIMITE  # noqa: E402

API = 'https://marccosdesigner.com/wp-json/wc/store/v1/products?per_page=100&page={}'
UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36'
FORA = ('futebol/europeu', 'futebol/selecao', 'futebol/mundo', 'futebol/brasileirao', 'futebol/fontes', 'futebol/padroes',
        'futebol/texturas', 'futebol/mockups', 'futebol/moldes', 'futebol/shorts', 'futebol/canecas', 'futebol/elementos',
        'futebol/numeros', 'estudantil/numeros', 'almofadas', 'canecas')
CAMISA = re.compile(r'^(arte\s+)?(vetor\s+)?(camisa|camiseta|estampa|abad[aá])', re.I)
CATS = {'estudantil/interclasse': 'Interclasse', 'estudantil/primeirao': 'Interclasse', 'estudantil/terceirao': 'Terceirão',
        'estudantil/nonoano': 'Nono ano', 'estudantil/formandos': 'Formandos', 'camisas/religiosa': 'Religiosos',
        'camisas/abadas': 'Abadá', 'camisas/quebrada': 'Estampas', 'camisas/ano-novo': 'Estampas', 'futebol': 'Futebol'}
RELIGIOSO = re.compile(r'\b(cristo|jesus|nossa senhora|f[eé]|b[ií]blia|cruz|santo|santa)\b', re.I)

def get(url, tries=4):
    for k in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except Exception as e:  # rede instável: tenta de novo
            if k == tries - 1: raise
            time.sleep(2 ** k)

def slug(link):
    return link.split('/product-category/')[-1].strip('/')

def nome_limpo(n):
    n = html.unescape(n).strip()
    n = re.sub(r'\s*[–-]\s*(MD)?\s*\d{3,5}\s*$', '', n, flags=re.I)
    n = re.sub(r'\s+(MD)?\d{3,5}$', '', n)
    n = re.sub(r'\s*[–-]\s*(Interclasse)$', r' \1', n)
    return re.sub(r'\s{2,}', ' ', n).strip(' –-')

def lista():
    itens, page = [], 1
    while True:
        d = json.loads(get(API.format(page)))
        if not d: break
        itens += d
        print(f'  página {page}: {len(itens)} produtos', flush=True)
        page += 1
        time.sleep(0.6)
    out = []
    for p in itens:
        slugs = [slug(c['link']) for c in p['categories']]
        nome = html.unescape(p['name'])
        if any(s.startswith(FORA) for s in slugs) or not CAMISA.search(nome) or not p['images']:
            continue
        cats = []
        for s in slugs:
            c = CATS.get(s)
            if c and c not in cats: cats.append(c)
        if RELIGIOSO.search(nome) and 'Religiosos' not in cats: cats.append('Religiosos')
        out.append({'id': f"M{p['id']}", 'name': nome_limpo(nome), 'nomeOriginal': nome, 'url': p['permalink'],
                    'src': p['images'][0]['src'], 'categories': cats or ['Interclasse']})
    # mesma imagem em dois produtos = mesma arte
    vistos, unicos = set(), []
    for i in out:
        if i['src'] in vistos: continue
        vistos.add(i['src']); unicos.append(i)
    liberados = set(json.loads(subprocess.run(['node', str(ROOT / 'tools/filtro-nomes.mjs')], input=json.dumps(
        [{'id': i['id'], 'name': i['nomeOriginal']} for i in unicos]), capture_output=True, text=True, check=True).stdout))
    final = [i for i in unicos if i['id'] in liberados]
    print(f'Marccos: {len(itens)} produtos · {len(out)} camisas · {len(final)} sem marca registrada no nome')
    return final

def baixar(i):
    pasta = ROOT / 'assets/modelos' / i['id']
    capa = pasta / 'capa.webp'
    if capa.exists(): return i, 'ok'
    pasta.mkdir(parents=True, exist_ok=True)
    tmp = pasta / ('_orig' + os.path.splitext(i['src'])[1])
    try:
        tmp.write_bytes(get(i['src']))
        score, _ = clean(str(tmp), str(capa))
        selo = tem_selo(str(capa))
        if selo >= SELO_LIMITE:  # etiqueta "@marccosdesigner" no meio da arte: fica de fora
            capa.unlink(missing_ok=True); pasta.rmdir()
            return i, f'selo @marccosdesigner na arte ({selo:.2f}) — fora'
        aviso = f' · conferir: talvez tenha o selo @marccosdesigner ({selo:.2f})' if selo >= 0.72 else ''
        return i, ('novo' if score > 0.8 else f'sem o selo do canto ({score:.2f})') + aviso
    except Exception as e:
        return i, f'erro: {e}'
    finally:
        tmp.unlink(missing_ok=True)

def main():
    itens = lista()
    if '--so-lista' not in sys.argv:
        bloq_path = ROOT / 'tools/bloqueados.json'
        bloq = json.loads(bloq_path.read_text(encoding='utf-8'))
        with cf.ThreadPoolExecutor(4) as ex:
            for n, (i, st) in enumerate(ex.map(baixar, itens), 1):
                if st != 'ok': print(f'  [{n}/{len(itens)}] {i["id"]} {st}', flush=True)
                if st.endswith('— fora'): bloq[i['id']] = 'selo "@marccosdesigner" estampado na arte (achado pelo script)'
        bloq_path.write_text(json.dumps(bloq, ensure_ascii=False, indent=1), encoding='utf-8')
    dados = [{k: i[k] for k in ('id', 'name', 'url', 'categories')} | {'image': f'assets/modelos/{i["id"]}/capa.webp', 'gallery': [], 'fonte': 'marccos'}
             for i in itens if (ROOT / 'assets/modelos' / i['id'] / 'capa.webp').exists()]
    (ROOT / 'tools/dados/marccos.json').write_text(json.dumps(dados, ensure_ascii=False, indent=0), encoding='utf-8')
    print(f'tools/dados/marccos.json: {len(dados)} artes')

if __name__ == '__main__':
    main()
