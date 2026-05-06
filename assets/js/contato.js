/* ============================================================
   HY · ALTERNATIVA-1 — CONTATO
   Validação acessível + simulação de envio
   ============================================================ */
(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  function setError(field, msg) {
    const err = field.querySelector('.field__error');
    const input = field.querySelector('input, textarea, select');
    if (msg) {
      field.classList.add('is-invalid');
      if (err) {
        err.textContent = msg;
        err.removeAttribute('aria-hidden');
      }
      if (input) {
        input.setAttribute('aria-invalid', 'true');
      }
    } else {
      field.classList.remove('is-invalid');
      if (err) {
        err.textContent = '';
        err.setAttribute('aria-hidden', 'true');
      }
      if (input) {
        input.removeAttribute('aria-invalid');
      }
    }
  }

  function validate(form) {
    let firstInvalid = null;
    const fields = form.querySelectorAll('.field');
    fields.forEach((field) => {
      if (field.classList.contains('field--honey')) return;
      const input = field.querySelector('input, textarea, select');
      if (!input) return;
      const required = input.hasAttribute('required') || input.getAttribute('aria-required') === 'true';
      const value = (input.value || '').trim();

      if (required && !value) {
        setError(field, 'Esse campo é necessário.');
        if (!firstInvalid) firstInvalid = input;
        return;
      }

      if (input.type === 'email' && value) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
        if (!re.test(value)) {
          setError(field, 'Confere o formato do e-mail.');
          if (!firstInvalid) firstInvalid = input;
          return;
        }
      }

      if (input.type === 'tel' && value) {
        const digits = value.replace(/\D/g, '');
        if (digits.length < 8) {
          setError(field, 'Coloque um telefone válido.');
          if (!firstInvalid) firstInvalid = input;
          return;
        }
      }

      setError(field, '');
    });

    // Consent
    const consent = form.querySelector('[name="consent"]');
    if (consent && !consent.checked) {
      const wrap = consent.closest('.consent');
      if (wrap) wrap.classList.add('is-invalid');
      if (!firstInvalid) firstInvalid = consent;
    } else if (consent) {
      const wrap = consent.closest('.consent');
      if (wrap) wrap.classList.remove('is-invalid');
    }

    return firstInvalid;
  }

  function initForm() {
    const form = document.querySelector('[data-form]');
    if (!form) return;

    const status = form.querySelector('[data-form-status]');
    const submitBtn = form.querySelector('[data-form-submit]');

    // Live validation on blur
    form.querySelectorAll('input, textarea, select').forEach((input) => {
      input.addEventListener('blur', () => {
        const field = input.closest('.field');
        if (!field) return;
        const required = input.hasAttribute('required') || input.getAttribute('aria-required') === 'true';
        const value = (input.value || '').trim();
        if (required && !value) {
          setError(field, 'Esse campo é necessário.');
        } else if (input.type === 'email' && value) {
          const re = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
          setError(field, re.test(value) ? '' : 'Confere o formato do e-mail.');
        } else if (input.type === 'tel' && value) {
          setError(field, value.replace(/\D/g, '').length >= 8 ? '' : 'Coloque um telefone válido.');
        } else {
          setError(field, '');
        }
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      // Honeypot
      const honey = form.querySelector('[name="website"]');
      if (honey && honey.value.trim()) {
        // bot — silenciosamente sucesso falso
        if (status) {
          status.textContent = 'Mensagem enviada. Em breve entraremos em contato.';
          status.className = 'form__status is-success';
        }
        return;
      }

      const invalid = validate(form);
      if (invalid) {
        invalid.focus({ preventScroll: false });
        if (status) {
          status.textContent = 'Verifique os campos destacados.';
          status.className = 'form__status is-error';
        }
        return;
      }

      // Disable e simula envio (substituir por fetch real depois)
      if (submitBtn) submitBtn.setAttribute('disabled', '');
      if (status) {
        status.textContent = 'Enviando…';
        status.className = 'form__status';
      }

      setTimeout(() => {
        if (status) {
          status.textContent = 'Mensagem enviada. Em breve entraremos em contato. ✓';
          status.className = 'form__status is-success';
        }
        if (submitBtn) submitBtn.removeAttribute('disabled');
        form.reset();
      }, 900);
    });
  }

  // Phone mask leve
  function initPhoneMask() {
    const tel = document.querySelector('input[type="tel"]');
    if (!tel) return;
    tel.addEventListener('input', () => {
      let v = tel.value.replace(/\D/g, '').slice(0, 11);
      if (v.length > 10) v = v.replace(/(\d{2})(\d{5})(\d{0,4}).*/, '($1) $2-$3');
      else if (v.length > 6) v = v.replace(/(\d{2})(\d{4})(\d{0,4}).*/, '($1) $2-$3');
      else if (v.length > 2) v = v.replace(/(\d{2})(\d{0,5}).*/, '($1) $2');
      else v = v.replace(/(\d{0,2}).*/, '($1');
      tel.value = v;
    });
  }

  ready(() => {
    initForm();
    initPhoneMask();
  });
})();
