/* ============================================================
   HY · ALTERNATIVA-1 — HOME
   Slider horizontal pinned + manifesto reveal + hero parallax
   ============================================================ */
(function () {
  'use strict';

  const PREFERS_REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function ready(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  // ============================================================
  // 1. HORIZONTAL PIN SLIDER (desktop only)
  // ============================================================
  function initHorizontalSlider() {
    const viewport = document.querySelector('[data-h-viewport]');
    const track = document.querySelector('[data-h-track]');
    if (!viewport || !track) return;
    if (PREFERS_REDUCED) return;
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
    if (window.matchMedia('(max-width: 759px)').matches) return; // mobile usa scroll nativo

    const slides = track.querySelectorAll('.empreendimento-slide');
    const dots = document.querySelectorAll('.empreendimentos__dot');
    if (!slides.length) return;

    const total = slides.length;
    const distance = (total - 1) * window.innerWidth;

    // Exposição pra TOC (sub-items dos empreendimentos)
    window.HY = window.HY || {};

    const tl = gsap.to(track, {
      x: () => `-${distance}px`,
      ease: 'none',
      scrollTrigger: {
        trigger: viewport,
        start: 'top top',
        end: () => `+=${distance}`,
        scrub: 0.6,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const idx = Math.round(self.progress * (total - 1));
          dots.forEach((d, i) => {
            d.classList.toggle('is-active', i === idx);
            d.classList.toggle('is-passed', i < idx);
          });
          // expõe slide ativo pro TOC
          window.HY.homeSliderIndex = idx;
        },
      },
    });

    // Estado pro TOC (start/end + total + viewport)
    window.HY.homeSlider = {
      get start() { return tl.scrollTrigger ? tl.scrollTrigger.start : 0; },
      get end() { return tl.scrollTrigger ? tl.scrollTrigger.end : 0; },
      get distance() { return tl.scrollTrigger ? (tl.scrollTrigger.end - tl.scrollTrigger.start) : 0; },
      total,
      viewport,
      slides,
    };

    // parallax interno em cada slide
    slides.forEach((slide) => {
      const img = slide.querySelector('.empreendimento-slide__media img');
      if (!img) return;
      gsap.fromTo(img,
        { scale: 1.10, x: 60 },
        {
          scale: 1.0,
          x: -60,
          ease: 'none',
          scrollTrigger: {
            trigger: slide,
            containerAnimation: tl,
            start: 'left right',
            end: 'right left',
            scrub: true,
          },
        }
      );
    });

    // recalcula em resize
    window.addEventListener('resize', () => {
      ScrollTrigger.refresh();
    });
  }

  // ============================================================
  // 2. HERO PARALLAX SUTIL
  // ============================================================
  function initHeroParallax() {
    if (PREFERS_REDUCED) return;
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
    const media = document.querySelector('.hero__media');
    if (!media) return;

    gsap.to(media, {
      yPercent: 18,
      ease: 'none',
      scrollTrigger: {
        trigger: '.hero',
        start: 'top top',
        end: 'bottom top',
        scrub: true,
      },
    });
  }

  // ============================================================
  // 3. MANIFESTO — Sticky Stack (CSS) + parallax sutil nas fotos
  // Cada .manifesto-chapter é sticky top:0 com bg opaco.
  // GSAP só adiciona um leve scrub na imagem interna (translateY)
  // pra dar respiração — o stacking em si é puro CSS.
  // ============================================================
  function initManifestoStack() {
    if (PREFERS_REDUCED) return;
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
    if (window.matchMedia('(max-width: 759px)').matches) return;

    const stack = document.querySelector('[data-manifesto-stack]');
    if (!stack) return;

    const chapters = stack.querySelectorAll('.manifesto-chapter');
    chapters.forEach((chapter) => {
      const img = chapter.querySelector('.manifesto-chapter__media img');
      const text = chapter.querySelector('.manifesto-chapter__text');

      if (img) {
        gsap.fromTo(img,
          { yPercent: -6 },
          {
            yPercent: 6,
            ease: 'none',
            scrollTrigger: {
              trigger: chapter,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }

      // texto sobe levemente no oposto da imagem — leve contra-parallax
      if (text) {
        gsap.fromTo(text,
          { yPercent: 4 },
          {
            yPercent: -4,
            ease: 'none',
            scrollTrigger: {
              trigger: chapter,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }
    });

    window.addEventListener('resize', () => ScrollTrigger.refresh());
  }

  // ============================================================
  // 4. SCROLL HINT — esconde após scroll
  // ============================================================
  function initScrollHint() {
    const scroll = document.querySelector('.hero__scroll');
    const hint = document.querySelector('.hero__hint');
    if (!scroll && !hint) return;

    function check() {
      const hide = window.scrollY > 80;
      [scroll, hint].forEach((el) => {
        if (!el) return;
        el.style.opacity = hide ? '0' : '';
        el.style.pointerEvents = hide ? 'none' : '';
      });
    }
    check();
    window.addEventListener('scroll', check, { passive: true });
  }

  // ============================================================
  // 5. HERO REVEAL (espera intro:done OU faz já se intro pulou)
  // ============================================================
  function initHeroReveal() {
    if (PREFERS_REDUCED) {
      document.querySelectorAll('[data-hero-reveal]').forEach((el) => {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
      return;
    }

    function reveal() {
      if (typeof gsap === 'undefined') {
        document.querySelectorAll('[data-hero-reveal]').forEach((el, i) => {
          el.style.transition = `opacity 0.9s ${(i * 0.1) + 0.2}s ease, transform 0.9s ${(i * 0.1) + 0.2}s ease`;
          el.style.opacity = '1';
          el.style.transform = 'none';
        });
        return;
      }
      gsap.to('[data-hero-reveal]', {
        opacity: 1,
        y: 0,
        duration: 1.4,
        delay: 0.2,
        stagger: 0.1,
        ease: 'expo.out',
      });
    }

    const introEl = document.querySelector('[data-intro]');
    if (!introEl || introEl.hasAttribute('hidden')) {
      reveal();
    } else {
      document.addEventListener('intro:done', reveal, { once: true });
    }
  }

  // ============================================================
  // 6. SCROLL SUAVE PARA ÂNCORAS INTERNAS
  // ============================================================
  function initAnchors() {
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href').slice(1);
        if (!id) return;
        const target = document.getElementById(id);
        if (!target) return;
        e.preventDefault();
        const lenis = window.HY && window.HY.lenis && window.HY.lenis();
        if (lenis) {
          lenis.scrollTo(target, { offset: -80, duration: 1.4 });
        } else {
          target.scrollIntoView({ behavior: PREFERS_REDUCED ? 'auto' : 'smooth', block: 'start' });
        }
      });
    });
  }

  // ============================================================
  // 7. BIOFILIA STACK — parallax sutil em cada bloco
  // ============================================================
  function initBiofiliaStack() {
    if (PREFERS_REDUCED) return;
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;

    const stack = document.querySelector('[data-biofilia-stack]');
    if (!stack) return;

    const blocks = stack.querySelectorAll('.biofilia-block');
    blocks.forEach((block) => {
      const img = block.querySelector('.biofilia-block__media img');
      const content = block.querySelector('.biofilia-block__content');

      if (img) {
        gsap.fromTo(img,
          { yPercent: -8 },
          {
            yPercent: 8,
            ease: 'none',
            scrollTrigger: {
              trigger: block,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }

      if (content) {
        gsap.fromTo(content,
          { yPercent: 6 },
          {
            yPercent: -6,
            ease: 'none',
            scrollTrigger: {
              trigger: block,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }
    });
  }

  // ============================================================
  // 8. BAIRROS STACK — parallax sutil em cada chapter
  // ============================================================
  function initBairrosStack() {
    if (PREFERS_REDUCED) return;
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
    if (window.matchMedia('(max-width: 759px)').matches) return;

    const stack = document.querySelector('[data-bairros-stack]');
    if (!stack) return;

    const chapters = stack.querySelectorAll('.bairro-chapter');
    chapters.forEach((chapter) => {
      const img = chapter.querySelector('.bairro-chapter__media img');
      const text = chapter.querySelector('.bairro-chapter__text');

      if (img) {
        gsap.fromTo(img,
          { yPercent: -6 },
          {
            yPercent: 6,
            ease: 'none',
            scrollTrigger: {
              trigger: chapter,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }

      if (text) {
        gsap.fromTo(text,
          { yPercent: 4 },
          {
            yPercent: -4,
            ease: 'none',
            scrollTrigger: {
              trigger: chapter,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }
    });
  }

  // ============================================================
  // 9. TOC — usa o componente HY.toc + registra slider como pinned range
  // ============================================================
  function initHomeToc() {
    const tocEl = document.querySelector('[data-toc]');
    if (!tocEl || !window.HY || !window.HY.toc) return;
    const toc = window.HY.toc.create(tocEl);
    if (!toc) return;

    // Targets dos sub-itens do slider (na ordem dos slides)
    const subTargets = ['#emp-intro', '#emp-arbor', '#emp-piemonte', '#emp-serenita', '#emp-tramonto'];

    function slideIndexByTarget(sel) {
      const slider = window.HY && window.HY.homeSlider;
      if (!slider) return -1;
      const t = document.querySelector(sel);
      if (!t) return -1;
      return Array.from(slider.slides).indexOf(t);
    }

    toc.registerPinnedRange({
      parentTarget: '#empreendimentos',
      itemTargets: subTargets,
      getRange() {
        const slider = window.HY && window.HY.homeSlider;
        if (!slider || !slider.distance) return null;
        return { start: slider.start, end: slider.end };
      },
      getActiveSub() {
        const slider = window.HY && window.HY.homeSlider;
        if (!slider) return null;
        const isMobile = window.matchMedia('(max-width: 759px)').matches;
        let idx = -1;
        if (!isMobile && slider.distance > 0) {
          const progress = (window.scrollY - slider.start) / slider.distance;
          idx = Math.round(progress * (slider.total - 1));
        } else if (isMobile && slider.viewport) {
          const v = slider.viewport;
          const maxScroll = v.scrollWidth - v.clientWidth;
          if (maxScroll > 0) {
            const progress = v.scrollLeft / maxScroll;
            idx = Math.round(progress * (slider.total - 1));
          }
        }
        if (idx < 0) return null;
        return subTargets.find(s => slideIndexByTarget(s) === idx) || null;
      },
      getScrollYFor(sel) {
        const slider = window.HY && window.HY.homeSlider;
        const isMobile = window.matchMedia('(max-width: 759px)').matches;
        const idx = slideIndexByTarget(sel);
        if (idx < 0 || !slider) return null;

        if (!isMobile && slider.distance > 0) {
          const targetProgress = slider.total > 1 ? idx / (slider.total - 1) : 0;
          return slider.start + targetProgress * slider.distance;
        }
        // Mobile: scroll vertical pro viewport + horizontal pro slide
        const v = slider.viewport;
        if (!v) return null;
        const verticalTop = v.getBoundingClientRect().top + window.scrollY - 80;
        const slideEl = slider.slides[idx];
        const desiredX = slideEl ? Math.max(0, slideEl.offsetLeft) : 0;
        // Programa horizontal scroll após a navegação vertical
        setTimeout(() => v.scrollTo({ left: desiredX, behavior: PREFERS_REDUCED ? 'auto' : 'smooth' }), PREFERS_REDUCED ? 0 : 700);
        return verticalTop;
      },
    });

    // Re-update no scroll horizontal mobile do slider
    const sliderRef = window.HY && window.HY.homeSlider;
    if (sliderRef && sliderRef.viewport) {
      sliderRef.viewport.addEventListener('scroll', toc.update, { passive: true });
    }
  }

  ready(() => {
    initHeroReveal();
    initHeroParallax();
    initManifestoStack();
    initHorizontalSlider();
    initScrollHint();
    initAnchors();
    initBiofiliaStack();
    initBairrosStack();
    initHomeToc();
  });
})();
