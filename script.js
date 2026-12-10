/* SyJ Pack — interacciones del sitio */
(() => {
  const WA_NUMBER = '5491181293407';
  const waLink = (msg) => `https://api.whatsapp.com/send/?phone=${WA_NUMBER}&text=${encodeURIComponent(msg)}`;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } }
  };

  /* ---------- Menú móvil ---------- */
  const navToggle = $('.nav-toggle');
  if (navToggle) {
    const close = () => { document.body.classList.remove('nav-open', 'no-scroll'); navToggle.setAttribute('aria-expanded', 'false'); };
    navToggle.addEventListener('click', () => {
      const open = document.body.classList.toggle('nav-open');
      document.body.classList.toggle('no-scroll', open);
      navToggle.setAttribute('aria-expanded', String(open));
    });
    $$('#nav-menu a').forEach((a) => a.addEventListener('click', close));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  }

  /* ---------- Header que se esconde + barra de progreso ---------- */
  const header = $('.site-header');
  const progress = $('.scroll-progress');
  let lastY = window.scrollY;
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    if (header) {
      header.classList.toggle('is-scrolled', y > 8);
      const hide = y > lastY && y > 400 && !document.body.classList.contains('nav-open');
      header.classList.toggle('is-hidden', hide);
      document.body.classList.toggle('header-hidden', hide);
    }
    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    }
    lastY = y;
    ticking = false;
  };
  window.addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });
  onScroll();

  /* ---------- Animaciones al hacer scroll ---------- */
  const revealEls = $$('[data-reveal], .process');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- Contadores ---------- */
  const counters = $$('[data-count]');
  const runCounter = (el) => {
    const end = parseInt(el.dataset.count, 10) || 0;
    const prefix = el.dataset.prefix || '';
    if (reduceMotion) { el.textContent = prefix + end; return; }
    const t0 = performance.now();
    const dur = 1400;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = prefix + Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if (counters.length && 'IntersectionObserver' in window) {
    const cio = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { runCounter(en.target); cio.unobserve(en.target); } });
    }, { threshold: 0.6 });
    counters.forEach((c) => cio.observe(c));
  } else counters.forEach(runCounter);

  /* ---------- Pila de imágenes del hero ---------- */
  const stack = $('[data-hero-stack]');
  if (stack) {
    const cards = $$('.hero-card', stack);
    const dotsWrap = $('.hero-controls');
    let order = cards.map((_, i) => i);
    let timer;
    const paint = () => {
      order.forEach((cardIdx, pos) => { cards[cardIdx].dataset.pos = String(Math.min(pos, 3)); });
      if (dotsWrap) $$('button', dotsWrap).forEach((d, i) => d.classList.toggle('is-active', i === order[0]));
    };
    const next = () => { order.push(order.shift()); paint(); };
    const goTo = (i) => { while (order[0] !== i) order.push(order.shift()); paint(); restart(); };
    const restart = () => { clearInterval(timer); if (!reduceMotion) timer = setInterval(next, 3800); };
    if (dotsWrap) {
      cards.forEach((c, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', `Ver producto ${i + 1}`);
        b.addEventListener('click', () => goTo(i));
        dotsWrap.appendChild(b);
      });
    }
    stack.addEventListener('click', () => { next(); restart(); });
    stack.addEventListener('mouseenter', () => clearInterval(timer));
    stack.addEventListener('mouseleave', restart);
    paint(); restart();

    // Parallax suave con el mouse
    const visual = stack.closest('.hero-visual');
    if (visual && !reduceMotion && window.matchMedia('(hover: hover)').matches) {
      visual.addEventListener('mousemove', (e) => {
        const r = visual.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        stack.style.transform = `rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`;
      });
      visual.addEventListener('mouseleave', () => { stack.style.transform = ''; });
      stack.style.transition = 'transform .6s cubic-bezier(.2,.7,.2,1)';
      stack.style.transformStyle = 'preserve-3d';
    }
  }

  /* ---------- Carrusel con arrastre ---------- */
  $$('[data-carousel]').forEach((wrap) => {
    const track = $('.carousel-track', wrap);
    if (!track) return;
    const bar = $('.carousel-progress span', wrap);
    const amount = () => { const c = $('.carousel-card', track); return c ? c.getBoundingClientRect().width + 18 : 300; };
    $$('[data-dir]', wrap).forEach((b) => b.addEventListener('click', () => {
      track.scrollBy({ left: b.dataset.dir === 'next' ? amount() : -amount(), behavior: 'smooth' });
    }));
    const upd = () => {
      if (!bar) return;
      const max = track.scrollWidth - track.clientWidth;
      const ratio = track.clientWidth / track.scrollWidth;
      bar.style.width = `${Math.max(ratio * 100, 12)}%`;
      const p = max > 0 ? track.scrollLeft / max : 0;
      bar.style.transform = `translateX(${p * (100 / Math.max(ratio, 0.12) - 100)}%)`;
    };
    track.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    upd();

    let down = false, startX = 0, startLeft = 0, moved = false;
    track.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return;
      down = true; moved = false; startX = e.clientX; startLeft = track.scrollLeft;
    });
    window.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 5) { moved = true; track.classList.add('is-dragging'); }
      track.scrollLeft = startLeft - dx;
    });
    window.addEventListener('pointerup', () => {
      if (!down) return;
      down = false;
      setTimeout(() => track.classList.remove('is-dragging'), 0);
    });
    track.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  });

  /* ---------- Pestañas (showcase) ---------- */
  $$('[data-tabs]').forEach((root) => {
    const btns = $$('[role="tab"]', root);
    const panels = $$('[role="tabpanel"]', root);
    const select = (i) => {
      btns.forEach((b, j) => { b.setAttribute('aria-selected', String(i === j)); b.tabIndex = i === j ? 0 : -1; });
      panels.forEach((p, j) => p.classList.toggle('is-active', i === j));
    };
    btns.forEach((b, i) => {
      b.addEventListener('click', () => select(i));
      b.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); const n = (i + 1) % btns.length; select(n); btns[n].focus(); }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); const n = (i - 1 + btns.length) % btns.length; select(n); btns[n].focus(); }
      });
    });
    select(0);
  });

  /* ---------- Caja 3D que se puede girar ---------- */
  $$('[data-box3d]').forEach((wrap) => {
    const box = $('.box3d', wrap);
    let rx = -14, ry = -30, vx = 0, vy = 0.25, dragging = false, px = 0, py = 0;
    const draw = () => { box.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`; };
    const loop = () => {
      if (!dragging) { ry += vy; rx += vx; vx *= 0.94; if (Math.abs(vy) > 0.25) vy *= 0.96; else vy = reduceMotion ? 0 : 0.25 * Math.sign(vy || 1); rx = Math.max(-60, Math.min(60, rx)); }
      draw(); requestAnimationFrame(loop);
    };
    wrap.addEventListener('pointerdown', (e) => { dragging = true; px = e.clientX; py = e.clientY; wrap.setPointerCapture(e.pointerId); });
    wrap.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - px, dy = e.clientY - py;
      ry += dx * 0.5; rx -= dy * 0.4; rx = Math.max(-60, Math.min(60, rx));
      vy = dx * 0.25; vx = -dy * 0.15; px = e.clientX; py = e.clientY;
    });
    const end = () => { dragging = false; };
    wrap.addEventListener('pointerup', end);
    wrap.addEventListener('pointercancel', end);
    requestAnimationFrame(loop);
  });

  /* ---------- Comparador antes / después ---------- */
  $$('[data-compare]').forEach((c) => {
    const r = $('input[type=range]', c);
    const set = () => c.style.setProperty('--pos', `${r.value}%`);
    r.addEventListener('input', set); set();
  });

  /* ---------- Visor de vistas (cerrada / abierta / ambientada) ---------- */
  $$('[data-views]').forEach((v) => {
    const imgs = $$('.views-main img', v);
    const btns = $$('.views-thumbs button', v);
    let i = 0, t;
    const show = (n) => { i = n; imgs.forEach((im, j) => im.classList.toggle('is-active', j === n)); btns.forEach((b, j) => b.classList.toggle('is-active', j === n)); };
    btns.forEach((b, n) => b.addEventListener('click', () => { show(n); clearInterval(t); }));
    if (!reduceMotion) t = setInterval(() => show((i + 1) % imgs.length), 3000);
    show(0);
  });

  /* ---------- Armá tu consulta → WhatsApp ---------- */
  const quote = $('[data-quote]');
  if (quote) {
    const qty = $('#q-qty', quote);
    const qtyOut = $('#q-qty-out', quote);
    const preview = $('.quote-preview', quote);
    const send = $('#q-send', quote);
    const val = (name) => { const el = $(`input[name="${name}"]:checked`, quote); return el ? el.value : ''; };
    const vals = (name) => $$(`input[name="${name}"]:checked`, quote).map((x) => x.value);
    const build = () => {
      const q = parseInt(qty.value, 10);
      qtyOut.textContent = q >= 5000 ? '+5000 u.' : `${q} u.`;
      const lines = ['Hola SyJ Pack, quiero pedir un presupuesto:'];
      const company = $('#q-company', quote).value.trim(); if (company) lines.push(`• Empresa: ${company}`);
      const prod = val('q-prod'); if (prod) lines.push(`• Producto: ${prod}`);
      const mat = val('q-mat'); if (mat) lines.push(`• Material: ${mat}`);
      const ext = vals('q-extra'); if (ext.length) lines.push(`• Extras: ${ext.join(', ')}`);
      lines.push(`• Cantidad aproximada: ${qtyOut.textContent}`);
      const med = $('#q-size', quote).value.trim(); if (med) lines.push(`• Medidas: ${med}`);
      const date = $('#q-date', quote).value.trim(); if (date) lines.push(`• Lo necesito para: ${date}`);
      const note = $('#q-note', quote).value.trim(); if (note) lines.push(`• Comentario: ${note}`);
      const name = $('#q-name', quote).value.trim(); if (name) lines.push(`\nSoy ${name}.`);
      const msg = lines.join('\n');
      preview.textContent = msg;
      send.href = waLink(msg);
    };
    // Empresa es obligatoria: sin ella no se abre WhatsApp
    const company = $('#q-company', quote), companyErr = $('#q-company-err', quote);
    const setCompanyError = (on) => {
      company.classList.toggle('is-invalid', on);
      company.setAttribute('aria-invalid', String(on));
      companyErr.hidden = !on;
    };
    company.addEventListener('input', () => { if (company.value.trim()) setCompanyError(false); });
    send.addEventListener('click', (e) => {
      if (company.value.trim()) return;
      e.preventDefault();
      setCompanyError(true);
      company.focus();
      company.scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
    quote.addEventListener('input', build);
    quote.addEventListener('change', build);
    build();
  }

  /* ---------- Catálogo: filtros y vistas ---------- */
  const grid = $('.product-grid');
  if (grid) {
    const cards = $$('.product-card', grid);
    const empty = $('.empty-state');
    $$('.filter-btn').forEach((b) => {
      b.addEventListener('click', () => {
        $$('.filter-btn').forEach((x) => x.classList.toggle('is-active', x === b));
        const f = b.dataset.filter;
        let shown = 0;
        cards.forEach((c) => {
          const ok = f === 'all' || (c.dataset.tags || '').split(' ').includes(f);
          c.classList.toggle('is-hidden', !ok);
          if (ok) { shown++; if (!reduceMotion) c.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: Math.min(shown * 35, 300), easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }); }
        });
        if (empty) empty.classList.toggle('is-visible', shown === 0);
      });
    });
    const views = $$('.view-switch button');
    const setView = (v) => { grid.dataset.view = v; views.forEach((b) => b.classList.toggle('is-active', b.dataset.view === v)); store.set('syj-view', v); };
    views.forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));
    const saved = store.get('syj-view');
    if (saved && views.some((b) => b.dataset.view === saved)) setView(saved);
  }

  /* ---------- Lightbox de producto ---------- */
  const lb = $('.lightbox');
  if (lb) {
    const cards = $$('.product-card');
    const img = $('.lb-zoom img', lb);
    const zoom = $('.lb-zoom', lb);
    const thumbs = $('.lb-thumbs', lb);
    const refEl = $('.lb-ref', lb), nameEl = $('.lb-name', lb), descEl = $('.lb-desc', lb), specsEl = $('.lb-specs', lb);
    const waBtn = $('.lb-wa', lb), counter = $('.lb-counter', lb);
    let idx = 0, viewIdx = 0, lastFocus = null;
    // Medidas para elegir (se cargan en la página con window.SYJ_MEDIDAS = { 'REF': ['medida', ...] })
    const escHtml = (t) => String(t).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const sizesEl = document.createElement('div'); sizesEl.className = 'lb-sizes'; sizesEl.hidden = true; specsEl.after(sizesEl);
    let sizeIdx = -1, sizeRef = null;
    // Foto de ejemplo según la medida: busca en la página un modelo cuya medida coincida con la elegida
    const sizeKey = (t) => String(t || '').toLowerCase().replace(/cm/g, '').replace(/[×*]/g, 'x').replace(/\s+/g, '').replace(/\.$/, '');
    const specOf = (d, k) => ((d.specs || []).find(([key]) => key === k) || [])[1] || '';
    const examplesBySize = {};
    $$('.product-card').forEach((c) => {
      const d = JSON.parse(c.dataset.product), key = sizeKey(specOf(d, 'Medidas'));
      if (key && /^\d/.test(key) && d.views && d.views.length) (examplesBySize[key] = examplesBySize[key] || []).push(d);
    });
    const exampleFor = (d, medida) => {
      const list = (examplesBySize[sizeKey(medida)] || []).filter((x) => x.ref !== d.ref);
      return list.find((x) => specOf(x, 'Material') === specOf(d, 'Material')) || list[0] || null;
    };
    const exampleTag = document.createElement('span'); exampleTag.className = 'lb-example'; exampleTag.hidden = true;
    zoom.after(exampleTag);
    const showView = (d) => {
      const sz = sizesFor(d)[sizeIdx], ex = sz ? exampleFor(d, sz.medida) : null;
      if (ex) {
        setImg(ex.views[0].src, `${ex.name} — ejemplo en ${sz.medida}`);
        exampleTag.innerHTML = `Ejemplo de diseño personalizado · <b>${escHtml(ex.name)}</b> · ${escHtml(sz.medida)}`; exampleTag.hidden = false;
      } else {
        setImg(d.views[viewIdx].src, `${d.name} — ${d.views[viewIdx].label}`);
        exampleTag.hidden = true;
      }
    };
    // Cada medida puede ser un texto o { medida, precio }. precio: número en pesos por unidad (o texto).
    const sizesFor = (d) => ((window.SYJ_MEDIDAS || {})[d.ref] || [])
      .map((x) => (x && typeof x === 'object' ? { medida: String(x.medida ?? '').trim(), precio: x.precio } : { medida: String(x ?? '').trim(), precio: null }))
      .filter((x) => x.medida !== '');
    const priceText = (p) => {
      if (p === null || p === undefined || String(p).trim() === '') return '';
      const n = Number(String(p).replace(/[$\s.]/g, '').replace(',', '.'));
      return Number.isFinite(n) && String(p).trim() !== '#' ? `$${Math.round(n).toLocaleString('es-AR')}` : String(p).trim();
    };
    const setWa = (d) => {
      const sz = sizesFor(d)[sizeIdx];
      const pr = sz ? priceText(sz.precio) : '';
      waBtn.href = waLink(`Hola SyJ Pack, quiero consultar por el modelo ${d.name} (${d.ref})${sz ? ` en la medida ${sz.medida}${pr ? ` (${pr} c/u)` : ''}` : ''}.`);
    };
    const renderSizes = (d) => {
      const list = sizesFor(d);
      if (sizeRef !== d.ref) { sizeIdx = -1; sizeRef = d.ref; }
      sizesEl.hidden = !list.length;
      const sel = list[sizeIdx];
      const hasPrices = list.some((x) => priceText(x.precio) !== '');
      const pr = sel ? priceText(sel.precio) : '';
      lb.hasSizes = list.length > 0; lb.currentSize = sel || null;
      sizesEl.innerHTML = list.length ? `<p class="lb-sizes-title">Elegí la medida<span>${sel ? escHtml(sel.medida) : `${list.length} ${list.length === 1 ? 'opción' : 'opciones'}`}</span></p>` +
        `<div class="lb-sizes-grid">${list.map((x, i) => `<button type="button" class="lb-size${i === sizeIdx ? ' is-active' : ''}" data-i="${i}" aria-pressed="${i === sizeIdx}">${escHtml(x.medida)}</button>`).join('')}</div>` +
        (hasPrices ? `<div class="lb-price${sel ? ' is-set' : ''}" aria-live="polite">${sel
          ? `<span>Precio por unidad · ${escHtml(sel.medida)}</span><strong>${pr ? escHtml(pr) : 'A consultar'}</strong>`
          : '<span>Precio por unidad</span><em>Elegí una medida para ver el precio</em>'}</div>` : '') : '';
      setWa(d);
    };
    sizesEl.addEventListener('click', (e) => {
      const b = e.target.closest('.lb-size'); if (!b || !lb.currentProduct) return;
      sizeIdx = +b.dataset.i === sizeIdx ? -1 : +b.dataset.i; renderSizes(lb.currentProduct); showView(lb.currentProduct);
    });
    const visible = () => cards.filter((c) => !c.classList.contains('is-hidden'));
    const data = (c) => JSON.parse(c.dataset.product);
    let imgToken = 0;
    const setImg = (src, alt) => {
      const t = ++imgToken;
      img.classList.add('is-fading');
      const n = new Image();
      n.onload = n.onerror = () => { if (t !== imgToken) return; img.src = src; img.alt = alt; img.classList.remove('is-fading'); };
      n.src = src;
    };
    const render = () => {
      const list = visible();
      const c = list[idx]; if (!c) return;
      const d = data(c);
      lb.currentProduct = d;
      const lbAdd = $('.lb-add', lb); if (lbAdd) lbAdd.style.display = d.cart === false ? 'none' : ''; waBtn.style.display = d.consult === false ? 'none' : '';
      viewIdx = Math.min(viewIdx, d.views.length - 1);
      refEl.textContent = d.ref; nameEl.textContent = d.name; descEl.textContent = d.desc || '';
      specsEl.innerHTML = d.specs.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
      thumbs.innerHTML = d.views.length > 1 ? d.views.map((v, i) => `<button type="button" class="${i === viewIdx ? 'is-active' : ''}" data-i="${i}"><img src="${v.thumb}" alt="" loading="lazy">${v.label}</button>`).join('') : '';
      thumbs.style.display = d.views.length > 1 ? '' : 'none';
      renderSizes(d);
      showView(d);
      counter.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`;
      zoom.classList.remove('is-zoomed');
    };
    const open = (card) => {
      lastFocus = document.activeElement;
      idx = visible().indexOf(card); viewIdx = 0;
      render();
      lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false');
      document.body.classList.add('no-scroll');
      $('.lb-close', lb).focus();
    };
    const close = () => {
      lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('no-scroll');
      if (lastFocus) lastFocus.focus();
    };
    const go = (d) => { const n = visible().length; idx = (idx + d + n) % n; viewIdx = 0; render(); };
    cards.forEach((c) => {
      $$('[data-open]', c).forEach((t) => t.addEventListener('click', (e) => { e.preventDefault(); open(c); }));
    });
    thumbs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { viewIdx = +b.dataset.i; render(); } });
    $('.lb-close', lb).addEventListener('click', close);
    $('.lb-nav.prev', lb).addEventListener('click', () => go(-1));
    $('.lb-nav.next', lb).addEventListener('click', () => go(1));
    document.addEventListener('keydown', (e) => {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'Tab') {
        const f = $$('button, a[href]', lb).filter((x) => x.offsetParent !== null);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
    // Lupa: clic para acercar, mover para recorrer
    const setOrigin = (e) => {
      const r = zoom.getBoundingClientRect();
      zoom.style.setProperty('--zx', `${((e.clientX - r.left) / r.width) * 100}%`);
      zoom.style.setProperty('--zy', `${((e.clientY - r.top) / r.height) * 100}%`);
    };
    zoom.addEventListener('click', (e) => { setOrigin(e); zoom.classList.toggle('is-zoomed'); });
    zoom.addEventListener('mousemove', (e) => { if (zoom.classList.contains('is-zoomed')) setOrigin(e); });
    // Deslizar en celular
    let sx = null;
    zoom.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
    zoom.addEventListener('touchend', (e) => {
      if (sx === null || zoom.classList.contains('is-zoomed')) return;
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      sx = null;
    });
  }

  /* ---------- Carrito (solo en páginas con <body data-cart>) ---------- */
  if (document.body.hasAttribute('data-cart')) {
    const KEY = 'syj-cart';
    // Precios por cantidad. Cada grupo suma las unidades de todos sus modelos y el precio por
    // unidad sale de ese total. tiers = [desde cuántas unidades, precio ARS por unidad].
    // start = unidades que suma cada "Agregar al carrito"; step = cuánto suman/restan − y + en el carrito.
    const GROUPS = [
      { match: (ref) => ref.startsWith('CM-'), label: 'Cajas de medias', min: 100, start: 10, step: 10,
        tiers: [[100, 600], [500, 480], [1000, 400]],
        // special = modelos con su propia lista de precios; suman unidades con el resto del grupo
        special: { refs: ['CM-01', 'CM-02', 'CM-03'], note: 'Laca UV', tiers: [[100, 600], [500, 490], [1000, 420]] },
        help: 'El precio es por el total: podés combinar modelos. Con laca UV: $600 (100 u.), $490 (500 u.) y $420 c/u (1.000 u.).' },
      { match: (ref) => ['CB-02', 'CB-04'].includes(ref), label: 'Cajas de boxer 12 × 12 × 3,5 cm', min: 1000, start: 1000, step: 100,
        tiers: [[1000, 135], [10000, 130]],
        help: 'El precio es por el total: podés combinar estos modelos. Venta a partir de 1.000 unidades.' },
      { match: (ref) => ['CB-01', 'CB-03', 'CB-05', 'CB-06', 'CB-07', 'CB-08'].includes(ref), label: 'Cajas de boxer 12,5 × 15 × 4,5 cm', min: 1000, start: 1000, step: 100,
        tiers: [[1000, 190], [10000, 180]],
        help: 'El precio es por el total: podés combinar estos modelos. Venta a partir de 1.000 unidades.' },
      { match: (ref) => ref === 'CA-01', label: 'Caja de ajuar con tu logo', min: 1000, start: 1000, step: 100,
        tiers: [[1000, 680]], help: 'Venta a partir de 1.000 unidades.' },
      { match: (ref) => ref === 'CA-02', label: 'Caja cuadrada con tu logo', min: 1000, start: 1000, step: 100,
        tiers: [[1000, 460]], help: 'Venta a partir de 1.000 unidades.' },
      { match: (ref) => ref === 'CA-03', label: 'Caja con manija con tu logo', min: 1000, start: 1000, step: 100,
        tiers: [[1000, 750]], help: 'Venta a partir de 1.000 unidades.' },
      { match: (ref) => ref === 'MP-03', label: 'Caja de sahumerios', min: 1000, start: 1000, step: 100,
        tiers: [[1000, 140]], help: 'Venta a partir de 1.000 unidades.' }
    ];
    const groupOf = (ref) => GROUPS.find((g) => g.match(String(ref))) || null;
    // Mínimo por modelo y medida (cada medida se cuenta por separado)
    const ITEM_RULES = {
      'B-01': { min: 1000, start: 1000, step: 100 },
      'B-02': { min: 1000, start: 1000, step: 100 }
    };
    const ruleOf = (ref) => ITEM_RULES[String(ref)] || null;
    const stepOf = (ref) => { const g = groupOf(ref), r = ruleOf(ref); return g ? g.step : r ? r.step : 1; };
    const startOf = (ref) => { const g = groupOf(ref), r = ruleOf(ref); return g ? g.start : r ? r.start : 1; };
    const specialOf = (g, ref) => (g && g.special && g.special.refs.includes(String(ref)) ? g.special : null);
    const unitOf = (x, it) => { const sp = specialOf(x.g, it.ref); return sp ? unitFor(sp, x.total) : x.unit; };
    const unitFor = (g, q) => g.tiers.reduce((p, [from, price]) => (q >= from ? price : p), g.tiers[0][1]);
    const nextTier = (g, q) => g.tiers.find(([from]) => from > q);
    const money = (n) => '$' + Math.round(n).toLocaleString('es-AR');
    const num = (n) => Number(n).toLocaleString('es-AR');
    const fixQty = (q) => Math.max(1, Math.floor(+q) || 1);
    // Precio por unidad de un producto con medida (null si no tiene precio cargado)
    const parsePrice = (p) => {
      if (p === null || p === undefined || String(p).trim() === '' || String(p).trim() === '#') return null;
      const n = Number(String(p).replace(/[$\s.]/g, '').replace(',', '.'));
      return Number.isFinite(n) && n > 0 ? n : null;
    };
    const normSizes = (raw) => (raw || [])
      .map((x) => (x && typeof x === 'object' ? { medida: String(x.medida ?? '').trim(), precio: x.precio ?? null } : { medida: String(x ?? '').trim(), precio: null }))
      .filter((x) => x.medida !== '');
    const liveSizes = (ref) => normSizes((window.SYJ_MEDIDAS || {})[ref]);
    const hasSizes = (ref) => liveSizes(ref).length > 0;
    // Medidas de un producto del carrito: las de la página si están, si no las que se guardaron al agregarlo
    const sizeList = (it) => { const live = liveSizes(it.ref); return live.length ? live : normSizes(it.sizes); };
    const setSize = (it, medida) => {
      const o = sizeList(it).find((x) => x.medida === medida);
      it.size = medida; const pr = parsePrice(o ? o.precio : null);
      if (pr) it.price = pr; else delete it.price;
    };
    const label = (it) => `${it.name}${it.size ? ` · ${it.size}` : ''}`;
    const esc = (t) => String(t).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const load = () => {
      try {
        const a = JSON.parse(store.get(KEY)) || [];
        a.forEach((it) => { it.qty = fixQty(it.qty); if (it.size && liveSizes(it.ref).length) { it.sizes = liveSizes(it.ref); setSize(it, it.size); } });
        return a;
      } catch (e) { return []; }
    };
    let items = load();
    const save = () => store.set(KEY, JSON.stringify(items));
    const groupTotal = (g) => items.filter((it) => groupOf(it.ref) === g).reduce((n, it) => n + it.qty, 0);
    // Resumen del carrito: grupos con precio (con sus modelos) y modelos a cotizar
    const summary = () => {
      const groups = GROUPS.map((g) => {
        const rows = []; items.forEach((it, i) => { if (groupOf(it.ref) === g) rows.push([it, i]); });
        const total = rows.reduce((n, [it]) => n + it.qty, 0), unit = unitFor(g, total);
        const sum = rows.reduce((n, [it]) => n + unitOf({ g, unit, total }, it) * it.qty, 0);
        const tiered = rows.some(([it]) => !specialOf(g, it.ref)), special = rows.some(([it]) => specialOf(g, it.ref));
        return { g, rows, total, unit, sum, tiered, special, ok: total >= g.min };
      }).filter((x) => x.rows.length);
      const priced = [], others = [];
      items.forEach((it, i) => { if (!groupOf(it.ref)) (it.price ? priced : others).push([it, i]); });
      const pricedSum = priced.reduce((n, [it]) => n + it.price * it.qty, 0);
      const itemShort = items.filter((it) => !groupOf(it.ref) && ruleOf(it.ref) && it.qty < ruleOf(it.ref).min)
        .map((it) => ({ g: { min: ruleOf(it.ref).min }, total: it.qty }));
      return { groups, priced, others, sum: groups.reduce((n, x) => n + x.sum, 0) + pricedSum, short: groups.filter((x) => !x.ok).concat(itemShort) };
    };
    const bagIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h12l-1 13H7L6 7z"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/></svg>';

    // Botón flotante
    const fab = document.createElement('button');
    fab.type = 'button'; fab.className = 'cart-fab'; fab.setAttribute('aria-label', 'Abrir carrito');
    fab.innerHTML = `${bagIcon}<span class="cart-count" aria-hidden="true">0</span>`;
    document.body.appendChild(fab);

    // Panel lateral
    const drawer = document.createElement('div');
    drawer.className = 'cart-drawer'; drawer.setAttribute('aria-hidden', 'true');
    drawer.innerHTML = `
      <div class="cart-backdrop" data-cart-close></div>
      <aside class="cart-panel" role="dialog" aria-modal="true" aria-label="Carrito">
        <header class="cart-head">
          <h2>Tu pedido <span class="cart-head-count"></span></h2>
          <button type="button" class="circle-btn cart-close" data-cart-close aria-label="Cerrar carrito"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        </header>
        <div class="cart-body">
          <ul class="cart-list"></ul>
          <div class="cart-empty">${bagIcon}<p>Tu carrito está vacío.</p><span>Agregá productos y te enviamos el pedido por WhatsApp.</span></div>
        </div>
        <footer class="cart-foot">
          <div class="cart-total"><span class="cart-total-label">Total</span><strong></strong></div>
          <p class="cart-total-note"></p>
          <label class="cart-note-label" for="cart-note">Comentarios <small>(opcional)</small></label>
          <textarea id="cart-note" class="cart-note" rows="2" placeholder="Ej.: con mi logo, colores, fecha de entrega…"></textarea>
          <a class="btn btn-wa cart-send" href="#" target="_blank" rel="noopener">Enviar pedido por WhatsApp</a>
          <button type="button" class="cart-clear">Vaciar carrito</button>
          <p class="cart-legal">No se cobra nada ahora: te confirmamos el pedido y el plazo de entrega por WhatsApp.</p>
        </footer>
      </aside>`;
    document.body.appendChild(drawer);
    const list = $('.cart-list', drawer), note = $('.cart-note', drawer), send = $('.cart-send', drawer);

    // Aviso "agregado"
    const toast = document.createElement('div');
    toast.className = 'cart-toast'; toast.setAttribute('role', 'status');
    document.body.appendChild(toast);
    let toastTimer;
    const notify = (msg) => { toast.textContent = msg; toast.classList.add('is-on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('is-on'), 2400); };

    const message = () => {
      const s = summary();
      let msg = 'Hola SyJ Pack, quiero hacer este pedido:';
      s.groups.forEach((x) => {
        const one = new Set(x.rows.map(([it]) => unitOf(x, it))).size === 1;
        const u0 = unitOf(x, x.rows[0][0]);
        msg += `\n\n${x.g.label} (${num(x.total)} u.${one ? ` a ${money(u0)} c/u` : ''}):\n`;
        msg += x.rows.map(([it]) => `• ${num(it.qty)} × ${it.name} (${it.ref}) — ${money(unitOf(x, it) * it.qty)}${one ? '' : ` (${money(unitOf(x, it))} c/u${specialOf(x.g, it.ref) ? ', ' + specialOf(x.g, it.ref).note : ''})`}`).join('\n');
        if (s.groups.length > 1) msg += `\nSubtotal: ${money(x.sum)}`;
      });
      if (s.priced.length) {
        msg += '\n\n' + s.priced.map(([it]) => `• ${num(it.qty)} × ${label(it)} (${it.ref}) — ${money(it.price * it.qty)} (${money(it.price)} c/u)`).join('\n');
      }
      const totalCount = s.groups.length + s.priced.length;
      if (totalCount) msg += `\n\nTotal: ${money(s.sum)}`;
      if (s.others.length) {
        msg += totalCount ? '\n\nOtros modelos (a cotizar):\n' : '\n';
        msg += s.others.map(([it]) => `• ${num(it.qty)} × ${label(it)} (${it.ref})`).join('\n');
      }
      if (note.value.trim()) msg += `\n\nComentarios: ${note.value.trim()}`;
      return msg;
    };
    const qtyControl = (it, i, step) => `
            <div class="cart-qty">
              <button type="button" data-act="dec" data-i="${i}" aria-label="Restar ${step}">−</button>
              <input type="number" min="1" inputmode="numeric" value="${it.qty}" data-i="${i}" aria-label="Cantidad de ${esc(it.name)}">
              <button type="button" data-act="inc" data-i="${i}" aria-label="Sumar ${step}">+</button>
            </div>`;
    const sizePick = (it, i) => {
      const opts = sizeList(it);
      if (!opts.some((o) => o.medida === it.size)) opts.unshift({ medida: it.size, precio: it.price || null });
      return `
            <div class="cart-size">
              <label for="cart-size-${i}">Medida</label>
              <select id="cart-size-${i}" data-size-i="${i}">${opts.map((o) => { const pr = parsePrice(o.precio); return `<option value="${esc(o.medida)}"${o.medida === it.size ? ' selected' : ''}>${esc(o.medida)}${pr ? ` · ${money(pr)} c/u` : ''}</option>`; }).join('')}</select>
            </div>`;
    };
    const minNote = (it) => {
      const r = ruleOf(it.ref); if (!r || groupOf(it.ref)) return '';
      return it.qty < r.min
        ? `<span class="cart-min is-short">Te faltan ${num(r.min - it.qty)} u. para el mínimo de ${num(r.min)} por medida</span>`
        : `<span class="cart-min">Mínimo ${num(r.min)} u. por medida</span>`;
    };
    const itemRow = (it, i, x) => `
        <li class="cart-item${x || it.price ? ' is-priced' : ''}">
          <img src="${esc(it.thumb)}" alt="" loading="lazy">
          <div class="cart-info">
            <span class="card-ref">REF. ${esc(it.ref)}</span>
            <strong>${esc(it.name)}</strong>
            ${it.size ? sizePick(it, i) : ''}
            ${x
              ? `<div class="cart-row">${qtyControl(it, i, x.g.step)}<span class="cart-unit">u.</span><span class="cart-line-total">${money(unitOf(x, it) * it.qty)}</span></div>${specialOf(x.g, it.ref) ? `<span class="cart-min">${esc(specialOf(x.g, it.ref).note)} · ${money(unitOf(x, it))} c/u</span>` : ''}`
              : it.price
                ? `<div class="cart-row">${qtyControl(it, i, stepOf(it.ref))}<span class="cart-unit">u.</span><span class="cart-line-total">${money(it.price * it.qty)}</span></div>`
                : qtyControl(it, i, stepOf(it.ref))}
            ${minNote(it)}
          </div>
          <button type="button" class="cart-remove" data-act="del" data-i="${i}" aria-label="Quitar ${esc(it.name)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        </li>`;
    const groupHead = (x, gi) => {
      const { g, total, unit, ok, tiered, special } = x, nx = nextTier(g, total);
      const spPrice = (q) => (g.special ? unitFor(g.special, q) : null);
      const goal = nx ? nx[0] : g.tiers[g.tiers.length - 1][0];
      const pct = Math.min(100, (total / goal) * 100);
      const last = g.tiers.length - 1;
      const activeFrom = ok ? g.tiers.filter(([from]) => total >= from).pop()[0] : null;
      const chips = g.tiers.map(([from, price], k) => {
        const reached = total >= from;
        const label = `${num(from)}${k === last ? '+' : ''} u.`;
        const exact = total === from;
        return `<button type="button" class="cart-tier${from === activeFrom ? ' is-active' : ''}${reached ? ' is-reached' : ''}" data-act="fill" data-g="${gi}" data-q="${from}" ${exact ? 'disabled' : ''} aria-label="${exact ? `${label}: ${money(price)} por unidad` : `${total < from ? 'Completar' : 'Bajar'} a ${num(from)} unidades: ${money(price)} por unidad`}"><b>${label}</b>${tiered ? `<span>${money(price)} c/u</span>` : ''}${special ? `<span>${tiered ? g.special.note + ' ' : ''}${money(spPrice(from))}${tiered ? '' : ' c/u'}</span>` : ''}</button>`;
      }).join('');
      const hint = !ok
        ? `Te faltan ${num(g.min - total)} u. para el mínimo de ${num(g.min)}`
        : nx ? `Sumá ${num(nx[0] - total)} u. más y pagás ${[tiered ? money(nx[1]) : '', special ? `${money(spPrice(nx[0]))}${tiered ? ' con ' + g.special.note.replace(/^L/, 'l') : ''}` : ''].filter(Boolean).join(' / ')} c/u` : (g.tiers.length > 1 ? 'Ya tenés el mejor precio' : 'Mínimo alcanzado');
      return `
        <li class="cart-group${ok ? '' : ' is-short'}">
          <div class="cart-group-top"><strong>${g.label}</strong><span>${num(total)} u.${ok ? ` · ${[tiered ? money(unit) : '', special ? `${money(spPrice(total))}${tiered ? ' UV' : ''}` : ''].filter(Boolean).join(' / ')} c/u` : ''}</span></div>
          <div class="cart-bar" aria-hidden="true"><i style="width:${pct}%"></i></div>
          <span class="cart-hint">${hint}</span>
          <div class="cart-tiers" role="group" aria-label="Precio según el total" style="grid-template-columns:repeat(${Math.max(g.tiers.length, 2)},1fr)">${chips}</div>
          ${g.help ? `<p class="cart-group-help">${g.help}</p>` : ''}
        </li>`;
    };
    const render = () => {
      const n = items.length, s = summary();
      $('.cart-count', fab).textContent = n > 99 ? '99+' : n;
      fab.classList.toggle('has-items', n > 0);
      fab.setAttribute('aria-label', n ? `Abrir carrito (${n} ${n === 1 ? 'modelo' : 'modelos'})` : 'Abrir carrito');
      $('.cart-head-count', drawer).textContent = n ? `· ${n} ${n === 1 ? 'modelo' : 'modelos'}` : '';
      drawer.classList.toggle('is-empty', !n);
      let html = '';
      s.groups.forEach((x) => { html += groupHead(x, GROUPS.indexOf(x.g)) + x.rows.map(([it, i]) => itemRow(it, i, x)).join(''); });
      html += s.priced.map(([it, i]) => itemRow(it, i, null)).join('');
      const totalCount = s.groups.length + s.priced.length;
      if (s.others.length) {
        if (totalCount) html += '<li class="cart-sub">Otros modelos · a cotizar</li>';
        html += s.others.map(([it, i]) => itemRow(it, i, null)).join('');
      }
      list.innerHTML = html;
      drawer.classList.toggle('has-total', totalCount > 0);
      $('.cart-total strong', drawer).textContent = money(s.sum);
      $('.cart-total-note', drawer).textContent = totalCount && s.others.length ? `+ ${s.others.length} ${s.others.length === 1 ? 'modelo' : 'modelos'} a cotizar por WhatsApp` : '';
      const blocked = s.short.length > 0;
      send.classList.toggle('is-disabled', blocked);
      send.setAttribute('aria-disabled', String(blocked));
      send.textContent = !blocked ? 'Enviar pedido por WhatsApp'
        : s.short.length === 1 ? `Faltan ${num(s.short[0].g.min - s.short[0].total)} u. para el mínimo` : 'Completá los mínimos del pedido';
      send.href = n && !blocked ? waLink(message()) : '#';
    };
    const add = (d, size) => {
      if (d.cart === false) return;
      const g = groupOf(d.ref);
      const sz = size && size.medida ? String(size.medida) : '';
      const found = items.find((it) => it.ref === d.ref && (it.size || '') === sz);
      if (found) found.qty += startOf(d.ref);
      else {
        const it = { ref: d.ref, name: d.name, thumb: (d.views[0] || {}).thumb || '', qty: startOf(d.ref) };
        if (sz) { it.sizes = liveSizes(d.ref); setSize(it, sz); if (!it.price) { const pr = parsePrice(size.precio); if (pr) it.price = pr; } }
        items.push(it);
      }
      save(); render();
      fab.classList.remove('bump'); void fab.offsetWidth; fab.classList.add('bump');
      if (!g && ruleOf(d.ref)) { const q = (found || items[items.length - 1]).qty; return notify(`${d.name}${sz ? ` (${sz})` : ''} agregado · ${num(q)} u.`); }
      if (!g) return notify(`${d.name}${sz ? ` (${sz})` : ''} agregado al carrito`);
      const t = groupTotal(g);
      notify(t < g.min ? `${d.name} agregado · llevás ${num(t)} de ${num(g.min)} u.` : `${d.name} agregado · ${num(t)} u. en total`);
    };
    // Lleva el total del grupo a "q": si falta, lo reparte entre sus modelos; si sobra, baja cada modelo en proporción
    const fill = (g, q) => {
      const rows = items.filter((it) => groupOf(it.ref) === g), total = groupTotal(g), rest = q - total;
      if (!rows.length || rest === 0) return;
      if (rest < 0) {
        const chunk = q % g.step === 0 && rows.every((it) => it.qty % g.step === 0) && q >= rows.length * g.step ? g.step : 1;
        const next = rows.map((it) => Math.max(chunk, Math.floor((it.qty * q) / total / chunk) * chunk));
        let diff = q - next.reduce((n, v) => n + v, 0);
        const order = rows.map((it, k) => k).sort((a, b) => rows[b].qty - rows[a].qty);
        for (let guard = 0; diff !== 0 && guard < 100000; guard++) {
          if (diff > 0) { next[order[guard % order.length]] += chunk; diff -= chunk; }
          else { const k = order.find((j) => next[j] - chunk >= chunk); if (k === undefined) break; next[k] -= chunk; diff += chunk; }
        }
        rows.forEach((it, k) => { it.qty = next[k]; });
        return;
      }
      const chunk = rest % g.step === 0 ? g.step : 1, parts = rest / chunk;
      const per = Math.floor(parts / rows.length), extra = parts % rows.length;
      rows.forEach((it, k) => { it.qty += (per + (k < extra ? 1 : 0)) * chunk; });
    };

    let lastFocus = null;
    const openCart = () => {
      lastFocus = document.activeElement;
      items = load(); render();
      drawer.classList.add('is-open'); drawer.setAttribute('aria-hidden', 'false');
      document.body.classList.add('no-scroll');
      $('.cart-close', drawer).focus();
    };
    const closeCart = () => {
      drawer.classList.remove('is-open'); drawer.setAttribute('aria-hidden', 'true');
      if (!(lb && lb.classList.contains('is-open'))) document.body.classList.remove('no-scroll');
      if (lastFocus) lastFocus.focus();
    };
    fab.addEventListener('click', openCart);
    $$('[data-cart-close]', drawer).forEach((b) => b.addEventListener('click', closeCart));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && drawer.classList.contains('is-open')) { e.stopImmediatePropagation(); closeCart(); } }, true);

    list.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-act]'); if (!b) return;
      if (b.dataset.act === 'fill') { fill(GROUPS[+b.dataset.g], +b.dataset.q); save(); render(); return; }
      const i = +b.dataset.i, it = items[i]; if (!it) return;
      const step = stepOf(it.ref);
      if (b.dataset.act === 'inc') it.qty += step;
      if (b.dataset.act === 'dec') it.qty = fixQty(it.qty - step);
      if (b.dataset.act === 'del') items.splice(i, 1);
      save(); render();
    });
    list.addEventListener('change', (e) => {
      const sel = e.target.closest('select[data-size-i]');
      if (sel) {
        const i = +sel.dataset.sizeI, it = items[i]; if (!it) return;
        const dup = items.findIndex((x, k) => k !== i && x.ref === it.ref && (x.size || '') === sel.value);
        if (dup >= 0) { items[dup].qty += it.qty; items.splice(i, 1); notify('Ya tenías esa medida: sumamos las cantidades'); }
        else setSize(it, sel.value);
        save(); render(); return;
      }
      const inp = e.target.closest('input[data-i]'); if (!inp) return;
      const it = items[+inp.dataset.i]; if (!it) return;
      it.qty = fixQty(inp.value);
      save(); render();
    });
    note.addEventListener('input', () => { if (items.length && !send.classList.contains('is-disabled')) send.href = waLink(message()); });
    send.addEventListener('click', (e) => { if (!items.length || send.classList.contains('is-disabled')) e.preventDefault(); });
    $('.cart-clear', drawer).addEventListener('click', () => { items = []; save(); render(); });

    // Botón en cada tarjeta
    $$('.product-card').forEach((card) => {
      const actions = $('.card-actions', card); if (!actions || JSON.parse(card.dataset.product).cart === false) return;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn btn-orange btn-sm card-add';
      b.innerHTML = `${bagIcon}Agregar al carrito`;
      b.addEventListener('click', () => {
        const d = JSON.parse(card.dataset.product);
        const opener = $('[data-open]', card);
        if (hasSizes(d.ref) && opener) { opener.click(); notify('Elegí la medida y tocá "Agregar al carrito"'); return; }
        add(d);
      });
      actions.prepend(b);
    });
    // Botón en el detalle del producto
    if (lb) {
      const la = $('.lb-actions', lb);
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn btn-orange lb-add';
      b.innerHTML = `${bagIcon}Agregar al carrito`;
      b.addEventListener('click', () => {
        if (!lb.currentProduct) return;
        if (lb.hasSizes && !lb.currentSize) {
          notify('Elegí una medida para agregarla al carrito');
          const sizes = $('.lb-sizes', lb);
          if (sizes) { sizes.classList.remove('is-needed'); void sizes.offsetWidth; sizes.classList.add('is-needed'); sizes.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
          return;
        }
        add(lb.currentProduct, lb.currentSize);
      });
      la.prepend(b);
    }
    // Si se agrega desde otra pestaña, mantener el contador al día
    window.addEventListener('storage', (e) => { if (e.key === KEY) { items = load(); render(); } });
    render();
  }

  /* ---------- Burbuja del WhatsApp flotante ---------- */
  const wa = $('.whatsapp-float');
  if (wa && !store.get('syj-bubble')) {
    setTimeout(() => { wa.classList.add('show-bubble'); store.set('syj-bubble', '1'); }, 6000);
    setTimeout(() => wa.classList.remove('show-bubble'), 12000);
  }

  /* ---------- Año del footer ---------- */
  const y = $('#year');
  if (y) y.textContent = new Date().getFullYear();
})();
