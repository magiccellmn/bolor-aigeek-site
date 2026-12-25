// Home hero: depth parallax + cursor spotlight, and the typed terminal line. Decorative only.
(function () {
  var hero = document.querySelector(".hero");
  if (!hero) return;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- Typed line ----
  var typed = hero.querySelector(".typed");
  var LINES = {
    mn: ["AEO / GEO · AI хайлтын харагдац", "AI агент нэвтрүүлэлт", "AI засаглал · ISO/IEC 42001", "Багийн workshop"],
    en: ["AEO / GEO · AI search visibility", "AI agent setup", "AI governance · ISO/IEC 42001", "Team workshops"]
  };
  if (typed) {
    var lang = function () { return document.documentElement.lang === "en" ? "en" : "mn"; };
    if (reduce) {
      var setAll = function () { typed.textContent = LINES[lang()].join("  ·  "); };
      setAll();
      new MutationObserver(setAll).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    } else {
      var i = 0, n = 0, dir = 1, cur = lang();
      (function tick() {
        if (lang() !== cur) { cur = lang(); n = 0; dir = 1; }
        var text = LINES[cur][i % LINES[cur].length];
        n += dir;
        typed.textContent = text.slice(0, n);
        var wait = dir > 0 ? 55 : 22;
        if (dir > 0 && n >= text.length) { dir = -1; wait = 1700; }
        else if (dir < 0 && n <= 0) { dir = 1; i++; wait = 350; }
        setTimeout(tick, wait);
      })();
    }
  }

  // ---- AI twin: 36 real frames of Bolor turning her head (9 x 4 sheet). It looks toward the
  // human by default, sweeps slowly on its own, and follows the pointer when there is one. ----
  var turn = hero.querySelector(".turn"), N = 36, cur = 9, want = 9, ptr = false, shown = -1;
  function show(f) {
    f = Math.max(0, Math.min(N - 1, Math.round(f)));
    if (f === shown) return; shown = f;
    turn.style.backgroundPosition = (f % 9) * 12.5 + "% " + Math.floor(f / 9) * 33.3334 + "%";
  }
  if (turn) {
    show(9);
    if (!reduce) {
      var t0 = performance.now();
      (function loop(now) {
        if (!ptr) want = 14 + Math.sin((now - t0) / 2600) * 11;   // idle: slow look left and right
        cur += (want - cur) * .09; show(cur);
        requestAnimationFrame(loop);
      })(t0);
      hero.addEventListener("pointermove", function (e) {
        if (e.pointerType === "touch") return;
        var r = hero.getBoundingClientRect();
        ptr = true; want = ((e.clientX - r.left) / r.width) * (N - 1);
      });
      hero.addEventListener("pointerleave", function () { ptr = false; });
    }
  }

  // ---- Tilt + spotlight (mouse only) ----
  if (reduce || !window.matchMedia || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  var raf = 0, ev = null;
  function apply() {
    raf = 0;
    var r = hero.getBoundingClientRect();
    var x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
    hero.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
    hero.style.setProperty("--my", (y * 100).toFixed(1) + "%");
    hero.style.setProperty("--px", ((x - .5) * 20).toFixed(1) + "px");
    hero.style.setProperty("--py", ((y - .5) * 20).toFixed(1) + "px");
    hero.style.setProperty("--ry", ((x - .5) * 16).toFixed(2) + "deg");
    hero.style.setProperty("--rx", (-(y - .5) * 10).toFixed(2) + "deg");
  }
  hero.addEventListener("pointermove", function (e) { ev = e; if (!raf) raf = requestAnimationFrame(apply); });
  hero.addEventListener("pointerleave", function () {
    hero.style.setProperty("--rx", "0deg"); hero.style.setProperty("--ry", "0deg");
  });
})();
