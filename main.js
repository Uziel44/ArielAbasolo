/**
 * INGENIERÍA Y AGRIMENSURA — Interacciones de la landing
 *
 * Mismos efectos que la web de referencia (Electro Test), en un solo archivo y
 * sin build: scroll suave, header dinámico, menú móvil, scrollspy, barra de
 * progreso, acordeón enlazado con foto, entradas animadas, parallax y
 * formulario.
 *
 * GSAP y Lenis llegan por CDN y son opcionales: si no cargan, o si el sistema
 * pide movimiento reducido, todo el contenido queda visible igual.
 */
(() => {
  'use strict';

  const WHATSAPP = '5490000000000'; // reemplazar por el número real
  const EMAIL = 'contacto@example.com'; // reemplazar por el correo real

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canAnimate = !reducedMotion && Boolean(window.gsap);

  const whatsappUrl = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

  /* ------------------------------ Scroll suave ------------------------------ */
  function initSmoothScroll() {
    if (reducedMotion || !window.Lenis) return null;

    const lenis = new window.Lenis({
      duration: 1.1,
      smoothWheel: true,
      syncTouch: false,
      autoRaf: true,
    });

    if (window.ScrollTrigger) lenis.on('scroll', window.ScrollTrigger.update);
    return lenis;
  }

  function initAnchorLinks(lenis) {
    $$('a[href^="#"]').forEach((link) => {
      const hash = link.getAttribute('href');
      if (hash.length < 2) return;

      link.addEventListener('click', (event) => {
        const target = document.getElementById(hash.slice(1));
        if (!target) return;
        event.preventDefault();

        // Las secciones ya traen padding propio; los bloques internos necesitan aire extra
        const extra = target.tagName === 'SECTION' || target.tagName === 'MAIN' ? 0 : 24;

        // El alto del header NO se resta acá en el caso de Lenis: ya descuenta
        // solo el scroll-padding-top declarado en el CSS.
        if (lenis) {
          lenis.scrollTo(target, { offset: -extra, duration: 1.2 });
        } else {
          const headerH = $('.header__bar').offsetHeight;
          const top = target.getBoundingClientRect().top + window.scrollY - headerH - extra;
          window.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
        }

        history.pushState(null, '', hash);

        // El foco acompaña al salto, para teclado y lectores de pantalla
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      });
    });
  }

  /* ------------------------------ Header, progreso y volver arriba ------------------------------ */
  function initScrollUi(lenis) {
    const header = $('[data-header]');
    const bar = $('[data-scroll-progress]');
    const topButton = $('[data-scroll-top]');
    const toggle = $('[data-menu-toggle]');

    const update = () => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;

      header.dataset.scrolled = String(y > 40 || toggle.getAttribute('aria-expanded') === 'true');
      bar.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
      topButton.dataset.visible = String(y > window.innerHeight * 0.75);
    };

    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        update();
        ticking = false;
      });
    }, { passive: true });

    topButton.addEventListener('click', () => {
      if (lenis) lenis.scrollTo(0, { duration: 1.4 });
      else window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    });

    update();
    return update;
  }

  /* ------------------------------ Menú móvil ------------------------------ */
  function initMobileMenu(onToggle) {
    const toggle = $('[data-menu-toggle]');
    const menu = $('[data-mobile-menu]');

    const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
    const setOpen = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      menu.dataset.open = String(open);
      onToggle();
    };

    toggle.addEventListener('click', () => setOpen(!isOpen()));
    $$('a', menu).forEach((link) => link.addEventListener('click', () => setOpen(false)));

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && isOpen()) {
        setOpen(false);
        toggle.focus();
      }
    });

    document.addEventListener('click', (event) => {
      if (isOpen() && !menu.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
    });

    window.matchMedia('(min-width: 1100px)').addEventListener('change', (event) => {
      if (event.matches) setOpen(false);
    });
  }

  /* ------------------------------ Scrollspy ------------------------------ */
  function initScrollSpy() {
    const links = $$('[data-nav-link]');
    const sections = $$('main > section[id]');

    // El hero también se observa: así, arriba de todo, no queda nada marcado
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((link) => {
          if (link.getAttribute('href') === `#${entry.target.id}`) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -54% 0px' });

    sections.forEach((section) => observer.observe(section));
  }

  /* ------------------------------ Acordeón + foto ------------------------------ */
  function initAccordion() {
    const root = $('[data-accordion]');
    if (!root) return;

    const triggers = $$('.accordion__trigger', root);
    const image = $('[data-gallery-image]');
    const caption = $('[data-gallery-caption]');
    let swapTimer;

    // Precarga para que el cambio de foto sea inmediato
    triggers.forEach((t) => { new Image().src = t.dataset.img; });

    const showPhoto = ({ img, alt, caption: text }) => {
      if (image.getAttribute('src') === img) return;
      window.clearTimeout(swapTimer);
      image.style.opacity = '0';
      swapTimer = window.setTimeout(() => {
        image.src = img;
        image.alt = alt;
        caption.textContent = text;
        image.style.opacity = '1';
      }, reducedMotion ? 0 : 250);
    };

    const setState = (trigger, open) => {
      trigger.setAttribute('aria-expanded', String(open));
      document.getElementById(trigger.getAttribute('aria-controls')).dataset.open = String(open);
    };

    triggers.forEach((trigger, index) => {
      trigger.addEventListener('click', () => {
        const open = trigger.getAttribute('aria-expanded') !== 'true';
        triggers.forEach((other) => setState(other, false));
        setState(trigger, open);
        if (open) showPhoto(trigger.dataset);

        // Las alturas cambiaron: ScrollTrigger recalcula
        window.setTimeout(() => window.ScrollTrigger?.refresh(), 450);
      });

      trigger.addEventListener('keydown', (event) => {
        const target = {
          ArrowDown: (index + 1) % triggers.length,
          ArrowUp: (index - 1 + triggers.length) % triggers.length,
          Home: 0,
          End: triggers.length - 1,
        }[event.key];
        if (target === undefined) return;
        event.preventDefault();
        triggers[target].focus();
      });
    });
  }

  /* ------------------------------ Entradas animadas ------------------------------ */
  function initHeroAnimation() {
    if (!canAnimate) return;

    window.gsap.timeline({ defaults: { ease: 'power3.out' } })
      .from('.hero__frame', { scale: 1.08, opacity: 0, duration: 1.4 })
      .from('[data-hero-item]', { y: 36, opacity: 0, duration: 0.9, stagger: 0.14 }, 0.2);
  }

  function initReveals() {
    if (!canAnimate) return;
    const { gsap } = window;

    const from = {
      up: { y: 36 },
      left: { x: -40 },
      right: { x: 40 },
    };

    const targets = $$('[data-reveal]');
    targets.forEach((el) => gsap.set(el, { ...from[el.dataset.reveal || 'up'], opacity: 0 }));
    document.documentElement.classList.add('anim');

    const reveal = (els) => gsap.to(els, {
      x: 0,
      y: 0,
      opacity: 1,
      duration: 0.8,
      stagger: 0.12,
      ease: 'power3.out',
      overwrite: true,
      clearProps: 'transform',
    });

    // IntersectionObserver (no ScrollTrigger): si fallara la sincronización
    // con el scroll suave, el contenido no puede quedar invisible.
    const observer = new IntersectionObserver((entries, obs) => {
      const visible = entries.filter((e) => e.isIntersecting).map((e) => e.target);
      if (!visible.length) return;
      visible.forEach((el) => obs.unobserve(el));
      reveal(visible);
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });

    targets.forEach((el) => observer.observe(el));

    // Salvaguarda: lo que ya quedó arriba de la pantalla (salto por ancla) se muestra
    window.addEventListener('scroll', () => {
      targets.forEach((el) => {
        if (el.getBoundingClientRect().bottom < 0 && getComputedStyle(el).opacity === '0') {
          gsap.set(el, { x: 0, y: 0, opacity: 1 });
          observer.unobserve(el);
        }
      });
    }, { passive: true });
  }

  /* ------------------------------ Parallax del hero ------------------------------ */
  function initParallax() {
    if (!canAnimate || !window.ScrollTrigger) return;
    if (!window.matchMedia('(min-width: 1024px)').matches) return;

    window.gsap.registerPlugin(window.ScrollTrigger);
    window.gsap.to('[data-hero-media]', {
      yPercent: 18,
      ease: 'none',
      scrollTrigger: { trigger: '[data-hero]', start: 'top top', end: 'bottom top', scrub: true },
    });
  }

  /* ------------------------------ WhatsApp ------------------------------ */
  function initWhatsappLinks() {
    $$('[data-whatsapp]').forEach((link) => { link.href = whatsappUrl(link.dataset.whatsapp); });
  }

  /* ------------------------------ Formulario ------------------------------
     El sitio no tiene servidor: la consulta se arma y se envía desde el
     WhatsApp o el programa de correo de quien la escribe. */
  function initForm() {
    const form = $('[data-form]');
    if (!form) return;

    const status = $('[data-form-status]', form);
    form.noValidate = true;

    const messageFor = (field) => {
      const value = field.value.trim();
      if (field.required && !value) {
        return {
          nombre: 'Escribí tu nombre.',
          telefono: 'Dejá un teléfono para responderte.',
          mensaje: 'Contá brevemente qué necesitás.',
        }[field.name];
      }
      if (field.name === 'telefono' && value.replace(/\D/g, '').length < 7) return 'Revisá el número: faltan dígitos.';
      if (field.type === 'email' && value && !field.validity.valid) return 'Revisá el correo: debe ser como nombre@dominio.com.';
      return '';
    };

    const validate = (field) => {
      const error = document.getElementById(field.getAttribute('aria-describedby'));
      if (!error) return true;
      const message = messageFor(field);
      error.textContent = message;
      field.setAttribute('aria-invalid', String(Boolean(message)));
      return !message;
    };

    const fields = $$('input, textarea', form);
    fields.forEach((field) => field.addEventListener('input', () => {
      if (field.getAttribute('aria-invalid') === 'true') validate(field);
    }));

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      status.textContent = '';

      const invalid = fields.filter((field) => !validate(field));
      if (invalid.length) {
        invalid[0].focus();
        return;
      }

      const data = Object.fromEntries(new FormData(form));
      const text = [
        'Hola, te escribo desde la web.',
        `Nombre: ${data.nombre.trim()}`,
        `Teléfono: ${data.telefono.trim()}`,
        data.email.trim() && `Correo: ${data.email.trim()}`,
        `Servicio: ${data.servicio}`,
        data.localidad.trim() && `Localidad: ${data.localidad.trim()}`,
        `Mensaje: ${data.mensaje.trim()}`,
      ].filter(Boolean).join('\n');

      if (event.submitter?.value === 'email') {
        const subject = encodeURIComponent(`Consulta web: ${data.servicio}`);
        window.location.href = `mailto:${EMAIL}?subject=${subject}&body=${encodeURIComponent(text)}`;
        status.textContent = 'Se abre tu programa de correo con la consulta escrita. Falta que la envíes.';
      } else {
        window.open(whatsappUrl(text), '_blank', 'noopener');
        status.textContent = 'Se abre WhatsApp con la consulta escrita. Falta que toques enviar.';
      }
    });
  }

  /* ------------------------------ Arranque ------------------------------ */
  const lenis = initSmoothScroll();
  initAnchorLinks(lenis);
  const updateScrollUi = initScrollUi(lenis);
  initMobileMenu(updateScrollUi);
  initScrollSpy();
  initAccordion();
  initWhatsappLinks();
  initForm();
  initParallax();
  initHeroAnimation();
  initReveals();

  $$('[data-current-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
})();
