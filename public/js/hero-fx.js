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

  // ---- Materialize: the portrait forms out of fine particles. A ragged front crosses the photo
  // from the top left; behind it the picture is solid, ahead of it there is only drifting grain
  // that flies in and settles. WebGL; plays on load and again when the portrait is clicked. ----
  var hum = hero.querySelector(".lay.human"), pic = hum && hum.querySelector("img");
  (function () {
    if (!pic || reduce) return;
    var cv = document.createElement("canvas");
    var gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    var XS = 1.7, DUR = 5;                      // canvas is wider than the photo so grain can drift out
    var NOISE = "float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}" +
      "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}" +
      "float field(vec2 u){return u.y*.62+u.x*.38+(n(u*7.)-.5)*.26+(n(u*26.)-.5)*.1+(n(u*90.)-.5)*.05;}";
    var QV = "attribute vec2 a;varying vec2 u;void main(){u=a;gl_Position=vec4((a.x/" + XS.toFixed(1) + ")*2.-1.,1.-a.y*2.,0.,1.);}";
    var QF = "precision mediump float;varying vec2 u;uniform sampler2D tx;uniform float P;" + NOISE +
      "void main(){float f=field(u);float m=smoothstep(P,P-.012,f);vec4 c=texture2D(tx,u);" +
      "float rim=smoothstep(.05,0.,P-f)*m;c.rgb=mix(c.rgb,c.rgb*.35,rim);gl_FragColor=vec4(c.rgb*c.a,c.a)*m;}";
    var PV = "precision mediump float;attribute vec3 a;varying vec2 u;varying float k;uniform float P,T,size;" + NOISE +
      "void main(){u=a.xy;float f=field(u);k=clamp((P-f+.48)/.48,0.,1.);float e=1.-k;e=e*e;" +
      "vec2 q=u+e*vec2(.55+a.z*.5,.3+h(u*3.)*.45)+e*.06*vec2(sin(T*2.+a.z*40.),cos(T*1.7+a.z*31.));" +
      "gl_Position=vec4((q.x/" + XS.toFixed(1) + ")*2.-1.,1.-q.y*2.,0.,1.);gl_PointSize=size*(.7+a.z*.9);}";
    var PF = "precision mediump float;varying vec2 u;varying float k;uniform sampler2D tx;" +
      "void main(){if(k>=1.||k<=0.)discard;vec4 c=texture2D(tx,u);float d=length(gl_PointCoord-.5);" +
      "float al=c.a*smoothstep(.5,.2,d)*smoothstep(0.,.25,k);vec3 col=mix(vec3(.5,.42,.4),c.rgb,k*k)*.9;gl_FragColor=vec4(col*al,al);}";
    function prog(v, f) {
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (x) {
        var o = gl.createShader(x[0]); gl.shaderSource(o, x[1]); gl.compileShader(o); gl.attachShader(p, o);
      });
      gl.linkProgram(p); return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
    }
    var pq = prog(QV, QF), pp = prog(PV, PF);
    if (!pq || !pp) return;
    var quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    var GX = 170, GY = 215, pts = new Float32Array(GX * GY * 3), i = 0, r = 7;
    function rnd() { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; }
    for (var y = 0; y < GY; y++) for (var x = 0; x < GX; x++) { pts[i++] = (x + rnd()) / GX; pts[i++] = (y + rnd()) / GY; pts[i++] = rnd(); }
    var pbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pbuf); gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
    var tex = gl.createTexture(), ready = false, busy = false;
    cv.className = "mat"; hum.insertBefore(cv, pic.nextSibling); hum.classList.add("mat-on");
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);

    function play() {
      if (busy || !pic.naturalWidth) return;
      if (!ready) {
        try {
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          ready = true;
        } catch (e) { pic.style.opacity = ""; return; }
      }
      busy = true;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var W = cv.width = Math.round(pic.clientWidth * XS * dpr), H = cv.height = Math.round(pic.clientHeight * dpr), t0 = performance.now();
      gl.viewport(0, 0, W, H); cv.style.display = "block"; pic.style.opacity = "0";
      (function frame(now) {
        var t = (now - t0) / 1000, P = -.2 + Math.min(1, t / DUR) * 1.9;
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(pq); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
        var a = gl.getAttribLocation(pq, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
        gl.uniform1f(gl.getUniformLocation(pq, "P"), P); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.useProgram(pp); gl.bindBuffer(gl.ARRAY_BUFFER, pbuf);
        a = gl.getAttribLocation(pp, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 0, 0);
        gl.uniform1f(gl.getUniformLocation(pp, "P"), P); gl.uniform1f(gl.getUniformLocation(pp, "T"), t);
        gl.uniform1f(gl.getUniformLocation(pp, "size"), Math.max(1.8, H / 150));
        gl.drawArrays(gl.POINTS, 0, GX * GY);
        if (t < DUR) requestAnimationFrame(frame);
        else { pic.style.opacity = ""; cv.style.display = "none"; busy = false; }
      })(t0);
    }
    pic.style.opacity = "0";
    if (pic.complete && pic.naturalWidth) play(); else pic.addEventListener("load", play);
    setTimeout(function () { if (!busy) pic.style.opacity = ""; }, 4000);   // never leave the photo hidden
    hum.addEventListener("click", play);
  })();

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
