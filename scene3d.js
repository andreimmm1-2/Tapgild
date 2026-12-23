/* The real Tapgild stand, live in 3D: same measurements as the print file (stand3d.js), same artwork (sticker.js).
   No libraries. Needs sticker.js first. If the browser has no WebGL, create() returns null and the page shows the flat picture.
   Units are millimetres. x = right, y = up, z = towards you. */
(function () {
  "use strict";
  var W = 78, H = 93.6, T = 1.6, FOOT = 28, FOOTW = 50, LEAN = 15 * Math.PI / 180, PW = 71, PH = 147, PT = 7.8;
  var SYM_V = 80 / 360;   /* where the tap symbol sits, from the top of the plate */

  /* ---- small matrix kit (column-major) ---- */
  function mul(a, b) { var o = new Float32Array(16), i, j; for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) o[j * 4 + i] = a[i] * b[j * 4] + a[4 + i] * b[j * 4 + 1] + a[8 + i] * b[j * 4 + 2] + a[12 + i] * b[j * 4 + 3]; return o; }
  function trans(x, y, z) { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]); }
  function rx(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }
  function ry(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }
  function rz(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }

  /* ---- shapes: a rounded slab with a soft edge. Vertex = position, normal, uv ---- */
  function outline(w, h, rt, rb) {
    var p = [], q = [[w / 2 - rt, h / 2 - rt, rt, 0], [-w / 2 + rt, h / 2 - rt, rt, 1], [-w / 2 + rb, -h / 2 + rb, rb, 2], [w / 2 - rb, -h / 2 + rb, rb, 3]];
    q.forEach(function (c) { for (var i = 0; i <= 10; i++) { var a = (c[3] + i / 10) * Math.PI / 2; p.push([c[0] + c[2] * Math.cos(a), c[1] + c[2] * Math.sin(a), Math.cos(a), Math.sin(a)]); } });
    return p;
  }
  function slab(w, h, t, rt, rb, bev, S) {
    var o = outline(w, h, rt, rb), n = o.length, v = [], rings = [], i, k; S = S || 1;
    for (k = 0; k <= S; k++) { var a = Math.PI / 2 * (1 - k / S); rings.push([bev * (1 - Math.cos(a)), t / 2 - bev * (1 - Math.sin(a)), Math.cos(a), Math.sin(a)]); }
    for (k = S; k >= 0; k--) { var b = Math.PI / 2 * (1 - k / S); rings.push([bev * (1 - Math.cos(b)), -(t / 2 - bev * (1 - Math.sin(b))), Math.cos(b), -Math.sin(b)]); }
    function pt(r, p) { var x = p[0] - p[2] * r[0], y = p[1] - p[3] * r[0]; return [x, y, r[1], p[2] * r[2], p[3] * r[2], r[3], x / w + .5, .5 - y / h]; }
    function tri(a, b, c) { v.push.apply(v, a); v.push.apply(v, b); v.push.apply(v, c); }
    for (k = 0; k < rings.length - 1; k++) for (i = 0; i < n; i++) { var A = pt(rings[k], o[i]), B = pt(rings[k + 1], o[i]), C = pt(rings[k + 1], o[(i + 1) % n]), E = pt(rings[k], o[(i + 1) % n]); tri(A, B, C); tri(A, C, E); }
    var side = v.length / 8;
    for (i = 0; i < n; i++) tri([0, 0, t / 2, 0, 0, 1, .5, .5], pt(rings[0], o[i]), pt(rings[0], o[(i + 1) % n]));
    var front = v.length / 8 - side, L = rings[rings.length - 1];
    for (i = 0; i < n; i++) tri([0, 0, -t / 2, 0, 0, -1, .5, .5], pt(L, o[(i + 1) % n]), pt(L, o[i]));
    return { v: new Float32Array(v), side: side, front: front, all: v.length / 8 };
  }

  var VS = "attribute vec3 p;attribute vec3 n;attribute vec2 t;uniform mat4 M,VP;varying vec3 N,Q,L;varying vec2 U;void main(){L=p;vec4 w=M*vec4(p,1.);Q=w.xyz;N=mat3(M)*n;U=t;gl_Position=VP*w;}";
  var FS = "#extension GL_OES_standard_derivatives : enable\nprecision highp float;varying vec3 N,Q,L;varying vec2 U;uniform vec3 eye,col,acc;uniform float grain,mode,ring,alpha,gloss;uniform vec4 blob;uniform sampler2D tex;" +
    "float box(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}" +
    /* print texture: lines the nozzle leaves, faded out when they get smaller than a pixel so they never shimmer */
    "float hs(float x){return fract(sin(x*127.1)*43758.5);}float hs2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}" +
    "float ln(float x,float w){float c=x/w,f=1.-smoothstep(.25,.7,fwidth(c));return ((.5-.5*cos(6.2832*c))*.7+(hs(floor(c))-.5)*.6)*f;}" +
    "float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=mix(mix(hs2(i),hs2(i+vec2(1,0)),f.x),mix(hs2(i+vec2(0,1)),hs2(i+vec2(1,1)),f.x),f.y);return (a-.5)*(1.-smoothstep(.3,.9,max(fwidth(p.x),fwidth(p.y))));}" +
    "void main(){" +
    "if(mode>2.5){float d=box(Q.xz-vec2(0.,-13.),vec2(33.,15.),12.);float a=.62*(1.-smoothstep(-16.,24.,d));float e=length((Q.xz-blob.xy)/vec2(1.5,1.));a=max(a,blob.z*(1.-smoothstep(0.,55.,e)));gl_FragColor=vec4(0.,0.,0.,a*alpha);return;}" +
    "vec3 b=col;if(mode>.5)b=texture2D(tex,U).rgb;" +
    "if(mode>1.5){vec2 q=(U-.5)*vec2(71.,147.);float d=box(q,vec2(32.9,70.9),8.);float s=1.-smoothstep(-.15,.15,d);vec2 uv=q/vec2(65.8,141.8)+.5;b=mix(vec3(.012),texture2D(tex,uv).rgb,s);if(s>.5){vec3 v0=normalize(eye-Q),r0=reflect(-v0,normalize(N));b+=.05*smoothstep(.3,.9,r0.y);gl_FragColor=vec4(b,1.)*alpha;return;}}" +
    "b=pow(b,vec3(2.2));if(grain>2.5)b*=1.+.10*ln(L.y,.4);else if(grain>1.5)b*=1.+.12*ln((L.x+L.y)*.7071,.42);else if(grain>.5)b*=1.+.09*vn(L.xy*3.2)+.05*vn(L.xy*1.1);vec3 n=normalize(N),v=normalize(eye-Q),k=normalize(vec3(-.45,.75,.75)),f=normalize(vec3(.8,.25,.5)),z=normalize(vec3(.35,.5,-.8));" +
    "float d=max(dot(n,k),0.)*1.05+max(dot(n,f),0.)*.38+max(dot(n,z),0.)*.5+.2+.1*n.y;vec3 c=b*d;" +
    "vec3 r=reflect(-v,n);float fr=pow(1.-max(dot(n,v),0.),4.);" +
    "float soft=smoothstep(.1,.75,r.y)*smoothstep(-.95,-.2,-abs(r.x+.35));float hi=smoothstep(-.35,.05,n.y);c+=hi*vec3(1.,.96,.9)*soft*(.022+.25*fr)*gloss;" +
    "c+=hi*vec3(1.,.95,.85)*pow(max(dot(n,normalize(k+v)),0.),36.)*.07*gloss;c+=hi*vec3(.95,.68,.25)*pow(max(dot(n,normalize(z+v)),0.),10.)*(grain>.5?.035:.3);" +
    "if(mode>.5&&mode<1.5&&ring>0.){vec2 g=(U-vec2(.5,.2222))*vec2(78.,93.6);float l=length(g);for(int i=0;i<3;i++){float t=ring*1.5-float(i)*.22;if(t>0.&&t<1.){c+=acc*(1.-t)*1.3*exp(-pow((l-t*52.)/1.5,2.));}}}" +
    "gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.)*alpha;}";

  function hex(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  /* ---- what the phone shows ---- */
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  var BR = '"Bricolage Grotesque",system-ui,sans-serif';
  function txt(c, s, x, y, size, weight, col, align, maxW) { c.fillStyle = col; c.textAlign = align || "left"; c.textBaseline = "alphabetic"; c.font = weight + " " + size + "px " + BR; while (maxW && size > 14 && c.measureText(s).width > maxW) { size -= 1; c.font = weight + " " + size + "px " + BR; } c.fillText(s, x, y); }
  var PAGES = {
    all: { small: "Your page", line: "Open" },
    booking: { small: "Book online", line: "Book your visit" }, instagram: { small: "Instagram", line: "Follow us" },
    reviews: { small: "Google reviews", line: "Leave a review" }, menu: { small: "Menu", line: "See the menu" }, link: { small: "Your link", line: "Open" }
  };
  function drawScreen(cv, s) {   /* s: shop, page, banner 0..1, open 0..1, note */
    var c = cv.getContext("2d"), w = 460, h = 991, shop = s.shop || "Your shop", pg = PAGES[s.page] || PAGES.link, b = s.banner || 0, o = s.open || 0, i;
    c.setTransform(cv.width / w, 0, 0, cv.height / h, 0, 0);
    var g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#5b4517"); g.addColorStop(.55, "#1f180a"); g.addColorStop(1, "#0c0a06"); c.fillStyle = g; c.fillRect(0, 0, w, h);
    txt(c, "9:41", w / 2, 235, 112, 700, "#fff", "center"); txt(c, "Hold near the stand", w / 2, 118, 25, 700, "rgba(255,255,255,.75)", "center");
    if (b > 0) { c.save(); c.globalAlpha = b; c.translate(0, (1 - b) * -70); c.fillStyle = "#f7f4ec"; rr(c, 24, 292, w - 48, 122, 30); c.fill(); c.fillStyle = "#161616"; c.beginPath(); c.arc(82, 353, 31, 0, 7); c.fill(); txt(c, shop.charAt(0).toUpperCase(), 82, 364, 32, 800, "#E8B94A", "center"); txt(c, shop, 130, 346, 30, 800, "#161616", "left", 280); txt(c, "Tap to open", 130, 380, 22, 700, "#6b5f45"); c.restore(); }
    if (o > 0) {
      c.save(); c.translate(0, (1 - o) * h); if (s.page === "all") { hub(); c.restore(); island(); return; } c.fillStyle = "#fff"; c.fillRect(0, 0, w, h);
      c.fillStyle = "#8A6A1F"; c.beginPath(); c.arc(66, 128, 36, 0, 7); c.fill(); txt(c, shop.charAt(0).toUpperCase(), 66, 141, 38, 800, "#fff", "center");
      txt(c, shop, 120, 124, 32, 800, "#161616", "left", 312); txt(c, s.note || pg.small, 120, 156, 21, 700, "#7a7468", "left", 312);
      var y = 215;
      if (s.page === "instagram") { btn(y, "Follow"); for (i = 0; i < 9; i++) { c.fillStyle = ["#e8dcc0", "#dccaa0", "#efe3c6", "#d8c08a", "#f3ead6"][(i * 3) % 5]; rr(c, 28 + (i % 3) * 137, y + 105 + Math.floor(i / 3) * 137, 128, 128, 12); c.fill(); } }
      else if (s.page === "reviews") { txt(c, "How was your visit?", w / 2, y + 50, 34, 800, "#161616", "center"); txt(c, "★★★★★", w / 2, y + 150, 72, 700, "#F5B301", "center"); c.strokeStyle = "#d8d2c4"; c.lineWidth = 2.5; rr(c, 28, y + 195, w - 56, 190, 20); c.stroke(); txt(c, "Share a few words", 54, y + 240, 23, 700, "#9a9488"); btn(y + 415, "Post review"); }
      else if (s.page === "menu") { [["Flat white", "£3.20"], ["Toastie", "£5.50"], ["Soup of the day", "£4.80"], ["Carrot cake", "£3.60"], ["Fresh juice", "£3.90"]].forEach(function (m, k) { txt(c, m[0], 32, y + 48 + k * 82, 29, 700, "#161616"); txt(c, m[1], w - 32, y + 48 + k * 82, 29, 800, "#8A6A1F", "right"); c.fillStyle = "#e9e4d8"; c.fillRect(32, y + 74 + k * 82, w - 64, 2); }); btn(y + 440, "Order now"); }
      else if (s.page === "booking") { txt(c, "Pick a time", 32, y + 40, 32, 800, "#161616"); ["10:00", "10:30", "11:00", "11:30", "12:00", "12:30"].forEach(function (m, k) { var x = 28 + (k % 2) * 208, yy = y + 70 + Math.floor(k / 2) * 88; c.lineWidth = 2.5; c.strokeStyle = "#d8d2c4"; c.fillStyle = k === 1 ? "#161616" : "#fff"; rr(c, x, yy, 196, 72, 18); c.fill(); if (k !== 1) c.stroke(); txt(c, m, x + 98, yy + 46, 28, 700, k === 1 ? "#fff" : "#161616", "center"); }); btn(y + 365, "Book it"); }
      else { btn(y + 20, "Open"); }
      c.restore();
    }
    island();
    function island() { c.fillStyle = "#000"; rr(c, w / 2 - 62, 20, 124, 34, 17); c.fill(); }
    /* the shop's own page: their colours, their name, all their buttons */
    function hub() {
      var k = s.look || {}, A = window.StickerArt, F = A.fonts[k.font] || A.fonts.bold, bg = k.bg || "#141414", ac = k.accent || "#f2c230", tx = k.text || "#f2f0ea", it = s.items && s.items.length ? s.items : ["Instagram", "Menu", "Leave a review", "Book now", "Guest Wi-Fi"], n = Math.min(it.length, 8), bh = n > 6 ? 76 : 88, y = 262;
      c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = ac; c.lineWidth = 3; c.beginPath(); c.moveTo(20, h - 24); c.lineTo(20, 120); c.arcTo(20, 76, 64, 76, 44); c.lineTo(w - 64, 76); c.arcTo(w - 20, 76, w - 20, 120, 44); c.lineTo(w - 20, h - 24); c.closePath(); c.stroke();
      var fs = 58 * F.k; c.fillStyle = tx; c.textAlign = "center"; c.textBaseline = "alphabetic"; do { c.font = F.weight + " " + fs + "px " + F.family; fs -= 1; } while (fs > 18 && c.measureText(shop).width > w - 84); c.fillText(shop, w / 2, 178);
      c.fillStyle = ac; c.fillRect(w / 2 - 32, 208, 64, 4);
      for (var q = 0; q < n; q++) { rr(c, 40, y, w - 80, bh, 20); if (q === 0) { c.fillStyle = ac; c.fill(); } else { c.globalAlpha = .4; c.strokeStyle = tx; c.lineWidth = 2; c.stroke(); c.globalAlpha = 1; } txt(c, it[q], 68, y + bh / 2 + 10, 29, 800, q === 0 ? bg : tx, "left", w - 136); y += bh + 13; }
    }
    function btn(yy, label) { c.fillStyle = "#8A6A1F"; rr(c, 28, yy, w - 56, 78, 39); c.fill(); txt(c, label, w / 2, yy + 50, 29, 800, "#fff", "center"); }
  }

  /* Phone positions: x, y, z of its middle, then tilt back, turn, roll (degrees) */
  var PHONE = {
    away: [150, 30, 130, -40, -25, -40],
    tap: [38, 52, 48, -42, -8, 38],
    show: [58, 74, 52, -7, -20, -2]
  };

  function create(cv, opt) {
    opt = opt || {}; var gl = null, A = window.StickerArt;
    try { gl = cv.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: !!opt.keep }); } catch (e) {}
    if (!gl || !A) return null;
    var pr, loc = {}, buf = {}, faceT, scrT, lost = false;
    var st = { yaw: -.5, pitch: .16, dist: 330, tx: 0, ty: 44, tz: 0, sx: 0, sy: 0, ring: 0, phone: null, floor: 1 };
    var design = A.clean(opt.design || {}), screen = { shop: "", page: "booking", banner: 0, open: 0 }, faceDirty = true, scrDirty = true, raf = 0, anim = null;
    var faceC = document.createElement("canvas"), scrC = document.createElement("canvas"); faceC.width = faceC.height = opt.small ? 1024 : 2048; scrC.width = 512; scrC.height = 1024;

    function shader(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; }
    function tex() { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); var x = gl.getExtension("EXT_texture_filter_anisotropic"); if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(x.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); return t; }
    function shape(name, s) { s.b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, s.b); gl.bufferData(gl.ARRAY_BUFFER, s.v, gl.STATIC_DRAW); buf[name] = s; }
    function init() {
      gl.getExtension("OES_standard_derivatives"); pr = gl.createProgram(); gl.attachShader(pr, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, FS));
      ["p", "n", "t"].forEach(function (a, i) { gl.bindAttribLocation(pr, i, a); gl.enableVertexAttribArray(i); });
      gl.linkProgram(pr); gl.useProgram(pr);
      ["M", "VP", "eye", "col", "acc", "grain", "mode", "ring", "alpha", "gloss", "blob", "tex"].forEach(function (u) { loc[u] = gl.getUniformLocation(pr, u); });
      shape("round", slab(W, H, T, 8.8, .3, .25)); shape("square", slab(W, H, T, .3, .3, .25)); shape("foot", slab(FOOTW, FOOT, T, .3, .3, .2)); shape("tag", slab(25, 25, .4, 12.4, 12.4, .1)); shape("phone", slab(PW, PH, PT, 11, 11, 1.8, 4));
      shape("floor", { v: new Float32Array([-1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, -1, 0, 1, 0, 0, 0, -1, 0, 1, 0, 1, 0, 0, 0, 1, 0, -1, 0, 1, 0, 0, 0, -1, 0, -1, 0, 1, 0, 0, 0].map(function (n, i) { return i % 8 === 0 || i % 8 === 2 ? n * 260 : n; })), all: 6 });
      faceT = tex(); scrT = tex(); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); faceDirty = scrDirty = true;
    }
    function upload(t, c) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); }
    function part(name, M, first, count, mode, col, gloss, grain) {
      gl.uniform1f(loc.grain, grain || 0);
      var s = buf[name]; gl.bindBuffer(gl.ARRAY_BUFFER, s.b); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);
      gl.uniformMatrix4fv(loc.M, false, M); gl.uniform1f(loc.mode, mode); gl.uniform3fv(loc.col, col || [0, 0, 0]); gl.uniform1f(loc.gloss, gloss == null ? 1 : gloss); gl.drawArrays(gl.TRIANGLES, first, count);
    }
    function draw() {
      raf = 0; if (lost || !cv.clientWidth && !opt.size) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2), w = opt.size ? opt.size[0] : Math.round(cv.clientWidth * dpr), h = opt.size ? opt.size[1] : Math.round(cv.clientHeight * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      if (faceDirty) { var fc = faceC.getContext("2d"); fc.fillStyle = design.bg; fc.fillRect(0, 0, faceC.width, faceC.height); A.draw(fc, design, 0, 0, faceC.width, faceC.height); upload(faceT, faceC); faceDirty = false; }
      if (st.phone && scrDirty) { screen.look = design; drawScreen(scrC, screen); upload(scrT, scrC); scrDirty = false; }
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var f = 1 / Math.tan(.24), asp = w / h, near = 90, far = 1500, P = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, -st.sx, -st.sy, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]);
      var V = mul(trans(0, 0, -st.dist), mul(rx(st.pitch), trans(-st.tx, -st.ty, -st.tz)));
      gl.uniformMatrix4fv(loc.VP, false, mul(P, V)); gl.uniform3f(loc.eye, st.tx, st.ty + Math.sin(st.pitch) * st.dist, st.tz + Math.cos(st.pitch) * st.dist);
      gl.uniform1f(loc.alpha, 1); gl.uniform1f(loc.ring, st.ring); gl.uniform3fv(loc.acc, hex(design.accent).map(function (x) { return Math.pow(x, 2.2); }));
      var bg = hex(design.bg), R = mul(ry(st.yaw), trans(0, 0, 10));   /* turn about the middle of the foot, so it spins on the spot */
      var up = mul(R, mul(trans(0, .35, 0), mul(rx(-LEAN), trans(0, H / 2, 0)))), body = buf[design.corners === "square" ? "square" : "round"], nm = design.corners === "square" ? "square" : "round";
      gl.activeTexture(gl.TEXTURE0); gl.uniform1i(loc.tex, 0); gl.bindTexture(gl.TEXTURE_2D, faceT);
      part(nm, up, 0, body.side, 0, bg, .35); part(nm, up, body.side, body.front, 1, bg, .55, 1); part(nm, up, body.side + body.front, body.front, 0, bg, .5, 2);
      part("foot", mul(R, mul(trans(0, T / 2, -FOOT / 2), rx(-Math.PI / 2))), 0, buf.foot.all, 0, bg, .5, 3);
      part("tag", mul(up, trans(0, H / 2 - H * SYM_V, -T / 2 - .25)), 0, buf.tag.all, 0, [.86, .86, .84]);
      var ph = st.phone, D = Math.PI / 180;
      if (ph) { var PM = mul(trans(ph[0], ph[1], ph[2]), mul(ry(ph[4] * D), mul(rx(ph[3] * D), rz(ph[5] * D)))), s = buf.phone; gl.bindTexture(gl.TEXTURE_2D, scrT); part("phone", PM, 0, s.side, 0, [.36, .35, .33], 3); part("phone", PM, s.side, s.front, 2, [0, 0, 0]); part("phone", PM, s.side + s.front, s.front, 0, [.16, .16, .17], 2); }
      if (st.floor) { gl.depthMask(false); gl.uniform1f(loc.alpha, st.floor); gl.uniform4f(loc.blob, ph ? ph[0] : 0, ph ? ph[2] : 0, ph ? .3 : 0, 0); part("floor", mul(ry(st.yaw), trans(0, -.05, 10)), 0, 6, 3); gl.depthMask(true); }
    }
    function dirty() { if (!raf) raf = requestAnimationFrame(tick); }
    function tick(now) {
      raf = 0;
      if (anim) { var t = Math.min(1, (now - anim.t0) / anim.ms); if (t < 0) t = 0; anim.fn(anim.linear ? t : ease(t)); if (t >= 1) { var done = anim.done; anim = null; if (done) done(); } }
      draw(); if (anim) dirty();
    }
    cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); lost = true; }); cv.addEventListener("webglcontextrestored", function () { lost = false; init(); dirty(); });
    try { init(); } catch (e) { if (window.console) console.warn("3D view off:", e.message); return null; }
    if (window.ResizeObserver && !opt.size) new ResizeObserver(dirty).observe(cv);
    A.fontsReady().then(function () { faceDirty = scrDirty = true; dirty(); });

    var api = {
      state: st, canvas: cv, dirty: dirty, draw: draw,
      set: function (o) { Object.keys(o).forEach(function (k) { st[k] = o[k]; }); dirty(); return api; },
      design: function (d) { design = A.clean(d); if (!design.headline) design.headline = opt.name || "Your shop name"; faceDirty = scrDirty = true; dirty(); return api; },
      screen: function (o) { var ch = false; Object.keys(o).forEach(function (k) { if (screen[k] !== o[k]) { screen[k] = o[k]; ch = true; } }); if (ch) { scrDirty = true; dirty(); } return api; },
      animate: function (ms, fn, done, linear) { anim = { t0: performance.now(), ms: ms, fn: fn, done: done, linear: linear }; dirty(); return api; },
      stop: function () { anim = null; }, busy: function () { return !!anim; },
      to: function (o, ms, done) { var from = {}; Object.keys(o).forEach(function (k) { from[k] = st[k]; }); return api.animate(ms || 700, function (t) { Object.keys(o).forEach(function (k) { st[k] = lerp(from[k], o[k], t); }); }, done); },
      /* the whole tap, start to finish: phone comes in, rings, the page opens */
      tap: function (page, done) {
        var y0 = st.yaw, x0 = st.tx, d0 = st.dist; screen.page = page || screen.page; screen.banner = screen.open = 0; scrDirty = true; var rung = false; sound.arm();
        return api.animate(3400, function (t) {
          var a = ease(Math.min(1, t / .3)), b = ease(Math.max(0, Math.min(1, (t - .56) / .3)));
          st.phone = mixPose(mixPose(PHONE.away, PHONE.tap, a), PHONE.show, b); st.ring = Math.max(0, Math.min(1, (t - .28) / .34)); if (st.ring >= 1) st.ring = 0;
          if (!rung && t >= .32) { rung = true; sound.play(); }
          st.yaw = lerp(y0, .3, a); st.tx = lerp(x0, 27, b); st.ty = lerp(44, 60, b); st.dist = lerp(d0, Math.max(d0, 430 * (api.fit || 1)), a);
          api.screen({ banner: ease(Math.max(0, Math.min(1, (t - .38) / .12))), open: ease(Math.max(0, Math.min(1, (t - .72) / .18))) });
        }, done, true);
      },
      rest: function (o) { st.phone = null; st.ring = 0; st.ty = 44; st.tx = 0; return api.set(o || {}); },
      dragSpin: function (target) { drag(api, target || cv); return api; }
    };
    return api;
  }
  function mixPose(a, b, t) { return a.map(function (v, i) { return lerp(v, b[i], t); }); }

  /* drag to spin, with a little momentum. Up and down still scrolls the page on phones. */
  function drag(v, el) {
    var on = false, x = 0, y = 0, vel = 0, last = 0, reduce = matchMedia("(prefers-reduced-motion: reduce)").matches; el.style.touchAction = "pan-y"; el.style.cursor = "grab";
    el.addEventListener("pointerdown", function (e) { if (e.target.closest && e.target.closest("button")) return; on = true; x = e.clientX; y = e.clientY; vel = 0; v.stop(); el.style.cursor = "grabbing"; try { el.setPointerCapture(e.pointerId); } catch (er) {} });
    el.addEventListener("pointermove", function (e) { if (!on) return; var dx = e.clientX - x; vel = dx * .011; last = performance.now(); v.set({ yaw: v.state.yaw + vel, pitch: Math.max(-.02, Math.min(.75, v.state.pitch + (e.clientY - y) * .006)) }); x = e.clientX; y = e.clientY; });
    function up() { if (!on) return; on = false; el.style.cursor = "grab"; if (reduce || performance.now() - last > 60 || Math.abs(vel) < .01) return; var y0 = v.state.yaw, k = vel * 14; v.animate(900, function (t) { v.state.yaw = y0 + k * (1 - Math.pow(1 - t, 3)); }, null, true); }
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  }

  /* A still picture of a design, for proofs and sharing. Returns a canvas. */
  function picture(design, w, h, pose) {
    var c = document.createElement("canvas"), v = create(c, { size: [w, h], design: design, keep: true }); if (!v) return null;
    v.design(design); v.set(Object.assign({ yaw: -.45, pitch: .2, dist: 300 }, pose || {})); v.draw();
    var o = document.createElement("canvas"); o.width = w; o.height = h; o.getContext("2d").drawImage(c, 0, 0);
    var x = c.getContext("webgl"), l = x && x.getExtension("WEBGL_lose_context"); if (l) setTimeout(function () { l.loseContext(); }, 0);
    return o;
  }
  /* The proof picture: the exact front on the left, the real 3D stand from the front and the back on the right. Promise of a canvas (null without WebGL). */
  function face(c, d) { var x = 80, y = 150, w = 650, h = 780, r = d.corners === "square" ? 4 : 73; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + r, r); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.lineTo(x, y + r); c.arcTo(x, y, x + r, y, r); c.closePath(); }
  function proof(design, info) {
    var A = window.StickerArt; info = info || {};
    return A.fontsReady().then(function () {
      var d = A.clean(design), p1 = picture(d, 1000, 1000, { yaw: -.45, pitch: .2, dist: 285, floor: .5 }), p2 = p1 && picture(d, 620, 620, { yaw: 2.6, pitch: .25, dist: 300, floor: .5 }); if (!p2) return null;
      var o = document.createElement("canvas"), c = o.getContext("2d"), W2 = 1800, H2 = 1200; o.width = W2; o.height = H2;
      c.fillStyle = "#e9e5dc"; c.fillRect(0, 0, W2, H2);
      c.save(); c.shadowColor = "rgba(0,0,0,.28)"; c.shadowBlur = 40; c.shadowOffsetY = 14; c.fillStyle = d.bg; face(c, d); c.fill(); c.restore();
      c.save(); face(c, d); c.clip(); A.draw(c, d, 80, 150, 650, 780); c.restore();
      c.drawImage(p1, 770, 60, 900, 900); c.drawImage(p2, 1380, 640, 400, 400);
      txt(c, "Your proof" + (info.shop ? " for " + info.shop : ""), 80, 95, 46, 800, "#161616", "left", 1100); if (info.number) txt(c, info.number, W2 - 80, 95, 30, 700, "#5d574b", "right");
      txt(c, "The front, exactly as it prints", 80, 985, 27, 700, "#5d574b"); txt(c, "On the counter", 1110, 985, 27, 700, "#5d574b", "center"); txt(c, "The back", 1580, 1035, 27, 700, "#5d574b", "center");
      var x = 80; [["Stand", d.bg], ["Detail", d.accent], ["Text", d.text]].forEach(function (k) { c.fillStyle = k[1]; c.beginPath(); c.arc(x + 20, 1090, 20, 0, 7); c.fill(); c.lineWidth = 2; c.strokeStyle = "rgba(0,0,0,.25)"; c.stroke(); var t = k[0] + ": " + A.colourName(k[1]); txt(c, t, x + 54, 1100, 28, 700, "#161616"); x += 54 + c.measureText(t).width + 50; });
      txt(c, "Check the spelling and the colours. 78 x 94 mm. Real plastic can look slightly different from a screen.", 80, 1160, 25, 600, "#5d574b", "left", W2 - 160);
      return o;
    });
  }
  /* One short, soft two-note chime (and a tiny buzz on Android) when a demo tap connects. Only ever after someone presses a button. */
  var sound = (function () {
    var ctx = null, off = false, KEY = "tg-sound"; try { off = localStorage.getItem(KEY) === "off"; } catch (e) {}
    function arm() { if (off) return; try { var A = window.AudioContext || window.webkitAudioContext; if (A && !ctx) ctx = new A(); if (ctx && ctx.state === "suspended") ctx.resume(); } catch (e) {} }
    function play() {
      if (off) return; try { var ua = navigator.userActivation; if (navigator.vibrate && (!ua || ua.hasBeenActive)) navigator.vibrate(25); } catch (e) {}
      if (!ctx || ctx.state !== "running") return;
      var t = ctx.currentTime + .01; [[587.33, 0], [880, .11]].forEach(function (n) {
        var o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.value = n[0]; g.gain.setValueAtTime(.0001, t + n[1]); g.gain.exponentialRampToValueAtTime(.07, t + n[1] + .015); g.gain.exponentialRampToValueAtTime(.0001, t + n[1] + .38); o.connect(g); g.connect(ctx.destination); o.start(t + n[1]); o.stop(t + n[1] + .4);
      });
    }
    function button() {
      var b = document.createElement("button"); b.type = "button";
      function p() { b.textContent = off ? "Sound off" : "Sound on"; b.setAttribute("aria-label", off ? "Turn the tap sound on" : "Turn the tap sound off"); }
      b.addEventListener("click", function () { off = !off; try { if (off) localStorage.setItem(KEY, "off"); else localStorage.removeItem(KEY); } catch (e) {} p(); if (!off) { arm(); setTimeout(play, 60); } }); p(); return b;
    }
    return { arm: arm, play: play, button: button, get off() { return off; } };
  })();
  window.Scene3D = { sound: sound, create: create, picture: picture, proof: proof, PHONE: PHONE, mix: mixPose, ease: ease };
})();
