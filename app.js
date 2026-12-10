/* Dropped — comportamento do site (página inicial + catálogo) */
(() => {
  'use strict';

  const config = window.DROPPED_CONFIG || {};
  const catalog = Array.isArray(window.DROPPED_CATALOG) ? window.DROPPED_CATALOG : [];
  const fitness = (Array.isArray(window.DROPPED_FITNESS) ? window.DROPPED_FITNESS : []).map((m) => ({ ...m, fonte: 'fitness' }));
  const byId = new Map([...catalog, ...fitness].map((m) => [String(m.id), m]));
  const phone = String(config.whatsapp || '').replace(/\D/g, '');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  // ordem das categorias no site (as que não estiverem aqui entram no fim, pela quantidade)
  const CATEGORY_ORDER = ['Interclasse', 'Terceirão', 'Feras', 'Futebol', 'Caveiras & Dark', 'Chamas & Tribal', 'Nono ano',
    'Formandos', 'Religiosos', 'Atlética', 'E-sports', 'Agro', 'Profissões', 'Vôlei', 'Futsal', 'Basquete', 'Outros esportes',
    'Abadá', 'Pesca', 'Estampas'];

  /* ------------------------------------------------------------------ utilidades */
  const $ = (sel, scope = document) => scope.querySelector(sel);
  const $$ = (sel, scope = document) => [...scope.querySelectorAll(sel)];
  const fmt = (n) => Number(n).toLocaleString('pt-BR');
  const norm = (s = '') => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const el = (tag, props = {}, ...children) => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') node.className = v;
      else if (k === 'dataset') Object.assign(node.dataset, v);
      else if (k === 'style') node.style.cssText = v;
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : v);
    }
    children.flat().forEach((c) => { if (c !== null && c !== undefined && c !== false) node.append(c); });
    return node;
  };
  const icon = (id, cls = 'ico') => {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', cls);
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(ns, 'use');
    use.setAttribute('href', `#${id}`);
    svg.append(use);
    return svg;
  };
  const store = {
    get(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* modo privado */ } },
  };

  function displayName(name = '') {
    return String(name)
      .replace(/^(?:(?:artes?|vetor|digital|estampa|modelo(?: de)?)\s+)+/i, '')
      .replace(/^para\s+/i, '')
      .replace(/\s{2,}/g, ' ')
      .trim()
      .replace(/^./, (c) => c.toUpperCase());
  }
  const code = (item) => `DR-${item.id}`;
  const firstCategory = (item) => (item.categories || [])[0] || 'Arte';
  const modelUrl = (item) => (item.fonte === 'fitness' ? item.image : `catalogo.html?modelo=${encodeURIComponent(item.id)}`);

  // categorias com contagem, na ordem do site
  const catCounts = new Map();
  catalog.forEach((m) => (m.categories || []).forEach((c) => catCounts.set(c, (catCounts.get(c) || 0) + 1)));
  const categories = [
    ...CATEGORY_ORDER.filter((c) => catCounts.has(c)),
    ...[...catCounts.keys()].filter((c) => !CATEGORY_ORDER.includes(c)).sort((a, b) => catCounts.get(b) - catCounts.get(a)),
  ];

  /* ------------------------------------------------------------------ WhatsApp */
  const MSG = {
    geral: 'Olá! Vim pelo site da Dropped e quero fazer um orçamento.',
    custom: 'Olá! Vim pelo site da Dropped e quero criar uma arte exclusiva pra minha turma.',
  };
  /* ------------------------------------------------------------------ contagem de acessos (GoatCounter) */
  // Liga quando config.js tiver o código do painel em "contagemAcessos". Sem cookies e sem dados pessoais.
  const statsCode = String(config.contagemAcessos || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
  if (statsCode && !/^(localhost|127\.)/.test(location.hostname)) {
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://gc.zgo.at/count.js';
    s.dataset.goatcounter = `https://${statsCode}.goatcounter.com/count`;
    document.head.append(s);
  }
  function track(path, title) {
    try { if (statsCode && window.goatcounter?.count) window.goatcounter.count({ path, title, event: true }); } catch { /* sem contagem */ }
  }
  // cada clique que abre o WhatsApp vira um evento no painel
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href*="wa.me/"]');
    if (a) track('clique-whatsapp', 'Clique no WhatsApp');
  }, true);

  const waUrl = (text = MSG.geral) => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  const modelMessage = (item) => (item.fonte === 'fitness'
    ? `Olá! Vi a peça "${displayName(item.name)}" (${code(item)}) da linha Dropped Fitness e quero um orçamento.`
    : `Olá! Vi a arte "${displayName(item.name)}" (${code(item)}) no site da Dropped e quero um orçamento.`);

  $$('.js-whatsapp').forEach((a) => { a.href = waUrl(a.dataset.text || MSG[a.dataset.msg] || MSG.geral); a.target = '_blank'; a.rel = 'noopener'; });
  $$('.js-total').forEach((n) => { n.textContent = fmt(catalog.length); });
  $$('.js-cat-total').forEach((n) => { n.textContent = fmt(categories.length); });
  $$('.js-year').forEach((n) => { n.textContent = new Date().getFullYear(); });
  if (config.instagram) {
    $$('.js-instagram').forEach((a) => { a.href = config.instagram; });
    $$('.js-instagram-item').forEach((li) => { li.hidden = false; });
  }

  /* ------------------------------------------------------------------ aviso (toast) */
  const toastEl = $('#toast');
  let toastTimer;
  function toast(message, action) {
    if (!toastEl) return;
    toastEl.replaceChildren(el('span', {}, message),
      action ? el('button', { type: 'button', onclick: () => { toastEl.classList.remove('show'); action.fn(); } }, action.label) : null);
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
  }

  /* ------------------------------------------------------------------ sacola */
  const BAG_KEY = 'dropped-sacola';
  const NOTE_KEY = 'dropped-sacola-obs';
  const bagDialog = $('#bag');
  const bagList = $('#bag-list');
  const bagNote = $('#bag-note');
  let bagIds = [];
  const loadBag = () => { bagIds = (store.get(BAG_KEY, []) || []).map(String).filter((id) => byId.has(id)); };
  const inBag = (id) => bagIds.includes(String(id));
  loadBag();
  if (bagNote) bagNote.value = store.get(NOTE_KEY, '') || '';

  function bagMessage() {
    const items = bagIds.map((id) => byId.get(id));
    const lines = items.map((m, i) => `${i + 1}. ${code(m)} — ${displayName(m.name)}`);
    const note = (bagNote?.value || '').trim();
    return [
      `Olá! Vim pelo site da Dropped e quero um orçamento ${items.length > 1 ? 'destes itens' : 'deste item'}:`,
      '',
      ...lines,
      ...(note ? ['', `Detalhes: ${note}`] : []),
    ].join('\n');
  }

  function paintBagButton(btn) {
    const on = inBag(btn.dataset.bagId);
    btn.setAttribute('aria-pressed', String(on));
    btn.querySelector('use')?.setAttribute('href', on ? '#i-check' : '#i-plus');
    const label = btn.querySelector('span');
    if (label && btn.dataset.on) label.textContent = on ? btn.dataset.on : btn.dataset.off;
    btn.closest('.card')?.classList.toggle('in-bag', on);
  }

  function renderBag() {
    $$('.js-bag-count').forEach((n) => { n.textContent = bagIds.length; });
    $$('[data-bag-id]').forEach(paintBagButton);
    if (!bagList) return;
    bagList.replaceChildren(...bagIds.map((id) => {
      const m = byId.get(id);
      return el('li', { class: 'bag-item' },
        el('img', { src: m.image, alt: '', loading: 'lazy', width: 76, height: 76 }),
        el('p', {}, el('b', {}, code(m)), el('span', {}, displayName(m.name))),
        el('button', { class: 'icon-btn', type: 'button', 'aria-label': `Tirar ${displayName(m.name)} da sacola`, onclick: () => toggleBag(m) }, icon('i-trash')));
    }));
    const empty = !bagIds.length;
    bagList.hidden = empty;
    $('#bag-empty').hidden = !empty;
    $('#bag-foot').hidden = empty;
    $('#bag-send').href = waUrl(bagMessage());
  }

  function flyToBag(img) {
    const target = $('.bag-btn');
    const bump = () => { if (!target) return; target.classList.remove('bump'); void target.offsetWidth; target.classList.add('bump'); };
    if (!img || !target || reduced || !img.getBoundingClientRect().width) return bump();
    const a = img.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    const ghost = el('img', { src: img.currentSrc || img.src, alt: '', class: 'fly', style: `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px` });
    document.body.append(ghost);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    ghost.animate([
      { transform: 'translate(0, 0) scale(1) rotate(0deg)', opacity: 1 },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.35 - 60}px) scale(.5) rotate(-10deg)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(.06) rotate(14deg)`, opacity: 0.4 },
    ], { duration: 700, easing: 'cubic-bezier(.45, 0, .55, 1)' }).onfinish = () => { ghost.remove(); bump(); };
  }

  function toggleBag(item, img) {
    const id = String(item.id);
    if (inBag(id)) {
      bagIds = bagIds.filter((x) => x !== id);
      toast(`${code(item)} saiu da sacola`, { label: 'Desfazer', fn: () => toggleBag(item) });
    } else {
      bagIds = [...bagIds, id];
      flyToBag(img);
      toast(`${code(item)} foi pra sacola`, bagDialog ? { label: 'Ver sacola', fn: openBag } : null);
    }
    store.set(BAG_KEY, bagIds);
    renderBag();
  }

  function openBag() {
    if (!bagDialog) return;
    renderBag();
    if (!bagDialog.open) bagDialog.showModal();
  }
  $$('[data-open-bag]').forEach((b) => b.addEventListener('click', () => { closeMenu(); openBag(); }));
  bagDialog?.addEventListener('click', (e) => { if (e.target === bagDialog || e.target.closest('[data-close-bag]')) bagDialog.close(); });
  bagNote?.addEventListener('input', () => { store.set(NOTE_KEY, bagNote.value); $('#bag-send').href = waUrl(bagMessage()); });
  $('#bag-clear')?.addEventListener('click', () => {
    const before = bagIds;
    bagIds = [];
    store.set(BAG_KEY, bagIds);
    renderBag();
    toast('Sacola esvaziada', { label: 'Desfazer', fn: () => { bagIds = before; store.set(BAG_KEY, bagIds); renderBag(); } });
  });
  // sacola sincronizada entre abas e ao voltar pelo histórico
  addEventListener('storage', (e) => { if (e.key === BAG_KEY) { loadBag(); renderBag(); } });
  addEventListener('pageshow', (e) => { if (e.persisted) { loadBag(); renderBag(); } });
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-bag-id]');
    if (!btn) return;
    const item = byId.get(btn.dataset.bagId);
    if (item) toggleBag(item, btn.closest('.card, .tag-card, .viewer-in')?.querySelector('img'));
  });

  /* ------------------------------------------------------------------ topo */
  const msgs = $$('.topbar-msgs li');
  if (msgs.length > 1 && !reduced) {
    let i = 0;
    setInterval(() => {
      if (document.hidden) return;
      const prev = msgs[i];
      prev.classList.replace('on', 'off');
      setTimeout(() => prev.classList.remove('off'), 600);
      i = (i + 1) % msgs.length;
      msgs[i].classList.add('on');
    }, 3600);
  }

  const header = $('.site-header');
  const topbar = $('.topbar');
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      header?.classList.toggle('stuck', scrollY > (topbar?.offsetHeight || 0) + 4);
      ticking = false;
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const menu = $('#menu');
  const menuBtn = $('.menu-btn');
  function closeMenu() {
    if (!menu?.classList.contains('open')) return;
    menu.classList.remove('open');
    root.classList.remove('menu-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.querySelector('use').setAttribute('href', '#i-menu');
  }
  menuBtn?.addEventListener('click', () => {
    if (menu.classList.contains('open')) return closeMenu();
    menu.classList.add('open');
    root.classList.add('menu-open');
    menuBtn.setAttribute('aria-expanded', 'true');
    menuBtn.querySelector('use').setAttribute('href', '#i-close');
    setTimeout(() => $('.menu-close', menu)?.focus({ preventScroll: true }), 60);
  });
  menu?.addEventListener('click', (e) => { if (e.target.closest('a, .menu-close, [data-open-bag]')) closeMenu(); });
  // se a janela crescer até o tamanho de computador, o menu do celular fecha
  matchMedia('(min-width: 901px)').addEventListener?.('change', (e) => { if (e.matches) closeMenu(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

  /* ================================================================== BUSCA (peças, artes e tecidos) */
  const onHome = !!$('#produtos');
  const PIECES = [
    ['Camisetas', ['Camiseta manga curta', 'Camiseta manga longa', 'Camiseta gola baixa', 'Camiseta gola alta', 'Camiseta gola polo',
      'Camiseta gola Santos', 'Camiseta gola Nike U', 'Camiseta gola Nike V', 'Camiseta gola Street', 'Camiseta gola V',
      'Camiseta unissex', 'Camiseta infantil', 'Camiseta baby look', 'Camiseta raglan', 'Camiseta corte normal']],
    ['Regatas', ['Regata unissex', 'Regata feminina', 'Regata basquete']],
    ['Bermudas e shorts', ['Bermuda de moletom', 'Bermuda de tactel', 'Bermuda corte normal', 'Bermuda Muay Thai', 'Shortinho feminino', 'Calção de jogador', 'Short saia']],
    ['Calças e agasalhos', ['Calça', 'Blusa', 'Corta-vento']],
    ['Acessórios e divulgação', ['Faixas', 'Bandeiras', 'Wind banner']],
    ['Moda fitness feminina', ['Cropped', 'Legging', 'Short saia fitness', 'Shortinho fitness']],
    ['Bolsas e fardamento', ['Bolsa de fardamento', 'Bolsa jogador M', 'Bolsa jogador G', 'Porta-chuteira', 'Sacochila', 'Mochila']],
  ].flatMap(([group, items]) => items.map((name) => ({ name, group, hay: norm(`${name} ${group}`).split(' ') })));
  const FABRICS = (Array.isArray(window.DROPPED_TECIDOS) ? window.DROPPED_TECIDOS : [])
    .map((t) => ({ ...t, hay: norm(`${t.nome} ${t.categoria} tecido tecidos`).split(' ') }));
  let artHay = null; // montado só na primeira busca
  // "regatas" acha "regata", "drag" acha "dragao"
  const wordHit = (words, t) => words.some((w) => w.startsWith(t) || (w.length >= 4 && t.startsWith(w) && t.length - w.length <= 2));
  const hitAll = (words, tokens) => tokens.every((t) => wordHit(words, t));
  const SUGGEST = ['Regata', 'Dry', 'Bermuda', 'Dragão', 'Caveira', 'Terceirão', 'Futsal', 'Cropped', 'Bolsa', 'Jacquard'];

  let finder = null;
  function buildFinder() {
    const input = el('input', { id: 'find-q', type: 'search', placeholder: 'Busque peças, artes ou tecidos…', autocomplete: 'off', enterkeyhint: 'search', 'aria-label': 'Buscar' });
    const out = el('div', { class: 'find-out', id: 'find-out', 'aria-live': 'polite' });
    const dlg = el('dialog', { class: 'finder', id: 'finder', 'aria-label': 'Buscar no site' },
      el('div', { class: 'finder-in' },
        el('div', { class: 'finder-bar' },
          el('label', { class: 'find-field' }, icon('i-search'), input),
          el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Fechar busca', onclick: () => dlg.close() }, icon('i-close'))),
        out));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => root.classList.remove('find-open'));
    let timer;
    input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => renderFinder(input.value), 120); });
    input.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || !input.value.trim()) return;
      e.preventDefault();
      clearTimeout(timer);
      renderFinder(input.value);
      const first = $('.find-all', dlg) || $('.find-out a', dlg);
      if (first) first.click();
    });
    document.body.append(dlg);
    return dlg;
  }

  function renderFinder(raw) {
    const out = $('#find-out');
    const q = String(raw || '').trim();
    const tokens = norm(q).split(' ').filter(Boolean);
    if (!tokens.length) {
      out.replaceChildren(
        el('p', { class: 'find-label' }, 'Sugestões'),
        el('div', { class: 'find-chips' }, SUGGEST.map((s) => el('button', { type: 'button', class: 'find-chip', onclick: () => { $('#find-q').value = s; renderFinder(s); $('#find-q').focus(); } }, s))),
        el('p', { class: 'find-hint' }, `Busque entre ${fmt(catalog.length)} artes, as peças que a Dropped produz e os tecidos.`));
      return;
    }
    if (!artHay) artHay = catalog.map((m) => [m, norm(`${displayName(m.name)} ${(m.categories || []).join(' ')} dr ${m.id} dr${m.id}`).split(' ')]);
    const pieces = PIECES.filter((p) => hitAll(p.hay, tokens)).slice(0, 8);
    const fabrics = FABRICS.filter((t) => hitAll(t.hay, tokens)).slice(0, 6);
    const arts = artHay.filter(([, h]) => hitAll(h, tokens)).map(([m]) => m);
    const blocks = [];
    if (pieces.length) {
      blocks.push(el('section', { class: 'find-sec' }, el('p', { class: 'find-label' }, 'Peças'),
        el('ul', { class: 'find-list' }, pieces.map((p) => {
          const fit = p.group === 'Moda fitness feminina';
          const props = fit ? { href: 'fitness.html' }
            : { href: waUrl(`Olá! Vim pelo site da Dropped e quero um orçamento de ${p.name.toLowerCase()}.`), target: '_blank', rel: 'noopener' };
          return el('li', {}, el('a', props,
            el('span', {}, el('b', {}, p.name), el('small', {}, p.group)),
            el('em', {}, fit ? 'Ver linha fitness' : 'Pedir orçamento'), icon(fit ? 'i-arrow' : 'i-wa')));
        }))));
    }
    if (fabrics.length) {
      blocks.push(el('section', { class: 'find-sec' }, el('p', { class: 'find-label' }, 'Tecidos'),
        el('ul', { class: 'find-list' }, fabrics.map((t) => el('li', {}, el('a', { href: onHome ? '#tecidos' : 'index.html#tecidos' },
          el('span', {}, el('b', {}, t.nome), el('small', {}, t.categoria)), el('em', {}, 'Ver tecido'), icon('i-arrow')))))));
    }
    if (arts.length) {
      blocks.push(el('section', { class: 'find-sec' },
        el('p', { class: 'find-label' }, `Artes · ${fmt(arts.length)}`),
        el('ul', { class: 'find-arts' }, arts.slice(0, 8).map((m) => el('li', {}, el('a', { href: modelUrl(m) },
          el('img', { src: m.image, alt: '', loading: 'lazy', decoding: 'async', width: 300, height: 300 }),
          el('span', {}, el('b', {}, code(m)), displayName(m.name)))))),
        el('a', { class: 'btn btn-ink btn-sm find-all', href: `catalogo.html?busca=${encodeURIComponent(q)}` },
          arts.length > 8 ? `Ver as ${fmt(arts.length)} artes` : 'Abrir no catálogo', icon('i-arrow'))));
    }
    if (!blocks.length) {
      blocks.push(el('div', { class: 'find-empty' },
        el('p', {}, `Nada encontrado para “${q}”.`),
        el('a', { class: 'btn btn-yellow btn-sm', href: waUrl(`Olá! Vim pelo site da Dropped e procurei por "${q}". Vocês fazem?`), target: '_blank', rel: 'noopener' }, icon('i-wa'), ' Perguntar no WhatsApp')));
    }
    out.replaceChildren(...blocks);
  }

  function openFinder() {
    closeMenu();
    finder ||= buildFinder();
    const input = $('#find-q');
    renderFinder(input.value);
    if (!finder.open) finder.showModal();
    root.classList.add('find-open');
    input.focus();
    input.select();
  }
  $$('[data-open-find]').forEach((b) => b.addEventListener('click', openFinder));
  addEventListener('keydown', (e) => {
    const t = document.activeElement;
    const typing = /^(input|textarea|select)$/i.test(t?.tagName || '') || t?.isContentEditable;
    if ((e.key === '/' && !typing && !$('#q')) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); openFinder(); }
  });
  // conta as buscas (quando a contagem de acessos estiver ligada) e fecha a busca ao ir para os tecidos
  document.addEventListener('click', (e) => {
    const a = e.target.closest('#finder a');
    if (!a) return;
    const q = $('#find-q')?.value.trim();
    if (q) track(`busca/${norm(q).replace(/ /g, '-')}`, `Busca: ${q}`);
    if (a.getAttribute('href') === '#tecidos') finder.close();
  });

  /* ------------------------------------------------------------------ aparecer ao rolar */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -12% 0px' }) : null;
  const watch = (nodes) => nodes.forEach((n) => (io ? io.observe(n) : n.classList.add('in')));
  if (io) root.classList.add('io');
  watch($$('.reveal, .foot-word, .receipt-clip'));

  /* ------------------------------------------------------------------ intro */
  // A marca se forma com linhas: traços chegam das bordas da tela, encontram a logo,
  // percorrem o contorno de cada letra e no fim a logo se preenche.
  function drawIntro(box) {
    if (!box.animate) throw new Error('sem Web Animations');
    const stages = $$('.intro-stage', box);
    const W = innerWidth, H = innerHeight;
    const ns = 'http://www.w3.org/2000/svg';
    const ease = 'cubic-bezier(.65, 0, .35, 1)';

    // espessura do traço em px de tela, convertida para a escala de cada desenho
    stages.forEach((st) => $$('.intro-logo svg', st).forEach((svg) => {
      const vb = svg.viewBox.baseVal;
      $('.trace', svg).style.strokeWidth = (2 * vb.width / svg.getBoundingClientRect().width).toFixed(3);
    }));

    // linhas das bordas: terminam em pontos do contorno da logo
    const traces = $$('.trace path', stages[0]);
    const cx = W / 2, cy = H / 2, R = Math.hypot(W, H) * 0.62;
    const N = W < 640 ? 12 : 18;
    const lines = [];
    for (let i = 0; i < N; i++) {
      const tp = traces[Math.floor((i + 0.5) * traces.length / N)];
      const pt = tp.getPointAtLength(tp.getTotalLength() * Math.random());
      const end = new DOMPoint(pt.x, pt.y).matrixTransform(tp.getScreenCTM());
      const ang = (i / N) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      const sx = cx + Math.cos(ang) * R, sy = cy + Math.sin(ang) * R;
      const dx = end.x - sx, dy = end.y - sy, len = Math.hypot(dx, dy);
      const px = -dy / len, py = dx / len, bend = (i % 2 ? 1 : -1) * len * (0.28 + Math.random() * 0.18);
      const c1 = [sx + dx * 0.3 + px * bend, sy + dy * 0.3 + py * bend];
      const c2 = [sx + dx * 0.72 - px * bend * 0.7, sy + dy * 0.72 - py * bend * 0.7];
      const f = (n) => n.toFixed(1);
      lines.push({ d: `M${f(sx)} ${f(sy)} C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(end.x)} ${f(end.y)}`, color: i % 3 ? 'var(--yellow)' : 'var(--paper)' });
    }

    stages.forEach((st) => {
      const svg = $('.intro-lines', st);
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      lines.forEach((ln, i) => {
        const p = document.createElementNS(ns, 'path');
        p.setAttribute('d', ln.d);
        p.style.stroke = ln.color;
        svg.append(p);
        const L = p.getTotalLength(), seg = Math.min(L * 0.42, 320);
        p.style.strokeDasharray = `${seg} ${L + seg}`;
        p.animate([{ strokeDashoffset: seg }, { strokeDashoffset: -L }],
          { duration: 820, delay: 40 + i * 26, easing: 'cubic-bezier(.5, 0, .25, 1)', fill: 'both' });
      });

      // contorno de cada letra: o traço desenha e um "cometa" corre na frente
      const keys = ['dd-l', 'dd-r', 'w-1', 'w-2', 'w-3', 'w-4', 'w-5', 'w-6', 'w-7'];
      $$('.trace path', st).forEach((p) => {
        const k = keys.indexOf(p.dataset.k), j = Number(p.dataset.i);
        const start = k < 2 ? 430 + j * 55 : 640 + (k - 2) * 75 + j * 45;
        const L = p.getTotalLength();
        const dir = (k + j) % 2 ? -1 : 1;
        p.style.opacity = '1';
        p.style.strokeDasharray = `${L} ${L}`;
        p.animate([{ strokeDashoffset: dir * L }, { strokeDashoffset: 0 }], { duration: 980, delay: start, easing: ease, fill: 'both' });
        const comet = p.cloneNode();
        comet.classList.add('comet');
        const seg = L * 0.2;
        comet.style.strokeDasharray = `${seg} ${L + seg}`;
        p.after(comet);
        comet.animate([{ strokeDashoffset: seg }, { strokeDashoffset: -L }], { duration: 1080, delay: start, easing: ease, fill: 'both' });
      });

      // a logo se preenche e os traços somem
      $$('.ink', st).forEach((g) => g.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, delay: 1560, easing: 'ease-out', fill: 'both' }));
      $$('.trace', st).forEach((g) => g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, delay: 1760, fill: 'forwards' }));
    });
  }


  const ready = () => root.classList.add('ready');
  const intro = $('#intro');
  if (intro && root.classList.contains('intro-on')) {
    try { sessionStorage.setItem('dr-drop', '1'); } catch { /* sem sessionStorage */ }
    let finished = false;
    try { drawIntro(intro); } catch (err) { root.classList.remove('intro-js'); }
    const readyTimer = setTimeout(ready, 2300);
    const finish = () => {
      if (finished) return;
      finished = true;
      ready();
      intro.remove();
      root.classList.remove('intro-on');
      removeEventListener('keydown', skip);
      removeEventListener('wheel', skip);
      removeEventListener('touchmove', skip);
    };
    function skip() {
      if (finished || intro.classList.contains('leave')) return;
      clearTimeout(readyTimer);
      intro.classList.add('leave');
      ready();
    }
    const right = $('.intro-r', intro);
    right.addEventListener('animationend', (e) => { if (e.target === right) finish(); });
    intro.addEventListener('click', skip);
    addEventListener('keydown', skip);
    addEventListener('wheel', skip, { passive: true });
    addEventListener('touchmove', skip, { passive: true });
    setTimeout(finish, 6000);
  } else {
    intro?.remove();
    root.classList.remove('intro-on');
    requestAnimationFrame(() => requestAnimationFrame(ready));
  }

  /* ------------------------------------------------------------------ card de arte */
  function card(item, { isNew = false, onOpen, index = 0 } = {}) {
    const name = displayName(item.name);
    const img = el('img', { src: item.image, alt: name, loading: 'lazy', decoding: 'async', width: 600, height: 600 });
    const show = () => img.classList.add('ok');
    img.addEventListener('load', show, { once: true });
    img.addEventListener('error', show, { once: true });
    const media = el('a', { class: 'card-media', href: modelUrl(item), 'aria-label': `Ver ${name}`, target: item.fonte === 'fitness' ? '_blank' : null }, img, el('span', { class: 'card-code' }, code(item)));
    if (isNew) media.append(el('span', { class: 'card-new' }, 'Novo'));
    if (onOpen) {
      media.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        onOpen(item);
      });
    }
    const add = el('button', { class: 'card-add', type: 'button', dataset: { bagId: item.id, on: 'Na sacola', off: 'Sacola' }, 'aria-label': `Sacola: ${name}` },
      icon('i-plus'), el('span', {}, 'Sacola'));
    const node = el('article', { class: 'card', style: `--i:${index % 24}` },
      media,
      el('div', { class: 'card-body' }, el('p', { class: 'card-cat' }, firstCategory(item)), el('h3', { class: 'card-name' }, name)),
      el('div', { class: 'card-actions' }, add,
        el('a', { class: 'card-wa', href: waUrl(modelMessage(item)), target: '_blank', rel: 'noopener', 'aria-label': `Pedir ${name} pelo WhatsApp`, title: 'Pedir pelo WhatsApp' }, icon('i-wa'))));
    paintBagButton(add);
    return node;
  }

  /* ================================================================== PÁGINA INICIAL */
  const drop = $('#drop');
  if (drop && catalog.length) {
    const now = new Date();
    $$('.js-today').forEach((n) => { n.textContent = now.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); });
    const key = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
    let h = 2166136261;
    for (const ch of key) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    let current = Math.abs(h) % catalog.length;
    const media = $('.tag-media', drop);
    const addBtn = $('.js-drop-add', drop);
    addBtn.dataset.on = 'Na sacola';
    addBtn.dataset.off = 'Sacola';

    let dropToken = 0;
    const paintDrop = (idx, animate) => {
      const m = catalog[idx];
      const name = displayName(m.name);
      const img = el('img', { src: m.image, alt: name, decoding: 'async', width: 600, height: 600 });
      const token = ++dropToken;
      const swap = () => {
        if (token !== dropToken) return; // outra arte já foi pedida depois desta
        // nunca deixa mais de uma arte saindo: as anteriores somem na hora
        $$('img.out', media).forEach((o) => o.remove());
        const old = $$('img', media);
        if (animate && !reduced) {
          old.forEach((o) => {
            o.classList.remove('in');
            o.classList.add('out');
            const kill = () => o.remove();
            o.addEventListener('animationend', kill, { once: true });
            setTimeout(kill, 500);
          });
          img.classList.add('in');
        } else old.forEach((o) => o.remove());
        media.append(img);
        $('.js-drop-code', drop).textContent = code(m);
        $('.js-drop-pos', drop).textContent = `Nº ${fmt(idx + 1)}/${fmt(catalog.length)}`;
        $('.tag-name', drop).textContent = name;
        $('.js-drop-cat', drop).textContent = firstCategory(m);
        $$('.js-drop-link', drop).forEach((a) => { a.href = modelUrl(m); });
        addBtn.dataset.bagId = m.id;
        paintBagButton(addBtn);
      };
      if (img.decode) img.decode().then(swap, swap); else swap();
    };
    paintDrop(current, false);
    $('.js-drop-shuffle', drop).addEventListener('click', () => {
      let next = current;
      while (next === current && catalog.length > 1) next = Math.floor(Math.random() * catalog.length);
      current = next;
      paintDrop(current, true);
    });
    const order = $('.js-order');
    if (order) order.textContent = String(Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 864e5)).padStart(4, '0');
  }

  // categorias: polaroides + o resto em etiquetas
  const catGrid = $('#cat-grid');
  if (catGrid) {
    const TILT = [-2.2, 1.4, -1, 2.1, -1.6, 1, 2.4, -1.4, 0.8, -2.4, 1.8, -0.8];
    const used = new Set();
    const cover = (c) => {
      const pool = catalog.filter((m) => (m.categories || []).includes(c));
      return pool.find((m) => m.fonte === 'marccos' && !used.has(m.id)) || pool.find((m) => !used.has(m.id)) || pool[0];
    };
    const top = categories.slice(0, 12);
    top.forEach((c, i) => {
      const m = cover(c);
      used.add(m.id);
      const n = catCounts.get(c);
      catGrid.append(el('li', { class: 'pola reveal', style: `--r:${TILT[i % TILT.length]}deg;--d:${(i % 4) * 0.07}s` },
        el('a', { href: `catalogo.html?categoria=${encodeURIComponent(c)}` },
          el('span', { class: 'pola-tape', 'aria-hidden': 'true' }),
          el('span', { class: 'pola-img' }, el('img', { src: m.image, alt: '', loading: 'lazy', decoding: 'async', width: 600, height: 600 })),
          el('span', { class: 'pola-cap' }, el('b', {}, c), el('small', {}, `${fmt(n)} arte${n === 1 ? '' : 's'}`)))));
    });
    watch($$('.reveal', catGrid));
    const rest = categories.slice(12);
    if (rest.length) {
      $('#cat-more').append(el('span', {}, 'Mais categorias'),
        ...rest.map((c) => el('a', { class: 'chip', href: `catalogo.html?categoria=${encodeURIComponent(c)}` }, c, el('small', {}, fmt(catCounts.get(c))))));
    }
  }

  // novidades
  const rail = $('#news-rail');
  if (rail) {
    const fresh = catalog.filter((m) => m.fonte === 'marccos').slice(0, 12);
    const list = fresh.length >= 6 ? fresh : catalog.slice(0, 12);
    rail.append(...list.map((m, i) => card(m, { isNew: true, index: i })),
      el('a', { class: 'rail-end', href: 'catalogo.html' }, el('span', {}, 'Catálogo completo'), el('b', {}, `Ver as ${fmt(catalog.length)} artes`), icon('i-arrow', 'ico')));
    $$('[data-rail]').forEach((b) => b.addEventListener('click', () => {
      rail.scrollBy({ left: Number(b.dataset.rail) * rail.clientWidth * 0.8, behavior: reduced ? 'auto' : 'smooth' });
    }));
  }

  /* ================================================================== CATÁLOGO */
  const grid = $('#grid');
  if (grid) {
    const pageSize = Number(config.catalogPageSize) || 24;
    const params = new URLSearchParams(location.search);
    const state = {
      q: params.get('busca') || '',
      cat: catCounts.has(params.get('categoria')) ? params.get('categoria') : '',
      limit: pageSize,
      order: catalog,
      list: catalog,
    };
    const haystack = new Map(catalog.map((m) => [m, norm(`${m.name} ${(m.categories || []).join(' ')} dr ${m.id} dr${m.id}`)]));
    const input = $('#q');
    const searchBox = $('#search');
    const status = $('#status');
    const chips = $('#chips');
    const more = $('#more');
    const moreInfo = $('#more-info');
    const empty = $('#empty');

    const filtered = () => {
      const tokens = norm(state.q).split(' ').filter(Boolean);
      return state.order.filter((m) => (!state.cat || (m.categories || []).includes(state.cat)) && tokens.every((t) => haystack.get(m).includes(t)));
    };

    let viewerItem = null;
    function syncUrl() {
      const p = new URLSearchParams();
      if (state.q) p.set('busca', state.q);
      if (state.cat) p.set('categoria', state.cat);
      if (viewerItem) p.set('modelo', viewerItem.id);
      const qs = p.toString();
      history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
    }

    // etiquetas de categoria
    const chip = (label, value, count) => el('button', { class: 'chip', type: 'button', 'aria-pressed': String(state.cat === value), dataset: { cat: value } }, label, el('small', {}, fmt(count)));
    chips.append(chip('Todas', '', catalog.length), ...categories.map((c) => chip(c, c, catCounts.get(c))));
    chips.addEventListener('click', (e) => {
      const b = e.target.closest('.chip');
      if (!b) return;
      state.cat = b.dataset.cat;
      $$('.chip', chips).forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
      b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
      render(true);
    });
    const activeChip = $(`.chip[aria-pressed="true"]`, chips);
    if (activeChip && state.cat) requestAnimationFrame(() => { chips.scrollLeft = activeChip.offsetLeft - 24; });

    function updateFoot() {
      const shown = grid.children.length;
      const total = state.list.length;
      more.hidden = shown >= total;
      moreInfo.textContent = total ? `Mostrando ${fmt(shown)} de ${fmt(total)}` : '';
    }

    function render(scrollUp = false) {
      state.list = filtered();
      state.limit = pageSize;
      grid.replaceChildren(...state.list.slice(0, state.limit).map((m, i) => card(m, { onOpen: openViewer, index: i })));
      const n = state.list.length;
      status.replaceChildren(el('b', {}, fmt(n)), ` arte${n === 1 ? '' : 's'}`,
        state.cat ? ` em ${state.cat}` : '', state.q ? ` para “${state.q}”` : '');
      empty.hidden = n > 0;
      updateFoot();
      syncUrl();
      if (scrollUp) {
        const top = grid.getBoundingClientRect().top + scrollY - 240;
        if (scrollY > top) scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
      }
    }

    function loadMore() {
      if (grid.children.length >= state.list.length) return;
      const start = grid.children.length;
      state.limit = start + pageSize;
      grid.append(...state.list.slice(start, state.limit).map((m, i) => card(m, { onOpen: openViewer, index: i })));
      updateFoot();
    }
    more.addEventListener('click', loadMore);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((en) => { if (en[0].isIntersecting) loadMore(); }, { rootMargin: '700px 0px' }).observe($('#grid-foot'));
    }

    // busca
    input.value = state.q;
    searchBox.classList.toggle('has-q', !!state.q);
    let searchTimer;
    input.addEventListener('input', () => {
      searchBox.classList.toggle('has-q', !!input.value);
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => { state.q = input.value.trim(); render(); }, 160);
    });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
    $('#q-clear').addEventListener('click', () => { input.value = ''; state.q = ''; searchBox.classList.remove('has-q'); render(); input.focus(); });
    addEventListener('keydown', (e) => {
      if (e.key === '/' && !/input|textarea/i.test(document.activeElement?.tagName || '') && !document.querySelector('dialog[open]')) {
        e.preventDefault();
        input.focus();
      }
    });
    $('#shuffle').addEventListener('click', () => {
      const copy = catalog.slice();
      for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; }
      state.order = copy;
      render(true);
      toast('Catálogo embaralhado');
    });

    // visualizador
    const viewer = $('#viewer');
    const vImg = $('#v-img');
    const vAdd = $('#v-add');
    vAdd.dataset.on = 'Na sacola';
    vAdd.dataset.off = 'Adicionar à sacola';
    let viewerList = catalog;

    function fillViewer(item) {
      viewerItem = item;
      const name = displayName(item.name);
      vImg.classList.add('loading');
      vImg.onload = () => vImg.classList.remove('loading');
      vImg.onerror = vImg.onload;
      vImg.src = item.image;
      vImg.alt = name;
      const pics = [item.image, ...(item.gallery || [])];
      $('#v-thumbs').replaceChildren(...(pics.length > 1 ? pics.map((src, i) => el('button', {
        type: 'button', 'aria-label': `Foto ${i + 1}`, 'aria-current': String(i === 0),
        onclick: (e) => {
          vImg.src = src;
          $$('#v-thumbs button').forEach((b) => b.setAttribute('aria-current', String(b === e.currentTarget)));
        },
      }, el('img', { src, alt: '', loading: 'lazy' }))) : []));
      $('#v-code').textContent = code(item);
      $('#v-name').textContent = name;
      $('#v-cats').replaceChildren(...(item.categories || []).map((c) => el('li', {}, el('a', { href: `catalogo.html?categoria=${encodeURIComponent(c)}` }, c))));
      $('#v-wa').href = waUrl(modelMessage(item));
      vAdd.dataset.bagId = item.id;
      paintBagButton(vAdd);
      const i = viewerList.indexOf(item);
      $('#v-pos').textContent = i >= 0 ? `${fmt(i + 1)} de ${fmt(viewerList.length)}` : '';
      // pré-carrega as vizinhas
      [-1, 1].forEach((d) => { const n = viewerList[(i + d + viewerList.length) % viewerList.length]; if (n) new Image().src = n.image; });
      syncUrl();
    }
    function openViewer(item) {
      viewerList = state.list.includes(item) ? state.list : catalog;
      fillViewer(item);
      if (!viewer.open) viewer.showModal();
    }
    function step(d) {
      const i = viewerList.indexOf(viewerItem);
      fillViewer(viewerList[(i + d + viewerList.length) % viewerList.length]);
    }
    $('#v-prev').addEventListener('click', () => step(-1));
    $('#v-next').addEventListener('click', () => step(1));
    viewer.addEventListener('click', (e) => { if (e.target === viewer || e.target.closest('[data-close-viewer]')) viewer.close(); });
    viewer.addEventListener('close', () => { viewerItem = null; syncUrl(); });
    viewer.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    });
    let touchX = null;
    viewer.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
    viewer.addEventListener('touchend', (e) => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 60 && e.target.closest('.v-stage')) step(dx < 0 ? 1 : -1);
    });
    $('#v-copy').addEventListener('click', async () => {
      const url = new URL(modelUrl(viewerItem), location.href).href;
      try { await navigator.clipboard.writeText(url); toast('Link da arte copiado'); } catch { prompt('Copie o link da arte:', url); }
    });

    render();
    const deep = byId.get(params.get('modelo') || '');
    if (deep) openViewer(deep);
  }

  renderBag();
  /* ================================================================== TECIDOS */
  const fabGrid = $('#fab-grid');
  if (fabGrid) {
    const fabrics = Array.isArray(window.DROPPED_TECIDOS) ? window.DROPPED_TECIDOS : [];
    if (!fabrics.length) $('#tecidos')?.remove();
    fabrics.forEach((t, i) => {
      const media = el('div', { class: `fab-media${t.foto ? '' : ' fab-soon'}` });
      if (t.foto) {
        const img = el('img', { src: t.foto, alt: `Tecido ${t.nome}`, loading: 'lazy', decoding: 'async' });
        img.addEventListener('error', () => { img.remove(); media.classList.add('fab-soon'); media.append(el('span', {}, 'Foto em breve')); }, { once: true });
        media.append(img);
        if (t.foto2) {
          media.classList.add('has-2');
          media.append(el('img', { class: 'fab-alt', src: t.foto2, alt: '', loading: 'lazy', decoding: 'async' }));
        }
      } else media.append(el('span', {}, 'Foto em breve'));
      fabGrid.append(el('article', { class: 'fab reveal', style: `--d:${(i % 3) * 0.08}s` },
        media,
        el('div', { class: 'fab-body' },
          t.categoria ? el('p', { class: 'fab-cat' }, t.categoria) : null,
          el('h3', {}, t.nome),
          el('p', { class: 'fab-desc' }, t.descricao || ''),
          t.aviso ? el('p', { class: 'fab-note' }, t.aviso) : null,
          el('a', { class: 'prod-link', href: waUrl(`Olá! Vim pelo site da Dropped e quero saber mais sobre o tecido ${t.nome}.`), target: '_blank', rel: 'noopener' }, 'Tirar dúvida ', icon('i-wa')))));
    });
    watch($$('.fab', fabGrid));
  }

  /* ================================================================== DROPPED FITNESS */
  const fitGrid = $('#fit-grid');
  if (fitGrid) {
    const PIECES = ['Cropped', 'Legging', 'Short saia', 'Shortinho', 'Regata', 'Camiseta'];
    const status = $('#fit-status');
    if (!fitness.length) {
      // coleção ainda sem fotos: mostra as peças que vêm por aí
      const soon = $('#fit-soon');
      soon.hidden = false;
      fitGrid.hidden = true;
      if (status) status.textContent = 'Coleção chegando';
      PIECES.forEach((p, i) => {
        soon.append(el('li', { class: 'fit-piece reveal', style: `--d:${i * 0.06}s` },
          el('span', { class: 'fit-piece-n' }, String(i + 1).padStart(2, '0')),
          el('h3', {}, p),
          el('p', {}, 'Em breve'),
          el('a', { class: 'prod-link', href: waUrl(`Olá! Vim pelo site e quero saber do ${p.toLowerCase()} da linha Dropped Fitness.`), target: '_blank', rel: 'noopener' }, 'Quero ', icon('i-wa'))));
      });
      watch($$('.reveal', soon));
    } else {
      const counts = new Map();
      fitness.forEach((m) => (m.categories || []).forEach((c) => counts.set(c, (counts.get(c) || 0) + 1)));
      const cats = [...PIECES.filter((c) => counts.has(c)), ...[...counts.keys()].filter((c) => !PIECES.includes(c))];
      let current = '';
      const chipsEl = $('#fit-chips');
      const paint = () => {
        const list = current ? fitness.filter((m) => (m.categories || []).includes(current)) : fitness;
        fitGrid.replaceChildren(...list.map((m, i) => card(m, { index: i })));
        if (status) status.textContent = `${fmt(list.length)} ${list.length === 1 ? 'peça' : 'peças'}`;
        $$('.chip', chipsEl).forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.cat === current)));
      };
      if (cats.length > 1) {
        chipsEl.hidden = false;
        chipsEl.append(...[['', 'Todas', fitness.length], ...cats.map((c) => [c, c, counts.get(c)])].map(([cat, label, n]) =>
          el('button', { class: 'chip', type: 'button', dataset: { cat }, onclick: () => { current = cat; paint(); } }, label, ' ', el('small', {}, n))));
      }
      paint();
    }
  }
  /* ------------------------------------------------------------------ diamante 3D */
  // Um diamante de corte brilhante (mesa, coroa, cintura e pavilhão) girando devagar.
  // Cada faceta é iluminada conforme gira, como um objeto 3D de verdade.
  (function gems() {
    const canvases = $$('canvas.gem3d');
    if (!canvases.length) return;
    const N = 8, V = [], F = [];
    const TOP = 0.42, GY = 0.1, GY2 = 0.02, RT = 0.55, CUL = -1.05;
    for (let k = 0; k < N; k++) { const a = (k / N) * Math.PI * 2; V.push([RT * Math.cos(a), TOP, RT * Math.sin(a)]); }
    for (let i = 0; i < 2 * N; i++) { const a = (i / (2 * N)) * Math.PI * 2; V.push([Math.cos(a), GY, Math.sin(a)]); }
    for (let i = 0; i < 2 * N; i++) { const a = (i / (2 * N)) * Math.PI * 2; V.push([Math.cos(a), GY2, Math.sin(a)]); }
    const C = V.length; V.push([0, CUL, 0]);
    const T = (k) => k % N, G = (i) => N + (i % (2 * N)), H = (i) => 3 * N + (i % (2 * N));
    F.push([...Array(N).keys()]); // mesa
    for (let k = 0; k < N; k++) { // coroa
      F.push([T(k), G(2 * k), G(2 * k + 1)]);
      F.push([T(k), G(2 * k + 1), T(k + 1)]);
      F.push([T(k + 1), G(2 * k + 1), G(2 * k + 2)]);
    }
    for (let i = 0; i < 2 * N; i++) F.push([G(i), H(i), H(i + 1), G(i + 1)]); // cintura
    for (let i = 0; i < 2 * N; i++) F.push([H(i), C, H(i + 1)]); // pavilhão
    const CY = (TOP + CUL) / 2;
    const L = norm3([-0.45, 0.75, 0.6]), HV = norm3([L[0], L[1], L[2] + 1]);
    function norm3(v) { const l = Math.hypot(...v); return v.map((x) => x / l); }

    const items = canvases.map((cv) => ({ cv, ctx: cv.getContext('2d'), visible: true }));
    const size = () => items.forEach((it) => {
      const r = it.cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      it.cv.width = Math.max(1, Math.round(r.width * dpr));
      it.cv.height = Math.max(1, Math.round(r.height * dpr));
    });

    function draw(it, ang) {
      const { cv, ctx } = it, w = cv.width, h = cv.height;
      ctx.clearRect(0, 0, w, h);
      const s = Math.min(w / 2.3, h / 1.75), ox = w / 2 - s * 0.04, oy = h / 2 - s * 0.02;
      const cy = Math.cos(ang), sy = Math.sin(ang), tilt = 0.32, cx = Math.cos(tilt), sx = Math.sin(tilt);
      const P = V.map(([x, y, z]) => {
        y -= CY;
        const x1 = x * cy + z * sy, z1 = -x * sy + z * cy; // gira no eixo vertical
        const y2 = y * cx - z1 * sx, z2 = y * sx + z1 * cx; // inclina pra mostrar a mesa
        return [x1, y2, z2];
      });
      const faces = [];
      F.forEach((f, i) => {
        const a = P[f[0]], b = P[f[1]], c = P[f[2]];
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        let n = norm3([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
        const m = f.reduce((acc, k) => [acc[0] + P[k][0], acc[1] + P[k][1], acc[2] + P[k][2]], [0, 0, 0]).map((q) => q / f.length);
        if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) n = n.map((q) => -q);
        if (n[2] <= 0.001) return; // faceta de costas
        const lam = Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
        const spec = Math.pow(Math.max(0, n[0] * HV[0] + n[1] * HV[1] + n[2] * HV[2]), 24);
        const fire = 0.5 + 0.5 * Math.sin(ang * 3 + i * 1.7); // reflexos internos que piscam ao girar
        const pav = i >= F.length - 2 * N;
        const light = Math.min(96, (pav ? 30 : 42) + lam * 30 + spec * 38 + fire * (pav ? 22 : 10));
        const hue = 192 + n[0] * 18 + (pav ? 8 : 0);
        faces.push({ f, z: m[2], fill: `hsl(${hue.toFixed(0)} ${pav ? 88 : 80}% ${light.toFixed(1)}%)` });
      });
      faces.sort((p, q) => p.z - q.z);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#0c0c0c';
      faces.forEach(({ f, fill }) => {
        ctx.beginPath();
        f.forEach((k, j) => { const x = ox + P[k][0] * s, y = oy - P[k][1] * s; j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.lineWidth = Math.max(1, s * 0.022);
        ctx.globalAlpha = 0.55;
        ctx.stroke();
        ctx.globalAlpha = 1;
      });
      // contorno da silhueta mais grosso, no estilo do site
      ctx.save();
      ctx.globalCompositeOperation = 'destination-over';
      ctx.lineWidth = Math.max(2, s * 0.09);
      ctx.strokeStyle = '#0c0c0c';
      faces.forEach(({ f }) => {
        ctx.beginPath();
        f.forEach((k, j) => { const x = ox + P[k][0] * s, y = oy - P[k][1] * s; j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
        ctx.closePath();
        ctx.stroke();
      });
      ctx.restore();
    }

    size();
    addEventListener('resize', size);
    if ('IntersectionObserver' in window) {
      const vis = new IntersectionObserver((es) => es.forEach((e) => {
        const it = items.find((x) => x.cv === e.target); if (it) it.visible = e.isIntersecting;
      }));
      items.forEach((it) => vis.observe(it.cv));
    }
    const SPEED = (Math.PI * 2) / 10000; // uma volta a cada 10 s
    if (reduced) { items.forEach((it) => draw(it, 0.5)); return; }
    const loop = (t) => {
      items.forEach((it) => {
        if (!it.visible || !it.cv.isConnected) return;
        if (!it.cv.width || it.cv.width < 2) size();
        draw(it, t * SPEED);
      });
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  })();
})();
