// Home hero: 3D tilt + cursor spotlight, and the typed terminal line. Decorative only.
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

  // ---- Tilt + spotlight (mouse only) ----
  if (reduce || !window.matchMedia || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  var card = hero.querySelector(".card3d"), photo = hero.querySelector(".photo"), raf = 0, ev = null;
  function apply() {
    raf = 0;
    var r = hero.getBoundingClientRect();
    var x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
    hero.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
    hero.style.setProperty("--my", (y * 100).toFixed(1) + "%");
    hero.style.setProperty("--px", ((x - .5) * 20).toFixed(1) + "px");
    hero.style.setProperty("--py", ((y - .5) * 20).toFixed(1) + "px");
    if (card) {
      var c = card.getBoundingClientRect();
      var dx = Math.max(-1, Math.min(1, (ev.clientX - (c.left + c.width / 2)) / 420));
      var dy = Math.max(-1, Math.min(1, (ev.clientY - (c.top + c.height / 2)) / 320));
      hero.style.setProperty("--ry", (dx * 14).toFixed(2) + "deg");
      hero.style.setProperty("--rx", (-dy * 12).toFixed(2) + "deg");
      if (photo) {
        photo.style.setProperty("--gx", (50 + dx * 45).toFixed(0) + "%");
        photo.style.setProperty("--gy", (40 + dy * 45).toFixed(0) + "%");
      }
    }
  }
  hero.addEventListener("pointermove", function (e) { ev = e; if (!raf) raf = requestAnimationFrame(apply); });
  hero.addEventListener("pointerleave", function () {
    hero.style.setProperty("--rx", "0deg"); hero.style.setProperty("--ry", "0deg");
  });
})();
