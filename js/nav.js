function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', function (e) {
      const targetId = this.getAttribute('href');
      
      if (targetId === '#' || !targetId) return;

      const target = document.querySelector(targetId);

      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });
}

function initNavScrollBehavior() {
  const nav = document.getElementById('main-nav');
  if (!nav) return;

  // 1. Animación de entrada inicial desde arriba al cargar la página
  gsap.fromTo(nav, 
    { 
      yPercent: -100, 
      opacity: 0 
    },
    { 
      yPercent: 0, 
      opacity: 1, 
      duration: 0.6, 
      ease: "power2.out" 
    }
  );

  // 2. Timeline para el efecto Hide/Show inteligente
  const showNav = gsap.fromTo(nav, 
    { yPercent: -100 },
    { yPercent: 0, duration: 0.3, ease: "power2.out", paused: true }
  ).progress(1);

  // Variables para controlar la tolerancia y evitar disparos falsos
  let lastScroll = 0;
  const threshold = 12; // Píxeles mínimos de diferencia para validar el cambio de dirección

  // 3. Control mediante ScrollTrigger con umbral de tolerancia
  ScrollTrigger.create({
    start: "top top",
    end: "max",
    onUpdate: (self) => {
      const currentScroll = self.scroll();
      const diff = Math.abs(currentScroll - lastScroll);

      // Solo actuamos si el desplazamiento supera el umbral de tolerancia
      if (diff > threshold) {
        // Oculta al bajar rápido y pasar los 100px iniciales
        if (self.direction === 1 && currentScroll > 100) {
          showNav.reverse();
        } 
        // Muestra al subir de verdad
        else if (self.direction === -1) {
          showNav.play();
        }
        lastScroll = currentScroll;
      }

      // Estilo de fondo fluido (Glassmorphic)
      if (currentScroll > 20) {
        nav.classList.add('shadow-xl', 'bg-background/90', 'border-chrome/10', 'backdrop-blur-xl');
        nav.classList.remove('bg-background/70', 'border-chrome/5');
      } else {
        nav.classList.remove('shadow-xl', 'bg-background/90', 'border-chrome/10', 'backdrop-blur-xl');
        nav.classList.add('bg-background/70', 'border-chrome/5');
      }
    }
  });
}

function initBottomNavScrollBehavior() {
  const bottomNav = document.getElementById('bottom-nav');
  if (!bottomNav) return;

  // Timeline de Hide/Show. La animación de ENTRADA inicial (al cargar la página)
  // ya la maneja animations.js; acá solo controlamos la reacción al scroll.
  const showBottomNav = gsap.fromTo(bottomNav,
    { yPercent: 120 },
    { yPercent: 0, duration: 0.3, ease: "power2.out", paused: true }
  ).progress(1);

  // Mismo umbral de tolerancia que el navbar de escritorio, para mantener
  // consistencia de comportamiento y evitar disparos falsos por micro-scrolls.
  let lastScroll = 0;
  const threshold = 12;

  ScrollTrigger.create({
    start: "top top",
    end: "max",
    onUpdate: (self) => {
      const currentScroll = self.scroll();
      const diff = Math.abs(currentScroll - lastScroll);

      if (diff > threshold) {
        // Oculta al bajar y pasar los 100px iniciales
        if (self.direction === 1 && currentScroll > 100) {
          showBottomNav.reverse();
        }
        // Muestra al subir
        else if (self.direction === -1) {
          showBottomNav.play();
        }
        lastScroll = currentScroll;
      }
    }
  });
}

function initThemeToggle() {
  const toggleBtn = document.getElementById('theme-toggle');
  const icon = document.getElementById('theme-toggle-icon');
  if (!toggleBtn || !icon) return;

  const root = document.documentElement;

  function syncIcon() {
    const isDark = root.classList.contains('dark');
    icon.textContent = isDark ? 'dark_mode' : 'light_mode';
    toggleBtn.setAttribute('aria-pressed', String(isDark));
  }

  syncIcon();

  toggleBtn.addEventListener('click', () => {
    const isDark = root.classList.toggle('dark');
    try {
      localStorage.setItem('theme', isDark ? 'dark' : 'light');
    } catch (e) {
      // Si localStorage no está disponible (modo privado, etc.), el toggle
      // sigue funcionando para la sesión actual, solo no persiste entre visitas.
    }
    syncIcon();
  });
}

function initNavActiveState() {
  const sections = document.querySelectorAll('main section[id], section[id]');
  const desktopNavItems = document.querySelectorAll('.nav-pill-item');
  const bottomNavItems = document.querySelectorAll('#bottom-nav [data-nav-item]');
  
  if (!sections.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        const id = entry.target.getAttribute('id');

        // 1. Actualizar Menú Desktop
        desktopNavItems.forEach((item) => {
          const isActive = item.getAttribute('href') === '#' + id;
          if (isActive) {
            item.classList.add('text-amber-400', 'bg-amber-400/10', 'font-bold');
            item.classList.remove('text-on-surface-variant', 'hover:text-on-surface', 'hover:bg-chrome/10');
          } else {
            item.classList.remove('text-amber-400', 'bg-amber-400/10', 'font-bold');
            item.classList.add('text-on-surface-variant', 'hover:text-on-surface', 'hover:bg-chrome/10');
          }
        });

        // 2. Actualizar Bottom Nav (Móvil)
        bottomNavItems.forEach((item) => {
          const isActive = item.getAttribute('href') === '#' + id;
          if (isActive) {
            item.classList.add('text-amber-400', 'bg-amber-400/10', 'font-bold');
            item.classList.remove('text-on-surface-variant/70');
          } else {
            item.classList.remove('text-amber-400', 'bg-amber-400/10', 'font-bold');
            item.classList.add('text-on-surface-variant/70');
          }
        });
      });
    },
    { rootMargin: '-30% 0px -50% 0px' }
  );

  sections.forEach((section) => observer.observe(section));
}

// Inicializador principal
function initNav() {
  initSmoothScroll();
  initNavScrollBehavior();
  initBottomNavScrollBehavior();
  initThemeToggle();
  initNavActiveState();
}

// Ejecución al cargar el DOM
document.addEventListener('DOMContentLoaded', initNav);