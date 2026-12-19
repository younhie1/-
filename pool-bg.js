/*
 * Lazy Float Pool — 업로드해 준 움직이는 수영장 배경(WebGL2)을
 * 빌드 없는 순수 JavaScript로 옮긴 파일입니다.
 * 캐릭터 아틀라스는 로컬 상대 경로(images/pool_cast.webp)로 불러옵니다.
 */
(function () {
  "use strict";

  var canvas = document.getElementById("pool-bg-canvas");
  if (!canvas) return;

  var ART = "images/pool_cast.webp";
  var ATLAS = { w: 1940, h: 712 };
  var PIECE = {
    otter: [0, 0, 646, 710],
    bear: [656, 0, 489, 686],
    penguin: [1155, 0, 426, 699],
    flipperL: [1591, 0, 118, 301],
    flipperR: [1719, 0, 115, 301],
    frog: [1591, 311, 346, 289]
  };

  var MAX_DROPS = 16;
  var MAX_FOAM = 10;
  var TAU = Math.PI * 2;
  var FROG_PERIOD = 7.5;

  var CAST = {
    otter: { d: 0.3, r: 0.15, drift: 0.05 },
    bear: { h: 0.27, r: 0.166 },
    frog: { w: 0.12, r: 0.078 },
    penguin: { len: 0.19, r: 0.14, lane: 0.15, corner: 0.2, speed: 0.36, strokeHz: 1.15 },
    gap: 0.02
  };

  function ease(x) {
    return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  }

  function poolLayout(W, H) {
    var inset = Math.round(Math.max(16, Math.min(W, H) * 0.075));
    var fw = Math.max(W - 2 * inset, 1);
    var fh = Math.max(H - 2 * inset, 1);
    var land = fw >= fh;
    var A = Math.max(fw, fh);
    var B = Math.min(fw, fh);
    var u = B * Math.min(1, A / (1.78 * B));
    return { W: W, H: H, inset: inset, fx: inset, fy: inset, fw: fw, fh: fh, land: land, A: A, B: B, u: u };
  }

  function lapPoint(L, dist) {
    var P = CAST.penguin;
    var m = P.lane * L.u;
    var x0 = m;
    var y0 = m;
    var x1 = L.A - m;
    var y1 = L.B - m;
    var rc = Math.min(P.corner * L.u, (x1 - x0) / 2, (y1 - y0) / 2);
    var sx = x1 - x0 - 2 * rc;
    var sy = y1 - y0 - 2 * rc;
    var arc = (Math.PI / 2) * rc;
    var per = 2 * sx + 2 * sy + 4 * arc;
    var d = ((dist % per) + per) % per;
    var segs = [
      [sx, function (q) { return [x0 + rc + q, y0, 1, 0]; }],
      [arc, function (q) {
        var a = -Math.PI / 2 + q / rc;
        return [x1 - rc + rc * Math.cos(a), y0 + rc + rc * Math.sin(a), -Math.sin(a), Math.cos(a)];
      }],
      [sy, function (q) { return [x1, y0 + rc + q, 0, 1]; }],
      [arc, function (q) {
        var a = q / rc;
        return [x1 - rc + rc * Math.cos(a), y1 - rc + rc * Math.sin(a), -Math.sin(a), Math.cos(a)];
      }],
      [sx, function (q) { return [x1 - rc - q, y1, -1, 0]; }],
      [arc, function (q) {
        var a = Math.PI / 2 + q / rc;
        return [x0 + rc + rc * Math.cos(a), y1 - rc + rc * Math.sin(a), -Math.sin(a), Math.cos(a)];
      }],
      [sy, function (q) { return [x0, y1 - rc - q, 0, -1]; }],
      [arc, function (q) {
        var a = Math.PI + q / rc;
        return [x0 + rc + rc * Math.cos(a), y0 + rc + rc * Math.sin(a), -Math.sin(a), Math.cos(a)];
      }]
    ];
    for (var i = 0; i < segs.length; i++) {
      var len = segs[i][0];
      if (d <= len) return { p: segs[i][1](d), per: per };
      d -= len;
    }
    return { p: segs[0][1](0), per: per };
  }

  function toScreen(L, X, Y) {
    return L.land ? [L.fx + X, L.fy + Y] : [L.fx + Y, L.fy + X];
  }

  function dirToScreen(L, dx, dy) {
    return L.land ? [dx, dy] : [dy, dx];
  }

  function stroke(phase) {
    var p = ((phase % 1) + 1) % 1;
    var REACH = (165 * Math.PI) / 180;
    if (p < 0.6) return { a: ease(p / 0.6) * REACH, under: true };
    return { a: REACH * (1 - ease((p - 0.6) / 0.4)), under: false };
  }

  function frogSpots(L) {
    var A = L.A;
    var B = L.B;
    var u = L.u;
    var F = CAST.frog;
    var O = CAST.otter;
    var P = CAST.penguin;
    var g = CAST.gap * u;
    var xa = A / 2 + (O.r + O.drift + F.r) * u + g;
    var xb = A - (P.lane + P.r + F.r) * u - g;
    var d = Math.max(0, B / 2 - (P.lane + P.r + F.r) * u - g);
    var lo = Math.min(xa, xb);
    var hi = Math.max(xa, xb);
    var mid = (lo + hi) / 2;
    return [
      [lo + (hi - lo) * 0.15, B / 2 - 0.7 * d],
      [hi, B / 2 + 0.55 * d],
      [mid, B / 2 + 0.95 * d],
      [lo + (hi - lo) * 0.05, B / 2 + 0.1 * d],
      [hi - (hi - lo) * 0.1, B / 2 - 0.9 * d]
    ];
  }

  function castPoses(t, L) {
    var A = L.A;
    var B = L.B;
    var u = L.u;
    var O = CAST.otter;
    var Bc = CAST.bear;
    var F = CAST.frog;
    var P = CAST.penguin;
    var g = CAST.gap * u;
    var out = [];

    // Otter
    (function () {
      var X = A / 2 + O.drift * u * (0.7 * Math.sin(t * 0.083 * TAU) + 0.3 * Math.sin(t * 0.031 * TAU + 1.3));
      var Y = B / 2 + 0.03 * u * Math.sin(t * 0.061 * TAU + 0.6);
      var pt = toScreen(L, X, Y);
      out.push({
        id: "otter",
        x: pt[0],
        y: pt[1],
        rot: -0.25 + 0.2 * Math.sin(t * 0.045 * TAU),
        r: O.r * u,
        sub: 0,
        s: 1 + 0.018 * Math.sin(t * 0.21 * TAU)
      });
    })();

    // Bear
    (function () {
      var xa = (P.lane + P.r + Bc.r) * u + g;
      var xb = A / 2 - (O.r + O.drift + Bc.r) * u - g;
      var X = (xa + xb) / 2 + 0.015 * u * Math.sin(t * 0.05 * TAU);
      var Y = B / 2 + 0.015 * u * Math.cos(t * 0.04 * TAU);
      var pt = toScreen(L, X, Y);
      out.push({
        id: "bear",
        x: pt[0],
        y: pt[1],
        rot: 0.6 + t * 0.16,
        r: Bc.r * u,
        sub: 0,
        s: 1 + 0.012 * Math.sin(t * 0.17 * TAU + 2)
      });
    })();

    // Frog
    (function () {
      var spots = frogSpots(L);
      var k = Math.floor(t / FROG_PERIOD);
      var tau = t - k * FROG_PERIOD;
      var a = spots[((k % spots.length) + spots.length) % spots.length];
      var b = spots[(((k + 1) % spots.length) + spots.length) % spots.length];
      var X = a[0];
      var Y = a[1];
      var sub = 0;
      var s = 1;
      var rot = 0.15 * Math.sin(tau * 2.3);
      if (tau < 4.4) {
        s = 1 + 0.035 * Math.sin(tau * 5.5);
      } else if (tau < 4.9) {
        sub = ease((tau - 4.4) / 0.5);
        s = 1 - 0.08 * sub;
      } else if (tau < 6.9) {
        var q = ease((tau - 4.9) / 2);
        X = a[0] + (b[0] - a[0]) * q;
        Y = a[1] + (b[1] - a[1]) * q;
        sub = 1;
        s = 0.92;
        rot = Math.atan2(b[1] - a[1], b[0] - a[0]) * 0.25;
      } else {
        X = b[0];
        Y = b[1];
        var q2 = (tau - 6.9) / 0.6;
        sub = 1 - ease(q2 / 0.6);
        s = 0.92 + 0.08 * ease(q2 / 0.6) + 0.12 * Math.sin(Math.PI * Math.min(q2, 1)) * (1 - q2);
        rot = 0.15 * Math.sin(tau * 2.3);
      }
      var pt = toScreen(L, X, Y);
      out.push({ id: "frog", x: pt[0], y: pt[1], rot: rot, r: F.r * u, sub: sub, s: s });
    })();

    // Penguin
    (function () {
      var res = lapPoint(L, t * P.speed * u);
      var p = res.p;
      var pt = toScreen(L, p[0], p[1]);
      var hv = dirToScreen(L, p[2], p[3]);
      var ph = t * P.strokeHz;
      var l = stroke(ph);
      var r = stroke(ph + 0.5);
      var roll = 0.07 * Math.sin(ph * TAU);
      out.push({
        id: "penguin",
        x: pt[0],
        y: pt[1],
        rot: Math.atan2(hv[1], hv[0]) + Math.PI / 2 + roll,
        r: P.r * u,
        sub: 0,
        s: 1,
        armL: -l.a,
        armR: r.a,
        underL: l.under,
        underR: r.under,
        hx: hv[0],
        hy: hv[1]
      });
    })();

    return out;
  }

  function brushStrength(distance) {
    return Math.min(0.012 + distance * 0.9, 0.09);
  }

  function partsFor(poses, u) {
    var list = [];
    var pg = null;
    for (var i = 0; i < poses.length; i++) {
      var pose = poses[i];
      if (pose.id === "otter") {
        var ko = (CAST.otter.d * u) / PIECE.otter[2];
        list.push({
          pose: pose,
          part: { piece: "otter", w: 646 * ko, h: 710 * ko, pivot: [0.5, 380 / 710], off: [0, 0], rot: 0, rock: 1, sub: 0 }
        });
      } else if (pose.id === "bear") {
        var kb = (CAST.bear.h * u) / PIECE.bear[3];
        list.push({
          pose: pose,
          part: { piece: "bear", w: 489 * kb, h: 686 * kb, pivot: [0.5, 0.5], off: [0, 0], rot: 0, rock: 1.2, sub: 0 }
        });
      } else if (pose.id === "frog") {
        var kf = (CAST.frog.w * u) / PIECE.frog[2];
        list.push({
          pose: pose,
          part: { piece: "frog", w: 346 * kf, h: 289 * kf, pivot: [0.5, 0.5], off: [0, 0], rot: 0, rock: 1.6, sub: pose.sub }
        });
      } else if (pose.id === "penguin") {
        pg = pose;
      }
    }
    if (pg) {
      var kp = (CAST.penguin.len * u) / PIECE.penguin[3];
      var makeFlip = function (side, name, a, under) {
        return {
          piece: name,
          w: PIECE[name][2] * kp,
          h: PIECE[name][3] * kp,
          pivot: [side < 0 ? 0.55 : 0.45, 0.95],
          off: [side * 165 * kp, -60 * kp],
          rot: a,
          rock: 0.8,
          sub: under ? 0.75 : 0
        };
      };
      var L = makeFlip(-1, "flipperL", pg.armL || 0, !!pg.underL);
      var R = makeFlip(1, "flipperR", pg.armR || 0, !!pg.underR);
      var body = { piece: "penguin", w: 426 * kp, h: 699 * kp, pivot: [0.5, 0.5], off: [0, 0], rot: 0, rock: 0.8, sub: 0 };
      if (pg.underL) list.push({ pose: pg, part: L });
      if (pg.underR) list.push({ pose: pg, part: R });
      list.push({ pose: pg, part: body });
      if (!pg.underL) list.push({ pose: pg, part: L });
      if (!pg.underR) list.push({ pose: pg, part: R });
    }
    return list;
  }

  var VERT =
    "#version 300 es\n" +
    "out vec2 vUv;\n" +
    "void main(){\n" +
    "  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));\n" +
    "  vUv = p;\n" +
    "  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);\n" +
    "}";

  var UPDATE =
    "#version 300 es\n" +
    "precision highp float;\n" +
    "uniform sampler2D uState;\n" +
    "uniform vec2 uTexel;\n" +
    "uniform float uAspect;\n" +
    "uniform int uDropCount;\n" +
    "uniform vec4 uDrops[" + MAX_DROPS + "];\n" +
    "uniform int uFoamCount;\n" +
    "uniform vec4 uFoam[" + MAX_FOAM + "];\n" +
    "in vec2 vUv;\n" +
    "out vec4 o;\n" +
    "void main(){\n" +
    "  vec2 uv = vUv;\n" +
    "  vec4 s = texture(uState, uv);\n" +
    "  vec4 l = texture(uState, uv - vec2(uTexel.x, 0.0));\n" +
    "  vec4 r = texture(uState, uv + vec2(uTexel.x, 0.0));\n" +
    "  vec4 u = texture(uState, uv + vec2(0.0, uTexel.y));\n" +
    "  vec4 d = texture(uState, uv - vec2(0.0, uTexel.y));\n" +
    "  float nv = (2.0 * s.r - s.g) + (l.r + r.r + u.r + d.r - 4.0 * s.r) * 0.245;\n" +
    "  nv *= 0.9955;\n" +
    "  for (int i = 0; i < " + MAX_DROPS + "; i++) {\n" +
    "    if (i >= uDropCount) break;\n" +
    "    vec2 dp = uv - uDrops[i].xy;\n" +
    "    dp.x *= uAspect;\n" +
    "    float rr = uDrops[i].w;\n" +
    "    nv += uDrops[i].z * exp(-dot(dp, dp) / (rr * rr));\n" +
    "  }\n" +
    "  float f = mix(s.b, (l.b + r.b + u.b + d.b) * 0.25, 0.22) * 0.979;\n" +
    "  for (int i = 0; i < " + MAX_FOAM + "; i++) {\n" +
    "    if (i >= uFoamCount) break;\n" +
    "    vec2 dp = uv - uFoam[i].xy;\n" +
    "    dp.x *= uAspect;\n" +
    "    float rr = uFoam[i].w;\n" +
    "    f += uFoam[i].z * exp(-dot(dp, dp) / (rr * rr));\n" +
    "  }\n" +
    "  vec2 e = min(uv, 1.0 - uv);\n" +
    "  nv *= mix(0.9, 1.0, smoothstep(0.0, 0.03, min(e.x, e.y)));\n" +
    "  o = vec4(clamp(nv, -1.6, 1.6), s.r, clamp(f, 0.0, 1.4), 1.0);\n" +
    "}";

  var RENDER =
    "#version 300 es\n" +
    "precision highp float;\n" +
    "uniform sampler2D uState;\n" +
    "uniform sampler2D uShadow;\n" +
    "uniform vec2 uTexel;\n" +
    "uniform vec2 uPx;\n" +
    "uniform vec2 uResolution;\n" +
    "uniform float uTime;\n" +
    "uniform float uInset;\n" +
    "uniform float uTile;\n" +
    "uniform vec2 uShadowOff;\n" +
    "uniform float uHasShadow;\n" +
    "in vec2 vUv;\n" +
    "out vec4 frag;\n" +
    "float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }\n" +
    "vec2 hash2(vec2 p){ return vec2(hash(p), hash(p + 17.31)); }\n" +
    "float vnoise(vec2 p){\n" +
    "  vec2 i = floor(p), f = fract(p);\n" +
    "  f = f * f * (3.0 - 2.0 * f);\n" +
    "  float a = hash(i), b = hash(i + vec2(1.0, 0.0)), c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));\n" +
    "  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);\n" +
    "}\n" +
    "float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p *= 2.03; a *= 0.5; } return s; }\n" +
    "float border(vec2 p, float t){\n" +
    "  vec2 i = floor(p), f = fract(p);\n" +
    "  float d1 = 9.0, d2 = 9.0;\n" +
    "  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {\n" +
    "    vec2 g = vec2(float(x), float(y));\n" +
    "    vec2 o = 0.5 + 0.38 * sin(t + 6.2831 * hash2(i + g));\n" +
    "    vec2 r = g + o - f;\n" +
    "    float d = dot(r, r);\n" +
    "    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }\n" +
    "  }\n" +
    "  return sqrt(d2) - sqrt(d1);\n" +
    "}\n" +
    "float web(vec2 p, float t){\n" +
    "  vec2 w = vec2(fbm(p * 0.35 + t * 0.05), fbm(p * 0.35 + 7.3 - t * 0.04)) * 1.4;\n" +
    "  float a = border(p + w, t * 0.55);\n" +
    "  float b = border(p * 1.31 + w.yx + 4.7, -t * 0.47 + 1.7);\n" +
    "  float la = exp(-a * a * 60.0), lb = exp(-b * b * 70.0);\n" +
    "  return la * 0.7 + lb * 0.5 + la * lb * 1.4;\n" +
    "}\n" +
    "void main(){\n" +
    "  vec2 uv = vUv, t = uTexel;\n" +
    "  vec4 S = texture(uState, uv);\n" +
    "  float hc = S.r;\n" +
    "  float hl = texture(uState, uv - vec2(t.x, 0.0)).r, hr = texture(uState, uv + vec2(t.x, 0.0)).r;\n" +
    "  float hu = texture(uState, uv + vec2(0.0, t.y)).r, hd = texture(uState, uv - vec2(0.0, t.y)).r;\n" +
    "  float hpp = texture(uState, uv + t).r, hmm = texture(uState, uv - t).r;\n" +
    "  float hpm = texture(uState, uv + vec2(t.x, -t.y)).r, hmp = texture(uState, uv + vec2(-t.x, t.y)).r;\n" +
    "  float hx = (hr - hl) * 0.5, hy = (hu - hd) * 0.5;\n" +
    "  float hxx = hr - 2.0 * hc + hl, hyy = hu - 2.0 * hc + hd, hxy = (hpp - hpm - hmp + hmm) * 0.25;\n" +
    "  float A = 11.0;\n" +
    "  float jxx = 1.0 - A * hxx, jyy = 1.0 - A * hyy, jxy = -A * hxy;\n" +
    "  float det = jxx * jyy - jxy * jxy;\n" +
    "  float ca = clamp(1.0 / max(abs(det), 0.06), 0.0, 6.0);\n" +
    "  ca = clamp(pow(ca, 1.35), 0.0, 9.0);\n" +
    "  vec2 px = vec2(uv.x, 1.0 - uv.y) * uPx;\n" +
    "  vec2 bed = px + vec2(hx, -hy) * 2.6 * uPx.y;\n" +
    "  vec2 c = uPx * 0.5;\n" +
    "  float K = 0.42;\n" +
    "  float sD = 1.0 - 1.0 / (1.0 + K);\n" +
    "  vec4 tt = vec4(bed.x, uPx.x - bed.x, bed.y, uPx.y - bed.y) / uInset;\n" +
    "  float tm = min(min(tt.x, tt.y), min(tt.z, tt.w));\n" +
    "  float second = 9.0;\n" +
    "  for (int i = 0; i < 4; i++) { float v = tt[i]; if (v > tm && v < second) second = v; }\n" +
    "  bool floorHit = tm >= 1.0;\n" +
    "  float zn = 1.0, z = K;\n" +
    "  vec2 tileP;\n" +
    "  float wallLight = 1.0;\n" +
    "  if (floorHit) {\n" +
    "    tileP = (bed - c) / uTile;\n" +
    "  } else {\n" +
    "    float q = clamp(tm, 0.0, 1.0);\n" +
    "    z = 1.0 / (1.0 - q * sD) - 1.0;\n" +
    "    zn = z / K;\n" +
    "    float wallDepth = 2.2 * uInset / uTile;\n" +
    "    if (tm == tt.x || tm == tt.y) {\n" +
    "      float side = tm == tt.x ? -1.0 : 1.0;\n" +
    "      float along = (bed.y - c.y) * (1.0 + z) / (1.0 + K) / uTile;\n" +
    "      float edge = (uPx.x * 0.5 - uInset) / uTile;\n" +
    "      tileP = vec2(side * (edge + (1.0 - zn) * wallDepth), along);\n" +
    "      wallLight = side < 0.0 ? 0.62 : 0.95;\n" +
    "    } else {\n" +
    "      float side = tm == tt.z ? -1.0 : 1.0;\n" +
    "      float along = (bed.x - c.x) * (1.0 + z) / (1.0 + K) / uTile;\n" +
    "      float edge = (uPx.y * 0.5 - uInset) / uTile;\n" +
    "      tileP = vec2(along, side * (edge + (1.0 - zn) * wallDepth));\n" +
    "      wallLight = side < 0.0 ? 0.7 : 0.92;\n" +
    "    }\n" +
    "  }\n" +
    "  vec2 cell = floor(tileP + 0.5);\n" +
    "  vec2 g = abs(fract(tileP + 0.5) - 0.5);\n" +
    "  float aa = fwidth(tileP.x) + fwidth(tileP.y);\n" +
    "  float grout = 1.0 - smoothstep(0.035, 0.035 + aa, 0.5 - max(g.x, g.y));\n" +
    "  vec3 tile = vec3(0.80, 0.94, 0.95) * (0.95 + 0.07 * hash(cell));\n" +
    "  tile = mix(tile, vec3(0.50, 0.70, 0.74), grout * 0.8);\n" +
    "  float ao = 1.0;\n" +
    "  if (floorHit) ao *= mix(0.72, 1.0, smoothstep(0.0, 0.55, tm - 1.0));\n" +
    "  else {\n" +
    "    ao *= mix(0.78, 1.0, smoothstep(0.0, 0.08, second - tm));\n" +
    "    ao *= mix(0.8, 1.0, smoothstep(1.0, 0.6, tm));\n" +
    "  }\n" +
    "  vec2 fl = bed - vec2(uInset);\n" +
    "  float sun = 1.0;\n" +
    "  if (floorHit) sun = smoothstep(0.6, 1.25, fl.x / max(uShadowOff.x, 1.0)) * smoothstep(0.6, 1.25, fl.y / max(uShadowOff.y, 1.0));\n" +
    "  sun = mix(0.5, 1.0, sun);\n" +
    "  float shade = 0.0;\n" +
    "  if (uHasShadow > 0.5) {\n" +
    "    vec2 so = uShadowOff * zn;\n" +
    "    vec2 su = (bed - so) / uPx;\n" +
    "    su.y = 1.0 - su.y;\n" +
    "    float bl = (3.0 + 5.0 * zn) / uPx.y;\n" +
    "    shade = texture(uShadow, su).r * 0.4\n" +
    "      + (texture(uShadow, su + vec2(bl, 0.0)).r + texture(uShadow, su - vec2(bl, 0.0)).r\n" +
    "      + texture(uShadow, su + vec2(0.0, bl)).r + texture(uShadow, su - vec2(0.0, bl)).r) * 0.15;\n" +
    "  }\n" +
    "  float lit = sun * (1.0 - 0.82 * shade);\n" +
    "  vec2 wp = (bed - c + vec2(hx, -hy) * 9.0 * uPx.y) / (uTile * 1.25);\n" +
    "  float w = web(wp, uTime * 0.9);\n" +
    "  float light = 0.46 + (w * 0.95 + (ca - 1.0) * 0.32) * mix(0.55, 1.0, zn);\n" +
    "  light = max(light, 0.2);\n" +
    "  vec3 col = tile * ao * wallLight * (0.3 + lit * light);\n" +
    "  col += vec3(0.55, 0.95, 1.0) * max(ca - 1.4, 0.0) * 0.06 * lit;\n" +
    "  col *= 1.0 - 0.5 * shade;\n" +
    "  float depth = mix(0.38, 1.0, zn) * 1.05 - hc * 0.8;\n" +
    "  col *= exp(-vec3(1.25, 0.34, 0.24) * max(depth, 0.05) * 1.15);\n" +
    "  col += vec3(0.0, 0.10, 0.13) * depth * 0.35;\n" +
    "  vec3 N = normalize(vec3(-hx * 9.0, -hy * 9.0, 1.0)), V = vec3(0.0, 0.0, 1.0);\n" +
    "  vec3 s1 = normalize(vec3(-0.32, 0.42, 0.85));\n" +
    "  vec3 s2 = normalize(vec3(0.5, -0.1, 0.8));\n" +
    "  float sp = pow(max(dot(N, normalize(s1 + V)), 0.0), 170.0) + pow(max(dot(N, normalize(s2 + V)), 0.0), 80.0) * 0.35;\n" +
    "  col += sp * vec3(1.0, 0.98, 0.92) * 0.95;\n" +
    "  col = mix(col, vec3(0.62, 0.86, 0.92), pow(1.0 - N.z, 3.0) * 0.4);\n" +
    "  col = vec3(1.0) - exp(-col * 1.85);\n" +
    "  col = pow(max(col, vec3(0.0)), vec3(0.85));\n" +
    "  float fo = S.b;\n" +
    "  if (fo > 0.01) {\n" +
    "    vec2 fp = px / 7.0 + vec2(uTime * 0.6, -uTime * 0.4);\n" +
    "    float bub = smoothstep(0.25, 0.75, vnoise(fp) * 0.6 + vnoise(fp * 2.3 + 3.1) * 0.4);\n" +
    "    float m = smoothstep(0.18, 0.75, fo * (0.55 + 0.9 * bub));\n" +
    "    col = mix(col, vec3(0.93, 0.99, 1.0), m * 0.92);\n" +
    "  }\n" +
    "  col += (hash(uv * uResolution + fract(uTime)) - 0.5) * 0.018;\n" +
    "  frag = vec4(col, 1.0);\n" +
    "}";

  var SPRITE_VERT =
    "#version 300 es\n" +
    "uniform sampler2D uState;\n" +
    "uniform vec2 uTexel;\n" +
    "uniform vec2 uPx;\n" +
    "uniform vec4 uChar;\n" +
    "uniform vec4 uLocal;\n" +
    "uniform vec2 uSize;\n" +
    "uniform vec2 uPivot;\n" +
    "uniform vec4 uRect;\n" +
    "out vec2 vTex;\n" +
    "mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }\n" +
    "void main(){\n" +
    "  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));\n" +
    "  vec2 a = vec2(uChar.x / uPx.x, 1.0 - uChar.y / uPx.y);\n" +
    "  float h = texture(uState, a).r;\n" +
    "  float gx = (texture(uState, a + vec2(uTexel.x * 3.0, 0.0)).r - texture(uState, a - vec2(uTexel.x * 3.0, 0.0)).r);\n" +
    "  float gy = (texture(uState, a + vec2(0.0, uTexel.y * 3.0)).r - texture(uState, a - vec2(0.0, uTexel.y * 3.0)).r);\n" +
    "  float k = uLocal.w;\n" +
    "  vec2 drift = clamp(vec2(-gx, gy) * 26.0 * k, -14.0, 14.0);\n" +
    "  float tilt = clamp((gx - gy) * 0.55 * k, -0.3, 0.3);\n" +
    "  float bob = 1.0 + clamp(h, -1.0, 1.0) * 0.05 * k;\n" +
    "  vec2 p = (corner - uPivot) * uSize;\n" +
    "  p = rot(uLocal.z) * p + uLocal.xy;\n" +
    "  p = rot(uChar.z + tilt) * (p * uChar.w * bob) + uChar.xy + drift;\n" +
    "  vTex = mix(uRect.xy, uRect.zw, corner);\n" +
    "  vec2 clip = p / uPx * 2.0 - 1.0;\n" +
    "  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);\n" +
    "}";

  var SPRITE_FRAG =
    "#version 300 es\n" +
    "precision highp float;\n" +
    "uniform sampler2D uAtlas;\n" +
    "uniform sampler2D uState;\n" +
    "uniform vec2 uCanvas;\n" +
    "uniform float uSub;\n" +
    "uniform float uShadowPass;\n" +
    "in vec2 vTex;\n" +
    "out vec4 o;\n" +
    "void main(){\n" +
    "  vec2 su = gl_FragCoord.xy / uCanvas;\n" +
    "  vec2 wob = vec2(0.0);\n" +
    "  if (uSub > 0.0) {\n" +
    "    float l = texture(uState, su - vec2(0.004, 0.0)).r, r = texture(uState, su + vec2(0.004, 0.0)).r;\n" +
    "    float d = texture(uState, su - vec2(0.0, 0.004)).r, u = texture(uState, su + vec2(0.0, 0.004)).r;\n" +
    "    wob = vec2(r - l, u - d) * 0.02 * uSub;\n" +
    "  }\n" +
    "  vec4 t = texture(uAtlas, vTex + wob);\n" +
    "  if (uShadowPass > 0.5) { o = vec4(t.a * (1.0 - 0.45 * uSub)); return; }\n" +
    "  vec3 under = t.rgb * vec3(0.26, 0.6, 0.64) + vec3(0.03, 0.2, 0.22) * t.a;\n" +
    "  vec3 c = mix(t.rgb, under, uSub);\n" +
    "  float k = 1.0 - 0.58 * uSub;\n" +
    "  o = vec4(c * k, t.a * k);\n" +
    "}";

  function showFallback() {
    canvas.style.background =
      "radial-gradient(120% 90% at 40% 30%, #6fd3d6 0%, #2aa3b0 40%, #13707d 75%, #0d5a66 100%)";
  }

  function start() {
    var gl = canvas.getContext("webgl2", {
      antialias: false,
      alpha: false,
      depth: false,
      premultipliedAlpha: true
    });
    if (!gl) {
      showFallback();
      return;
    }
    var floatExt = gl.getExtension("EXT_color_buffer_float");
    var halfExt = gl.getExtension("EXT_color_buffer_half_float");
    if (!floatExt && !halfExt) {
      showFallback();
      return;
    }
    gl.getExtension("OES_texture_half_float_linear");

    function compile(type, src) {
      var s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        gl.deleteShader(s);
        return null;
      }
      return s;
    }

    function link(vs, fs) {
      var v = compile(gl.VERTEX_SHADER, vs);
      var f = compile(gl.FRAGMENT_SHADER, fs);
      var p = v && f ? gl.createProgram() : null;
      if (!p || !v || !f) return null;
      gl.attachShader(p, v);
      gl.attachShader(p, f);
      gl.linkProgram(p);
      gl.deleteShader(v);
      gl.deleteShader(f);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        gl.deleteProgram(p);
        return null;
      }
      return p;
    }

    var stepProgram = link(VERT, UPDATE);
    var drawProgram = link(VERT, RENDER);
    var spriteProgram = link(SPRITE_VERT, SPRITE_FRAG);
    if (!stepProgram || !drawProgram || !spriteProgram) {
      showFallback();
      return;
    }

    function where(p, names) {
      var out = {};
      for (var i = 0; i < names.length; i++) {
        out[names[i]] = gl.getUniformLocation(p, names[i]);
      }
      return out;
    }

    var stepU = where(stepProgram, ["uState", "uTexel", "uAspect", "uDropCount", "uDrops", "uFoamCount", "uFoam"]);
    var drawU = where(drawProgram, ["uState", "uShadow", "uTexel", "uPx", "uResolution", "uTime", "uInset", "uTile", "uShadowOff", "uHasShadow"]);
    var spriteU = where(spriteProgram, ["uState", "uTexel", "uPx", "uChar", "uLocal", "uSize", "uPivot", "uRect", "uAtlas", "uCanvas", "uSub", "uShadowPass"]);

    var grid = 512;
    function makeTarget(w, h, half16) {
      var tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      if (half16) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      var fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { tex: tex, fbo: fbo, w: w, h: h };
    }

    var targets = [makeTarget(grid, grid, true), makeTarget(grid, grid, true)];
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      showFallback();
      return;
    }
    for (var ti = 0; ti < targets.length; ti++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, targets[ti].fbo);
      gl.viewport(0, 0, grid, grid);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    var shadow = makeTarget(4, 4, false);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    var read = 0;
    var vao = gl.createVertexArray();
    var disposed = false;
    var raf = 0;

    var reduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (window.matchMedia) {
      var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      if (mq.addEventListener) {
        mq.addEventListener("change", function (e) {
          reduced = e.matches;
          run();
        });
      }
    }

    var atlas = gl.createTexture();
    var atlasReady = false;
    var img = new Image();
    img.decoding = "async";
    img.onload = function () {
      if (disposed) return;
      gl.bindTexture(gl.TEXTURE_2D, atlas);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      atlasReady = true;
      if (!raf) paint();
    };
    img.onerror = function () {};
    img.src = ART;

    var cssW = 1;
    var cssH = 1;
    var layout = poolLayout(1, 1);

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      cssW = Math.max(canvas.clientWidth || window.innerWidth, 1);
      cssH = Math.max(canvas.clientHeight || window.innerHeight, 1);
      var w = Math.floor(cssW * dpr);
      var h = Math.floor(cssH * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      layout = poolLayout(cssW, cssH);
      var sw = Math.max(Math.round(cssW / 3), 4);
      var sh = Math.max(Math.round(cssH / 3), 4);
      if (shadow.w !== sw || shadow.h !== sh) {
        gl.deleteFramebuffer(shadow.fbo);
        gl.deleteTexture(shadow.tex);
        shadow = makeTarget(sw, sh, false);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      if (!raf) paint();
    }

    var dropData = new Float32Array(MAX_DROPS * 4);
    var foamData = new Float32Array(MAX_FOAM * 4);
    var drops = [];
    var foams = [];

    function drop(x, y, strength, radius) {
      if (drops.length < MAX_DROPS) drops.push([x / cssW, 1 - y / cssH, strength, radius / cssH]);
    }
    function foam(x, y, amount, radius) {
      if (foams.length < MAX_FOAM) foams.push([x / cssW, 1 - y / cssH, amount, radius / cssH]);
    }

    var pointerX = 0;
    var pointerY = 0;
    var pointerSeen = false;
    var pointerDown = false;

    function onMove(e) {
      var r = canvas.getBoundingClientRect();
      var x = e.clientX - r.left;
      var y = e.clientY - r.top;
      if (pointerSeen && (pointerDown || e.pointerType === "mouse")) {
        var dist = Math.hypot((x - pointerX) / cssH, (y - pointerY) / cssH);
        drop(x, y, brushStrength(dist), 0.032 * cssH);
      }
      pointerX = x;
      pointerY = y;
      pointerSeen = true;
    }
    function onDown(e) {
      var r = canvas.getBoundingClientRect();
      var x = e.clientX - r.left;
      var y = e.clientY - r.top;
      pointerDown = true;
      drop(x, y, 0.22, 0.05 * cssH);
      pointerX = x;
      pointerY = y;
      pointerSeen = true;
    }
    function onUp() {
      pointerDown = false;
    }
    function onLeave() {
      pointerDown = false;
      pointerSeen = false;
    }

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
    document.addEventListener("mouseleave", onLeave);

    function onContextLost(e) {
      e.preventDefault();
      cancelAnimationFrame(raf);
      raf = 0;
    }
    var observer = null;
    function cleanup() {
      disposed = true;
      cancelAnimationFrame(raf);
      raf = 0;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.removeEventListener("mouseleave", onLeave);
      document.removeEventListener("visibilitychange", run);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      if (observer) observer.disconnect();
    }
    function onContextRestored() {
      cleanup();
      start();
    }

    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    var simT = 7.3;
    var poses = castPoses(simT, layout);
    var prevPh = -1;
    var nextRain = 0;
    var nextOtter = 0.4;
    var nextBear = 1.1;
    var nextFrog = 0.2;
    var prevFrogTau = -1;

    function stirCast(step) {
      var L = layout;
      var u = L.u;
      poses = castPoses(simT, L);
      var pg = null;
      var otter = null;
      var bear = null;
      var frog = null;
      for (var i = 0; i < poses.length; i++) {
        if (poses[i].id === "penguin") pg = poses[i];
        else if (poses[i].id === "otter") otter = poses[i];
        else if (poses[i].id === "bear") bear = poses[i];
        else if (poses[i].id === "frog") frog = poses[i];
      }

      if (pg && pg.hx !== undefined && pg.hy !== undefined) {
        var hx = pg.hx;
        var hy = pg.hy;
        var len = CAST.penguin.len * u;
        var kx = pg.x - hx * len * 0.55 + (Math.random() - 0.5) * len * 0.25;
        var ky = pg.y - hy * len * 0.55 + (Math.random() - 0.5) * len * 0.25;
        drop(kx, ky, 0.012 + 0.01 * Math.random(), len * 0.12);
        foam(kx, ky, 0.07, len * 0.16);
        drop(pg.x + hx * len * 0.42, pg.y + hy * len * 0.42, 0.006, len * 0.14);
        foam(pg.x - hx * len * 0.1, pg.y - hy * len * 0.1, 0.02, len * 0.32);
        var ph = (simT * CAST.penguin.strokeHz) % 0.5;
        if (prevPh >= 0 && ph < prevPh) {
          var left = Math.floor(simT * CAST.penguin.strokeHz * 2) % 2 === 0;
          var side = left ? -1 : 1;
          var px = -hy;
          var py = hx;
          var sx = pg.x + px * side * len * 0.36 + hx * len * 0.55;
          var sy = pg.y + py * side * len * 0.36 + hy * len * 0.55;
          drop(sx, sy, 0.07, len * 0.13);
          foam(sx, sy, 0.55, len * 0.17);
        }
        prevPh = ph;
      }

      if (otter) {
        nextOtter -= step;
        if (nextOtter <= 0) {
          nextOtter = 1.5 + Math.random() * 0.6;
          var Ro = CAST.otter.r * u * 0.95;
          for (var oi = 0; oi < 3; oi++) {
            var oa = Math.random() * TAU;
            drop(otter.x + Math.cos(oa) * Ro, otter.y + Math.sin(oa) * Ro, 0.012, Ro * 0.22);
          }
        }
      }

      if (bear) {
        nextBear -= step;
        if (nextBear <= 0) {
          nextBear = 2.2 + Math.random();
          var Rb = CAST.bear.r * u * 0.85;
          var ba = bear.rot + Math.PI / 2;
          drop(bear.x + Math.cos(ba) * Rb, bear.y + Math.sin(ba) * Rb, 0.012, Rb * 0.2);
        }
      }

      if (frog) {
        var tau = simT % FROG_PERIOD;
        var Rf = CAST.frog.r * u;
        if (prevFrogTau >= 0) {
          if (prevFrogTau < 4.45 && tau >= 4.45) {
            drop(frog.x, frog.y, -0.05, Rf * 0.7);
            foam(frog.x, frog.y, 0.3, Rf * 0.7);
          }
          if (prevFrogTau < 7.0 && tau >= 7.0) {
            drop(frog.x, frog.y, 0.09, Rf * 0.75);
            foam(frog.x, frog.y, 0.75, Rf * 0.9);
          }
        }
        prevFrogTau = tau;
        if (frog.sub === 0) {
          nextFrog -= step;
          if (nextFrog <= 0) {
            nextFrog = 0.7;
            drop(frog.x, frog.y, 0.008, Rf * 0.5);
          }
        }
      }

      nextRain -= step;
      if (nextRain <= 0) {
        nextRain = 0.35 + Math.random() * 0.5;
        drop(L.fx + Math.random() * L.fw, L.fy + Math.random() * L.fh, 0.02 + Math.random() * 0.015, 0.012 * cssH);
      }
    }

    function stepOnce(step, withCast) {
      if (withCast && atlasReady) stirCast(step);
      simT += step;
      var n = Math.min(drops.length, MAX_DROPS);
      for (var i = 0; i < n; i++) dropData.set(drops[i], i * 4);
      var m = Math.min(foams.length, MAX_FOAM);
      for (var j = 0; j < m; j++) foamData.set(foams[j], j * 4);
      drops = [];
      foams = [];
      var src = targets[read];
      var dst = targets[read ^ 1];
      gl.useProgram(stepProgram);
      gl.bindVertexArray(vao);
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
      gl.viewport(0, 0, grid, grid);
      gl.disable(gl.BLEND);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, src.tex);
      gl.uniform1i(stepU.uState, 0);
      gl.uniform2f(stepU.uTexel, 1 / grid, 1 / grid);
      gl.uniform1f(stepU.uAspect, cssW / cssH);
      gl.uniform1i(stepU.uDropCount, n);
      gl.uniform4fv(stepU.uDrops, dropData);
      gl.uniform1i(stepU.uFoamCount, m);
      gl.uniform4fv(stepU.uFoam, foamData);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      read ^= 1;
    }

    function drawCast(shadowPass) {
      var list = partsFor(poses, layout.u);
      gl.useProgram(spriteProgram);
      gl.bindVertexArray(vao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, targets[read].tex);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, atlas);
      gl.uniform1i(spriteU.uState, 0);
      gl.uniform1i(spriteU.uAtlas, 1);
      gl.uniform2f(spriteU.uTexel, 1 / grid, 1 / grid);
      gl.uniform2f(spriteU.uPx, cssW, cssH);
      gl.uniform1f(spriteU.uShadowPass, shadowPass ? 1 : 0);
      for (var i = 0; i < list.length; i++) {
        var pose = list[i].pose;
        var part = list[i].part;
        var r = PIECE[part.piece];
        gl.uniform4f(spriteU.uChar, pose.x, pose.y, pose.rot, pose.s);
        gl.uniform4f(spriteU.uLocal, part.off[0], part.off[1], part.rot, part.rock);
        gl.uniform2f(spriteU.uSize, part.w, part.h);
        gl.uniform2f(spriteU.uPivot, part.pivot[0], part.pivot[1]);
        gl.uniform4f(spriteU.uRect, r[0] / ATLAS.w, r[1] / ATLAS.h, (r[0] + r[2]) / ATLAS.w, (r[1] + r[3]) / ATLAS.h);
        gl.uniform1f(spriteU.uSub, Math.max(part.sub, pose.sub));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }

    function paint() {
      var L = layout;
      var unit = Math.min(cssW, cssH);
      poses = castPoses(simT, L);
      var showCast = atlasReady;
      if (showCast) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.fbo);
        gl.viewport(0, 0, shadow.w, shadow.h);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND);
        gl.blendEquation(gl.MAX);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.useProgram(spriteProgram);
        gl.uniform2f(spriteU.uCanvas, shadow.w, shadow.h);
        drawCast(true);
        gl.blendEquation(gl.FUNC_ADD);
        gl.disable(gl.BLEND);
      }

      gl.useProgram(drawProgram);
      gl.bindVertexArray(vao);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, targets[read].tex);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, shadow.tex);
      gl.uniform1i(drawU.uState, 0);
      gl.uniform1i(drawU.uShadow, 2);
      gl.uniform2f(drawU.uTexel, 1 / grid, 1 / grid);
      gl.uniform2f(drawU.uPx, cssW, cssH);
      gl.uniform2f(drawU.uResolution, canvas.width, canvas.height);
      gl.uniform1f(drawU.uTime, simT);
      gl.uniform1f(drawU.uInset, L.inset);
      gl.uniform1f(drawU.uTile, Math.max(unit / 15, 14));
      gl.uniform2f(drawU.uShadowOff, unit * 0.045, unit * 0.06);
      gl.uniform1f(drawU.uHasShadow, showCast ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (showCast) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(spriteProgram);
        gl.uniform2f(spriteU.uCanvas, canvas.width, canvas.height);
        drawCast(false);
        gl.disable(gl.BLEND);
      }
    }

    var last = performance.now();
    var accumulated = 0;
    var STEP = 1 / 60;

    function frame(now) {
      raf = 0;
      var dt = (now - last) / 1000;
      if (dt > 0.25) dt = 0.25;
      last = now;
      accumulated += dt;
      var taken = 0;
      while (accumulated >= STEP && taken < 4) {
        stepOnce(STEP, true);
        accumulated -= STEP;
        taken++;
      }
      if (taken === 0 && accumulated > 0) {
        stepOnce(STEP, true);
        accumulated = 0;
      }
      paint();
      raf = requestAnimationFrame(frame);
    }

    function run() {
      var want = !reduced && !document.hidden && !disposed;
      if (want && !raf) {
        last = performance.now();
        accumulated = 0;
        raf = requestAnimationFrame(frame);
      } else if (!want && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }

    document.addEventListener("visibilitychange", run);
    window.addEventListener("resize", resize);
    if (window.ResizeObserver) {
      observer = new ResizeObserver(resize);
      observer.observe(canvas);
    }

    resize();
    for (var i = 0; i < 6; i++) {
      drop(
        cssW * (0.15 + 0.7 * Math.random()),
        cssH * (0.15 + 0.7 * Math.random()),
        0.04 + 0.04 * Math.random(),
        cssH * 0.03
      );
      if (i % 3 === 2) stepOnce(STEP, false);
    }
    for (var j = 0; j < 150; j++) stepOnce(STEP, !reduced);
    paint();
    run();
  }

  start();
})();
