/* ============================================================
   HY · ALTERNATIVA-1 — INTRO SPLASH
   Vista 1× por sessão, com prefers-reduced-motion fallback.
   Skipável por click/Escape/keypress.
   ============================================================ */
(function () {
  'use strict';

  const STORAGE_KEY = 'hy-intro-seen';
  const intro = document.querySelector('[data-intro]');
  if (!intro) return;

  const PREFERS_REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const seen = sessionStorage.getItem(STORAGE_KEY) === '1';

  function hideInstantly() {
    intro.setAttribute('hidden', '');
    document.body.classList.remove('is-locked');
    document.dispatchEvent(new CustomEvent('intro:done'));
  }

  if (seen || PREFERS_REDUCED) {
    if (seen) hideInstantly();
    if (PREFERS_REDUCED && !seen) {
      sessionStorage.setItem(STORAGE_KEY, '1');
      // mostra só por 240ms e some
      document.body.classList.add('is-locked');
      setTimeout(hideInstantly, 240);
    }
    return;
  }

  document.body.classList.add('is-locked');

  const logo = intro.querySelector('.intro__logo');
  const line = intro.querySelector('.intro__line');
  const caption = intro.querySelector('.intro__caption');
  const skip = intro.querySelector('.intro__skip');

  let finished = false;

  function finish() {
    if (finished) return;
    finished = true;
    sessionStorage.setItem(STORAGE_KEY, '1');

    if (typeof gsap !== 'undefined') {
      gsap.to(intro, {
        opacity: 0,
        duration: 0.9,
        ease: 'expo.out',
        onComplete: () => {
          intro.setAttribute('hidden', '');
          document.body.classList.remove('is-locked');
          document.dispatchEvent(new CustomEvent('intro:done'));
        },
      });
      gsap.to('[data-hero-reveal]', {
        opacity: 1,
        y: 0,
        duration: 1.4,
        delay: 0.2,
        stagger: 0.08,
        ease: 'expo.out',
      });
    } else {
      intro.style.transition = 'opacity 0.6s ease';
      intro.style.opacity = '0';
      setTimeout(() => {
        intro.setAttribute('hidden', '');
        document.body.classList.remove('is-locked');
        document.dispatchEvent(new CustomEvent('intro:done'));
      }, 620);
    }
  }

  // anima entrada
  function animate() {
    if (typeof gsap === 'undefined') {
      // fallback CSS — só revela e finaliza
      logo.style.transition = 'opacity 0.6s ease';
      logo.style.opacity = '1';
      logo.style.transform = 'none';
      setTimeout(finish, 1400);
      return;
    }
    const tl = gsap.timeline({
      defaults: { ease: 'expo.out' },
      onComplete: () => {
        intro.classList.add('is-ready');
        // pausa breve antes de fechar automaticamente
        gsap.delayedCall(1.0, finish);
      },
    });
    tl.to(logo, { opacity: 1, y: 0, scale: 1, duration: 1.4 }, 0.2)
      .to(line, { width: 80, opacity: 1, duration: 1.0 }, '-=0.6')
      .to(caption, { opacity: 1, duration: 0.6 }, '-=0.4');
  }

  // skip
  function bindSkip() {
    if (skip) skip.addEventListener('click', finish);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        if (!finished) {
          e.preventDefault();
          finish();
        }
      }
    });
    intro.addEventListener('click', (e) => {
      // permite clicar na tela toda pra pular (não no skip pra não duplicar)
      if (e.target !== skip) finish();
    });
  }

  bindSkip();
  // espera a brand signature carregar antes de animar (até 600ms)
  const start = Date.now();
  const ready = setInterval(() => {
    const hasSvg = intro.querySelector('.intro__logo svg');
    if (hasSvg || Date.now() - start > 600) {
      clearInterval(ready);
      animate();
    }
  }, 50);
})();
