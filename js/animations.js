// =============================================================
// 1. REGISTRO Y CONFIGURACIÓN GLOBAL DE GSAP
// =============================================================
gsap.registerPlugin(ScrollTrigger);
gsap.config({ force3D: true });

// Evita que ScrollTrigger recalcule todas las posiciones cuando la barra de navegación
// móvil (Chrome/Safari) se oculta/muestra al hacer scroll.
ScrollTrigger.config({ ignoreMobileResize: true });

// -------------------------------------------------------------
// Detección de mobile y "reduced motion"
// -------------------------------------------------------------
const isMobileViewport = () => window.matchMedia("(max-width: 767px)").matches;
const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// -------------------------------------------------------------
// HELPER: Configuración de ScrollReveal Sincronizado
// -------------------------------------------------------------
const setupScrollReveal = (selector, options = {}) => {
  const elements = gsap.utils.toArray(selector);
  if (!elements.length) return;

  const isMobile = isMobileViewport();

  // OPTIMIZACIÓN OPCIÓN 2:
  // Reducimos el recorrido vertical (y) y lateral (x) en móviles a un máximo de 8px-10px.
  // Esto mantiene la animación fluida en el hilo de composición de la GPU sin tirones durante el scroll.
  const rawY = options.y ?? 20;
  const rawX = options.x ?? 0;
  const yVal = isMobile ? Math.min(rawY, 10) : rawY;
  const xVal = isMobile
    ? (rawX < 0 ? Math.max(rawX, -10) : Math.min(rawX, 10))
    : rawX;

  const scaleVal = options.scale ?? 1;
  const durationVal = options.duration || 0.45;
  const easeVal = options.ease || "power2.out";
  const startVal = options.start || "top 90%";

  const requestedBlur = options.blur ?? 0;
  const blurVal = prefersReducedMotion()
    ? 0
    : (requestedBlur && isMobile
        ? Math.min(requestedBlur, Math.round(requestedBlur / 2))
        : requestedBlur);

  const fadeVal = options.fade ?? true;

  // Pre-configuración de visibilidad inicial
  const initialState = {
    y: yVal,
    x: xVal,
    scale: scaleVal,
    willChange: blurVal ? "transform, opacity, filter" : "transform, opacity",
  };
  if (fadeVal) initialState.autoAlpha = 0;
  if (blurVal) initialState.filter = `blur(${blurVal}px)`;
  gsap.set(elements, initialState);

  // Estado final de la animación
  const toState = {
    y: 0,
    x: 0,
    scale: 1,
    duration: blurVal ? Math.max(durationVal, 0.4) : durationVal,
    ease: easeVal,
  };
  if (fadeVal) toState.autoAlpha = 1;
  if (blurVal) toState.filter = "blur(0px)";

  const safeClearProps = blurVal ? "willChange,filter" : "willChange";

  if (options.stagger) {
    ScrollTrigger.batch(elements, {
      start: startVal,
      once: true,
      interval: 0.08,
      batchMax: 8,
      onEnter: (batch) => {
        gsap.to(batch, {
          ...toState,
          stagger: typeof options.stagger === "number" ? options.stagger : 0.08,
          overwrite: "auto",
          clearProps: safeClearProps,
          onComplete: options.onComplete || null,
        });
      },
    });
  } else {
    elements.forEach((el) => {
      gsap.to(el, {
        ...toState,
        overwrite: "auto",
        scrollTrigger: {
          trigger: el,
          start: startVal,
          toggleActions: "play none none none",
          once: true,
        },
        clearProps: safeClearProps,
        onComplete: options.onComplete || null,
      });
    });
  }
};

