// Home hero: the "AI twin" as a real 3D point cloud. Geometry comes from /img/hero-depth.png
// (R = depth, G = brightness, B = mask), estimated from Bolor's own portrait. Plain WebGL, no library.
(function () {
  var host = document.querySelector(".hero .lay.twin");
  if (!host) return;
  var cv = document.createElement("canvas");
  var gl = cv.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl) return;
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var img = new Image();
  img.onload = function () { try { start(); } catch (e) {} };
  img.src = "/img/hero-depth.png";

  var VS = "attribute vec3 p;attribute vec4 s;uniform float t,build,asp,size,yaw,pitch,gl1;varying float vb;varying float vd;" +
    "void main(){float k=clamp(build*1.7-s.x*.7,0.,1.);k=k*k*(3.-2.*k);" +
    "vec3 q=mix(vec3((s.y-.5)*3.,(s.z-.5)*2.4-(1.-k)*.4,(s.x-.5)*2.),p,k);" +
    "q.y+=sin(t*.8)*.012;" +
    "float band=step(abs(p.y-gl1),.035);q.x+=band*.07*sin(t*90.);" +
    "float c=cos(yaw),n=sin(yaw);q=vec3(q.x*c+q.z*n,q.y,-q.x*n+q.z*c);" +
    "c=cos(pitch);n=sin(pitch);q=vec3(q.x,q.y*c-q.z*n,q.y*n+q.z*c);" +
    "float z=2.7-q.z;gl_Position=vec4(q.x*4.9/asp,q.y*4.9+.05*z,0.,z);" +
    "float scan=fract(t*.16);float sl=smoothstep(.05,0.,abs(p.y+.5-(1.-scan)));" +
    "vb=(s.w*.8+sl*.9)*(.35+.65*k);vd=p.z;gl_PointSize=size*(.7+s.w*.9+sl)*2.7/z;}";
  var FS = "precision mediump float;varying float vb;varying float vd;" +
    "void main(){vec2 d=gl_PointCoord-.5;float a=smoothstep(.5,.05,length(d))*vb;" +
    "vec3 col=mix(vec3(.49,.36,1.),vec3(.78,.96,.2),clamp(vd*2.2+.5,0.,1.));col=mix(col,vec3(1.),clamp(vb-1.,0.,.8));" +
    "gl_FragColor=vec4(col*a,a);}";

  function sh(type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; }

  function start() {
    var w = img.naturalWidth, h = img.naturalHeight;
    var c2 = document.createElement("canvas"); c2.width = w; c2.height = h;
    var cx = c2.getContext("2d"); cx.drawImage(img, 0, 0);
    var px = cx.getImageData(0, 0, w, h).data;
    var pos = [], seed = [], x, y, i, r = 1234567;
    function rnd() { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      i = (y * w + x) * 4;
      if (px[i + 2] < 120) continue;
      var d = px[i] / 255, b = px[i + 1] / 255;
      var ring = (y % 4 === 0) ? .22 : 0;                       // contour rings show the form as it turns
      if (!ring && rnd() > b * 2.2 + .12) continue;
      // mirrored in x so the twin faces Bolor
      pos.push(-((x + rnd() - .5) / w - .5) * (w / h), .5 - (y + rnd() - .5) / h, (d - .55) * .5);
      seed.push(rnd(), rnd(), rnd(), Math.min(1, b * .85 + ring + .06));
    }
    var n = pos.length / 3;
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    function attr(name, data, size) {
      var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(pr, name); gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    }
    attr("p", pos, 3); attr("s", seed, 4);
    var U = {}; ["t", "build", "asp", "size", "yaw", "pitch", "gl1"].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.clearColor(0, 0, 0, 0);

    host.appendChild(cv); host.classList.add("gl");
    var dpr = Math.min(window.devicePixelRatio || 1, 2), W = 0, H = 0;
    function fit() {
      var b = cv.getBoundingClientRect();
      W = Math.max(2, Math.round(b.width * dpr)); H = Math.max(2, Math.round(b.height * dpr));
      cv.width = W; cv.height = H; gl.viewport(0, 0, W, H);
    }
    fit(); addEventListener("resize", fit);

    var mx = 0, my = 0, tx = 0, ty = 0, drag = 0, hero = document.querySelector(".hero");
    hero.addEventListener("pointermove", function (e) {
      var b = hero.getBoundingClientRect();
      tx = (e.clientX - b.left) / b.width - .5; ty = (e.clientY - b.top) / b.height - .5;
    });
    addEventListener("deviceorientation", function (e) {
      if (e.gamma == null) return;
      tx = Math.max(-.5, Math.min(.5, e.gamma / 60)); ty = Math.max(-.5, Math.min(.5, (e.beta - 45) / 80));
    });

    var t0 = performance.now(), on = true, raf = 0;
    function frame(now) {
      raf = 0;
      var t = (now - t0) / 1000;
      mx += (tx - mx) * .06; my += (ty - my) * .06;
      var cyc = t % 7, g = (cyc > 6.3 && cyc < 6.75 && !still) ? (.5 - ((cyc * 3.1) % 1)) : 9;
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(U.t, still ? 0 : t);
      gl.uniform1f(U.build, still ? 1 : Math.min(1, t / 2.8));
      gl.uniform1f(U.asp, W / H);
      gl.uniform1f(U.size, H / 215);
      gl.uniform1f(U.yaw, still ? -.2 : -.12 + Math.sin(t * .5) * .3 + mx * .8);
      gl.uniform1f(U.pitch, still ? 0 : Math.sin(t * .3) * .05 + my * .35);
      gl.uniform1f(U.gl1, g);
      gl.drawArrays(gl.POINTS, 0, n);
      if (on && !still) raf = requestAnimationFrame(frame);
    }
    function go() { if (!raf) raf = requestAnimationFrame(frame); }
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) {
      on = es[0].isIntersecting && !document.hidden; if (on) go();
    }).observe(cv);
    document.addEventListener("visibilitychange", function () { on = !document.hidden; if (on) go(); });
    go();
  }
})();
