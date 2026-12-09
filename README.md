# Dropped — site

Site da **Dropped** (roupas e uniformes personalizados): página inicial com abertura animada da logo, catálogo de modelos, tabela de preços, simulador de orçamento e envio de pedidos pelo WhatsApp.

Site estático (HTML, CSS e JavaScript puro). Publicado pelo GitHub Pages a partir da branch `main`.

## Editar o básico

Tudo que muda com frequência fica em **`config.js`**:

- `whatsapp`: número com DDI + DDD, só dígitos (ex.: `'5511999999999'`). Enquanto estiver vazio, o botão do WhatsApp abre para a pessoa escolher o contato.
- `whatsappDisplay`: o número como aparece na tela (ex.: `'(11) 99999-9999'`).
- `DROPPED_PRICES`: peças, tecidos, patches, valor da arte exclusiva e prazo. O site inteiro (tabela, "a partir de", simulador) se atualiza sozinho.

## Catálogo

- `catalog-data.js` — lista dos modelos (`window.DROPPED_CATALOG`), com as imagens em `assets/modelos/<id>/`.
- Modelos com logomarca registrada (Nike, Adidas, clubes, seleções, personagens licenciados etc.) ficam de fora:
  - `tools/marcas.mjs` — filtro pelo nome do modelo;
  - `tools/bloqueados.json` — modelos tirados depois de olhar a arte (id → motivo).
- `node tools/filtrar-marcas.mjs <catalogo-de-origem.js>` — refaz o `catalog-data.js` aplicando os dois filtros.
- `npm run sync` — baixa o catálogo da Janete Artes e aplica os mesmos filtros (o site de origem pode bloquear acesso automático).

## Rodar no computador

```bash
npm install
npm start
```

Abre em `http://localhost:4173`.

## Créditos

Artes de referência: Janete Artes.
