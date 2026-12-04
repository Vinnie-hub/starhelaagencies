/* ═══════════════════════════════════════════════════════
   STARHELA — shared page behaviour
   FAQ accordion, scroll reveal, scroll progress, smooth anchors and
   the "install app" buttons. Header, menus and the announcement bar
   live in js/shared.js. The contact form lives in js/contact.js.
   ═══════════════════════════════════════════════════════ */
(function () {
  "use strict";

  /* ── FAQ accordion (one open at a time) ── */
  document.querySelectorAll(".faq-q").forEach(function (q) {
    q.addEventListener("click", function () {
      var item = this.parentElement;
      var wasOpen = item.classList.contains("open");
      document.querySelectorAll(".faq-item").forEach(function (faq) {
        faq.classList.remove("open");
        faq.querySelector(".faq-q").setAttribute("aria-expanded", "false");
      });
      if (!wasOpen) {
        item.classList.add("open");
        this.setAttribute("aria-expanded", "true");
      }
    });
    q.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        this.click();
      }
    });
  });

  /* ── scroll reveal ── */
  var reveals = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );
    reveals.forEach(function (el) {
      io.observe(el);
    });
  } else {
    reveals.forEach(function (el) {
      el.classList.add("in");
    });
  }

  /* ── scroll progress bar ── */
  var bar = document.querySelector(".sh-progress-fill");
  var progress = document.querySelector(".sh-progress");
  if (bar) {
    var ticking = false;
    var update = function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var pct = max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0;
      bar.style.width = pct + "%";
      if (progress) progress.setAttribute("aria-valuenow", String(Math.round(pct)));
      ticking = false;
    };
    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      },
      { passive: true },
    );
  }

  /* ── smooth scroll for in-page anchors (offset by the sticky header) ── */
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener("click", function (e) {
      var id = this.getAttribute("href");
      if (!id || id === "#") return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      var header = document.getElementById("sxHeader");
      var offset = (header ? header.offsetHeight : 68) + 16;
      var top = target.getBoundingClientRect().top + window.scrollY - offset;
      var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: top, behavior: reduce ? "auto" : "smooth" });
      if (history.replaceState) history.replaceState(null, "", id);
    });
  });

  /* ── PWA install ──
     Several install triggers can exist (drawer, footer, mobile bar). They
     all share the "js-install-btn" class and are driven from here. */
  var installButtons = Array.prototype.slice.call(document.querySelectorAll(".js-install-btn"));
  var deferred;
  var standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
  var isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent);

  function showInstall(show) {
    installButtons.forEach(function (b) {
      b.hidden = !show;
    });
  }

  if (!standalone) {
    if (isIos) showInstall(true); // iOS never fires beforeinstallprompt
    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      deferred = e;
      showInstall(true);
    });
    installButtons.forEach(function (b) {
      b.addEventListener("click", function () {
        if (deferred) {
          deferred.prompt();
          deferred.userChoice.then(function (r) {
            deferred = null;
            if (r.outcome === "accepted") showInstall(false);
          });
        } else if (isIos) {
          window.alert("In Safari, tap Share, then choose Add to Home Screen.");
        } else {
          window.alert("Open your browser menu and choose Install app or Add to home screen.");
        }
      });
    });
    window.addEventListener("appinstalled", function () {
      showInstall(false);
    });
  }

  /* ── service worker ── */
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("/sw.js").catch(function () {});
    });
  }
})();
