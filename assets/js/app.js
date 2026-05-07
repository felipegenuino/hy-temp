/* ============================================================
   HY · ALTERNATIVA-1 — APP CORE
   Lenis · GSAP · ScrollTrigger · header · cursor · reveal
   prefers-reduced-motion sempre tem prioridade.
   ============================================================ */
(function () {
  'use strict';

  const PREFERS_REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HAS_FINE_POINTER = window.matchMedia('(pointer: fine)').matches;

  // ============================================================
  // 1. LENIS — smooth scroll
  // ============================================================
  let lenis = null;
  function initLenis() {
    if (PREFERS_REDUCED) return null;
    if (typeof Lenis === 'undefined') return null;
    lenis = new Lenis({
      lerp: 0.1,            // interpolação suave (0.06 = preguiçoso, 0.15 = quase nativo)
      smoothWheel: true,
      wheelMultiplier: 1.1,
      touchMultiplier: 1.6,
      infinite: false,
      syncTouch: false,
    });

    // CRÍTICO: roda Lenis em UM ÚNICO loop. Se GSAP existe, usa o ticker dele
    // (evita double-RAF que causa stutter). Senão, RAF nativo.
    if (window.gsap && window.ScrollTrigger) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      function raf(time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
      }
      requestAnimationFrame(raf);
    }

    return lenis;
  }

  // ============================================================
  // 2. GSAP — defaults + ScrollTrigger
  // ============================================================
  function initGsap() {
    if (typeof gsap === 'undefined') return;
    if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
    gsap.defaults({ ease: 'expo.out', duration: 0.9 });
  }

  // ============================================================
  // 3. HEADER — scroll behavior
  // ============================================================
  function initHeader() {
    const header = document.querySelector('[data-header]');
    if (!header) return;
    let lastY = window.scrollY;
    const threshold = 24;

    function update() {
      const y = window.scrollY;
      header.classList.toggle('is-scrolled', y > 8);

      const delta = y - lastY;
      if (Math.abs(delta) > 4) {
        if (y > 240 && delta > 0) header.classList.add('is-hidden');
        else header.classList.remove('is-hidden');
        lastY = y;
      }
    }
    update();
    window.addEventListener('scroll', update, { passive: true });
  }

  // ============================================================
  // 4. MENU MOBILE
  // ============================================================
  function initMenu() {
    const toggle = document.querySelector('[data-menu-toggle]');
    const overlay = document.querySelector('[data-menu-overlay]');
    if (!toggle || !overlay) return;

    let open = false;
    let lastFocus = null;

    function setOpen(state) {
      open = state;
      toggle.setAttribute('aria-expanded', String(state));
      overlay.setAttribute('data-open', String(state));
      document.body.classList.toggle('is-locked', state);
      if (state) {
        lastFocus = document.activeElement;
        if (lenis) lenis.stop();
        const firstLink = overlay.querySelector('a, button');
        if (firstLink) firstLink.focus({ preventScroll: true });
      } else {
        if (lenis) lenis.start();
        if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
      }
    }

    toggle.addEventListener('click', () => setOpen(!open));

    overlay.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => setOpen(false));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && open) setOpen(false);
    });
  }

  // ============================================================
  // 5. CURSOR (desktop fine pointer apenas)
  // ============================================================
  function initCursor() {
    if (!HAS_FINE_POINTER || PREFERS_REDUCED) return;
    const cursor = document.createElement('div');
    cursor.className = 'cursor';
    cursor.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cursor);

    let x = 0, y = 0, tx = 0, ty = 0;
    function move(e) {
      tx = e.clientX;
      ty = e.clientY;
      cursor.classList.add('is-active');
    }
    function loop() {
      x += (tx - x) * 0.18;
      y += (ty - y) * 0.18;
      cursor.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      requestAnimationFrame(loop);
    }
    document.addEventListener('mousemove', move, { passive: true });
    document.addEventListener('mouseleave', () => cursor.classList.remove('is-active'));
    requestAnimationFrame(loop);

    // Hover em interativos
    const HOVERABLE = 'a, button, [role="button"], [data-cursor-hover], input, textarea, select';
    document.body.addEventListener('mouseover', (e) => {
      if (e.target.closest(HOVERABLE)) cursor.classList.add('is-hover');
    });
    document.body.addEventListener('mouseout', (e) => {
      if (e.target.closest(HOVERABLE)) cursor.classList.remove('is-hover');
    });
  }

  // ============================================================
  // 6. SCROLL PROGRESS
  // ============================================================
  function initScrollProgress() {
    const bar = document.querySelector('[data-scroll-bar]');
    if (!bar) return;
    function update() {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max <= 0 ? 0 : (window.scrollY / max) * 100;
      bar.style.width = pct + '%';
    }
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
  }

  // ============================================================
  // 7. REVEAL ON SCROLL — IntersectionObserver
  // ============================================================
  function initReveal() {
    const els = document.querySelectorAll('.reveal');
    if (!els.length) return;
    if (PREFERS_REDUCED) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const el = entry.target;
          const delay = parseInt(el.dataset.revealDelay || '0', 10);
          if (delay > 0) {
            setTimeout(() => el.classList.add('is-visible'), delay);
          } else {
            el.classList.add('is-visible');
          }
          io.unobserve(el);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    els.forEach((el) => io.observe(el));
  }

  // ============================================================
  // 8. SUBSTITUIÇÃO DA BRAND (signature lockup ou só symbol)
  // ============================================================
  async function injectBrand(selector, src) {
    const targets = document.querySelectorAll(selector);
    if (!targets.length) return;
    try {
      const res = await fetch(src);
      if (!res.ok) return;
      const text = await res.text();
      const match = text.match(/<svg[\s\S]*<\/svg>/);
      if (!match) return;
      targets.forEach((el) => {
        el.innerHTML = match[0];
        const svg = el.querySelector('svg');
        if (svg) {
          svg.removeAttribute('width');
          svg.removeAttribute('height');
          svg.setAttribute('aria-hidden', 'true');
          svg.setAttribute('focusable', 'false');
        }
      });
    } catch (e) { /* silently fail */ }
  }
  async function injectBrandSignature() {
    await Promise.all([
      injectBrand('[data-brand-signature]', 'assets/brand/brand-signature.svg'),
      injectBrand('[data-brand-symbol]',    'assets/brand/brand-symbol.svg'),
    ]);
  }

  // ============================================================
  // 8.5 TOC — componente genérico de navegação interna
  // Uso:
  //   const tocEl = document.querySelector('[data-toc]');
  //   const toc = HY.toc.create(tocEl);
  //   // extensão opcional pra ranges pinned (slider/galeria):
  //   toc.registerPinnedRange({
  //     parentTarget: '#empreendimentos',
  //     itemTargets:  ['#emp-arbor', '#emp-piemonte', ...],
  //     getRange:    () => ({ start, end }),         // scrollY range
  //     getActiveSub:() => '#emp-arbor',             // sub-item ativo dentro do range
  //     getScrollYFor: (sel) => Y                    // pra click navegar até o item
  //   });
  // ============================================================
  function createToc(tocEl) {
    if (!tocEl) return null;
    const items = Array.from(tocEl.querySelectorAll('[data-toc-target]'));
    if (!items.length) return null;

    const pinnedRanges = [];

    function topAbs(el) {
      let t = 0, e = el;
      while (e) { t += e.offsetTop || 0; e = e.offsetParent; }
      if (t === 0) t = el.getBoundingClientRect().top + window.scrollY;
      return t;
    }

    function update() {
      const offset = window.innerHeight * 0.35;
      const y = window.scrollY + offset;

      // Ignora targets que estão dentro de pinned ranges (eles têm lógica própria)
      const pinnedTargets = new Set();
      pinnedRanges.forEach(r => r.itemTargets.forEach(s => pinnedTargets.add(s)));

      let active = '__top';
      items.forEach((it) => {
        const sel = it.dataset.tocTarget;
        if (sel === '__top') return;
        if (pinnedTargets.has(sel)) return;
        const s = document.querySelector(sel);
        if (!s) return;
        const top = topAbs(s);
        if (top <= y) active = sel;
      });

      // Pinned ranges: dentro do range, ativa parent + sub-item
      pinnedRanges.forEach((r) => {
        const range = typeof r.getRange === 'function' ? r.getRange() : null;
        if (!range || range.start == null || range.end == null) return;
        if (window.scrollY >= range.start && window.scrollY <= range.end) {
          if (r.parentTarget) active = r.parentTarget;
          const sub = typeof r.getActiveSub === 'function' ? r.getActiveSub() : null;
          if (sub) active = sub;
        }
      });

      let changed = false;
      items.forEach((it) => {
        const becomes = it.dataset.tocTarget === active;
        const was = it.classList.contains('is-active');
        if (becomes !== was) changed = true;
        it.classList.toggle('is-active', becomes);
      });

      // Mobile: rola TOC horizontal pra centralizar item ativo
      if (changed && window.matchMedia('(max-width: 759px)').matches) {
        const a = tocEl.querySelector('.emp-toc__item.is-active');
        if (a) a.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }

    function goToTarget(sel) {
      const lenisInst = window.HY && window.HY.lenis && window.HY.lenis();

      if (sel === '__top') {
        if (lenisInst) lenisInst.scrollTo(0, { duration: 1.4 });
        else window.scrollTo({ top: 0, behavior: PREFERS_REDUCED ? 'auto' : 'smooth' });
        return;
      }

      // Sub-item de pinned range — usa getScrollYFor se fornecido
      const range = pinnedRanges.find(r => r.itemTargets.includes(sel));
      if (range && typeof range.getScrollYFor === 'function') {
        const targetY = range.getScrollYFor(sel);
        if (targetY != null) {
          if (lenisInst) lenisInst.scrollTo(targetY, { duration: 1.5 });
          else window.scrollTo({ top: targetY, behavior: PREFERS_REDUCED ? 'auto' : 'smooth' });
          return;
        }
      }

      const target = document.querySelector(sel);
      if (!target) return;
      if (lenisInst) lenisInst.scrollTo(target, { offset: -80, duration: 1.4 });
      else target.scrollIntoView({ behavior: PREFERS_REDUCED ? 'auto' : 'smooth', block: 'start' });
    }

    // Click handler
    items.forEach((item) => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        goToTarget(item.dataset.tocTarget);
        if (window.matchMedia('(max-width: 759px)').matches) {
          item.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        }
      });
    });

    // Intro: TOC nasce expandido por ~2.5s
    tocEl.classList.add('is-intro');
    setTimeout(() => tocEl.classList.remove('is-intro'), 2500);

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);

    return {
      update,
      goToTarget,
      registerPinnedRange(range) {
        pinnedRanges.push(range);
        update();
      },
    };
  }

  // ============================================================
  // 8.6 TOC.mount — gera o TOC automaticamente a partir de headings
  // Uso típico (página content-driven, ex: blog post):
  //   HY.toc.mount({ scope: 'article.post' });
  //
  // Opções:
  //   scope:      seletor ou Element pra varrer (default: 'main')
  //   headings:   seletor dos headings a virar items (default: 'h2, h3')
  //   container:  onde injetar — se não existir, cria <aside data-toc> no body
  //   topItem:    label do item Topo (default: 'Topo' · false desabilita)
  //   exclude:    seletor de headings ignorados (default: '[data-toc-skip]')
  //   ariaLabel:  aria-label do <aside> quando criado
  //
  // Override por heading (markup do conteúdo):
  //   data-toc-skip      — ignora esse heading
  //   data-toc-label="X" — usa "X" como label do item
  //   data-toc-id="x"    — força id custom (em vez de slugify)
  //
  // Retorna a mesma API de HY.toc.create() — pode chamar registerPinnedRange.
  // ============================================================
  function mountToc(options) {
    const opts = Object.assign({
      scope: 'main',
      headings: 'h2, h3',
      container: '[data-toc]',
      topItem: 'Topo',
      exclude: '[data-toc-skip]',
      ariaLabel: 'Navegação interna da página',
    }, options || {});

    const scopeEl = typeof opts.scope === 'string'
      ? document.querySelector(opts.scope)
      : opts.scope;
    if (!scopeEl) return null;

    let container = typeof opts.container === 'string'
      ? document.querySelector(opts.container)
      : opts.container;
    if (!container) {
      container = document.createElement('aside');
      container.className = 'emp-toc';
      container.setAttribute('data-toc', '');
      container.setAttribute('aria-label', opts.ariaLabel);
      document.body.appendChild(container);
    } else if (!container.classList.contains('emp-toc')) {
      container.classList.add('emp-toc');
    }

    // Pool de IDs já usados na página pra evitar colisão na geração de slug
    const usedIds = new Set();
    document.querySelectorAll('[id]').forEach(el => usedIds.add(el.id));

    function slugify(text) {
      return (text || '')
        .toString()
        .normalize('NFD').replace(/[\̀-\ͯ]/g, '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-+|-+$)/g, '') || 'section';
    }
    function uniqueId(base) {
      let id = base;
      let i = 2;
      while (usedIds.has(id)) id = `${base}-${i++}`;
      usedIds.add(id);
      return id;
    }
    function escapeHtml(s) {
      return String(s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    const headings = Array.from(scopeEl.querySelectorAll(opts.headings))
      .filter(h => !h.matches(opts.exclude));

    if (!headings.length) return null;

    let html = '';
    if (opts.topItem) {
      html += '<a href="#__top" data-toc-target="__top" class="emp-toc__item emp-toc__item--top">'
        + '<span class="emp-toc__dot emp-toc__dot--up" aria-hidden="true"></span>'
        + '<span class="emp-toc__label">' + escapeHtml(opts.topItem) + '</span>'
        + '</a>';
    }

    headings.forEach(h => {
      // garante id (slug do texto se não tiver)
      let id = h.id;
      if (!id) {
        id = h.dataset.tocId || uniqueId(slugify(h.textContent));
        h.id = id;
      }
      const label = h.dataset.tocLabel || h.textContent.trim();
      const isSub = h.tagName.toLowerCase() === 'h3';
      const cls = 'emp-toc__item' + (isSub ? ' emp-toc__item--sub' : '');

      html += '<a href="#' + id + '" data-toc-target="#' + id + '" class="' + cls + '">'
        + '<span class="emp-toc__dot" aria-hidden="true"></span>'
        + '<span class="emp-toc__label">' + escapeHtml(label) + '</span>'
        + '</a>';
    });

    container.innerHTML = html;
    return createToc(container);
  }

  // ============================================================
  // 9. PAGE TRANSITION — cortina editorial (slide cover/uncover)
  // ============================================================
  function initPageTransitions() {
    // Cria a cortina
    const curtain = document.createElement('div');
    curtain.className = 'page-curtain';
    curtain.setAttribute('aria-hidden', 'true');
    curtain.innerHTML = '<span class="page-curtain__mark" data-brand-signature></span>';
    document.body.appendChild(curtain);

    // Reveal inicial — sobe a cortina pra fora ao montar a página
    if (PREFERS_REDUCED) {
      curtain.classList.add('is-revealed');
    } else {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => curtain.classList.add('is-revealing'));
      });
      // após reveal, marca como pronta (idle)
      setTimeout(() => {
        curtain.classList.add('is-revealed');
        curtain.classList.remove('is-revealing');
      }, 900);
    }

    // Ouve clicks em links internos
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a) return;
      if (a.hasAttribute('data-no-transition')) return;
      if (a.getAttribute('target') === '_blank') return;
      const href = a.getAttribute('href') || '';
      if (!href) return;
      if (href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('http') || href.startsWith('//')) return;
      // só navegação interna pra outra página
      e.preventDefault();
      e.stopPropagation();
      if (PREFERS_REDUCED) {
        window.location.href = href;
        return;
      }
      curtain.classList.remove('is-revealed', 'is-revealing');
      // próxima frame: aplica is-covering (transição CSS)
      requestAnimationFrame(() => {
        curtain.classList.add('is-covering');
      });
      setTimeout(() => { window.location.href = href; }, 720);
    });

    // Volta do histórico (back/forward) — refaz reveal
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) {
        // veio de bfcache: estava com is-covering, refaz reveal
        curtain.classList.remove('is-covering');
        requestAnimationFrame(() => {
          requestAnimationFrame(() => curtain.classList.add('is-revealing'));
        });
        setTimeout(() => {
          curtain.classList.add('is-revealed');
          curtain.classList.remove('is-revealing');
        }, 900);
      }
    });
  }

  // ============================================================
  // EMP MODAL — grid de empreendimentos no clique do nav
  // ============================================================
  function initEmpModal() {
    if (document.querySelector('[data-emp-modal]')) return;

    const modalHTML = `
      <div class="emp-modal" data-emp-modal hidden role="dialog" aria-modal="true" aria-labelledby="emp-modal-title">
        <div class="emp-modal__backdrop" data-emp-modal-close aria-hidden="true"></div>
        <div class="emp-modal__panel" data-lenis-prevent>
          <header class="emp-modal__head">
            <div>
              <p class="eyebrow">Empreendimentos</p>
              <h2 id="emp-modal-title">Quatro lugares, <em class="italic-accent">um mesmo cuidado.</em></h2>
            </div>
            <button class="emp-modal__close" type="button" data-emp-modal-close aria-label="Fechar">
              <span>Fechar</span>
              <span class="emp-modal__close-x" aria-hidden="true"></span>
            </button>
          </header>

          <div class="emp-modal__grid">
            <a href="empreendimento.html" class="emp-card">
              <div class="emp-card__media">
                <img src="assets/sources/arbor-residence/imagens-renderizadas/arbor-residence-fachada-noturna-1.webp" alt="" loading="lazy" decoding="async">
                <div class="emp-card__overlay"></div>
              </div>
              <div class="emp-card__info">
                <p class="emp-card__num">01 · Em obra · Bombinhas</p>
                <h3 class="emp-card__title">Arbor <em>Residence.</em></h3>
                <p class="emp-card__meta">02–03 suítes · 80–168m² · entrega 2027</p>
              </div>
            </a>

            <a href="index.html#emp-piemonte" class="emp-card">
              <div class="emp-card__media">
                <img src="assets/sources/piemont-residence/imagens-renderizadas/piemont-residence-fachada-noturna.webp" alt="" loading="lazy" decoding="async">
                <div class="emp-card__overlay"></div>
              </div>
              <div class="emp-card__info">
                <p class="emp-card__num">02 · Lançamento · Bombinhas</p>
                <h3 class="emp-card__title">Piemonte <em>Residence.</em></h3>
                <p class="emp-card__meta">03 suítes + lavabo · 98–110m²</p>
              </div>
            </a>

            <a href="index.html#emp-serenita" class="emp-card">
              <div class="emp-card__media">
                <img src="assets/sources/serenita-residence/imagens-renderizadas/serenita-residence-fachada-noturna.webp" alt="" loading="lazy" decoding="async">
                <div class="emp-card__overlay"></div>
              </div>
              <div class="emp-card__info">
                <p class="emp-card__num">03 · Em desenvolvimento · Bombinhas</p>
                <h3 class="emp-card__title">Serenitá.</h3>
                <p class="emp-card__meta">Quatro Ilhas · concept</p>
              </div>
            </a>

            <a href="index.html#emp-tramonto" class="emp-card">
              <div class="emp-card__media">
                <img src="assets/sources/tramonto-del-mare/imagens-renderizadas/tramonto-del-mare-fachada-noturna.webp" alt="" loading="lazy" decoding="async">
                <div class="emp-card__overlay"></div>
              </div>
              <div class="emp-card__info">
                <p class="emp-card__num">04 · Em desenvolvimento · Itapema</p>
                <h3 class="emp-card__title">Tramonto <em>del Mare.</em></h3>
                <p class="emp-card__meta">Meia Praia · em breve</p>
              </div>
            </a>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHTML);

    const modal = document.querySelector('[data-emp-modal]');
    const triggers = document.querySelectorAll('[data-emp-modal-trigger]');
    const closers = modal.querySelectorAll('[data-emp-modal-close]');
    const cards = modal.querySelectorAll('.emp-card');
    let lastFocused = null;

    let savedScrollY = 0;

    function openModal() {
      lastFocused = document.activeElement;
      // pausa Lenis (smooth scroll) — sem isso, body continua respondendo a wheel
      const lenis = window.HY && window.HY.lenis && window.HY.lenis();
      if (lenis && typeof lenis.stop === 'function') lenis.stop();

      // trava scroll do body (iOS-safe)
      savedScrollY = window.scrollY;
      document.body.style.position = 'fixed';
      document.body.style.top = `-${savedScrollY}px`;
      document.body.style.left = '0';
      document.body.style.right = '0';
      document.body.style.width = '100%';
      document.body.classList.add('emp-modal-open');

      modal.removeAttribute('hidden');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => modal.classList.add('is-open'));
      });

      const first = modal.querySelector('.emp-card');
      if (first) {
        setTimeout(() => {
          try { first.focus({ preventScroll: true }); } catch (_) {}
        }, 100);
      }
    }
    function closeModal() {
      modal.classList.remove('is-open');
      document.body.classList.remove('emp-modal-open');

      // libera body
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.left = '';
      document.body.style.right = '';
      document.body.style.width = '';
      window.scrollTo(0, savedScrollY);

      // retoma Lenis
      const lenis = window.HY && window.HY.lenis && window.HY.lenis();
      if (lenis && typeof lenis.start === 'function') lenis.start();

      setTimeout(() => modal.setAttribute('hidden', ''), 320);
      if (lastFocused && lastFocused.focus) {
        try { lastFocused.focus({ preventScroll: true }); } catch (_) {}
      }
    }

    triggers.forEach((t) => {
      t.addEventListener('click', (e) => {
        e.preventDefault();
        // bloqueia outros listeners (initAnchors do home.js, etc.)
        e.stopImmediatePropagation();
        openModal();
      }, true); // captura — roda antes dos demais
    });
    closers.forEach((c) => c.addEventListener('click', closeModal));

    // Click no card → permite navegação mas fecha o modal visualmente
    cards.forEach((card) => {
      card.addEventListener('click', () => {
        modal.classList.remove('is-open');
        document.body.classList.remove('emp-modal-open');
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) {
        e.preventDefault();
        closeModal();
      }
    });

    window.HY = window.HY || {};
    window.HY.empModal = { open: openModal, close: closeModal };
  }

  // ============================================================
  // BOOT
  // ============================================================
  function boot() {
    initGsap();
    initLenis();
    initHeader();
    initMenu();
    initCursor();
    initScrollProgress();
    initReveal();
    initPageTransitions();   // cria a cortina (com data-brand-signature) antes da injeção
    injectBrandSignature();
    initEmpModal();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  // expor API pública
  window.HY = window.HY || {};
  window.HY.lenis = () => lenis;
  window.HY.reducedMotion = PREFERS_REDUCED;
  window.HY.toc = { create: createToc, mount: mountToc };
})();
