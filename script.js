/* İstanbul 29 Mayıs Üniversitesi — Erişilebilir Prototip
   Betik <head> içinde "defer" ile yüklenir; yine de DOM hazır değilse bekler. */
(function () {
  "use strict";

  function init() {
    initFontSize();
    initMobileMenu();
    initSlider();
    initSearch();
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
    var userPaused = reduceMotion;   // kullanıcı (veya sistem ayarı) durdurdu mu?
    var tempPaused = false;          // fare üstünde / odak içinde iken geçici durma
    var timer = null;

    function showSlide(index, announce) {
      currentIndex = (index + slides.length) % slides.length;

      slides.forEach(function (slide, i) {
        var active = i === currentIndex;
        slide.classList.toggle("is-active", active);
        slide.hidden = !active;
      });

      if (statusEl) {
        // Otomatik geçişte ekran okuyucuyu rahatsız etme; elle geçişte duyur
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

    // Klavye odağı manşetin içindeyken dur (WCAG 2.2.2)
    sliderSection.addEventListener("focusin", function () {
      tempPaused = true;
      syncTimer();
    });
    sliderSection.addEventListener("focusout", function (e) {
      // Odak yalnızca manşetin dışına çıktıysa devam et
      if (!sliderSection.contains(e.relatedTarget)) {
        tempPaused = false;
        syncTimer();
      }
    });

    // Fare üzerindeyken dur
    sliderSection.addEventListener("mouseenter", function () {
      tempPaused = true;
      syncTimer();
    });
    sliderSection.addEventListener("mouseleave", function () {
      tempPaused = sliderSection.contains(document.activeElement);
      syncTimer();
    });

    // Klavyede ← → ok tuşları (odak manşet içindeyken)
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

      // Hiç sonucu olmayan bölümü tamamen gizle
      sections.forEach(function (sec) {
        sec.hidden = sec.querySelectorAll(".searchable:not([hidden])").length === 0;
      });

      statusBox.hidden = false;
      // textContent: kullanıcının yazdığı metin HTML olarak çalıştırılmaz (XSS koruması)
      statusMsg.textContent = matchCount > 0
        ? "“" + rawQuery + "” araması için " + matchCount + " sonuç bulundu."
        : "“" + rawQuery + "” araması için sonuç bulunamadı. Farklı bir kelime deneyin.";

      var smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      var target = firstMatch ? firstMatch.closest(".searchable-section") : statusBox;
      if (target) {
        target.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
      }
    });

    // Arama kutusu elle boşaltılınca filtreyi kaldır
    searchInput.addEventListener("search", function () {
      if (!searchInput.value.trim()) resetSearch(false);
    });

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        resetSearch(true);
      });
    }
  }
})();
