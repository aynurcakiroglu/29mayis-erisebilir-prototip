document.addEventListener("DOMContentLoaded", () => {
  // 1. Yazı Boyutu Kontrolleri (A / A+ / A++)
  const htmlEl = document.documentElement;
  const fontButtons = document.querySelectorAll(".font-btn");

  fontButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const size = btn.dataset.size;

      htmlEl.classList.remove("font-small", "font-large", "font-xlarge");
      if (size === "small") htmlEl.classList.add("font-small");
      if (size === "large") htmlEl.classList.add("font-large");
      if (size === "xlarge") htmlEl.classList.add("font-xlarge");

      fontButtons.forEach((b) => {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
    });
  });

  // 2. Erişilebilir Mobil Menü
  const menuToggle = document.getElementById("menu-toggle");
  const mainNav = document.getElementById("ana-navigasyon");

  if (menuToggle && mainNav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = mainNav.classList.toggle("is-open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.setAttribute(
        "aria-label",
        isOpen ? "Ana menüyü kapat" : "Ana menüyü aç"
      );
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && mainNav.classList.contains("is-open")) {
        mainNav.classList.remove("is-open");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Ana menüyü aç");
        menuToggle.focus();
      }
    });
  }

  // 3. Erişilebilir Manşet (Slider)
  const slides = document.querySelectorAll(".slide");
  const prevBtn = document.getElementById("prev-slide");
  const nextBtn = document.getElementById("next-slide");
  const pauseBtn = document.getElementById("pause-slide");
  const statusEl = document.getElementById("slider-status");

  let currentIndex = 0;
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  let isPaused = prefersReducedMotion;
  let autoPlayTimer = null;

  function showSlide(index) {
    currentIndex = (index + slides.length) % slides.length;

    slides.forEach((slide, i) => {
      const active = i === currentIndex;
      slide.classList.toggle("is-active", active);
      slide.setAttribute("aria-hidden", String(!active));
      slide.hidden = !active;
    });

    if (statusEl) {
      statusEl.textContent = `Slayt ${currentIndex + 1} / ${slides.length}`;
    }
  }

  function updatePauseButton() {
    if (!pauseBtn) return;
    pauseBtn.setAttribute("aria-pressed", String(isPaused));
    pauseBtn.textContent = isPaused ? "▶ Devam Et" : "⏸ Duraklat";
  }

  function startAutoPlay() {
    stopAutoPlay();
    if (!isPaused) {
      autoPlayTimer = setInterval(() => {
        showSlide(currentIndex + 1);
      }, 6000);
    }
  }

  function stopAutoPlay() {
    if (autoPlayTimer) {
      clearInterval(autoPlayTimer);
      autoPlayTimer = null;
    }
  }

  if (slides.length > 0) {
    showSlide(0);
    updatePauseButton();
    startAutoPlay();

    prevBtn?.addEventListener("click", () => showSlide(currentIndex - 1));
    nextBtn?.addEventListener("click", () => showSlide(currentIndex + 1));

    pauseBtn?.addEventListener("click", () => {
      isPaused = !isPaused;
      updatePauseButton();
      if (isPaused) {
        stopAutoPlay();
      } else {
        startAutoPlay();
      }
    });

    // Klavye odağı slider içindeyken otomatik geçişi geçici durdur
    const sliderSection = document.querySelector(".hero-slider");
    sliderSection?.addEventListener("focusin", stopAutoPlay);
    sliderSection?.addEventListener("focusout", startAutoPlay);
  }
});
