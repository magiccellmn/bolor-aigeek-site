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

  // ---- Materialize: the portrait is "rendered" on screen. Coarse pixel blocks and a wire grid
  // first, then a scan line sweeps down and leaves the real photo behind it. Plays on load and
  // again when the portrait is clicked. ----
  var hum = hero.querySelector(".lay.human"), pic = hum && hum.querySelector("img");
  if (pic && !reduce && document.createElement("canvas").getContext) {
    var cv = document.createElement("canvas"), cx = cv.getContext("2d");
    var tiny = document.createElement("canvas"), tx = tiny.getContext("2d"), busy = false;
    cv.className = "mat"; hum.insertBefore(cv, pic.nextSibling); hum.classList.add("mat-on");
    function mosaic(block, y0, y1, W, H) {            // draw rows y0..y1 of the photo as blocks
      if (y1 <= y0) return;
      var w = Math.max(2, Math.round(W / block)), h = Math.max(2, Math.round(H / block));
      tiny.width = w; tiny.height = h; tx.drawImage(pic, 0, 0, w, h);
      cx.save(); cx.beginPath(); cx.rect(0, y0, W, y1 - y0); cx.clip();
      cx.imageSmoothingEnabled = false; cx.drawImage(tiny, 0, 0, W, H); cx.restore();
    }
    function play() {
      if (busy || !pic.naturalWidth) return; busy = true;
      var W = cv.width = pic.clientWidth, H = cv.height = pic.clientHeight, t0 = performance.now();
      cv.style.display = "block";
      (function frame(now) {
        var t = (now - t0) / 1000, p = Math.min(1, Math.max(0, (t - .9) / 3));
        p = p * p * (3 - 2 * p);
        var y = p * H, B = W / 16;
        cx.globalCompositeOperation = "source-over"; cx.clearRect(0, 0, W, H);
        cx.globalAlpha = Math.min(1, t / .5);
        mosaic(B, Math.min(H, y + H * .22), H, W, H);                     // far below the line: coarse
        mosaic(B / 3, y, Math.min(H, y + H * .22), W, H);                 // just below: finer
        cx.globalCompositeOperation = "source-atop";                      // tint + grid only on the figure
        cx.fillStyle = "rgba(124,92,255,.38)"; cx.fillRect(0, y, W, H - y);
        cx.strokeStyle = "rgba(198,244,50,.5)"; cx.lineWidth = 1; cx.beginPath();
        for (var gx = 0; gx <= W; gx += B) { cx.moveTo(gx + .5, y); cx.lineTo(gx + .5, H); }
        for (var gy = Math.ceil(y / B) * B; gy <= H; gy += B) { cx.moveTo(0, gy + .5); cx.lineTo(W, gy + .5); }
        cx.stroke();
        cx.globalCompositeOperation = "source-over"; cx.globalAlpha = 1;
        if (p > 0 && p < 1) {                                             // the scan line itself
          var g = cx.createLinearGradient(0, 0, W, 0);
          g.addColorStop(0, "rgba(198,244,50,0)"); g.addColorStop(.5, "rgba(255,255,255,.95)"); g.addColorStop(1, "rgba(198,244,50,0)");
          cx.fillStyle = g; cx.shadowColor = "#C6F432"; cx.shadowBlur = 18; cx.fillRect(0, y - 1.5, W, 3); cx.shadowBlur = 0;
        }
        pic.style.clipPath = "inset(0 0 " + ((1 - p) * 100).toFixed(2) + "% 0)";
        if (p < 1) requestAnimationFrame(frame);
        else { cv.style.display = "none"; pic.style.clipPath = ""; busy = false; }
      })(t0);
    }
    pic.style.clipPath = "inset(0 0 100% 0)";
    if (pic.complete && pic.naturalWidth) play(); else pic.addEventListener("load", play);
    hum.addEventListener("click", play);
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
