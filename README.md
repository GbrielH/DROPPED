# Dropped — site

Site da **Dropped** (camisas personalizadas): abertura animada da logo, vitrine com o "drop do dia", categorias, novidades, catálogo com busca e sacola de pedidos enviada pelo WhatsApp.

Site estático (HTML, CSS e JavaScript puro), nas cores preto, amarelo e branco. Publicado pelo GitHub Pages a partir da branch `main` (pasta raiz).

## Editar o básico

Tudo que muda com frequência fica em **`config.js`**:

- `whatsapp`: número com DDI + DDD, só dígitos (ex.: `'5511999999999'`). Enquanto estiver vazio, os botões do WhatsApp abrem para a pessoa escolher o contato.
- `instagram`: usuário do Instagram, sem o @. Vazio = o link não aparece.
- `catalogPageSize`: quantas artes o catálogo mostra por vez.
- `contagemAcessos`: código do painel do [GoatCounter](https://www.goatcounter.com) (ex.: `'dropped'` para `dropped.goatcounter.com`). Liga a contagem de visitas por dia, semana e mês, e também conta os cliques no WhatsApp e as buscas feitas no site. Vazio = contagem desligada. Não usa cookies.

## Arquivos

- `index.html` — página inicial.
- `catalogo.html` — catálogo completo (busca, categorias, visualizador e sacola). Links diretos: `catalogo.html?categoria=Feras`, `?busca=dragao`, `?modelo=M36128`.
- `styles.css` — visual do site.
- `app.js` — funcionamento das duas páginas (abertura, sacola, catálogo).
- `catalog-data.js` — lista das artes (gerada, não editar à mão). Imagens em `assets/modelos/<id>/`.
- `fitness.html` + `fitness-data.js` — linha Dropped Fitness (fotos em `assets/fitness/`).
- `tecidos-data.js` — tecidos da página inicial (fotos em `assets/tecidos/`).

## Catálogo

As artes vêm de duas fontes:

- **Janete Artes** — `tools/dados/janete.json` (ids só com números).
- **Marccos Designer** — `tools/dados/marccos.json` (ids começando com `M`). Só camisetas, só a imagem da camisa (sem o mockup), com o selo "Marccos Designer" do canto removido.

Artes com logomarca registrada (Nike, Adidas, clubes, seleções, personagens licenciados etc.) ficam de fora:

- `tools/marcas.mjs` — filtro pelo nome da arte;
- `tools/bloqueados.json` — artes tiradas depois de olhar a imagem (id → motivo). Para tirar uma arte do site, coloque o id aqui e rode `node tools/montar-catalogo.mjs`.

Comandos (na raiz do projeto):

```bash
node tools/montar-catalogo.mjs
```

Junta as duas fontes, aplica os filtros e gera o `catalog-data.js`. Use `--listar` para ver o que ficou de fora.

```bash
python3 tools/marccos.py
```

Baixa as camisetas novas da Marccos Designer e limpa as imagens. Precisa de `pip install opencv-python-headless pillow numpy`. Artes com o selo "@marccosdesigner" no meio da estampa vão direto para `bloqueados.json`.

```bash
npm install && npm run sync
```

Baixa o catálogo da Janete Artes para `tools/dados/janete.json` (o site de origem pode bloquear acesso automático). Depois rode o `montar-catalogo.mjs`.

## Rodar no computador

```bash
npm start
```

Abre em `http://localhost:4173`.

## Créditos

Artes: [Janete Artes](https://www.janeteartes.com/) e [Marccos Designer](https://marccosdesigner.com/), usadas com autorização dos autores.
