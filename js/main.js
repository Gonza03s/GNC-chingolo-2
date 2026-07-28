/* ============================================
   main.js
   Punto de entrada general: espera a que el DOM
   esté listo y llama a los inits de cada módulo.
   ============================================ */

document.querySelectorAll('.spotlight-card').forEach((card) => {
  card.addEventListener('mousemove', (e) => {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    card.style.setProperty('--mouse-x', `${x}px`);
    card.style.setProperty('--mouse-y', `${y}px`);
  });
});

const formContainer = document.querySelector('.form-border-glow');
if (formContainer) {
  formContainer.addEventListener('pointermove', (e) => {
    const rect = formContainer.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    formContainer.style.setProperty('--x', `${x}px`);
    formContainer.style.setProperty('--y', `${y}px`);
  });
}

/* ============================================
   MODAL DE CONFIRMACIÓN DEL FORMULARIO
   Transición estilo "elemento compartido": el modal nace desde
   la posición/tamaño del botón de submit y crece hacia el centro,
   con un blur-reveal (arranca desenfocado, termina nítido).
   Reutiliza el mismo modal tanto para éxito como para error.
   ============================================ */
(() => {
  const modal = document.getElementById('form-modal');
  const overlay = document.getElementById('form-modal-overlay');
  const card = document.getElementById('form-modal-card');
  const closeBtn = document.getElementById('form-modal-close');
  const okBtn = document.getElementById('form-modal-ok');
  const iconWrap = document.getElementById('form-modal-icon-wrap');
  const icon = document.getElementById('form-modal-icon');
  const titleEl = document.getElementById('form-modal-title');
  const messageEl = document.getElementById('form-modal-message');

  if (!modal || !overlay || !card) return;

  let isAnimating = false;

  // Calcula el origen (centro + escala) a partir del botón que disparó el modal,
  // para que la card "nazca" desde ahí en vez de aparecer directamente en el centro.
  function getOriginTransform(originEl) {
    if (!originEl) return null;
    const originRect = originEl.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    if (!cardRect.width || !cardRect.height) return null;

    const originX = originRect.left + originRect.width / 2;
    const originY = originRect.top + originRect.height / 2;
    const cardX = cardRect.left + cardRect.width / 2;
    const cardY = cardRect.top + cardRect.height / 2;

    const scaleX = originRect.width / cardRect.width;
    const scaleY = originRect.height / cardRect.height;
    const scale = Math.min(Math.max(Math.min(scaleX, scaleY), 0.15), 1);

    return { x: originX - cardX, y: originY - cardY, scale };
  }

  function openFormModal({ success = true, originEl = null } = {}) {
    if (isAnimating) return;
    isAnimating = true;

    if (success) {
      iconWrap.className = 'w-14 h-14 mx-auto rounded-full bg-primary-container/15 flex items-center justify-center mb-md';
      icon.className = 'material-symbols-outlined text-primary-container';
      icon.textContent = 'check_circle';
      titleEl.textContent = '¡Mensaje enviado!';
      messageEl.textContent = 'Gracias por tu consulta. Nos pondremos en contacto a la brevedad.';
    } else {
      iconWrap.className = 'w-14 h-14 mx-auto rounded-full bg-error/15 flex items-center justify-center mb-md';
      icon.className = 'material-symbols-outlined text-error';
      icon.textContent = 'error';
      titleEl.textContent = 'Algo salió mal';
      messageEl.textContent = 'No pudimos enviar tu mensaje. Probá de nuevo en unos segundos.';
    }

    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.body.style.overflow = 'hidden';

    gsap.set(overlay, { autoAlpha: 0 });

    const origin = getOriginTransform(originEl);
    gsap.set(card, {
      autoAlpha: 0,
      filter: 'blur(10px)',
      x: origin ? origin.x : 0,
      y: origin ? origin.y : 0,
      scale: origin ? origin.scale : 0.85,
    });

    const tl = gsap.timeline({
      onComplete: () => { isAnimating = false; },
    });

    tl.to(overlay, { autoAlpha: 1, duration: 0.3, ease: 'power2.out' })
      .to(card, {
        x: 0,
        y: 0,
        scale: 1,
        autoAlpha: 1,
        filter: 'blur(0px)',
        duration: 0.5,
        ease: 'power3.out',
      }, '-=0.2');
  }

  function closeFormModal() {
    if (isAnimating || modal.classList.contains('hidden')) return;
    isAnimating = true;

    const submitBtn = document.querySelector('#form button[type="submit"]');
    const origin = getOriginTransform(submitBtn);

    const tl = gsap.timeline({
      onComplete: () => {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        document.body.style.overflow = '';
        gsap.set(card, { clearProps: 'all' });
        isAnimating = false;
      },
    });

    tl.to(card, {
      x: origin ? origin.x : 0,
      y: origin ? origin.y : 0,
      scale: origin ? origin.scale : 0.85,
      autoAlpha: 0,
      filter: 'blur(10px)',
      duration: 0.35,
      ease: 'power2.in',
    })
      .to(overlay, { autoAlpha: 0, duration: 0.25, ease: 'power2.in' }, '-=0.2');
  }

  closeBtn?.addEventListener('click', closeFormModal);
  okBtn?.addEventListener('click', closeFormModal);
  overlay.addEventListener('click', closeFormModal);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeFormModal();
  });

  // Se exponen para que el handler de submit del formulario las pueda usar
  window.openFormModal = openFormModal;
  window.closeFormModal = closeFormModal;
})();

/* ============================================
   ENVÍO DEL FORMULARIO DE CONTACTO (Web3Forms)
   ============================================ */
const form = document.getElementById('form');

if (form) {
  const submitBtn = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = new FormData(form);
    const originalHTML = submitBtn.innerHTML;

    submitBtn.textContent = 'Enviando...';
    submitBtn.disabled = true;

    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        window.openFormModal?.({ success: true, originEl: submitBtn });
        form.reset();
      } else {
        window.openFormModal?.({ success: false, originEl: submitBtn });
        console.error('Web3Forms error:', data.message);
      }
    } catch (error) {
      window.openFormModal?.({ success: false, originEl: submitBtn });
      console.error('Error de red al enviar el formulario:', error);
    } finally {
      submitBtn.innerHTML = originalHTML;
      submitBtn.disabled = false;
    }
  });
}
