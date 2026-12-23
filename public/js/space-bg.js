// Deep-space page background: nebula glow, stars flying towards the viewer, constellation lines,
// an occasional shooting star. Scrolling speeds it up; tilting the phone (after the visitor allows
// it) or moving the mouse shifts the view. Purely decorative: no data is read, stored or sent.
(function () {
  if (window.__spaceBg) return;
  window.__spaceBg = true;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  var css = document.createElement("style");
  css.textContent =
    "#space-bg{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden;background:#0B0C10}" +
    "#space-bg canvas{position:absolute;inset:0;width:100%;height:100%}" +
    "#space-bg .nebs{position:absolute;inset:0;transform:translate3d(calc(var(--ox,0)*-34px),calc(var(--oy,0)*-34px),0)}" +
    "#space-bg .neb{position:absolute;border-radius:50%;filter:blur(90px)}" +
    "#space-bg .neb.a{width:60vmax;height:60vmax;left:-20vmax;top:-18vmax;opacity:.26;background:radial-gradient(circle,#7C5CFF 0%,transparent 65%)}" +
    "#space-bg .neb.b{width:55vmax;height:55vmax;right:-22vmax;top:30vh;opacity:.09;background:radial-gradient(circle,#C6F432 0%,transparent 62%)}" +
    "#space-bg .neb.c{width:50vmax;height:50vmax;left:10vw;bottom:-28vmax;opacity:.22;background:radial-gradient(circle,#2B6BFF 0%,transparent 62%)}" +
    "@media (prefers-reduced-motion:no-preference){#space-bg .neb{animation:space-drift 40s ease-in-out infinite alternate}#space-bg .neb.b{animation-duration:55s;animation-direction:alternate-reverse}}" +
    "@keyframes space-drift{from{transform:translate3d(0,0,0) scale(1)}to{transform:translate3d(6vw,4vh,0) scale(1.15)}}" +
    "#space-tilt{position:fixed;right:14px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:40;font:600 13px/1 'JetBrains Mono',ui-monospace,monospace;color:#F2F3F5;background:rgba(26,28,32,.9);border:1px solid #2A2D33;border-radius:999px;padding:10px 14px;cursor:pointer}" +
    "#space-tilt[aria-pressed=true]{background:#C6F432;color:#111214;border-color:#C6F432}" +
    "#space-tilt:focus-visible{outline:3px solid #7C5CFF;outline-offset:2px}";
  document.head.appendChild(css);

  var root = document.createElement("div");
  root.id = "space-bg";
  root.setAttribute("aria-hidden", "true");
  root.innerHTML = '<div class="nebs"><div class="neb a"></div><div class="neb b"></div><div class="neb c"></div></div><canvas></canvas>';
  document.body.insertBefore(root, document.body.firstChild);
  // The page's own solid background would hide the layer, so let it show through.
  document.body.style.background = "transparent";
  document.documentElement.style.background = "#0B0C10";

  var c = root.querySelector("canvas"), x = c.getContext("2d");
  var W = 0, H = 0, stars = [], raf = 0, t0 = 0, lastY = null;
  var boost = 0, shoot = null, tx = 0, ty = 0, ox = 0, oy = 0, tiltOn = false;

  function seed() {
    var n = Math.max(60, Math.min(Math.round(W * H / 3400), 340));
    stars = [];
    for (var i = 0; i < n; i++) {
      stars.push({
        x: Math.random() * W, y: Math.random() * H, z: Math.random(), r: Math.random() * 1.3 + 0.3,
        c: Math.random() < 0.12 ? (Math.random() < 0.5 ? "198,244,50" : "150,125,255") : "235,238,245"
      });
    }
  }
  function size() {
    var d = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    c.width = W * d; c.height = H * d;
    x.setTransform(d, 0, 0, d, 0, 0);
    seed();
  }
  function respawn(s) { s.z = 1; s.x = Math.random() * W; s.y = Math.random() * H; }

  function draw(ts) {
    var t = (ts || 0) / 1000, dt = Math.min(Math.max(t - t0, 0), 0.05); t0 = t;
    ox += (tx - ox) * 0.08; oy += (ty - oy) * 0.08;
    root.style.setProperty("--ox", ox.toFixed(3)); root.style.setProperty("--oy", oy.toFixed(3));
    x.clearRect(0, 0, W, H);
    var sy = window.scrollY || 0, dv = Math.abs(sy - (lastY == null ? sy : lastY)); lastY = sy;
    boost += (Math.min(dv / 12, 6) - boost) * 0.12;
    var sp = reduce ? 0 : 0.045 + boost * 0.2, vx = W / 2 - ox * W * 0.22, vy = H / 2 - oy * H * 0.22, near = [], i, j, s;
    for (i = 0; i < stars.length; i++) {
      s = stars[i];
      var z0 = s.z; s.z -= dt * sp;
      if (s.z <= 0.03) { respawn(s); z0 = 1; }
      var k1 = 0.35 / s.z, px = vx + (s.x - W / 2) * k1, py = vy + (s.y - H / 2) * k1;
      if (px < -20 || px > W + 20 || py < -20 || py > H + 20) { if (!reduce) respawn(s); continue; }
      var al = Math.min(1, (1 - s.z) * 1.5 + 0.12), rr = s.r * (1.9 - s.z * 1.2);
      if (boost > 0.25) {
        var k0 = 0.35 / Math.min(1, z0 + boost * 0.02);
        x.strokeStyle = "rgba(" + s.c + "," + (al * 0.8).toFixed(2) + ")"; x.lineWidth = rr; x.lineCap = "round";
        x.beginPath(); x.moveTo(vx + (s.x - W / 2) * k0, vy + (s.y - H / 2) * k0); x.lineTo(px, py); x.stroke();
      }
      x.fillStyle = "rgba(" + s.c + "," + al.toFixed(2) + ")"; x.beginPath(); x.arc(px, py, rr, 0, 6.28); x.fill();
      if (s.z < 0.5 && near.length < 40) near.push([px, py]);
    }
    x.lineWidth = 1;
    for (i = 0; i < near.length; i++) {
      for (j = i + 1; j < near.length; j++) {
        var dx = near[i][0] - near[j][0], dy = near[i][1] - near[j][1], dd = dx * dx + dy * dy;
        if (dd < 16000) {
          x.strokeStyle = "rgba(124,92,255," + (0.24 * (1 - dd / 16000)).toFixed(3) + ")";
          x.beginPath(); x.moveTo(near[i][0], near[i][1]); x.lineTo(near[j][0], near[j][1]); x.stroke();
        }
      }
    }
    if (!reduce) {
      if (!shoot && Math.random() < dt / 6) shoot = { x: Math.random() * W * 0.8, y: Math.random() * H * 0.4, a: 0.5 + Math.random() * 0.5, l: 0 };
      if (shoot) {
        shoot.l += dt * 1.6;
        var hx = shoot.x + Math.cos(shoot.a) * shoot.l * W * 0.5, hy = shoot.y + Math.sin(shoot.a) * shoot.l * W * 0.5, tl = 90;
        var g = x.createLinearGradient(hx, hy, hx - Math.cos(shoot.a) * tl, hy - Math.sin(shoot.a) * tl), fa = Math.max(0, 1 - shoot.l);
        g.addColorStop(0, "rgba(198,244,50," + fa.toFixed(2) + ")"); g.addColorStop(1, "rgba(198,244,50,0)");
        x.strokeStyle = g; x.lineWidth = 2; x.beginPath(); x.moveTo(hx, hy); x.lineTo(hx - Math.cos(shoot.a) * tl, hy - Math.sin(shoot.a) * tl); x.stroke();
        if (shoot.l >= 1) shoot = null;
      }
      raf = requestAnimationFrame(draw);
    }
  }

  function onTilt(e) {
    if (e.gamma == null || e.beta == null) return;
    tx = Math.max(-1, Math.min(1, e.gamma / 30)); ty = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
  }
  window.addEventListener("mousemove", function (e) {
    if (tiltOn) return;
    tx = (e.clientX / W - 0.5) * 2; ty = (e.clientY / H - 0.5) * 2;
  });
  window.addEventListener("resize", function () { size(); if (reduce) draw(0); });
  document.addEventListener("visibilitychange", function () {
    cancelAnimationFrame(raf);
    if (!document.hidden && !reduce) raf = requestAnimationFrame(draw);
  });

  // Phones: tilt needs a tap (and on iOS a permission prompt), so offer a small button.
  var touch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  if (touch && window.DeviceOrientationEvent && !reduce) {
    var b = document.createElement("button");
    b.id = "space-tilt"; b.type = "button"; b.textContent = "3D"; b.setAttribute("aria-pressed", "false");
    b.setAttribute("aria-label", "Утас хазайлгахад арын дэвсгэр дагах / Background follows phone tilt");
    b.addEventListener("click", function () {
      if (tiltOn) {
        tiltOn = false; window.removeEventListener("deviceorientation", onTilt); tx = ty = 0; b.setAttribute("aria-pressed", "false"); return;
      }
      function on() { tiltOn = true; window.addEventListener("deviceorientation", onTilt); b.setAttribute("aria-pressed", "true"); }
      if (typeof DeviceOrientationEvent.requestPermission === "function") {
        DeviceOrientationEvent.requestPermission().then(function (r) { if (r === "granted") on(); }).catch(function () {});
      } else { on(); }
    });
    document.body.appendChild(b);
  }

  size();
  if (reduce) draw(0); else raf = requestAnimationFrame(draw);
})();
