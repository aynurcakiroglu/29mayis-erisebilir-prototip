document.addEventListener("DOMContentLoaded", function () {
  // 1. Yazı Boyutu Kontrolleri (A- / A / A+ / A++)
  const htmlEl = document.documentElement;
  const fontButtons = document.querySelectorAll(".font-btn");

  fontButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const size = btn.dataset.size;

      htmlEl.classList.remove("font-small", "font-large", "font-xlarge");
      if (size === "small") htmlEl.classList.add("font-small");
      if (size === "large") htmlEl.classList.add("font-large");
      if (size === "xlarge") htmlEl.classList.add("font-xlarge");

      fontButtons.forEach(function (b) {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
    });
  });

  // 2. Erişilebilir Mobil Menü
  const menuToggle = document.getElementById("menu-toggle");
  const mainNav = document.getElementById("ana-navigasyon");

  if (menuToggle && mainNav) {
    menuToggle.addEventListener("click", function () {
      const isOpen = mainNav.classList.toggle("is-open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.setAttribute("aria-label", isOpen ? "Ana menüyü kapat" : "Ana menüyü aç");
    });

    document.addEventListener("keydown", function (e) {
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
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let isPaused = prefersReducedMotion;
  let autoPlayTimer = null;

  function showSlide(index) {
    currentIndex = (index + slides.length) % slides.length;

    slides.forEach(function (slide, i) {
      const active = i === currentIndex;
      slide.classList.toggle("is-active", active);
      slide.setAttribute("aria-hidden", String(!active));
      slide.hidden = !active;
    });

    if (statusEl) {
      statusEl.textContent = "Slayt " + (currentIndex + 1) + " / " + slides.length;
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
      autoPlayTimer = setInterval(function () {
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

    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        showSlide(currentIndex - 1);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        showSlide(currentIndex + 1);
      });
    }

    if (pauseBtn) {
      pauseBtn.addEventListener("click", function () {
        isPaused = !isPaused;
        updatePauseButton();
        if (isPaused) {
          stopAutoPlay();
        } else {
          startAutoPlay();
        }
      });
    }

    const sliderSection = document.querySelector(".hero-slider");
    if (sliderSection) {
      sliderSection.addEventListener("focusin", stopAutoPlay);
      sliderSection.addEventListener("focusout", startAutoPlay);
    }
  }

  // 4. Sayfa İçi Arama Filtreleme
  const searchForm = document.querySelector(".site-search");
  const searchInput = document.getElementById("arama-kutusu");
  const searchStatus = document.getElementById("search-status");
  const searchableItems = document.querySelectorAll(".card, .event-item");

  function resetSearch() {
    searchableItems.forEach(function (item) {
      item.hidden = false;
    });
    if (searchStatus) {
      searchStatus.classList.remove("is-visible");
      searchStatus.innerHTML = "";
    }
    if (searchInput) {
      searchInput.value = "";
    }
  }

  if (searchForm && searchInput && searchStatus) {
    searchForm.addEventListener("submit", function (e) {
      e.preventDefault();
      const query = searchInput.value.trim().toLocaleLowerCase("tr-TR");

      if (!query) {
        resetSearch();
        return;
      }

      let matchCount = 0;
      searchableItems.forEach(function (item) {
        const text = item.textContent.toLocaleLowerCase("tr-TR");
        const isMatch = text.includes(query);
        item.hidden = !isMatch;
        if (isMatch) matchCount++;
      });

      searchStatus.classList.add("is-visible");
      searchStatus.innerHTML =
        '<span>"' +
        searchInput.value.trim() +
        '" araması için ' +
        matchCount +
        ' sonuç bulundu.</span>' +
        '<button type="button" class="clear-search-btn">Aramayı Temizle</button>';

      const clearBtn = searchStatus.querySelector(".clear-search-btn");
      if (clearBtn) {
        clearBtn.addEventListener("click", function () {
          resetSearch();
          searchInput.focus();
        });
      }

      const duyurularEl = document.getElementById("duyurular");
      if (duyurularEl) {
        duyurularEl.scrollIntoView({ behavior: "smooth" });
      }
    });
  }
});
