document.addEventListener('DOMContentLoaded', () => {
  /* =========================================
     1. PARALLAX 3D DOS ÍCONES NA HERO
     ========================================= */
  const floatingItems = document.querySelectorAll('.floating-item');
  const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;
  const baseAngles = [-14, 12, 18, -10, 14, -12, -16, 10];

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!isTouchDevice && floatingItems.length > 0 && !reducedMotion.matches) {
    let mouseX = 0;
    let mouseY = 0;
    let currentX = 0;
    let currentY = 0;

    window.addEventListener('mousemove', (e) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    });

    function animateParallax() {
      if (reducedMotion.matches) return;
      currentX += (mouseX - currentX) * 0.08;
      currentY += (mouseY - currentY) * 0.08;

      floatingItems.forEach((item, index) => {
        const speed = parseFloat(item.dataset.speed) || 20;
        const tilt = parseFloat(item.dataset.tilt) || 12;
        const baseZ = baseAngles[index % baseAngles.length];

        const translateX = currentX * speed;
        const translateY = currentY * speed;
        const rotateY = currentX * tilt;
        const rotateX = -currentY * tilt;

        item.style.transform = `
          translate3d(${translateX}px, ${translateY}px, 0)
          rotateZ(${baseZ}deg)
          rotateX(${rotateX}deg)
          rotateY(${rotateY}deg)
        `;
      });

      requestAnimationFrame(animateParallax);
    }

    animateParallax();
  }

  /* =========================================
     2. ANIMAÇÃO DE TEXTO PALAVRA POR PALAVRA AO ROLAR
     ========================================= */
  const animatedHeadings = document.querySelectorAll('[data-animate-words]');

  animatedHeadings.forEach((heading) => {
    const rawText = heading.textContent.trim();
    const words = rawText.split(/\s+/);

    heading.innerHTML = words
      .map(
        (word, idx) =>
          `<span class="word-mask"><span class="word-item" style="transition-delay: ${idx * 75}ms">${word}</span></span>`
      )
      .join(' ');
  });

  if (animatedHeadings.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.3 }
    );

    animatedHeadings.forEach((heading) => observer.observe(heading));
  }

  /* =========================================
     3. SELETOR "COMO FUNCIONA" (CLIENTE VS PRESTADOR)
     ========================================= */
  const roleTabs = document.querySelectorAll('.role-tab');
  const stepsCliente = document.getElementById('steps-cliente');
  const stepsPrestador = document.getElementById('steps-prestador');

  roleTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      roleTabs.forEach((t) => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');

      const target = tab.dataset.target;
      if (target === 'steps-cliente') {
        stepsCliente.classList.remove('hidden');
        stepsPrestador.classList.add('hidden');
      } else {
        stepsPrestador.classList.remove('hidden');
        stepsCliente.classList.add('hidden');
      }
    });
  });

  /* =========================================
     4. ANIMAÇÃO DE ENTRADA DO LEQUE "COMO FUNCIONA"
     ========================================= */
  const hiwSection = document.getElementById('como-funciona');
  if (hiwSection) {
    const deckObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            hiwSection.classList.add('deck-visible');
            deckObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2 }
    );
    deckObserver.observe(hiwSection);
  }
});