// =============================================================
// 2. INICIALIZACIÓN PRINCIPAL (DOM LOADED)
// =============================================================
document.addEventListener("DOMContentLoaded", () => {

  // -----------------------------------------------------------
  // A. INTERACTIVIDAD DEL LIGHTBOX / GALERÍA
  // -----------------------------------------------------------
  const items = Array.from(document.querySelectorAll('.gallery-item'));
  const modal = document.getElementById('lightbox-modal');
  const overlay = document.getElementById('lightbox-overlay');
  const modalImg = document.getElementById('lightbox-img');
  const modalTitle = document.getElementById('lightbox-title');
  const modalCategory = document.getElementById('lightbox-category');
  const btnClose = document.getElementById('lightbox-close');
  const btnPrev = document.getElementById('lightbox-prev');
  const btnNext = document.getElementById('lightbox-next');

  let currentIndex = 0;
  let isAnimating = false;

  function updateModalContent(index) {
    currentIndex = index;
    const item = items[currentIndex];
    if (!item) return;

    const src = item.getAttribute('data-src') || item.getAttribute('src') || '';
    const title = item.getAttribute('data-title') || '';
    const category = item.getAttribute('data-category') || '';

    if (modalImg) modalImg.src = src;
    if (modalTitle) modalTitle.textContent = title;

    if (modalCategory) {
      if (category) {
        modalCategory.textContent = category;
        modalCategory.classList.remove('hidden');
      } else {
        modalCategory.classList.add('hidden');
      }
    }
  }

  function openLightbox(index) {
    if (isAnimating || !modal) return;
    isAnimating = true;

    gsap.set([modalImg, modalCategory, modalTitle], { x: 0 });
    updateModalContent(index);

    modal.classList.remove('hidden', 'opacity-0');
    modal.classList.add('flex');
    document.body.style.overflow = 'hidden';

    const tl = gsap.timeline({
      onComplete: () => { isAnimating = false; }
    });

    tl.fromTo(overlay, 
      { opacity: 0 }, 
      { opacity: 1, duration: 0.3, ease: "power2.out" }
    )
    .fromTo(modalImg, 
      { scale: 0.85, opacity: 0, y: 15 }, 
      { scale: 1, opacity: 1, y: 0, duration: 0.4, ease: "back.out(1.2)" }, 
      "-=0.15"
    )
    .fromTo([modalCategory, modalTitle], 
      { y: 10, opacity: 0 }, 
      { y: 0, opacity: 1, duration: 0.3, stagger: 0.05, ease: "power2.out" }, 
      "-=0.2"
    );
  }

  function closeLightbox() {
    if (isAnimating || !modal || modal.classList.contains('hidden')) return;
    isAnimating = true;

    gsap.to([modalImg, modalCategory, modalTitle], {
      scale: 0.9,
      opacity: 0,
      duration: 0.2,
      ease: "power2.in"
    });

    gsap.to(overlay, {
      opacity: 0,
      duration: 0.25,
      ease: "power2.in",
      onComplete: () => {
        modal.classList.add('hidden', 'opacity-0');
        modal.classList.remove('flex');
        if (modalImg) modalImg.src = '';
        gsap.set([modalImg, modalCategory, modalTitle], { x: 0 }); 
        document.body.style.overflow = '';
        isAnimating = false;
      }
    });
  }

  function navigateLightbox(direction) {
    if (isAnimating || !items.length) return;
    isAnimating = true;

    const xOut = direction === 'next' ? -35 : 35;
    const xIn = direction === 'next' ? 35 : -35;

    const nextIndex = direction === 'next'
      ? (currentIndex + 1) % items.length
      : (currentIndex - 1 + items.length) % items.length;

    gsap.to([modalImg, modalCategory, modalTitle], {
      x: xOut,
      opacity: 0,
      duration: 0.18,
      ease: "power2.in",
      onComplete: () => {
        updateModalContent(nextIndex);
        gsap.set([modalImg, modalCategory, modalTitle], { x: xIn, opacity: 0 });

        gsap.to([modalImg, modalCategory, modalTitle], {
          x: 0,
          opacity: 1,
          duration: 0.28,
          ease: "power2.out",
          onComplete: () => { isAnimating = false; }
        });
      }
    });
  }

  items.forEach((item, index) => {
    item.addEventListener('click', () => openLightbox(index));
  });

  btnClose?.addEventListener('click', closeLightbox);
  overlay?.addEventListener('click', closeLightbox);
  btnNext?.addEventListener('click', () => navigateLightbox('next'));
  btnPrev?.addEventListener('click', () => navigateLightbox('prev'));

  document.addEventListener('keydown', (e) => {
    if (!modal || modal.classList.contains('hidden')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowRight') navigateLightbox('next');
    if (e.key === 'ArrowLeft') navigateLightbox('prev');
  });

  // -----------------------------------------------------------
  // B. ANIMACIONES DE SCROLL (gsap.context)
  // -----------------------------------------------------------
  gsap.context(() => {

    // -- HERO --
    const heroBg = document.getElementById("hero-bg");
    const heroAnims = document.querySelectorAll(".hero-anim");
    const heroTl = gsap.timeline({ defaults: { ease: "power2.out" } });

    if (heroBg) {
      gsap.set(heroBg, { scale: 1.05, autoAlpha: 0 });
      heroTl.to(heroBg, {
        scale: 1,
        autoAlpha: 0.85,
        duration: 0.8,
        clearProps: "willChange",
      });
    }

    if (heroAnims.length) {
      const isMobile = isMobileViewport();
      gsap.set(heroAnims, { y: isMobile ? 10 : 20, autoAlpha: 0 });
      heroTl.to(
        heroAnims,
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.5,
          stagger: 0.08,
          clearProps: "willChange",
        },
        "-=0.5"
      );
    }

    // -- BENEFICIOS --
    setupScrollReveal("#ahorros-prev .beneficios-anim", { stagger: true, y: 20 });

    // -- SOBRE NOSOTROS --
    setupScrollReveal("#nosotros-text-col .nosotros-anim:not(li)", { stagger: true });
    setupScrollReveal("#nosotros-text-col li.nosotros-anim", { stagger: 0.08, blur: 8, duration: 0.45, y: 0, x: -18 });
    setupScrollReveal("#nosotros-img-col", { y: 25 });

    // CONTADOR NOSOTROS
    const badge = document.getElementById("nosotros-badge");
    const contadorEl = document.getElementById("contador-anos");
    if (badge && contadorEl) {
      const counterTarget = { val: 0 };
      ScrollTrigger.create({
        trigger: badge,
        start: "top 90%",
        once: true,
        onEnter: () => {
          gsap.to(counterTarget, {
            val: 30,
            duration: 1.2,
            ease: "power1.out",
            onUpdate: () => {
              contadorEl.textContent = Math.round(counterTarget.val);
            },
            onComplete: () => {
              contadorEl.textContent = "30";
            }
          });
        },
      });
    }

    // -- SERVICIOS --
    setupScrollReveal("#servicios .text-center", { y: 15 });
    setupScrollReveal("#servicios [class*='md:flex-row'] > div", { stagger: true, y: 20 });
    setupScrollReveal("#servicios .grid > div", { stagger: true, y: 20 });

    // -- AHORROS & COMPARATIVA --
    setupScrollReveal("#ahorros .text-center", { y: 15 });
    setupScrollReveal("#ahorros .spotlight-card, #ahorros .group", { stagger: 0.12, y: 25 });

    // -- BARRAS DE PROGRESO (Bento & Comparativa) --
    const allBars = document.querySelectorAll(".bento-bar");
    const cardContainers = new Set();
    
    allBars.forEach((bar) => {
      const container = bar.closest(".group, .spotlight-card, .gas-card, .flex-1") || bar.parentElement;
      if (container) cardContainers.add(container);
    });

    cardContainers.forEach((card) => {
      const bars = card.querySelectorAll(".bento-bar");
      if (!bars.length) return;

      gsap.fromTo(bars, 
        { width: "0%" },
        {
          width: (i, target) => {
            const scale = parseFloat(target.getAttribute("data-scale") || "1");
            return `${scale * 100}%`;
          },
          duration: 1,
          ease: "power2.out",
          stagger: 0.15,
          scrollTrigger: {
            trigger: card,
            start: "top 88%",
            once: true,
          },
        }
      );
    });

    // -- GALERÍA --
    setupScrollReveal("#galeria .text-center", { y: 15 });
    setupScrollReveal("#galeria .gallery-item", { stagger: true, y: 20, start: "top 92%" });

    // -- CONTACTO --
    setupScrollReveal("#contacto .text-center", { y: 15 });
    setupScrollReveal("#contacto .grid > .border-beam-card-2xl", { stagger: true, y: 20 });

    setupScrollReveal(".form-border-glow", { y: 25, duration: 0.5, start: "top 88%", fade: false });
    setupScrollReveal(".form-border-glow form > div", {
      stagger: 0.06,
      y: 15,
      duration: 0.35,
      start: "top 88%"
    });
    setupScrollReveal(".form-border-glow button", {
      y: 15,
      duration: 0.35,
      start: "top 88%"
    });

    const mapaContainer = document.querySelector("#contacto iframe")?.closest("div");
    if (mapaContainer) {
      setupScrollReveal(mapaContainer, { y: 25, duration: 0.5, start: "top 88%" });
    }

    setupScrollReveal("#contact-cta .cta-animated-bg", { y: 20, scale: 0.98, start: "top 90%" });

    // -- FOOTER --
    setupScrollReveal("#site-footer .footer-col-anim", { stagger: 0.1, y: 18, start: "top 95%" });
    setupScrollReveal("#site-footer .footer-bottom-anim", { y: 10, duration: 0.5, start: "top 98%" });

    // -- NAVBAR INFERIOR --
    const bottomNav = document.getElementById("bottom-nav");
    if (bottomNav) {
      gsap.set(bottomNav, { yPercent: 120, autoAlpha: 0 });
      gsap.to(bottomNav, {
        yPercent: 0,
        autoAlpha: 1,
        duration: 0.5,
        ease: "back.out(1.2)",
        delay: 0.2,
        clearProps: "willChange",
      });

      const navItems = bottomNav.querySelectorAll("[data-nav-item]");
      navItems.forEach((item) => {
        item.addEventListener("click", () => {
          const icon = item.querySelector(".material-symbols-outlined");
          if (icon) {
            gsap.fromTo(icon, { scale: 0.75 }, { scale: 1, duration: 0.3, ease: "back.out(2)" });
          }
        });
      });
    }

  }, document.body);

});

// =============================================================
// 3. RECÁLCULO SEGURO AL CARGAR FUENTES E IMÁGENES
// =============================================================
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => {
    ScrollTrigger.refresh();
  });
}

window.addEventListener("load", () => {
  ScrollTrigger.refresh();
});