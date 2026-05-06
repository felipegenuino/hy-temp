/* ============================================================
   HY · ALTERNATIVA-1 — EMPREENDIMENTO
   Hero parallax · galeria horizontal · cronograma reveal
   ============================================================ */
(function () {
  'use strict';

  const PREFERS_REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  // ============================================================
  // 1. HERO PARALLAX
  // ============================================================
  function initEmpHero() {
    if (PREFERS_REDUCED) return;
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
    const media = document.querySelector('.emp-hero__media');
    const titleParts = document.querySelectorAll('.emp-hero__content > *');
    if (!media) return;

    gsap.to(media, {
      yPercent: 14,
      ease: 'none',
      scrollTrigger: {
        trigger: '.emp-hero',
        start: 'top top',
        end: 'bottom top',
        scrub: true,
      },
    });

    if (titleParts.length) {
      gsap.from(titleParts, {
        opacity: 0,
        y: 60,
        duration: 1.4,
        delay: 0.3,
        stagger: 0.1,
        ease: 'expo.out',
      });
    }
  }

  // ============================================================
  // 2. GALERIA HORIZONTAL — pin scroll desktop, swipe mobile
  // ============================================================
  function initGaleriaHorizontal() {
    const viewport = document.querySelector('[data-galeria-viewport]');
    const track = document.querySelector('[data-galeria-track]');
    if (!viewport || !track) return;
    if (PREFERS_REDUCED) return;
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
    if (window.matchMedia('(max-width: 759px)').matches) return;

    function getDistance() {
      const cs = getComputedStyle(track);
      const padL = parseFloat(cs.paddingLeft) || 0;
      const padR = parseFloat(cs.paddingRight) || 0;
      return track.scrollWidth - window.innerWidth + padL + padR;
    }

    const tween = gsap.to(track, {
      x: () => `-${getDistance()}px`,
      ease: 'none',
      scrollTrigger: {
        trigger: viewport,
        start: 'top top',
        end: () => `+=${getDistance()}`,
        scrub: 0.6,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    });
    // Expõe o ScrollTrigger pra que outros módulos (TOC) possam ler .start/.end
    // com confiabilidade — offsetTop fica errado quando o pin transforma o
    // elemento em fixed.
    window.HY = window.HY || {};
    window.HY.galleriaST = tween && tween.scrollTrigger ? tween.scrollTrigger : null;

    // CRÍTICO: imagens lazy mudam scrollWidth depois de carregar.
    // Sem refresh, distance vira "antiga" e âncoras ficam erradas.
    track.querySelectorAll('img').forEach((img) => {
      if (img.complete) return;
      img.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
      img.addEventListener('error', () => ScrollTrigger.refresh(), { once: true });
    });

    window.addEventListener('resize', () => ScrollTrigger.refresh());
  }

  // ============================================================
  // 3. CRONOGRAMA — anima progress quando entra
  // ============================================================
  function initCronograma() {
    const items = document.querySelectorAll('[data-progress]');
    if (!items.length) return;

    if (PREFERS_REDUCED) {
      items.forEach((item) => {
        const pct = parseFloat(item.dataset.progress);
        item.style.setProperty('--progress', pct + '%');
        item.classList.add('is-visible');
        if (pct === 0) item.classList.add('is-pending');
      });
      return;
    }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const item = entry.target;
        const pct = parseFloat(item.dataset.progress);
        item.style.setProperty('--progress', pct + '%');
        item.classList.add('is-visible');
        if (pct === 0) item.classList.add('is-pending');

        // contador animado no número
        const num = item.querySelector('.cronograma__item__pct');
        if (num) {
          const target = pct;
          const start = performance.now();
          const dur = 1100;
          function tick(now) {
            const t = Math.min(1, (now - start) / dur);
            const eased = 1 - Math.pow(1 - t, 3);
            num.textContent = Math.round(target * eased) + '%';
            if (t < 1) requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
        }
        io.unobserve(item);
      });
    }, { threshold: 0.4 });

    items.forEach((i) => io.observe(i));
  }

  // ============================================================
  // 4. NÚMERO GIGANTE — animação de contagem
  // ============================================================
  function initBigNumber() {
    const big = document.querySelector('[data-cronograma-big]');
    if (!big) return;
    const target = parseFloat(big.dataset.cronogramaBig || '0');
    if (PREFERS_REDUCED) {
      big.textContent = Math.round(target).toString();
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const start = performance.now();
        const dur = 1500;
        function tick(now) {
          const t = Math.min(1, (now - start) / dur);
          const eased = 1 - Math.pow(1 - t, 3);
          big.textContent = Math.round(target * eased).toString();
          if (t < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
        io.unobserve(big);
      });
    }, { threshold: 0.6 });
    io.observe(big);
  }

  // ============================================================
  // 5. TOC FLUTUANTE — scroll spy + click smooth
  // (com tratamento especial para a galeria horizontal pinned)
  // ============================================================
  function initEmpToc() {
    const toc = document.querySelector('[data-emp-toc]');
    if (!toc) return;
    const items = Array.from(toc.querySelectorAll('[data-toc-target]'));
    if (!items.length) return;

    const galeriaViewport = document.querySelector('[data-galeria-viewport]');
    const galeriaTrack = document.querySelector('[data-galeria-track]');

    function getGalleryDistance() {
      if (!galeriaTrack) return 0;
      const padLeft = parseFloat(getComputedStyle(galeriaTrack).paddingLeft) || 0;
      const padRight = parseFloat(getComputedStyle(galeriaTrack).paddingRight) || 0;
      return galeriaTrack.scrollWidth - window.innerWidth + padLeft + padRight;
    }

    // Top absoluto do viewport no documento. Estratégia em 3 camadas:
    // 1. ScrollTrigger.start — confiável durante e fora do pin
    // 2. offsetTop recursivo — quando ST ainda não inicializou
    // 3. getBoundingClientRect + scrollY — último fallback
    function viewportTopAbs() {
      if (!galeriaViewport) return 0;
      const st = window.HY && window.HY.galleriaST;
      if (st && typeof st.start === 'number') return st.start;
      let top = 0;
      let el = galeriaViewport;
      while (el) {
        top += el.offsetTop || 0;
        el = el.offsetParent;
      }
      if (top > 0) return top;
      return galeriaViewport.getBoundingClientRect().top + window.scrollY;
    }

    // scrollY equivalente pra alinhar elemento à esquerda do viewport horizontal
    function verticalForPinned(elInsideTrack, alignment) {
      if (!galeriaViewport || !galeriaTrack || !elInsideTrack) return null;
      const distance = getGalleryDistance();
      const top = viewportTopAbs();
      if (distance <= 0) return top;
      const padLeft = parseFloat(getComputedStyle(galeriaTrack).paddingLeft) || 0;
      let desiredX;
      if (alignment === 'center') {
        const center = elInsideTrack.offsetLeft + elInsideTrack.offsetWidth / 2;
        desiredX = center - window.innerWidth / 2;
      } else {
        // left-align: separator entra na borda esquerda, com pequeno respiro
        desiredX = elInsideTrack.offsetLeft - padLeft - 32;
      }
      desiredX = Math.max(0, Math.min(distance, desiredX));
      return top + desiredX;
    }

    // Calcula targets dentro do track e seus ratios horizontais (left-aligned)
    function getInTrackTargets() {
      const distance = getGalleryDistance();
      if (distance <= 0) return [];
      const padLeft = parseFloat(getComputedStyle(galeriaTrack).paddingLeft) || 0;
      return items
        .map((it) => {
          const sel = it.dataset.tocTarget;
          const t = document.querySelector(sel);
          if (!t || !t.closest('[data-galeria-track]')) return null;
          // Mesmo alinhamento usado no scroll: left + 32px de respiro
          const ratio = Math.max(0, Math.min(1, (t.offsetLeft - padLeft - 32) / distance));
          return { sel, ratio };
        })
        .filter(Boolean)
        .sort((a, b) => a.ratio - b.ratio);
    }

    function update() {
      // TOC sempre visível — apenas determina qual item está ativo
      const offset = window.innerHeight * 0.35;
      const y = window.scrollY + offset;

      // Default: items que NÃO estão dentro do track pinned
      // Inicia como '__top' — fica ativo enquanto nenhuma section foi cruzada (= hero visível)
      let activeTarget = '__top';
      items.forEach((it) => {
        const sel = it.dataset.tocTarget;
        if (sel === '__top') return; // Topo não tem section associada
        const s = document.querySelector(sel);
        if (!s) return;
        if (s.closest('[data-galeria-track]')) return;
        if (s.offsetTop <= y) activeTarget = sel;
      });

      // Dentro da galeria: marca Espaços + sub-pavimento ativo
      // Desktop: pin (scrollY vertical = posição horizontal)
      // Mobile: viewport.scrollLeft (overflow-x: auto no viewport)
      if (galeriaViewport && galeriaTrack) {
        const isMobile = window.matchMedia('(max-width: 759px)').matches;
        if (isMobile) {
          const galeriaTop = viewportTopAbs();
          const galeriaBottom = galeriaTop + galeriaViewport.offsetHeight;
          const inViewVertically =
            window.scrollY + window.innerHeight > galeriaTop &&
            window.scrollY < galeriaBottom;
          if (inViewVertically) {
            const maxScroll = galeriaViewport.scrollWidth - galeriaViewport.clientWidth;
            if (maxScroll > 0) {
              const progress = galeriaViewport.scrollLeft / maxScroll;
              activeTarget = '#galeria';
              const padLeft = parseFloat(getComputedStyle(galeriaTrack).paddingLeft) || 0;
              items.forEach((it) => {
                const t = document.querySelector(it.dataset.tocTarget);
                if (!t || !t.closest('[data-galeria-track]')) return;
                const ratio = Math.max(0, Math.min(1, (t.offsetLeft - padLeft - 32) / maxScroll));
                if (progress >= ratio - 0.04) activeTarget = it.dataset.tocTarget;
              });
            }
          }
        } else {
          const distance = getGalleryDistance();
          const galeriaStart = viewportTopAbs();
          const galeriaEnd = galeriaStart + distance;
          if (window.scrollY >= galeriaStart && window.scrollY <= galeriaEnd && distance > 0) {
            const galeriaProgress = (window.scrollY - galeriaStart) / distance;
            activeTarget = '#galeria';
            const inTrack = getInTrackTargets();
            inTrack.forEach((t) => {
              if (galeriaProgress >= t.ratio - 0.04) activeTarget = t.sel;
            });
          }
        }
      }

      items.forEach((it) => {
        it.classList.toggle('is-active', it.dataset.tocTarget === activeTarget);
      });
    }
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    if (galeriaViewport) {
      galeriaViewport.addEventListener('scroll', update, { passive: true });
    }

    // Intro: TOC nasce expandido por ~2.5s pra mostrar a estrutura, depois colapsa
    toc.classList.add('is-intro');
    setTimeout(() => toc.classList.remove('is-intro'), 2500);

    // Helper exposto: navega pra qualquer target (no track ou fora)
    function goToTarget(sel) {
      const lenis = window.HY && window.HY.lenis && window.HY.lenis();

      // Caso especial: __top vai pro início da página
      if (sel === '__top') {
        if (lenis) lenis.scrollTo(0, { duration: 1.4 });
        else window.scrollTo({ top: 0, behavior: PREFERS_REDUCED ? 'auto' : 'smooth' });
        return;
      }

      const target = document.querySelector(sel);
      if (!target) return;
      const inTrack = galeriaTrack && target.closest('[data-galeria-track]');
      const isMobile = window.matchMedia('(max-width: 759px)').matches;

      if (inTrack && !isMobile) {
        // Desktop pin: scrollY único combina vertical + horizontal
        if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
        const scrollY = verticalForPinned(target);
        if (scrollY != null) {
          if (lenis) lenis.scrollTo(scrollY, { duration: 1.5 });
          else window.scrollTo({ top: scrollY, behavior: PREFERS_REDUCED ? 'auto' : 'smooth' });
        }
        return;
      }

      if (inTrack && isMobile) {
        // Mobile: vertical até a galeria + horizontal no VIEWPORT (em mobile o
        // overflow-x: auto fica no viewport, não no track)
        const padLeft = parseFloat(getComputedStyle(galeriaTrack).paddingLeft) || 0;
        // target.offsetLeft é relativo ao track. Como o track é child do
        // viewport sem offset adicional, vale também pro viewport.
        const scroller = galeriaViewport;
        const maxScroll = scroller.scrollWidth - scroller.clientWidth;
        const desiredX = Math.max(0, Math.min(maxScroll, target.offsetLeft - padLeft - 16));
        const verticalTop = viewportTopAbs() - 80;

        const doHorizontal = () => {
          scroller.scrollTo({
            left: desiredX,
            behavior: PREFERS_REDUCED ? 'auto' : 'smooth',
          });
        };

        if (lenis) {
          lenis.scrollTo(verticalTop, { duration: 1.0, onComplete: doHorizontal });
          setTimeout(doHorizontal, PREFERS_REDUCED ? 0 : 1100);
        } else {
          window.scrollTo({ top: verticalTop, behavior: PREFERS_REDUCED ? 'auto' : 'smooth' });
          setTimeout(doHorizontal, PREFERS_REDUCED ? 0 : 600);
        }
        return;
      }

      // Default: target fora do track
      if (lenis) lenis.scrollTo(target, { offset: -80, duration: 1.4 });
      else target.scrollIntoView({ behavior: PREFERS_REDUCED ? 'auto' : 'smooth', block: 'start' });
    }
    window.HY = window.HY || {};
    window.HY.goToTarget = goToTarget;

    // Click no TOC — com tratamento mobile (scrollIntoView do chip ativo)
    items.forEach((item) => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        goToTarget(item.dataset.tocTarget);
        if (window.matchMedia('(max-width: 759px)').matches) {
          item.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        }
      });
    });

    // Listener global — qualquer [data-toc-target] FORA do TOC (cards, CTAs, etc.)
    document.addEventListener('click', (e) => {
      const link = e.target.closest('[data-toc-target]');
      if (!link) return;
      if (link.closest('[data-emp-toc]')) return; // TOC tem listener próprio
      e.preventDefault();
      goToTarget(link.dataset.tocTarget);
    });
  }

  // ============================================================
  // 6. TRAILER PLAYER
  // ============================================================
  function initTrailer() {
    const player = document.querySelector('[data-trailer-player]');
    if (!player) return;
    const video = player.querySelector('video');
    const playBtn = player.querySelector('[data-trailer-play]');
    if (!video || !playBtn) return;

    function play() {
      player.classList.add('is-playing');
      video.controls = true;
      const p = video.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }

    playBtn.addEventListener('click', play);
    video.addEventListener('play', () => player.classList.add('is-playing'));
    video.addEventListener('ended', () => {
      player.classList.remove('is-playing');
      video.controls = false;
      video.currentTime = 0;
    });
    // Quando pausa via controles nativos, mantém estado playing (controles visíveis)
  }

  // ============================================================
  // 7. LIGHTBOX OBRA — galeria fullscreen acessível
  // ============================================================
  function initObraLightbox() {
    const lightbox = document.querySelector('[data-obra-lightbox]');
    const triggers = Array.from(document.querySelectorAll('[data-obra-trigger]'));
    if (!lightbox || !triggers.length) return;

    const figure = lightbox.querySelector('[data-obra-figure]');
    const img = lightbox.querySelector('[data-obra-img]');
    const dateEl = lightbox.querySelector('[data-obra-date]');
    const captionEl = lightbox.querySelector('[data-obra-caption]');
    const counterEl = lightbox.querySelector('[data-obra-counter]');
    const closeBtn = lightbox.querySelector('[data-obra-close]');
    const prevBtn = lightbox.querySelector('[data-obra-prev]');
    const nextBtn = lightbox.querySelector('[data-obra-next]');

    let items = [];
    let currentIdx = 0;
    let isOpen = false;
    let lastFocus = null;

    function buildItems() {
      items = triggers.map((t) => ({
        src: t.dataset.obraSrc || '',
        alt: t.dataset.obraAlt || '',
        date: t.dataset.obraDate || '',
        caption: t.dataset.obraCaption || '',
        empreendimento: t.dataset.obraEmpreendimento || '',
      }));
    }

    function show(idx, animate) {
      if (!items.length) return;
      currentIdx = ((idx % items.length) + items.length) % items.length;
      const item = items[currentIdx];

      img.src = item.src;
      img.alt = item.alt;
      dateEl.textContent = item.date;
      captionEl.textContent = item.empreendimento ? `${item.empreendimento} · ${item.caption}` : item.caption;
      counterEl.textContent = `${String(currentIdx + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;

      if (animate && typeof gsap !== 'undefined' && !PREFERS_REDUCED) {
        gsap.fromTo(figure,
          { opacity: 0, scale: 0.97 },
          { opacity: 1, scale: 1, duration: 0.45, ease: 'expo.out' });
      }

      // Disable prev/next se for único
      if (items.length <= 1) {
        prevBtn.setAttribute('disabled', '');
        nextBtn.setAttribute('disabled', '');
      } else {
        prevBtn.removeAttribute('disabled');
        nextBtn.removeAttribute('disabled');
      }
    }

    function open(idx) {
      buildItems();
      if (!items.length) return;
      lastFocus = document.activeElement;
      lightbox.removeAttribute('hidden');
      document.body.classList.add('is-locked');
      const lenis = window.HY && window.HY.lenis && window.HY.lenis();
      if (lenis) lenis.stop();
      isOpen = true;
      requestAnimationFrame(() => {
        lightbox.classList.add('is-open');
        show(idx, true);
        // Foco inicial no botão de fechar (mais natural pra dismiss)
        closeBtn.focus({ preventScroll: true });
      });
    }

    function close() {
      if (!isOpen) return;
      isOpen = false;
      lightbox.classList.remove('is-open');

      const finish = () => {
        lightbox.setAttribute('hidden', '');
        document.body.classList.remove('is-locked');
        const lenis = window.HY && window.HY.lenis && window.HY.lenis();
        if (lenis) lenis.start();
        if (lastFocus && lastFocus.focus) {
          try { lastFocus.focus({ preventScroll: false }); } catch (_) {}
        }
      };

      if (typeof gsap !== 'undefined' && !PREFERS_REDUCED) {
        gsap.to(lightbox, {
          opacity: 0,
          duration: 0.4,
          ease: 'expo.out',
          onComplete: () => {
            lightbox.style.opacity = '';
            finish();
          },
        });
      } else {
        finish();
      }
    }

    function next() { show(currentIdx + 1, true); }
    function prev() { show(currentIdx - 1, true); }

    // Triggers
    triggers.forEach((t, i) => {
      t.addEventListener('click', (e) => {
        e.preventDefault();
        open(i);
      });
    });

    closeBtn.addEventListener('click', close);
    nextBtn.addEventListener('click', next);
    prevBtn.addEventListener('click', prev);

    // Keyboard global (quando aberto)
    document.addEventListener('keydown', (e) => {
      if (!isOpen) return;
      switch (e.key) {
        case 'Escape':
          e.preventDefault();
          close();
          break;
        case 'ArrowRight':
          e.preventDefault();
          next();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          prev();
          break;
        case 'Tab':
          trapFocus(e);
          break;
      }
    });

    function trapFocus(e) {
      const focusables = lightbox.querySelectorAll('button:not([disabled])');
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    // Touch swipe — horizontal navega, vertical (qualquer direção) fecha
    let touchStart = null;
    lightbox.addEventListener('touchstart', (e) => {
      if (!isOpen || e.touches.length !== 1) return;
      touchStart = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
        time: Date.now(),
      };
    }, { passive: true });

    lightbox.addEventListener('touchend', (e) => {
      if (!isOpen || !touchStart) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - touchStart.x;
      const dy = t.clientY - touchStart.y;
      const dt = Date.now() - touchStart.time;
      const minSwipe = 50;
      const maxTime = 700;

      if (dt < maxTime) {
        if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > minSwipe) {
          // Horizontal: prev/next (lógica natural — swipe pra esq = next)
          if (dx > 0) prev(); else next();
        } else if (Math.abs(dy) > minSwipe * 1.4) {
          // Vertical (cima OU baixo) = fecha
          close();
        }
      }
      touchStart = null;
    }, { passive: true });

    // Click fora do figure (no fundo) também fecha
    lightbox.addEventListener('click', (e) => {
      if (!isOpen) return;
      // Se clicou no overlay (não num button/figure)
      if (e.target === lightbox) close();
    });
  }

  // ============================================================
  // 8. DRAG-TO-SCROLL — carrossel da timeline da obra
  // ============================================================
  function initObraTrackDrag() {
    const track = document.querySelector('[data-obra-track]');
    if (!track) return;

    let isDown = false;
    let startX = 0;
    let startScroll = 0;
    let moved = 0;
    const DRAG_THRESHOLD = 6;

    function onDown(e) {
      // Só botão esquerdo do mouse — touch tem pointerType !== 'mouse'
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      isDown = true;
      moved = 0;
      startX = e.clientX;
      startScroll = track.scrollLeft;
      // NÃO usamos setPointerCapture: ele quebra o click no card. Em vez disso
      // ouvimos pointermove/pointerup no window, garantindo capturar mesmo se
      // o mouse sair do track.
    }

    function onMove(e) {
      if (!isDown) return;
      const dx = e.clientX - startX;
      const abs = Math.abs(dx);
      if (abs > DRAG_THRESHOLD) {
        if (!track.classList.contains('is-dragging')) {
          track.classList.add('is-dragging');
        }
        track.scrollLeft = startScroll - dx;
      }
      moved = abs;
    }

    function onUp() {
      if (!isDown) return;
      isDown = false;
      track.classList.remove('is-dragging');
    }

    track.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    // Previne click acidental quando arrastou. Capture phase pra interceptar
    // antes do click chegar no botão filho (que abre o lightbox).
    track.addEventListener('click', (e) => {
      if (moved > DRAG_THRESHOLD) {
        e.preventDefault();
        e.stopPropagation();
      }
      moved = 0;
    }, true);

    // Shift + wheel = horizontal (atalho UX comum). Sem Shift, scroll vertical
    // da página passa direto (não trava em cima da timeline).
    track.addEventListener('wheel', (e) => {
      if (e.shiftKey && Math.abs(e.deltaY) > 0) {
        e.preventDefault();
        track.scrollLeft += e.deltaY;
      }
    }, { passive: false });
  }

  ready(() => {
    initEmpHero();
    initGaleriaHorizontal();
    initCronograma();
    initBigNumber();
    initEmpToc();
    initTrailer();
    initObraLightbox();
    initObraTrackDrag();
  });
})();
