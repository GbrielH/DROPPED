/* Dropped — animações do site (JavaScript puro, sem bibliotecas).
   Com "reduzir movimento" ativo no sistema, o conteúdo aparece direto, sem animação. */
(() => {
  'use strict';
  window.DR_MOTION = true;

  const root = document.documentElement;
  const reduce = root.classList.contains('reduce') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isHome = document.body.classList.contains('home-page');
  if (reduce) root.classList.remove('motion');
  if (fine) root.classList.add('fine');

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  // suavização independente da taxa de quadros (60 Hz, 120 Hz...)
  const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp((-k * dt) / 1000));
  const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

  /* ---------- laço único de animação ---------- */
  const S = { y: scrollY, v: 0, sv: 0, dir: 1, vw: innerWidth, vh: innerHeight };
  const jobs = new Set();
  let raf = 0;
  let prev = 0;
  let lastY = scrollY;
  function frame(now) {
    const dt = prev ? Math.min(64, now - prev) : 16.7;
    prev = now;
    const y = scrollY;
    S.v = (y - lastY) / dt;
    lastY = y;
    S.y = y;
    S.sv = damp(S.sv, S.v, 6, dt);
    if (Math.abs(S.v) > 0.02) S.dir = S.v > 0 ? 1 : -1;
    jobs.forEach((job) => job(dt, now));
    raf = requestAnimationFrame(frame);
  }
  const addJob = (fn) => {
    jobs.add(fn);
    if (!raf) raf = requestAnimationFrame(frame);
    return fn;
  };
  addEventListener('resize', () => { S.vw = innerWidth; S.vh = innerHeight; }, { passive: true });

  /* elementos visíveis (para só animar o que está na tela) */
  const seen = new WeakMap();
  const vio = 'IntersectionObserver' in window
    ? new IntersectionObserver((es) => es.forEach((e) => seen.set(e.target, e.isIntersecting)), { rootMargin: '20% 0px 20% 0px' })
    : null;
  const watch = (el) => { if (el) { seen.set(el, !vio); vio?.observe(el); } return el; };
  const inView = (el) => seen.get(el) === true;

  /* ponteiro (mouse) */
  const P = { x: S.vw / 2, y: S.vh / 2, has: false };
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'touch') { P.x = e.clientX; P.y = e.clientY; P.has = true; }
  }, { passive: true });
  root.addEventListener('mouseleave', () => { P.has = false; });

  /* ---------- texto dividido em linhas / letras ---------- */
  function splitText(node) {
    const mode = node.dataset.split === 'chars' ? 'chars' : 'lines';
    if (node.classList.contains('split')) return;
    node.setAttribute('aria-label', [...node.childNodes].map((c) => (c.nodeName === 'BR' ? ' ' : c.textContent)).join('').replace(/\s+/g, ' ').trim());
    const lines = [[]];
    [...node.childNodes].forEach((c) => { if (c.nodeName === 'BR') lines.push([]); else lines[lines.length - 1].push(c); });
    node.textContent = '';
    let ci = 0;
    const chars = (c) => {
      if (c.nodeType === 3) {
        const f = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { f.append(' '); return; }
          const w = document.createElement('span');
          w.className = 'w';
          for (const ch of part) {
            const s = document.createElement('span');
            s.className = 'ch';
            s.textContent = ch;
            s.style.setProperty('--ci', ci++);
            w.append(s);
          }
          f.append(w);
        });
        return f;
      }
      if (c.nodeType !== 1) return document.createTextNode('');
      const clone = c.cloneNode(false);
      [...c.childNodes].forEach((k) => clone.append(chars(k)));
      return clone;
    };
    lines.forEach((nodes, li) => {
      const ln = document.createElement('span');
      ln.className = 'ln';
      ln.setAttribute('aria-hidden', 'true');
      const inner = document.createElement('span');
      inner.className = 'ln-in';
      inner.style.setProperty('--li', li);
      nodes.forEach((c) => inner.append(mode === 'chars' ? chars(c) : c));
      ln.append(inner);
      node.append(ln);
    });
    node.classList.add('split', `split-${mode}`);
  }

  /* ---------- aparecer ao rolar ---------- */
  const revealCb = new WeakMap();
  const rio = vio && !reduce
    ? new IntersectionObserver((es) => es.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        rio.unobserve(e.target);
        const cb = revealCb.get(e.target);
        if (cb) cb();
      }), { rootMargin: '0px 0px -8% 0px' })
    : null;
  function reveal(el, cb) {
    if (!el) return;
    if (cb) revealCb.set(el, cb);
    if (!rio) { el.classList.add('is-in'); if (cb) cb(); return; }
    rio.observe(el);
  }

  function countUp(el, dur = 1700) {
    const txt = el.textContent.trim();
    const target = parseInt(txt.replace(/\D/g, ''), 10);
    if (!target || reduce) return;
    el.style.display = 'inline-block';
    el.style.minWidth = `${el.getBoundingClientRect().width}px`;
    const t0 = performance.now();
    el.textContent = '0';
    const tick = (now) => {
      const p = clamp((now - t0) / dur);
      el.textContent = Math.round(target * easeOutExpo(p)).toLocaleString('pt-BR');
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  if (!reduce) $$('[data-split]').forEach(splitText);
  $$('[data-stagger]').forEach((g) => {
    const step = Number(g.dataset.stagger) || 90;
    $$(':scope > [data-anim]', g).forEach((c, i) => c.style.setProperty('--d', `${Math.min(i * step, 900)}ms`));
  });

  const hero = $('.hero');
  $$('[data-split], [data-anim]').forEach((n) => { if (!hero || !hero.contains(n)) reveal(n); });
  $$('[data-count]').forEach((n) => { if (!hero || !hero.contains(n)) reveal(n, () => countUp(n)); });
  const footWord = $('.footer-word');
  if (footWord) reveal(footWord);

  /* ---------- abertura: a logo se monta e voa para o cabeçalho ---------- */
  function heroIn(delay) {
    if (!hero) return;
    setTimeout(() => {
      hero.classList.add('is-in');
      $$('[data-split], [data-anim]', hero).forEach((n) => n.classList.add('is-in'));
      $$('[data-count]', hero).forEach((n, i) => setTimeout(() => countUp(n), 650 + i * 140));
    }, delay);
  }

  (function intro() {
    const box = $('#intro');
    if (!box || !root.classList.contains('intro-on')) {
      box?.remove();
      root.classList.add('intro-done');
      heroIn(60);
      return;
    }
    const logo = $('.intro-logo', box);
    const sym = $('.intro-sym', box);
    const word = $('.intro-word', box);
    const bg = $('.intro-bg', box);
    const mark = $('.site-header .brand-mark');
    let leaving = false;
    const done = () => { root.classList.add('intro-done'); box.remove(); };
    const leave = (fast) => {
      if (leaving) return;
      leaving = true;
      clearTimeout(timer);
      const r = mark?.getBoundingClientRect();
      if (fast || !r || !r.width || !logo.animate) {
        heroIn(120);
        const a = box.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: 'ease', fill: 'forwards' });
        if (a) a.finished.then(done, done); else done();
        return;
      }
      heroIn(380);
      const s = sym.getBoundingClientRect();
      const l = logo.getBoundingClientRect();
      const cx = s.left + s.width / 2;
      const cy = s.top + s.height / 2;
      const k = r.height / s.height;
      const ease = 'cubic-bezier(.76,0,.24,1)';
      logo.style.transformOrigin = `${cx - l.left}px ${cy - l.top}px`;
      logo.animate([{ transform: 'none' }, { transform: `translate(${r.left + r.width / 2 - cx}px, ${r.top + r.height / 2 - cy}px) scale(${k})` }],
        { duration: 1150, easing: ease, fill: 'forwards' });
      word.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(22px)' }],
        { duration: 420, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
      bg.animate([
        { transform: 'translateY(0)', borderRadius: '0 0 0 0 / 0 0 0 0' },
        { transform: 'translateY(-100%)', borderRadius: '0 0 50% 50% / 0 0 22vh 22vh' },
      ], { duration: 1050, delay: 160, easing: ease, fill: 'forwards' });
      setTimeout(done, 1180);
    };
    // a animação da logo começa na primeira pintura; o voo sai perto de 2,4 s depois do início da página
    const timer = setTimeout(() => leave(false), Math.max(250, 2450 - performance.now()));
    box.addEventListener('click', () => leave(true));
    addEventListener('keydown', () => leave(true), { once: true });
  })();

  /* ---------- cabeçalho: some ao descer, volta ao subir + barra de progresso ---------- */
  const header = $('#site-header') || $('.site-header');
  const bar = $('.scroll-progress span');
  if (header) {
    let hidden = false;
    let maxScroll = 1;
    const measure = () => { maxScroll = Math.max(1, root.scrollHeight - innerHeight); };
    measure();
    addEventListener('resize', measure, { passive: true });
    addEventListener('load', measure);
    if ('ResizeObserver' in window) new ResizeObserver(measure).observe(document.body);
    header.addEventListener('focusin', () => { hidden = false; header.classList.remove('is-hidden'); });
    let lastP = -1;
    addJob(() => {
      const p = clamp(S.y / maxScroll);
      if (bar && Math.abs(p - lastP) > 0.0005) { bar.style.transform = `scaleX(${p})`; lastP = p; }
      if (!isHome || reduce) return;
      const menuOpen = root.classList.contains('menu-open');
      if (!hidden && !menuOpen && S.y > S.vh * 0.7 && S.v > 0.25) { hidden = true; header.classList.add('is-hidden'); }
      else if (hidden && (S.v < -0.25 || S.y < S.vh * 0.5 || menuOpen)) { hidden = false; header.classList.remove('is-hidden'); }
    });
  }

  /* troca de página: o cabeçalho fica parado enquanto o conteúdo troca.
     O nome só existe durante a transição (com ele fixo, o desfoque de vidro do cabeçalho não funciona). */
  addEventListener('pageswap', (e) => {
    const vt = e.viewTransition;
    if (!vt || !header) return;
    header.style.viewTransitionName = 'site-header';
    vt.finished.finally(() => { header.style.viewTransitionName = ''; });
  });

  /* ---------- botões magnéticos e luz que segue o cursor nos cartões ---------- */
  if (fine && !reduce) {
    let mag = null;
    const release = (t) => { t.style.setProperty('--mx', '0px'); t.style.setProperty('--my', '0px'); t.classList.remove('is-mag'); };
    document.addEventListener('pointermove', (e) => {
      const t = e.target.closest ? e.target.closest('.magnetic') : null;
      if (mag && mag !== t) release(mag);
      mag = t;
      if (t) {
        const r = t.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        t.classList.add('is-mag');
        // atração limitada para o botão não encostar no vizinho
        t.style.setProperty('--mx', `${clamp(dx * 0.2, -9, 9).toFixed(1)}px`);
        t.style.setProperty('--my', `${clamp(dy * 0.3, -7, 7).toFixed(1)}px`);
      }
      const s = e.target.closest ? e.target.closest('.spot') : null;
      if (s) {
        const r = s.getBoundingClientRect();
        s.style.setProperty('--sx', `${(e.clientX - r.left).toFixed(0)}px`);
        s.style.setProperty('--sy', `${(e.clientY - r.top).toFixed(0)}px`);
      }
    }, { passive: true });
    root.addEventListener('mouseleave', () => { if (mag) release(mag); mag = null; });
  }

  /* ---------- campo de facetas (canvas) ---------- */
  function facets(canvas, opt = {}) {
    if (!canvas || !canvas.getContext) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const o = { cell: 112, shin: 60, reach: 0.34, idle: [0.68, 0.4], power: 1, seed: 7, ...opt };
    let W = 0;
    let H = 0;
    let dpr = 1;
    let V = [];
    let T = [];
    let seed = o.seed;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const L = { x: 0, y: 0, ok: false };

    function build() {
      const r = canvas.getBoundingClientRect();
      W = Math.max(2, Math.round(r.width));
      H = Math.max(2, Math.round(r.height));
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      seed = o.seed;
      const cell = W < 700 ? o.cell * 0.7 : o.cell;
      const nx = Math.ceil(W / cell) + 3;
      const ny = Math.ceil(H / cell) + 3;
      const sx = (W + 2 * cell) / (nx - 1);
      const sy = (H + 2 * cell) / (ny - 1);
      V = [];
      for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
          const edge = i === 0 || j === 0 || i === nx - 1 || j === ny - 1;
          const x = -cell + i * sx + (edge ? 0 : (rnd() - 0.5) * sx * 0.78);
          const y = -cell + j * sy + (edge ? 0 : (rnd() - 0.5) * sy * 0.78);
          const wave = Math.sin((x / W) * 5.4 + 1.1) * Math.cos((y / H) * 3.8 - 0.4);
          V.push({ x, y, z0: cell * (0.45 * wave + (rnd() - 0.5) * 0.95), z: 0, ph: rnd() * 6.283, sp: 0.6 + rnd() * 0.9, amp: cell * (0.06 + rnd() * 0.12) });
        }
      }
      T = [];
      for (let j = 0; j < ny - 1; j++) {
        for (let i = 0; i < nx - 1; i++) {
          const a = j * nx + i;
          const b = a + 1;
          const c = a + nx;
          const d = c + 1;
          if (rnd() < 0.5) T.push([a, b, d], [a, d, c]); else T.push([a, b, c], [b, d, c]);
        }
      }
      if (!L.ok) { L.x = W * o.idle[0]; L.y = H * o.idle[1]; L.ok = true; }
    }

    function draw(t, live) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#070606';
      ctx.fillRect(0, 0, W, H);
      const lz = Math.max(W, H) * 0.4;
      const reach2 = Math.pow(Math.max(W, H) * o.reach, 2);
      for (const v of V) v.z = v.z0 + (live ? Math.sin(t * 0.0005 * v.sp + v.ph) * v.amp : 0);
      ctx.lineWidth = 0.8;
      ctx.lineJoin = 'round';
      for (const tr of T) {
        const A = V[tr[0]];
        const B = V[tr[1]];
        const C = V[tr[2]];
        const ux = B.x - A.x; const uy = B.y - A.y; const uz = B.z - A.z;
        const vx = C.x - A.x; const vy = C.y - A.y; const vz = C.z - A.z;
        let nx = uy * vz - uz * vy;
        let ny = uz * vx - ux * vz;
        let nz = ux * vy - uy * vx;
        if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
        const nl = Math.hypot(nx, ny, nz) || 1;
        nx /= nl; ny /= nl; nz /= nl;
        const cx = (A.x + B.x + C.x) / 3;
        const cy = (A.y + B.y + C.y) / 3;
        const cz = (A.z + B.z + C.z) / 3;
        const dx = L.x - cx;
        const dy = L.y - cy;
        const dz = lz - cz;
        const dh2 = dx * dx + dy * dy;
        const dl = Math.sqrt(dh2 + dz * dz) || 1;
        const lx = dx / dl; const ly = dy / dl; const lzz = dz / dl;
        const diff = Math.max(0, nx * lx + ny * ly + nz * lzz);
        const hx = lx; const hy = ly; const hz = lzz + 1;
        const hl = Math.hypot(hx, hy, hz) || 1;
        const spec = Math.pow(Math.max(0, (nx * hx + ny * hy + nz * hz) / hl), o.shin);
        const att = 1 / (1 + dh2 / reach2);
        const key = Math.max(0, -0.42 * nx - 0.55 * ny + 0.72 * nz);
        const rim = Math.pow(Math.max(0, 0.5 * nx - 0.35 * ny + 0.79 * nz), 24);
        // a luz difusa puxa para o vermelho da Dropped; o reflexo direto continua branco
        const base = 5 + key * 9 + rim * 26 + diff * 52 * att * o.power;
        const hot = spec * 300 * att * o.power;
        const r = base * 1.12 + diff * 30 * att * o.power + hot;
        const g = base * 0.62 + hot;
        const b = base * 0.6 + hot;
        ctx.fillStyle = `rgb(${(r > 255 ? 255 : r) | 0},${(g > 255 ? 255 : g) | 0},${(b > 255 ? 255 : b) | 0})`;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(B.x, B.y);
        ctx.lineTo(C.x, C.y);
        ctx.closePath();
        ctx.fill();
        const e = 0.028 + (spec * 0.75 + diff * 0.09) * att * o.power;
        ctx.strokeStyle = `rgba(255,255,255,${(e > 0.65 ? 0.65 : e).toFixed(3)})`;
        ctx.stroke();
      }
    }

    build();
    draw(0, false);
    let ro = null;
    if ('ResizeObserver' in window) {
      let pending = 0;
      ro = new ResizeObserver(() => { cancelAnimationFrame(pending); pending = requestAnimationFrame(() => { build(); draw(performance.now(), !reduce); }); });
      ro.observe(canvas);
    }
    canvas.classList.add('is-ready');
    if (reduce) return { build, draw };
    watch(canvas);
    addJob((dt, t) => {
      if (!inView(canvas) || document.hidden) return;
      const r = canvas.getBoundingClientRect();
      let tx;
      let ty;
      if (fine && P.has && P.x >= r.left && P.x <= r.right && P.y >= r.top && P.y <= r.bottom) {
        tx = P.x - r.left;
        ty = P.y - r.top;
      } else {
        tx = W * (o.idle[0] + Math.sin(t / 4300) * 0.17);
        ty = H * (o.idle[1] + Math.sin(t / 3400 + 1.3) * 0.15);
      }
      L.x = damp(L.x, tx, 2.6, dt);
      L.y = damp(L.y, ty, 2.6, dt);
      draw(t, true);
    });
    return { build, draw };
  }

  facets($('#hero-facets'), { idle: [0.7, 0.38] });
  facets($('#cta-facets'), { idle: [0.5, 0.3], seed: 19, cell: 96, power: 0.9 });

  /* ---------- hero: cartões em 3D seguem o mouse; tudo se afasta ao rolar ---------- */
  if (hero && !reduce) {
    watch(hero);
    const copy = $('.hero-copy', hero);
    const rig = $('#hero-rig');
    const canvas = $('#hero-facets');
    let rx = 0;
    let ry = 0;
    let hh = hero.offsetHeight;
    addEventListener('resize', () => { hh = hero.offsetHeight; }, { passive: true });
    let lastHp = -1;
    addJob((dt, t) => {
      if (!inView(hero)) return;
      const hp = clamp(S.y / Math.max(1, hh));
      let tx;
      let ty;
      if (fine && P.has) {
        tx = clamp((P.y / S.vh - 0.5) * -18, -11, 11);
        ty = clamp((P.x / S.vw - 0.55) * 30, -16, 16);
      } else {
        tx = Math.sin(t / 2600) * 4;
        ty = Math.sin(t / 3300) * 10;
      }
      rx = damp(rx, tx, 3.2, dt);
      ry = damp(ry, ty, 3.2, dt);
      if (rig) {
        rig.style.transform = `translate3d(0, ${(hp * 110).toFixed(1)}px, 0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
        rig.style.setProperty('--gx', `${(50 - ry * 4).toFixed(1)}%`);
        rig.style.setProperty('--gy', `${(50 + rx * 4).toFixed(1)}%`);
      }
      if (Math.abs(hp - lastHp) > 0.0005) {
        lastHp = hp;
        hero.style.setProperty('--hp', hp.toFixed(4));
        if (copy) {
          copy.style.transform = `translate3d(0, ${(hp * -80).toFixed(1)}px, 0)`;
          copy.style.opacity = String(clamp(1 - hp * 1.25));
        }
        if (canvas) canvas.style.transform = `translate3d(0, ${(hp * hh * 0.38).toFixed(1)}px, 0)`;
      }
    });
  }

  /* ---------- faixas de texto infinitas (aceleram e invertem com a rolagem) ---------- */
  const marquee = $('.marquee');
  if (marquee) {
    const rows = $$('.mq-row', marquee).map((row) => {
      const track = $('.mq-track', row);
      const set = $('.mq-set', track);
      return { row, track, set, dir: Number(row.dataset.dir) || -1, x: 0, w: 1 };
    });
    const fill = () => rows.forEach((r) => {
      $$('.mq-set', r.track).slice(1).forEach((n) => n.remove());
      r.w = r.set.getBoundingClientRect().width || 1;
      const need = Math.ceil((innerWidth * 1.6) / r.w) + 1;
      for (let i = 1; i < need; i++) r.track.append(r.set.cloneNode(true));
    });
    fill();
    document.fonts?.ready.then(fill);
    addEventListener('resize', fill, { passive: true });
    if (!reduce) {
      watch(marquee);
      let skew = 0;
      addJob((dt) => {
        if (!inView(marquee)) return;
        const speed = 0.05 + Math.min(3, Math.abs(S.sv)) * 0.55;
        rows.forEach((r) => {
          r.x -= dt * speed * r.dir * S.dir;
          r.x = ((r.x % r.w) + r.w) % r.w;
          r.track.style.transform = `translate3d(${(-r.x).toFixed(2)}px,0,0)`;
        });
        const k = clamp(-S.sv * 5, -9, 9);
        if (Math.abs(k - skew) > 0.02) { skew = k; marquee.style.setProperty('--skew', `${skew.toFixed(2)}deg`); }
      });
    }
  }

  /* ---------- manifesto: as palavras acendem conforme a leitura ---------- */
  const manifesto = $('.manifesto-text');
  if (manifesto) {
    const walk = (node) => {
      [...node.childNodes].forEach((c) => {
        if (c.nodeType === 3) {
          const f = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { f.append(part); return; }
            const w = document.createElement('span');
            w.className = 'mw';
            w.textContent = part;
            f.append(w);
          });
          c.replaceWith(f);
        } else if (c.nodeType === 1) walk(c);
      });
    };
    walk(manifesto);
    const words = $$('.mw', manifesto);
    const mark = $('.manifesto-mark');
    const markUse = mark && $('use', mark);
    if (!reduce) {
      watch(manifesto);
      const cache = words.map(() => -1);
      let lastP = -1;
      addJob(() => {
        if (!inView(manifesto)) return;
        const r = manifesto.getBoundingClientRect();
        const p = clamp((S.vh * 0.86 - r.top) / (r.height + S.vh * 0.34));
        if (Math.abs(p - lastP) < 0.0008) return;
        lastP = p;
        const n = words.length;
        const soft = 6;
        words.forEach((w, i) => {
          const q = clamp((p * (n + soft) - i) / soft);
          const op = Math.round((0.13 + 0.87 * q) * 100) / 100;
          if (op !== cache[i]) { cache[i] = op; w.style.opacity = op; }
        });
        if (markUse) {
          markUse.style.strokeDashoffset = String(1 - clamp(p * 1.15));
          markUse.style.fillOpacity = String(clamp((p - 0.72) / 0.28) * 0.9);
          mark.style.transform = `translate3d(0, ${((0.5 - p) * 90).toFixed(1)}px, 0) rotate(${((p - 0.5) * 10).toFixed(2)}deg)`;
        }
      });
    } else if (markUse) {
      markUse.style.strokeDashoffset = '0';
      markUse.style.fillOpacity = '0.9';
    }
  }

  /* ---------- categorias: a foto acompanha o cursor ---------- */
  const catList = $('#category-grid');
  const preview = $('#cat-preview');
  if (catList && preview && fine && !reduce) {
    const imgs = $$('.cp-img', preview);
    const label = $('.cp-label', preview);
    let front = 0;
    let cur = null;
    let shown = false;
    let rot = 0;
    const pos = { x: 0, y: 0 };
    const tgt = { x: 0, y: 0 };
    // a foto fica ao lado do cursor (sem cobrir o nome); perto da borda direita, passa para a esquerda
    const sideX = () => tgt.x + (tgt.x > S.vw - 340 ? -280 : 44);
    let preloaded = false;
    const setRow = (row) => {
      if (row === cur) return;
      cur = row;
      if (!row) { preview.classList.remove('is-on'); return; }
      if (!shown) { pos.x = sideX(); pos.y = tgt.y; }
      shown = true;
      preview.classList.add('is-on');
      const next = imgs[1 - front];
      next.src = row.dataset.img;
      next.classList.add('is-front');
      imgs[front].classList.remove('is-front');
      front = 1 - front;
      if (label) label.textContent = row.dataset.label || '';
    };
    catList.addEventListener('pointerenter', () => {
      if (preloaded) return;
      preloaded = true;
      $$('.cat-row', catList).forEach((r) => { const im = new Image(); im.src = r.dataset.img; });
    });
    catList.addEventListener('pointermove', (e) => {
      tgt.x = e.clientX;
      tgt.y = e.clientY;
      setRow(e.target.closest('.cat-row'));
    });
    catList.addEventListener('pointerleave', () => { setRow(null); shown = false; });
    addEventListener('scroll', () => { if (cur && !catList.matches(':hover')) { setRow(null); shown = false; } }, { passive: true });
    addJob((dt) => {
      if (!cur && !preview.classList.contains('is-on') && Math.abs(rot) < 0.01) return;
      const nx = damp(pos.x, sideX(), 9, dt);
      const ny = damp(pos.y, tgt.y, 9, dt);
      const vx = nx - pos.x;
      pos.x = nx;
      pos.y = ny;
      rot = damp(rot, clamp(vx * 0.9, -14, 14), 8, dt);
      preview.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
    });
  }

  /* ---------- destaques: trilho horizontal fixo durante a rolagem ---------- */
  const show = $('#destaques');
  const track = $('#grid-featured');
  if (show && track) {
    const vp = $('.showcase-viewport', show);
    const barEl = $('#sc-bar');
    const curEl = $('#sc-current');
    const totEl = $('#sc-total');
    let pinned = false;
    let dist = 0;
    let x = 0;
    let drawnX = NaN;
    let cards = [];
    const pad2 = (n) => String(n).padStart(2, '0');
    const layout = () => {
      drawnX = NaN;
      cards = [...track.children].map((el) => ({ el, img: $('.product-media img:not(.alt)', el), left: el.offsetLeft, w: el.offsetWidth }));
      if (totEl) totEl.textContent = pad2(track.querySelectorAll('.product-card').length);
      pinned = !reduce && innerWidth >= 900 && innerHeight >= 700;
      show.classList.toggle('is-pinned', pinned);
      if (!pinned) {
        show.style.height = '';
        track.style.transform = '';
        return;
      }
      dist = Math.max(0, track.scrollWidth - vp.clientWidth);
      show.style.height = `${Math.round(dist + innerHeight * 1.08)}px`;
      cards = cards.map((c) => ({ ...c, left: c.el.offsetLeft, w: c.el.offsetWidth }));
    };
    layout();
    addEventListener('resize', layout, { passive: true });
    addEventListener('load', layout);
    const progressTo = (p) => {
      if (barEl) barEl.style.transform = `scaleX(${p.toFixed(4)})`;
      const total = track.querySelectorAll('.product-card').length;
      if (curEl) curEl.textContent = pad2(Math.min(total, Math.max(1, Math.round(p * (total - 1)) + 1)));
    };
    vp.addEventListener('scroll', () => { if (!pinned) progressTo(clamp(vp.scrollLeft / Math.max(1, vp.scrollWidth - vp.clientWidth))); }, { passive: true });
    watch(show);
    let lastP = -1;
    addJob((dt) => {
      if (!pinned || !inView(show)) return;
      const r = show.getBoundingClientRect();
      const span = Math.max(1, r.height - S.vh);
      const p = clamp(-r.top / span);
      const target = -p * dist;
      x = Math.abs(target - x) < 0.05 ? target : damp(x, target, 11, dt);
      if (x !== drawnX) {
        drawnX = x;
        track.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
        cards.forEach((c) => {
          if (!c.img) return;
          const off = (c.left + x + c.w / 2 - S.vw / 2) / S.vw;
          c.img.style.transform = `translate3d(${(off * -38).toFixed(1)}px,0,0) scale(1.14)`;
        });
      }
      if (Math.abs(p - lastP) > 0.0005) { lastP = p; progressTo(p); }
    });
  }

  /* ---------- como pedir: a linha do tempo se preenche ---------- */
  const steps = $('#step-list');
  if (steps) {
    const railBox = $('.step-rail', steps);
    const rail = $('i', railBox || steps);
    const items = $$('.step', steps);
    let top = 0;
    let len = 1;
    let marks = [];
    let lastD = NaN;
    const measure = () => {
      if (!items.length) return;
      const cs = getComputedStyle(items[0], '::before');
      const dot = (parseFloat(cs.top) || 42) + (parseFloat(cs.height) || 11) / 2;
      top = items[0].offsetTop + dot;
      len = Math.max(1, items[items.length - 1].offsetTop - items[0].offsetTop);
      marks = items.map((s) => s.offsetTop - items[0].offsetTop);
      if (railBox) Object.assign(railBox.style, { top: `${top}px`, height: `${len}px`, bottom: 'auto' });
      lastD = NaN;
    };
    measure();
    addEventListener('load', measure);
    document.fonts?.ready.then(measure);
    if ('ResizeObserver' in window) new ResizeObserver(measure).observe(steps);
    else addEventListener('resize', measure, { passive: true });
    if (reduce) items.forEach((s) => s.classList.add('is-active'));
    else {
      watch(steps);
      addJob(() => {
        if (!inView(steps)) return;
        // distância (em px) que a linha já percorreu a partir do primeiro ponto
        const d = S.vh * 0.6 - (steps.getBoundingClientRect().top + top);
        if (Math.abs(d - lastD) < 0.5) return;
        lastD = d;
        if (rail) rail.style.transform = `scaleY(${clamp(d / len).toFixed(4)})`;
        items.forEach((s, i) => s.classList.toggle('is-active', d >= marks[i]));
      });
    }
  }

  /* ---------- catálogo: indicador que desliza entre os filtros ---------- */
  $$('.chips').forEach((chips) => {
    if (reduce) return;
    const ind = document.createElement('span');
    ind.className = 'chip-ind';
    ind.setAttribute('aria-hidden', 'true');
    chips.prepend(ind);
    chips.classList.add('has-ind');
    let first = true;
    const place = () => {
      const a = chips.querySelector('.chip[aria-pressed="true"]');
      if (!a) { ind.style.opacity = '0'; return; }
      ind.style.opacity = '1';
      if (first) ind.style.transition = 'none';
      ind.style.width = `${a.offsetWidth}px`;
      ind.style.height = `${a.offsetHeight}px`;
      ind.style.transform = `translate3d(${a.offsetLeft}px, ${a.offsetTop}px, 0)`;
      if (first) { ind.getBoundingClientRect(); ind.style.transition = ''; first = false; }
    };
    new MutationObserver(place).observe(chips, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'], childList: true });
    addEventListener('resize', place, { passive: true });
    document.fonts?.ready.then(place);
    place();
  });

  /* expõe utilidades para o script principal */
  window.DR_FX = { reduce, countUp };
})();
