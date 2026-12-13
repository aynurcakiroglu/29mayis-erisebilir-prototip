/* İstanbul 29 Mayıs Üniversitesi — Erişilebilir Prototip
   Betik <head> içinde "defer" ile yüklenir; yine de DOM hazır değilse bekler. */
(function () {
  "use strict";

  function init() {
    initFontSize();
    initMobileMenu();
    initSlider();
    initSearch();
    initA11yMenu();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  /* ---------------------------------------------------------------
  1. Yazı Boyutu Kontrolleri (A- / A / A+ / A++) — tercih hatırlanır
  ---------------------------------------------------------------- */
  function initFontSize() {
    var htmlEl = document.documentElement;
    var fontButtons = document.querySelectorAll(".font-btn");
    var sizeClasses = { small: "font-small", normal: "", large: "font-large", xlarge: "font-xlarge" };

    function applySize(size) {
      if (!(size in sizeClasses)) size = "normal";
      htmlEl.classList.remove("font-small", "font-large", "font-xlarge");
      if (sizeClasses[size]) htmlEl.classList.add(sizeClasses[size]);

      fontButtons.forEach(function (b) {
        b.setAttribute("aria-pressed", b.dataset.size === size ? "true" : "false");
      });

      try { localStorage.setItem("yaziBoyutu", size); } catch (e) { /* depolama kapalı olabilir */ }
    }

    var saved = "normal";
    try { saved = localStorage.getItem("yaziBoyutu") || "normal"; } catch (e) { /* yok say */ }
    applySize(saved);

    fontButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        applySize(btn.dataset.size);
      });
    });
  }

  /* ---------------------------------------------------------------
  2. Erişilebilir Mobil Menü
  ---------------------------------------------------------------- */
  function initMobileMenu() {
    var menuToggle = document.getElementById("menu-toggle");
    var mainNav = document.getElementById("ana-navigasyon");
    if (!menuToggle || !mainNav) return;

    function setMenu(open) {
      mainNav.classList.toggle("is-open", open);
      menuToggle.setAttribute("aria-expanded", String(open));
    }

    menuToggle.addEventListener("click", function () {
      setMenu(!mainNav.classList.contains("is-open"));
    });

    // Esc: menü açıksa kapat, odağı düğmeye geri ver
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && mainNav.classList.contains("is-open")) {
        setMenu(false);
        menuToggle.focus();
      }
    });

    // Sayfa içi bağlantıya tıklanınca menüyü kapat
    mainNav.addEventListener("click", function (e) {
      if (e.target.closest("a") && window.matchMedia("(max-width: 820px)").matches) {
        setMenu(false);
      }
    });
  }

  /* ---------------------------------------------------------------
  3. Erişilebilir Manşet (Slider)
  ---------------------------------------------------------------- */
  function initSlider() {
    var sliderSection = document.querySelector(".hero-slider");
    if (!sliderSection) return;

    var slides = sliderSection.querySelectorAll(".slide");
    var prevBtn = document.getElementById("prev-slide");
    var nextBtn = document.getElementById("next-slide");
    var pauseBtn = document.getElementById("pause-slide");
    var statusEl = document.getElementById("slider-status");
    if (slides.length === 0) return;

    var INTERVAL = 6000;
    var currentIndex = 0;
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var userPaused = reduceMotion;
    var tempPaused = false;
    var timer = null;

    function showSlide(index, announce) {
      currentIndex = (index + slides.length) % slides.length;

      slides.forEach(function (slide, i) {
        var active = i === currentIndex;
        slide.classList.toggle("is-active", active);
        slide.hidden = !active;
      });

      if (statusEl) {
        statusEl.setAttribute("aria-live", announce ? "polite" : "off");
        statusEl.textContent = "Slayt " + (currentIndex + 1) + " / " + slides.length;
      }
    }

    function stopTimer() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }

    function syncTimer() {
      stopTimer();
      if (!userPaused && !tempPaused) {
        timer = setInterval(function () {
          showSlide(currentIndex + 1, false);
        }, INTERVAL);
      }
    }

    function updatePauseButton() {
      if (!pauseBtn) return;
      pauseBtn.innerHTML = userPaused
        ? '<span aria-hidden="true">▶</span> Otomatik Oynat'
        : '<span aria-hidden="true">⏸</span> Duraklat';
      pauseBtn.classList.toggle("is-paused", userPaused);
    }

    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        showSlide(currentIndex - 1, true);
        syncTimer();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        showSlide(currentIndex + 1, true);
        syncTimer();
      });
    }

    if (pauseBtn) {
      pauseBtn.addEventListener("click", function () {
        userPaused = !userPaused;
        updatePauseButton();
        syncTimer();
      });
    }

    sliderSection.addEventListener("focusin", function () {
      tempPaused = true;
      syncTimer();
    });
    sliderSection.addEventListener("focusout", function (e) {
      if (!sliderSection.contains(e.relatedTarget)) {
        tempPaused = false;
        syncTimer();
      }
    });

    sliderSection.addEventListener("mouseenter", function () {
      tempPaused = true;
      syncTimer();
    });
    sliderSection.addEventListener("mouseleave", function () {
      tempPaused = sliderSection.contains(document.activeElement);
      syncTimer();
    });

    sliderSection.addEventListener("keydown", function (e) {
      if (e.target.matches("input, textarea")) return;
      if (e.key === "ArrowLeft") {
        showSlide(currentIndex - 1, true);
      } else if (e.key === "ArrowRight") {
        showSlide(currentIndex + 1, true);
      }
    });

    showSlide(0, false);
    updatePauseButton();
    syncTimer();
  }

  /* ---------------------------------------------------------------
  4. Sayfa İçi Arama Filtreleme
  ---------------------------------------------------------------- */
  function initSearch() {
    var searchForm = document.querySelector(".site-search");
    var searchInput = document.getElementById("arama-kutusu");
    var statusBox = document.getElementById("search-status");
    var statusMsg = document.getElementById("search-message");
    var clearBtn = document.getElementById("clear-search");
    if (!searchForm || !searchInput || !statusBox || !statusMsg) return;

    var items = document.querySelectorAll(".searchable");
    var sections = document.querySelectorAll(".searchable-section");

    function normalize(text) {
      return text.toLocaleLowerCase("tr-TR").replace(/\s+/g, " ").trim();
    }

    function resetSearch(moveFocus) {
      items.forEach(function (item) { item.hidden = false; });
      sections.forEach(function (sec) { sec.hidden = false; });
      statusMsg.textContent = "";
      statusBox.hidden = true;
      searchInput.value = "";
      if (moveFocus) searchInput.focus();
    }

    searchForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var rawQuery = searchInput.value.trim();
      var query = normalize(rawQuery);

      if (!query) {
        resetSearch(false);
        return;
      }

      var matchCount = 0;
      var firstMatch = null;

      items.forEach(function (item) {
        var isMatch = normalize(item.textContent).indexOf(query) !== -1;
        item.hidden = !isMatch;
        if (isMatch) {
          matchCount++;
          if (!firstMatch) firstMatch = item;
        }
      });

      sections.forEach(function (sec) {
        sec.hidden = sec.querySelectorAll(".searchable:not([hidden])").length === 0;
      });

      statusBox.hidden = false;
      statusMsg.textContent = matchCount > 0
        ? "“" + rawQuery + "” araması için " + matchCount + " sonuç bulundu."
        : "“" + rawQuery + "” araması için sonuç bulunamadı. Farklı bir kelime deneyin.";

      var smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      var target = firstMatch ? firstMatch.closest(".searchable-section") : statusBox;
      if (target) {
        target.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
      }
    });

    searchInput.addEventListener("search", function () {
      if (!searchInput.value.trim()) resetSearch(false);
    });

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        resetSearch(true);
      });
    }
  }

  /* ---------------------------------------------------------------
  5. YÖK Tarzı Erişilebilirlik Menüsü
  ---------------------------------------------------------------- */
  function initA11yMenu() {
    var htmlEl = document.documentElement;
    var toggleBtn = document.getElementById("a11y-toggle-btn");
    var panel = document.getElementById("a11y-panel");
    var closeBtn = document.getElementById("a11y-close-btn");
    var resetBtn = document.getElementById("a11y-reset-btn");
    if (!toggleBtn || !panel) return;

    var switchRows = panel.querySelectorAll(".a11y-switch-row");

    var optLineHeight = document.getElementById("opt-line-height");
    var stateLineHeight = document.getElementById("state-line-height");
    var optTextSize = document.getElementById("opt-text-size");
    var stateTextSize = document.getElementById("state-text-size");
    var optBigCursor = document.getElementById("opt-big-cursor");
    var stateBigCursor = document.getElementById("state-big-cursor");
    var optHideImages = document.getElementById("opt-hide-images");
    var stateHideImages = document.getElementById("state-hide-images");
    var optStopAnim = document.getElementById("opt-stop-anim");
    var stateStopAnim = document.getElementById("state-stop-anim");
    var optFontFamily = document.getElementById("opt-font-family");
    var stateFontFamily = document.getElementById("state-font-family");

    var STORAGE_KEY = "a11yMenuState";
    var lineLabels = ["Normal", "Geniş", "Çok Geniş"];
    var textLabels = ["Normal", "Büyük", "Çok Büyük"];
    var fontLabels = ["Varsayılan", "Disleksi Dostu", "Sabit Genişlik"];

    function getDefaultState() {
      return {
        profiles: {
          seizure: false,
          "low-vision": false,
          blind: false,
          dyslexia: false,
          elderly: false
        },
        lineHeight: 0,
        textSize: 0,
        bigCursor: false,
        hideImages: false,
        stopAnim: false,
        fontFamily: 0
      };
    }

    var state = getDefaultState();
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          state = Object.assign(getDefaultState(), parsed);
          state.profiles = Object.assign(getDefaultState().profiles, parsed.profiles || {});
        }
      }
    } catch (e) { /* depolama kapalı olabilir */ }

    function saveState() {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* yok say */ }
    }

    function applyState() {
      var p = state.profiles;

      // Eski erişilebilirlik sınıflarını temizle
      htmlEl.classList.remove(
        "a11y-line-wide",
        "a11y-line-xwide",
        "a11y-dyslexia-font",
        "a11y-mono-font",
        "a11y-hide-images",
        "a11y-big-cursor",
        "a11y-stop-anim",
        "a11y-high-contrast",
        "a11y-seizure"
      );

      // Profillerin ve manuel seçimlerin birleşik etkisi
      var effLine = state.lineHeight;
      if ((p.dyslexia || p.elderly) && effLine < 1) effLine = 1;

      var effText = state.textSize;
      if ((p["low-vision"] || p.elderly) && effText < 1) effText = 1;

      var effCursor = state.bigCursor || p.elderly;
      var effHideImages = state.hideImages;
      var effStopAnim = state.stopAnim || p.seizure || p.blind || p.dyslexia;
      var effFont = state.fontFamily;
      if (p.dyslexia && effFont === 0) effFont = 1;

      if (effLine === 1) htmlEl.classList.add("a11y-line-wide");
      if (effLine === 2) htmlEl.classList.add("a11y-line-xwide");

      if (effText === 1) {
        htmlEl.classList.remove("font-small", "font-xlarge");
        htmlEl.classList.add("font-large");
      } else if (effText === 2) {
        htmlEl.classList.remove("font-small", "font-large");
        htmlEl.classList.add("font-xlarge");
      } else {
        // Üst bardaki yazı boyutu tercihi normal ise büyük sınıfları temizle
        var topSaved = "normal";
        try { topSaved = localStorage.getItem("yaziBoyutu") || "normal"; } catch (e) { /* yok say */ }
        if (topSaved === "normal") {
          htmlEl.classList.remove("font-small", "font-large", "font-xlarge");
        }
      }

      if (effCursor) htmlEl.classList.add("a11y-big-cursor");
      if (effHideImages) htmlEl.classList.add("a11y-hide-images");
      if (effStopAnim) {
        htmlEl.classList.add("a11y-stop-anim");
        var pauseSlideBtn = document.getElementById("pause-slide");
        if (pauseSlideBtn && !pauseSlideBtn.classList.contains("is-paused")) {
          pauseSlideBtn.click();
        }
      }

      if (effFont === 1) htmlEl.classList.add("a11y-dyslexia-font");
      if (effFont === 2) htmlEl.classList.add("a11y-mono-font");

      if (p["low-vision"] || p.blind) htmlEl.classList.add("a11y-high-contrast");
      if (p.seizure) htmlEl.classList.add("a11y-seizure");

      // Arayüz durumlarını güncelle
      switchRows.forEach(function (row) {
        var key = row.dataset.profile;
        row.setAttribute("aria-checked", p[key] ? "true" : "false");
      });

      if (optLineHeight && stateLineHeight) {
        optLineHeight.setAttribute("aria-pressed", String(state.lineHeight > 0));
        stateLineHeight.textContent = lineLabels[state.lineHeight];
      }
      if (optTextSize && stateTextSize) {
        optTextSize.setAttribute("aria-pressed", String(state.textSize > 0));
        stateTextSize.textContent = textLabels[state.textSize];
      }
      if (optBigCursor && stateBigCursor) {
        optBigCursor.setAttribute("aria-pressed", String(state.bigCursor));
        stateBigCursor.textContent = state.bigCursor ? "Açık" : "Kapalı";
      }
      if (optHideImages && stateHideImages) {
        optHideImages.setAttribute("aria-pressed", String(state.hideImages));
        stateHideImages.textContent = state.hideImages ? "Açık" : "Kapalı";
      }
      if (optStopAnim && stateStopAnim) {
        optStopAnim.setAttribute("aria-pressed", String(state.stopAnim));
        stateStopAnim.textContent = state.stopAnim ? "Açık" : "Kapalı";
      }
      if (optFontFamily && stateFontFamily) {
        optFontFamily.setAttribute("aria-pressed", String(state.fontFamily > 0));
        stateFontFamily.textContent = fontLabels[state.fontFamily];
      }
    }

    function openPanel() {
      panel.hidden = false;
      toggleBtn.setAttribute("aria-expanded", "true");
      if (closeBtn) closeBtn.focus();
    }

    function closePanel(returnFocus) {
      panel.hidden = true;
      toggleBtn.setAttribute("aria-expanded", "false");
      if (returnFocus) toggleBtn.focus();
    }

    toggleBtn.addEventListener("click", function () {
      if (panel.hidden) openPanel();
      else closePanel(false);
    });

    if (closeBtn) {
      closeBtn.addEventListener("click", function () {
        closePanel(true);
      });
    }

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !panel.hidden) {
        closePanel(true);
      }
    });

    switchRows.forEach(function (row) {
      row.addEventListener("click", function () {
        var key = row.dataset.profile;
        state.profiles[key] = !state.profiles[key];
        saveState();
        applyState();
      });
    });

    if (optLineHeight) {
      optLineHeight.addEventListener("click", function () {
        state.lineHeight = (state.lineHeight + 1) % 3;
        saveState();
        applyState();
      });
    }

    if (optTextSize) {
      optTextSize.addEventListener("click", function () {
        state.textSize = (state.textSize + 1) % 3;
        saveState();
        applyState();
      });
    }

    if (optBigCursor) {
      optBigCursor.addEventListener("click", function () {
        state.bigCursor = !state.bigCursor;
        saveState();
        applyState();
      });
    }

    if (optHideImages) {
      optHideImages.addEventListener("click", function () {
        state.hideImages = !state.hideImages;
        saveState();
        applyState();
      });
    }

    if (optStopAnim) {
      optStopAnim.addEventListener("click", function () {
        state.stopAnim = !state.stopAnim;
        saveState();
        applyState();
      });
    }

    if (optFontFamily) {
      optFontFamily.addEventListener("click", function () {
        state.fontFamily = (state.fontFamily + 1) % 3;
        saveState();
        applyState();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        state = getDefaultState();
        htmlEl.classList.remove("font-small", "font-large", "font-xlarge");
        try {
          localStorage.removeItem(STORAGE_KEY);
          localStorage.setItem("yaziBoyutu", "normal");
        } catch (e) { /* yok say */ }

        document.querySelectorAll(".font-btn").forEach(function (b) {
          b.setAttribute("aria-pressed", b.dataset.size === "normal" ? "true" : "false");
        });

        applyState();
      });
    }

    applyState();
  }
})();
