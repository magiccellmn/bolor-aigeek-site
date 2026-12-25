// Particle reveal for article images: <img data-particles>. The picture forms out of fine grain
// behind a ragged front (same look as the home hero). Plays once when the image scrolls into
// view and again on click. Without WebGL or with reduced motion the image just shows.
(function () {
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var NOISE = "float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}" +
    "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}" +
    "float field(vec2 u){return u.y*.45+u.x*.55+(n(u*vec2(9.,5.))-.5)*.26+(n(u*vec2(34.,19.))-.5)*.1+(n(u*vec2(120.,68.))-.5)*.05;}";
  var QV = "attribute vec2 a;varying vec2 u;void main(){u=a;gl_Position=vec4(a.x*2.-1.,1.-a.y*2.,0.,1.);}";
  var QF = "precision mediump float;varying vec2 u;uniform sampler2D tx;uniform float P;" + NOISE +
    "void main(){float f=field(u);float m=smoothstep(P,P-.012,f);vec3 c=texture2D(tx,u).rgb;" +
    "float rim=smoothstep(.05,0.,P-f)*m;gl_FragColor=vec4(mix(c,c*.35,rim),1.)*m;}";
  var PV = "precision mediump float;attribute vec3 a;varying vec2 u;varying float k;uniform float P,T,size;" + NOISE +
    "void main(){u=a.xy;float f=field(u);k=clamp((P-f+.4)/.4,0.,1.);float e=1.-k;e=e*e;" +
    "vec2 q=u+e*vec2(.22+a.z*.25,.25+h(u*3.)*.35)+e*.04*vec2(sin(T*2.+a.z*40.),cos(T*1.7+a.z*31.));" +
    "gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.);gl_PointSize=size*(.7+a.z*.9);}";
  var PF = "precision mediump float;varying vec2 u;varying float k;uniform sampler2D tx;" +
    "void main(){if(k>=1.||k<=0.)discard;vec3 c=texture2D(tx,u).rgb;float d=length(gl_PointCoord-.5);" +
    "float al=smoothstep(.5,.2,d)*smoothstep(0.,.25,k)*min(1.,.25+dot(c,vec3(3.)));gl_FragColor=vec4(mix(vec3(.5,.42,.4),c,k*k)*al,al);}";
  var DUR = 5;

  function setup(pic) {
    var cv = document.createElement("canvas");
    var gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return;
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
    var GX = 260, GY = 146, pts = new Float32Array(GX * GY * 3), i = 0, r = 7;
    function rnd() { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; }
    for (var y = 0; y < GY; y++) for (var x = 0; x < GX; x++) { pts[i++] = (x + rnd()) / GX; pts[i++] = (y + rnd()) / GY; pts[i++] = rnd(); }
    var pbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pbuf); gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW);
    var tex = gl.createTexture(), ready = false, busy = false, played = false;
    var box = pic.parentNode; if (getComputedStyle(box).position === "static") box.style.position = "relative";
    cv.style.cssText = "position:absolute;display:none;pointer-events:none";
    box.insertBefore(cv, pic.nextSibling); pic.style.cursor = "pointer";
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);

    function play() {
      if (busy || !pic.naturalWidth) return;
      if (!ready) {
        try {
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          ready = true;
        } catch (e) { return; }
      }
      busy = played = true;
      var dpr = Math.min(window.devicePixelRatio || 1, 2), cw = pic.clientWidth, ch = pic.clientHeight;
      cv.style.left = pic.offsetLeft + "px"; cv.style.top = pic.offsetTop + "px";
      cv.style.width = cw + "px"; cv.style.height = ch + "px";
      cv.style.borderRadius = getComputedStyle(pic).borderRadius;
      var W = cv.width = Math.round(cw * dpr), H = cv.height = Math.round(ch * dpr), t0 = performance.now();
      gl.viewport(0, 0, W, H); cv.style.display = "block"; pic.style.opacity = "0";
      (function frame() {
        var t = (performance.now() - t0) / 1000, P = -.2 + Math.min(1, t / DUR) * 1.9;
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(pq); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
        var a = gl.getAttribLocation(pq, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
        gl.uniform1f(gl.getUniformLocation(pq, "P"), P); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.useProgram(pp); gl.bindBuffer(gl.ARRAY_BUFFER, pbuf);
        a = gl.getAttribLocation(pp, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 0, 0);
        gl.uniform1f(gl.getUniformLocation(pp, "P"), P); gl.uniform1f(gl.getUniformLocation(pp, "T"), t);
        gl.uniform1f(gl.getUniformLocation(pp, "size"), Math.max(1.6, H / 170));
        gl.drawArrays(gl.POINTS, 0, GX * GY);
        if (t < DUR) requestAnimationFrame(frame);
        else { pic.style.opacity = ""; cv.style.display = "none"; busy = false; }
      })();
    }
    function first() { if (!played) play(); }
    function watch() {
      if ("IntersectionObserver" in window) new IntersectionObserver(function (es, o) {
        if (es[0].isIntersecting) { o.disconnect(); first(); }
      }, { threshold: .35 }).observe(pic); else first();
    }
    if (pic.complete && pic.naturalWidth) watch(); else pic.addEventListener("load", watch);
    pic.addEventListener("click", play);
  }
  var list = document.querySelectorAll("img[data-particles]");
  for (var j = 0; j < list.length; j++) { try { setup(list[j]); } catch (e) {} }
})();
