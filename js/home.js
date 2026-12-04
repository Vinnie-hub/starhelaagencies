/* Home page: hero carousel and fact counters. No dependencies. */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var hero = document.getElementById("hero");
  if (hero) {
    var slides = Array.prototype.slice.call(hero.querySelectorAll(".hs-slide"));
    var dots = Array.prototype.slice.call(hero.querySelectorAll(".hs-dots button"));
    var current = 0;
    var timer = null;
    var DELAY = 6500;

    var show = function (i) {
      current = (i + slides.length) % slides.length;
      slides.forEach(function (s, n) {
        var on = n === current;
        s.classList.toggle("is-active", on);
        if (on) s.removeAttribute("aria-hidden"); else s.setAttribute("aria-hidden", "true");
      });
      dots.forEach(function (d, n) {
        d.classList.toggle("is-active", n === current);
        d.setAttribute("aria-selected", n === current ? "true" : "false");
      });
    };
    var stop = function () { if (timer) { clearInterval(timer); timer = null; } };
    var play = function () {
      stop();
      if (reduce || document.hidden) return;
      timer = setInterval(function () { show(current + 1); }, DELAY);
    };

    hero.querySelector(".hs-prev").addEventListener("click", function () { show(current - 1); play(); });
    hero.querySelector(".hs-next").addEventListener("click", function () { show(current + 1); play(); });
    dots.forEach(function (d, n) { d.addEventListener("click", function () { show(n); play(); }); });
    hero.addEventListener("mouseenter", stop);
    hero.addEventListener("mouseleave", play);
    hero.addEventListener("focusin", stop);
    hero.addEventListener("focusout", play);
    document.addEventListener("visibilitychange", play);

    var x0 = null;
    hero.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 50) { show(current + (dx < 0 ? 1 : -1)); play(); }
    }, { passive: true });

    show(0);
    play();
  }

  /* fact counters: count up once when they scroll into view */
  var nums = document.querySelectorAll(".hs-fact-num[data-count]");
  if (nums.length) {
    var fmt = function (el, v) {
      el.textContent = (el.getAttribute("data-prefix") || "") + v + (el.getAttribute("data-suffix") || "");
    };
    var run = function (el) {
      var end = parseInt(el.getAttribute("data-count"), 10) || 0;
      if (reduce || end === 0) { fmt(el, end); return; }
      var t0 = null, dur = 1200;
      var step = function (t) {
        if (t0 === null) t0 = t;
        var p = Math.min((t - t0) / dur, 1);
        fmt(el, Math.round(end * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { run(en.target); io.unobserve(en.target); }
        });
      }, { threshold: 0.4 });
      nums.forEach(function (n) { io.observe(n); });
    }
  }
})();
