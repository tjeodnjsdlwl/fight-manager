/* 뼈와 근육 다시 보기: 명장면에서 다친 자리로 다가가 살 속의 뼈, 인대, 근육을 비춘다.
   게임의 관절 자리에 맞춰 그리므로 자세가 어떻든 따라간다. XRAY 의 부위별 함수만 바꾸면 다른 그림으로 갈아 끼울 수 있다 */
const BONE_T = 2.8, BONE_HIT = .75;
/* 부위마다 다가갈 자리와 배율 */
const legOf = (J, s, side) => side === leadOf({ f: s }) ? "l" : "r";
const BONE_AT = { "정강이": (J, k) => [V.lerp(J[k + "k"], J[k + "f"], .5), 3], "종아리": (J, k) => [V.lerp(J[k + "k"], J[k + "f"], .45), 3], "무릎": (J, k) => [J[k + "k"], 3.7], "손": (J, k) => [V.lerp(J[k + "e"], J[k + "h"], .95), 5], "팔꿈치": (J, k) => [J[k + "e"], 3.9], "갈비": J => [V.lerp(J.pel, J.che, .8), 3.1] };
const boneEase = t => { const a = clamp(t / .5, 0, 1), b = clamp((BONE_T - t) / .4, 0, 1); return ease(a) * ease(b); };

/* ── 그리는 도구 ── */
/* 두 점 사이의 좌표: 길이 쪽 t(0~1), 앞쪽으로 d(m) */
const limbAt = (P, S, A, B, fr) => { const a = P(A), b = P(B), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; let n = [-u[1], u[0]]; const f0 = P([0, 0, 0]), f1 = P(fr); if (n[0] * (f1[0] - f0[0]) + n[1] * (f1[1] - f0[1]) < 0) n = [-n[0], -n[1]]; const q = (t, d) => [a[0] + (b[0] - a[0]) * t + n[0] * d * S, a[1] + (b[1] - a[1]) * t + n[1] * d * S]; q.L = L; q.u = u; q.n = n; return q; };
/* 점들을 지나는 매끈한 닫힌 선 */
function smooth(c, p, shut = true) { const n = p.length, g = i => shut ? p[(i + n) % n] : p[clamp(i, 0, n - 1)]; c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (let i = 0; i < (shut ? n : n - 1); i++) { const a = g(i - 1), b = g(i), d = g(i + 1), e = g(i + 2); c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]); } if (shut) c.closePath(); }
/* 뼈 하나. R = [[t, 앞 폭, 뒤 폭]…]. 가장자리는 밝고 속은 비어 보인다 */
const shape = (q, R, off = 0) => [...R.map(r => q(r[0], off + r[1])), ...R.slice().reverse().map(r => q(r[0], off - r[2]))];
function boneFill(c, S, a = 1) { c.fillStyle = `rgba(196,220,246,${.62 * a})`; c.fill(); c.save(); c.clip(); c.lineJoin = "round"; c.strokeStyle = `rgba(236,246,255,${.5 * a})`; c.lineWidth = S * .017; c.stroke(); c.restore(); c.strokeStyle = `rgba(250,253,255,${.95 * a})`; c.lineWidth = Math.max(1, S * .0032); c.stroke(); }
const bone = (c, S, q, R, off, a) => { smooth(c, shape(q, R, off)); boneFill(c, S, a); };
/* 금 간 자리의 지그재그. 끊어지면 양쪽을 어긋나게 다시 그린다 */
const ZIG = [-.9, .55, -.35, .8, -.6, .3, -.75, .5];
const zigPts = (q, t, w1, w2, off, k = 1) => ZIG.map((z, i) => q(t + z * .022, off + w1 - (w1 + w2) * i / (ZIG.length - 1) * k));
function broken(c, S, q, R, off, t, k, ang) {
  const w = .06, Z = zigPts(q, t, w, w, off).map((p, i) => i % 2 ? [p[0] + q.u[0] * S * .004, p[1] + q.u[1] * S * .004] : p), side = (lo, f) => { c.save(); if (f) f(); c.beginPath(); Z.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); const e = lo ? -1.2 : 2.2; c.lineTo(...q(e, off - .3)); c.lineTo(...q(e, off + .3)); c.closePath(); c.clip(); bone(c, S, q, R, off); c.restore(); };
  side(1); const m = q(t, off); side(0, () => { c.translate(m[0], m[1]); c.rotate(ang * k); c.translate(-m[0] - q.n[0] * S * .014 * k, -m[1] - q.n[1] * S * .014 * k); });
}
function crackLine(c, S, q, t, off, w, k) {
  const Z = zigPts(q, t, w, w, off, .82 * k); c.lineJoin = "round"; for (const [col, l] of [["rgba(255,60,50,.55)", .014], ["#1a0508", .0065]]) { c.strokeStyle = col; c.lineWidth = S * l; c.beginPath(); Z.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke(); }
  if (k > .6) { c.lineWidth = S * .0035; c.strokeStyle = "#1a0508"; c.beginPath(); const a = Z[2], b = Z[4]; c.moveTo(...a); c.lineTo(...q(t + .06, off + w * .3)); c.moveTo(...b); c.lineTo(...q(t - .05, off - w * .1)); c.stroke(); }
}
/* 아픈 자리의 붉은 빛 */
function sore(c, p, r, k) { const g = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); g.addColorStop(0, `rgba(255,48,40,${.62 * k})`); g.addColorStop(.45, `rgba(255,48,40,${.24 * k})`); g.addColorStop(1, "rgba(255,48,40,0)"); c.save(); c.globalCompositeOperation = "lighter"; c.fillStyle = g; c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fill(); c.restore(); }
/* 살: 푸르게 비치는 겉모습 */
function flesh(c, P, segs, S, k) { const pr = segs.map(s => [P(s[0], s[1]), P(s[2], s[3])]); c.save(); c.beginPath(); pr.forEach(s => hull(c, s[0], s[1])); c.lineJoin = "round"; c.strokeStyle = `rgba(120,190,255,${.75 * k})`; c.lineWidth = S * .012; c.stroke(); c.fillStyle = `rgba(24,52,92,${.96 * k})`; c.fill("nonzero"); for (const [m, a] of [[.82, .16], [.6, .2]]) { c.beginPath(); pr.forEach(s => hull(c, [s[0][0], s[0][1], s[0][2] * m], [s[1][0], s[1][1], s[1][2] * m])); c.fillStyle = `rgba(6,18,40,${a * k * 1.6})`; c.fill("nonzero"); } c.restore(); }
/* 근육 한 덩이. 결이 보이고, 찢어지면 가운데가 벌어진다 */
function belly(c, S, q, t0, t1, off, w, tear, k) {
  const N = 9, line = (z, gap) => { const p = []; for (let i = 0; i <= 14; i++) { const t = i / 14, h = Math.sin(Math.PI * Math.pow(t, .8)) ** .8; p.push(q(t0 + (t1 - t0) * t, off + z * w * h)); } return p; };
  smooth(c, [...line(1), ...line(-1).reverse()]); const a = q(0, off + w), b = q(0, off - w), g = c.createLinearGradient(a[0], a[1], b[0], b[1]); g.addColorStop(0, "#c8323a"); g.addColorStop(.5, "#a01f2b"); g.addColorStop(1, "#6d121d"); c.fillStyle = g; c.fill(); c.strokeStyle = "#4a0a12"; c.lineWidth = S * .004; c.stroke();
  for (let i = 1; i < N; i++) { c.strokeStyle = i % 2 ? "rgba(255,150,140,.5)" : "rgba(70,6,14,.5)"; c.lineWidth = S * .0032; smooth(c, line(1 - 2 * i / N), false); c.stroke(); }
  if (tear && k > 0) { const tm = t0 + (t1 - t0) * .42, G = .055 * k, L = [], U = []; for (let i = 0; i <= 8; i++) { const z = 1.1 - i / 8 * 1.75, e = i % 2 ? .35 : 1; L.push(q(tm - G * e, off + z * w)); U.push(q(tm + G * (1.35 - e), off + z * w)); } c.fillStyle = "#1c0307"; c.beginPath(); [...L, ...U.reverse()].forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.fill(); c.strokeStyle = "#ff8d80"; c.lineWidth = S * .004; c.lineJoin = "round"; c.stroke(); }
}
/* 인대: 희고 질긴 띠. 끊어지면 두 끝이 말려 올라간다 */
function band(c, S, a, b, w, cut, k) {
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = [b[0] - a[0], b[1] - a[1]], n = [-d[1], d[0]], draw = (p, e) => { for (const [col, l] of [["#7a2a22", 1.35], ["#f0c9a8", 1], ["#fff1df", .35]]) { c.strokeStyle = col; c.lineWidth = w * S * l; c.lineCap = "round"; c.beginPath(); c.moveTo(...p); c.quadraticCurveTo(...e); c.stroke(); } };
  if (!cut || k <= 0) return draw(a, [m[0], m[1], b[0], b[1]]); const g = .2 * k; for (const [p, s] of [[a, 1], [b, -1]]) { const e = [m[0] - d[0] * g * s + n[0] * .16 * k * s, m[1] - d[1] * g * s + n[1] * .16 * k * s]; draw(p, [m[0] - d[0] * g * 1.2 * s, m[1] - d[1] * g * 1.2 * s, ...e]); c.strokeStyle = "#ff6a5c"; c.lineWidth = S * .003; for (const r of [-.05, 0, .06]) { c.beginPath(); c.moveTo(...e); c.lineTo(e[0] + d[0] * (.09 * s + r * .3), e[1] + d[1] * (.09 * s + r * .3) + r * S * .12); c.stroke(); } }
}

/* ── 뼈 모양: [길이 쪽 자리, 앞 폭 m, 뒤 폭 m] ── */
const TIBIA = [[-.015, .02, .026], [.03, .034, .036], [.09, .03, .028], [.2, .018, .014], [.4, .0135, .0125], [.65, .012, .0115], [.84, .0135, .013], [.93, .02, .02], [.985, .021, .019], [1.005, .012, .01]],
  FIBULA = [[.05, .009, .009], [.09, .0115, .0115], [.16, .006, .006], [.5, .0052, .0052], [.85, .006, .006], [.95, .0105, .0105], [1.03, .008, .009]],
  FEMUR = [[0, .017, .017], [.4, .0155, .0155], [.7, .017, .017], [.86, .025, .028], [.95, .035, .039], [.99, .03, .037], [1.01, .016, .024]],
  HUMER = [[0, .013, .013], [.5, .0115, .0115], [.8, .014, .014], [.92, .025, .024], [.985, .026, .026], [1.01, .014, .015]],
  ULNA = [[-.06, .008, .01], [-.02, .014, .015], [.05, .013, .014], [.18, .0085, .0085], [.6, .0065, .0065], [.93, .0068, .0068], [.99, .007, .007]],
  RADIUS = [[.03, .009, .009], [.07, .0105, .0105], [.13, .007, .007], [.5, .0075, .0075], [.85, .011, .011], [.96, .0165, .0155], [1, .014, .013]];
function legBones(c, P, S, J, k, a, o = {}) {
  const fr = J.n, th = limbAt(P, S, J[k + "hip"], J[k + "k"], fr), sh = limbAt(P, S, J[k + "k"], J[k + "f"], fr), ft = limbAt(P, S, J[k + "f"], J[k + "t"], [0, 1, 0]);
  /* 발: 뒤꿈치, 목말, 발등 다섯, 발가락 */ for (let i = 0; i < 3; i++) bone(c, S, ft, [[.28, .008, .007], [.36, .0065, .006], [.72, .005, .005], [.8, .008, .007]], .014 - i * .013, a * .9); for (let i = 0; i < 3; i++) bone(c, S, ft, [[.84, .006, .006], [.92, .0045, .0045], [1.04, .006, .005]], .008 - i * .009, a * .85); bone(c, S, ft, [[-.42, .012, .018], [-.3, .02, .022], [-.05, .018, .014], [.1, .014, .012]], -.014, a); bone(c, S, ft, [[-.1, .014, .012], [.05, .02, .012], [.24, .014, .012], [.29, .008, .01]], .012, a);
  bone(c, S, sh, FIBULA, -.026, a * .85); bone(c, S, th, FEMUR, 0, a); if (!o.noTib) bone(c, S, sh, TIBIA, .004, a); const pt = J[k + "k"], m = limbAt(P, S, V.lerp(J[k + "hip"], pt, .93), V.lerp(pt, J[k + "f"], .05), fr); bone(c, S, m, [[.05, .006, .004], [.35, .013, .008], [.7, .012, .008], [1, .004, .004]], .047, a); return { th, sh, ft };
}
const legFlesh = (c, P, S, J, k, z) => { const g = J.Q.g, cf = V.lerp(J[k + "k"], J[k + "f"], .32); flesh(c, P, [[J[k + "hip"], .1 * g, J[k + "k"], .062 * g], [J[k + "k"], .06 * g, cf, .066 * g], [cf, .066 * g, J[k + "f"], .036], [J[k + "f"], .043, J[k + "t"], .03]], S, z); };
const armFlesh = (c, P, S, J, k, z) => { const g = J.Q.g, up = V.lerp(J[k + "s"], J[k + "e"], .42), fa = V.lerp(J[k + "e"], J[k + "h"], .3), fist = V.add(J[k + "h"], V.nor(V.sub(J[k + "h"], J[k + "e"])), .045); flesh(c, P, [[J[k + "s"], .08 * g, up, .064 * g], [up, .064 * g, J[k + "e"], .047 * g], [J[k + "e"], .048 * g, fa, .053 * g], [fa, .053 * g, J[k + "h"], .034], [J[k + "h"], .046, fist, .062]], S, z); };

/* 부위별 그림. z = 비치는 정도, h = 부러진 정도 0~1, g = 심한 정도. 아픈 자리를 돌려준다 */
const XRAY = {
  "정강이"(c, P, S, J, k, z, h, g) { legFlesh(c, P, S, J, k, z); const bad = h > 0, { sh } = legBones(c, P, S, J, k, z, { noTib: bad && g > 1 }); if (bad && g > 1) broken(c, S, sh, TIBIA, .004, .56, h, .42); else if (bad) crackLine(c, S, sh, .54, .004, .013, h); return sh(.55, .004); },
  "종아리"(c, P, S, J, k, z, h) { legFlesh(c, P, S, J, k, z); const { sh } = legBones(c, P, S, J, k, z * .62); c.save(); c.globalAlpha *= z; band(c, S, sh(.6, -.034), sh(1.02, -.03), .013); belly(c, S, sh, .22, .78, -.024, .02); belly(c, S, sh, .02, .62, -.034, .027, 1, h); c.restore(); return sh(.28, -.036); },
  "무릎"(c, P, S, J, k, z, h, g) { legFlesh(c, P, S, J, k, z); const { th, sh } = legBones(c, P, S, J, k, z * .9); c.save(); c.globalAlpha *= z; band(c, S, th(.9, .05), sh(.12, .034), .008); band(c, S, th(.94, -.03), sh(.09, .02), .011, g > 1, h); band(c, S, th(.94, .02), sh(.08, -.022), .009); if (g < 2) { const a = sh(.012, .03), b = sh(.012, -.032); band(c, S, a, b, .009, 1, h); } c.restore(); return sh(.01, 0); },
  "팔꿈치"(c, P, S, J, k, z, h, g) { armFlesh(c, P, S, J, k, z); const fr = J.n, up = limbAt(P, S, J[k + "s"], J[k + "e"], fr), lo = limbAt(P, S, J[k + "e"], J[k + "h"], fr); c.save(); if (g > 1 && h > 0) { const m = P(J[k + "e"]); c.translate(m[0] + lo.n[0] * S * .022 * h, m[1] + lo.n[1] * S * .022 * h); c.rotate(.14 * h); c.translate(-m[0], -m[1]); } bone(c, S, lo, RADIUS, .012, z); bone(c, S, lo, ULNA, -.012, z); c.restore(); bone(c, S, up, HUMER, 0, z); c.save(); c.globalAlpha *= z; band(c, S, up(.93, .026), lo(.09, .02), .01, 1, h); band(c, S, up(.93, -.026), lo(.08, -.02), .009, g > 1, h); c.restore(); return lo(.01, .01); },
  "손"(c, P, S, J, k, z, h, g) {
    armFlesh(c, P, S, J, k, z); const lo = limbAt(P, S, J[k + "e"], J[k + "h"], [0, 1, 0]), f = V.nor(V.sub(J[k + "h"], J[k + "e"])), ha = limbAt(P, S, J[k + "h"], V.add(J[k + "h"], f, .1), [0, 1, 0]);
    if (g > 1 && h > 0) { broken(c, S, lo, RADIUS, .012, .9, h, .3); } else bone(c, S, lo, RADIUS, .012, z); bone(c, S, lo, ULNA, -.013, z);
    /* 손목뼈 여덟, 손등뼈, 접은 손가락 */ [[-.02, .016], [-.03, .004], [-.02, -.009], [-.01, -.021], [.12, .02], [.11, .007], [.12, -.006], [.1, -.018]].forEach(([t, d], i) => bone(c, S, ha, [[t - .055, .004, .004], [t, .0072, .0072], [t + .055, .004, .004]], d, z)); const M = [[.19, .0055, .0055], [.26, .0042, .0042], [.55, .0036, .0036], [.7, .0052, .0052], [.76, .004, .004]];
    [.026, .0115, -.003, -.017].forEach((d, i) => { if (i === 0 && g < 2 && h > 0) broken(c, S, ha, M, d, .5, h, -.42); else bone(c, S, ha, M, d, z); bone(c, S, ha, [[.79, .0055, .0055], [.87, .0042, .0042], [1.02, .0055, .0055], [1.06, .004, .004]], d * 1.02, z); bone(c, S, ha, [[.72, .0035, .0035], [.8, .005, .005], [.96, .005, .005], [1.01, .0035, .0035]], d * 1.02 - .004, z * .55); });
    bone(c, S, ha, [[.12, .005, .005], [.3, .004, .004], [.52, .0055, .0055], [.72, .004, .004]], -.033, z); return g > 1 ? lo(.9, .012) : ha(.5, .026);
  },
  "갈비"(c, P, S, J, k, z, h) {
    const g = J.Q.g, rb = J.Q.rib, n = J.n, u = J.u, s = J.s, O = (a, b, d) => V.add(V.add(V.add(J.che, u, b), n, a), s, d), wa = V.add(J.pel, u, .17), ch = V.add(J.che, u, -.1); flesh(c, P, [[J.ls, .07, J.rs, .07], [ch, .145 * rb, wa, .112 * (g + rb) / 2], [J.ls, .07, wa, .1], [J.rs, .07, wa, .1], [J.pel, .118, wa, .108]], S, z);
    /* 등뼈 */ for (let i = 0; i < 13; i++) { const a = P(O(-.094 + Math.sin(i / 12 * 3) * .012, .09 - i * .031, 0)); c.fillStyle = `rgba(205,226,248,${.6 * z})`; c.strokeStyle = `rgba(245,251,255,${.9 * z})`; c.lineWidth = S * .003; c.beginPath(); c.ellipse(a[0], a[1], S * .015, S * .0115, Math.atan2(u[0], u[1]), 0, 7); c.fill(); c.stroke(); }
    /* 갈비뼈: 등에서 앞으로 돌아 나오는 고리. 먼 쪽부터 */ const sd = s[2] > 0 ? 1 : -1; let hot = null; const rib = (i, w, part) => { const y = .075 - i * .034, r = [.1, .124, .14, .148, .15, .146, .136, .12][i] * rb, e = i < 6 ? 2.75 : 2.35 - (i - 6) * .25, p = []; for (let j = 0; j <= 16; j++) { const q = e * j / 16; p.push(P(O(-Math.cos(q) * r * .74 - .002, y - Math.sin(q * .55) * .055 + (q > 2.2 ? (q - 2.2) * .03 : 0), Math.sin(q) * r * w))); } const run = (pp, al) => { for (const [col, l] of [[`rgba(20,42,74,${.8 * al})`, .017], [`rgba(214,232,252,${.85 * al})`, .0115], [`rgba(252,254,255,${.55 * al})`, .004]]) { c.strokeStyle = col; c.lineWidth = S * l; c.lineCap = "round"; smooth(c, pp, false); c.stroke(); } };
      if (part && h > 0) { const m = 9, off = q => [q[0] + S * .012 * h * (w * sd > 0 ? 1 : -1), q[1] + S * .019 * h]; run(p.slice(0, m), z); run(p.slice(m - 1).map(off), z); hot = p[m]; } else { run(p, z * (w === sd ? 1 : .5)); if (part) hot = p[9]; } };
    for (let i = 7; i >= 0; i--) rib(i, -sd); const a = P(O(.088, .05, 0)), b = P(O(.106, -.1, 0)); c.strokeStyle = `rgba(214,232,252,${.8 * z})`; c.lineWidth = S * .022; c.lineCap = "round"; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); for (let i = 7; i >= 0; i--) rib(i, sd, i === 5); return hot;
  }
};

/* ── 실제 사람 뼈 자료로 그리기. 용량이 커서 부상 장면을 처음 열 때만 받고, 못 받으면 위 그림을 그대로 쓴다 ── */
let anatOk = false, anatWait = null;
const anatLoad = () => anatWait ||= (async () => { try { await figLoad(); if (typeof ANATBONE === "undefined") await addJs("anatb.js"); await ANATBONE.ready; anatOk = true; } catch (e) { anatWait = null; } })();
let anatC = null, anatD = null;
const anatCv = (o, W, H) => { o = o || document.createElement("canvas"); if (o.width !== W || o.height !== H) { o.width = W; o.height = H; } const x = o.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, W, H); return o; };
/* a 를 가운데로 p 를 화면 위에서 r 만큼 돌린 자리 */
const turnZ = (p, a, r) => { const x = p[0] - a[0], y = p[1] - a[1]; return [a[0] + x * Math.cos(r) - y * Math.sin(r), a[1] + x * Math.sin(r) + y * Math.cos(r), p[2]]; };
/* 실제 뼈 위에 긋는 금 · 끊어진 힘줄 · 찢어진 물렁뼈 */
function anatCrack(c, S, q, t, off, w, k) {
  const n = 7, L = V.len([...V.sub([...q(1, 0), 0], [...q(0, 0), 0])]) || 1, st = S / L, Z = [0, .0035, -.004, .003, -.0025, .0045, -.001].slice(0, Math.max(2, Math.round(n * k))).map((z, i) => q(t + (z + (i / (n - 1) - .5) * .012) * st, off + w - 2 * w * i / (n - 1)));
  const run = (P, col, l) => { c.strokeStyle = col; c.lineWidth = S * l; c.beginPath(); P.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke(); }; c.save(); c.lineJoin = "miter"; c.lineCap = "round"; run(Z, "rgba(255,52,40,.8)", .0085); run(Z, "#22070a", .0036);
  if (k > .6) for (const [i, a, b] of [[2, .02, .3], [4, -.018, -.2]]) { const P = [Z[i], q(t + a * st, off + w * b), q(t + a * 1.9 * st, off + w * (b + .25))]; run(P, "rgba(255,52,40,.7)", .006); run(P, "#22070a", .0024); } c.restore();
}
function anatCord(c, S, a, b, w, bow, k) {
  const d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...d) || 1, n = [-d[1] / L, d[0] / L], at = (t, o) => [a[0] + d[0] * t + n[0] * S * (o + bow * Math.sin(Math.PI * t)), a[1] + d[1] * t + n[1] * S * (o + bow * Math.sin(Math.PI * t))], gap = .17 * k;
  c.save(); c.lineCap = "round"; c.lineJoin = "round"; for (const s of k > 0 ? [0, 1] : [0]) { const e = k > 0 ? .5 - gap : 1, T = t => s ? 1 - t : t, up = [], dn = []; for (let i = 0; i <= 8; i++) { const t = e * i / 8, h = w * (1 + (i === 8 && k > 0 ? .35 : 0)); up.push(at(T(t), h)); dn.push(at(T(t), -h)); } const fray = k > 0 ? [.8, .35, -.05, -.45, -.85].map((o, i) => at(T(e + (i % 2 ? -.05 : .09) * k), o * w * 1.5)) : [];
    c.beginPath(); [...up, ...fray, ...dn.reverse()].forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.fillStyle = "#e9b9a6"; c.fill(); c.strokeStyle = "#6d211d"; c.lineWidth = Math.max(1, S * .0022); c.stroke(); c.strokeStyle = "rgba(176,62,52,.75)"; c.lineWidth = Math.max(.8, S * .0013); for (const o of [-.45, 0, .45]) { c.beginPath(); for (let i = 0; i <= 8; i++) { const p = at(T(e * i / 8), o * w); i ? c.lineTo(...p) : c.moveTo(...p); } c.stroke(); } }
  c.restore();
}
function anatDisc(c, S, q, k) {
  const P = [q(-.012, .034), q(-.004, .018), q(-.002, 0), q(-.004, -.018), q(-.012, -.032), q(.018, -.034), q(.012, -.014), q(.011, .012), q(.018, .036)]; c.save(); smooth(c, P); c.fillStyle = "#a9c9dc"; c.fill(); c.strokeStyle = "#27414f"; c.lineWidth = Math.max(1, S * .0024); c.stroke();
  if (k > 0) { const L = [q(-.012, .008), q(.002, .003), q(.006, .009), q(.02, .002)].slice(0, 1 + Math.ceil(3 * k)); for (const [col, l] of [["#ff3a2c", .009], ["#22070a", .0045]]) { c.strokeStyle = col; c.lineWidth = S * l; c.lineCap = "round"; c.beginPath(); L.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke(); } } c.restore();
}
function anatDraw(c, W, H, F, fx, x, h) {
  const J = F[x.v], S = fx.S, P = anatPose(J), k = x.k ? anatSide(J, x.k) : "", f0 = BONE_AT[x.part](J, x.k)[0], [zx, zy] = figZ(), sx = W / 2 + (f0[0] - fx.cam + f0[2] * zx) * S, sy = fx.gy - (f0[1] - .02) * S + f0[2] * zy * S, L0 = fx.look[x.v], g = x.g, arm = x.part === "손" || x.part === "팔꿈치", look = figLook(L0); let z0 = f0[2]; look.wd = []; look.mo = J.Q.mo;
  /* 옛 그림은 깊이를 옆으로 조금 밀어 그리므로 그때는 몸도 그만큼 돌린다. 카메라 쪽으로 뻗어 짧아 보이는 팔다리는 알아볼 만큼만 더 돌린다 */
  const r0 = zx * .97; let r = x.part === "팔꿈치" ? 0 : r0; /* 무릎이 반대쪽 무릎과 겹치면 안 겹치는 각도로 */ if (x.part === "무릎") { const o = V.sub(P[(k === "l" ? "r" : "l") + "Kn"], P[k + "Kn"]), gap = a => Math.hypot(o[0] * Math.cos(a) + o[2] * Math.sin(a), o[1]); r = [r0, .29, 0, .6, -.3].find(a => gap(a) > .13) ?? r0; }
  if (k && x.part !== "무릎" && x.part !== "팔꿈치") { const [a, b, full] = arm ? ["El", "Wr", .255] : ["Kn", "An", .42], d = V.sub(P[k + b], P[k + a]), h0 = Math.hypot(d[0], d[2]) || 1e-6, now = Math.atan2(d[2], d[0]) - r, need = Math.sqrt(Math.max(0, (.72 * full) ** 2 - d[1] * d[1])); if (Math.abs(Math.cos(now)) * h0 < need) { const lim = Math.acos(clamp(need / h0, 0, 1)), c0 = Math.cos(now) < 0 ? Math.PI : 0, dv = Math.atan2(Math.sin(now - c0), Math.cos(now - c0)); r += clamp(dv - Math.sign(dv) * lim, -.9, .9); } }
  const co = Math.cos(r), si = Math.sin(r), rot = (p, o) => [o[0] + (p[0] - o[0]) * co + (p[2] - o[2]) * si, p[1], o[2] - (p[0] - o[0]) * si + (p[2] - o[2]) * co], fr = rot(J.n, [0, 0, 0]), side = rot(J.s, [0, 0, 0]); for (const n in P) P[n] = rot(P[n], n === "face" ? [0, 0, 0] : f0);
  /* 머리에 가린 팔은 앞으로 조금 당긴다 */
  if (arm) { const e = k + "El", w = k + "Wr", dz = clamp(P.hed[2] + .17 - Math.min(P[e][2], P[w][2]), 0, .26); for (const [n, m] of [["Sh", .5], ["El", 1], ["Wr", 1], ["Hd", 1]]) P[k + n] = V.add(P[k + n], [0, 0, 1], dz * m); z0 += dz; }
  /* 어긋나는 관절: 손목 골절은 손이, 팔꿈치 탈구는 아래팔이 꺾인다 */
  const E = P[k + "El"], R = P[k + "Wr"]; if (arm && g > 1 && h > 0) { const dn = E[0] < R[0] ? 1 : -1; if (x.part === "손") P[k + "Hd"] = turnZ(P[k + "Hd"], R, .75 * dn * h); else for (const n of ["Wr", "Hd"]) P[k + n] = turnZ(P[k + n], E, .3 * dn * h); }
  const pj = p => [sx + (p[0] - f0[0]) * S, sy - (p[1] - f0[1]) * S + (p[2] - z0) * .1 * S], Q = (p, r = 0) => { const a = pj(p); return [a[0], a[1], r * S]; }, on = (a, b) => limbAt(Q, S, P[k + a], P[k + b], fr), D = q => ANATBONE.draw(q, [{ P, look }], { S, pj });
  if (x.part === "정강이") {
    const q = on("Kn", "An"), t = .54, off = .004, m = q(t, off); if (g < 2 || !h) { D(c); if (h) anatCrack(c, S, q, t, off, .0165, h); return m; }
    /* 부러짐: 금 아래쪽을 떼어 꺾어서 다시 붙인다 */
    anatC = anatCv(anatC, W, H); anatD = anatCv(anatD, W, H); const a = anatC.getContext("2d"), b = anatD.getContext("2d"), cut = X => { X.beginPath(); zigPts(q, t, .1, .1, off).forEach((p, i) => i ? X.lineTo(...p) : X.moveTo(...p)); X.lineTo(...q(2.2, -.4)); X.lineTo(...q(2.2, .4)); X.closePath(); X.clip(); X.beginPath(); hull(X, Q(V.lerp(P[k + "Kn"], P[k + "An"], t), .085), Q(P[k + "An"], .085)); hull(X, Q(P[k + "An"], .085), Q(P[k + "To"], .1)); }; D(a);
    b.save(); cut(b); b.clip(); b.drawImage(anatC, 0, 0); b.restore(); a.save(); cut(a); a.globalCompositeOperation = "destination-out"; a.fill(); a.restore();
    c.drawImage(anatC, 0, 0); c.save(); c.translate(m[0], m[1]); c.rotate(.46 * h * (q.u[0] * q.n[1] - q.u[1] * q.n[0] > 0 ? -1 : 1)); c.translate(-m[0] - q.n[0] * S * .012 * h, -m[1] - q.n[1] * S * .012 * h); c.drawImage(anatD, 0, 0); c.restore(); return m;
  }
  D(c);
  if (x.part === "종아리") return pj(ANATBONE.calf.draw(c, P, look, { S, pj }, k, h));
  if (!h) return pj(f0);
  if (x.part === "손") { const q = g > 1 ? on("El", "Wr") : on("Wr", "Hd"); const t = g > 1 ? .9 : .5, o = g > 1 ? 0 : .012; anatCrack(c, S, q, t, o, g > 1 ? .022 : .012, h); return q(t, o); }
  if (x.part === "무릎") { const th = on("Hp", "Kn"), sh = on("Kn", "An"); if (g > 1) { anatCord(c, S, th(.945, -.016), sh(.075, .018), .0062, .004, h); return sh(.01, 0); } anatDisc(c, S, sh, h); return sh(.01, 0); }
  if (x.part === "팔꿈치") { const up = on("Sh", "El"), lo = on("El", "Wr"); anatCord(c, S, up(.9, -.018), lo(.13, -.014), .0055, -.006, h); return lo(.01, .006); }
  if (x.part === "갈비") { const sd = side[2] > 0 ? 1 : -1, che = rot(J.che, f0), O = (u, n, s) => V.add(V.add(V.add(che, J.u, u), fr, n), side, s * sd), /* 팔에 가리지 않은 갈비를 고른다 */ arms = ["l", "r"].flatMap(s => [["Sh", "El"], ["El", "Wr"], ["Wr", "Hd"]].map(([a, b]) => [pj(P[s + a]), pj(P[s + b])])), away = p => Math.min(...arms.map(([a, b]) => { const X = b[0] - a[0], Y = b[1] - a[1], t = clamp(((p[0] - a[0]) * X + (p[1] - a[1]) * Y) / (X * X + Y * Y + 1e-6), 0, 1); return Math.hypot(p[0] - a[0] - X * t, p[1] - a[1] - Y * t); }));
    let best = null; for (const y of [-.105, -.13, -.08]) for (const n of [.025, -.03, .055, -.065]) { const v = Math.min(away(pj(O(y, n, .12))) / S, .035); if (!best || v > best[0] + .004) best = [v, y, n]; }
    const [, y, n0] = best, q = limbAt(Q, S, O(y + .012, n0 - .045, .13), O(y - .016, n0 + .045, .11), J.u); anatCrack(c, S, q, .5, 0, .0085, h); return q(.5, 0); }
  return pj(f0);
}

/* 멈춰서 비추는 동안은 그림이 그대로라 한 번만 그려 두고 다시 쓴다 */
let anatK = null, anatHold = null;
function anatShow(c, W, H, F, fx, x, h) {
  if (x.z < .9999 || h > 0 && h < 1) return anatDraw(c, W, H, F, fx, x, h);
  const key = [x.v, x.part, x.side, x.g, h, W, H, fx.S, fx.cam, fx.gy, ...F[x.v].pel, ...F[x.v].hed].join(); if (!anatHold || anatHold.key !== key) { anatK = anatCv(anatK, W, H); anatHold = { key, p: anatDraw(anatK.getContext("2d"), W, H, F, fx, x, h) }; }
  c.drawImage(anatK, 0, 0); return anatHold.p;
}

/* 무대에 건다: 다가가기 → 비추기 → 부러짐 → 물러나기 */
function boneCam(st, F, W, H, S, cam, gy) {
  if (st.xray.hv) return hitCam(st, F, W, H, S, cam, gy);
  const x = st.xray, J = F[x.v], k = x.part === "갈비" ? "" : legOf(J, st.f[x.v], x.side), [p, m] = BONE_AT[x.part](J, k), z = boneEase(x.t), S2 = S * (1 + (m - 1) * z), [zx, zy] = figZ(), sx = (p[0] - cam + p[2] * zx) * S, sy = gy - (p[1] - .02) * S + p[2] * zy * S, tx = sx * (1 - z), ty = sy + (H * .46 - sy) * z; x.k = k; x.z = z;
  return { S: S2, cam: p[0] + p[2] * zx - tx / S2, gy: ty + (p[1] - .02) * S2 - p[2] * zy * S2 };
}
function boneDraw(c, W, H, F, fx, x) {
  if (x.hv) return hitHalo(c, W, fx, x);
  const S = fx.S, J = F[x.v], [zx, zy] = figZ(), P = (p, r = 0) => [W / 2 + (p[0] - fx.cam + p[2] * zx) * S, fx.gy - (p[1] - .02) * S + p[2] * zy * S, r * S], h = ease(clamp((x.t - BONE_HIT) / .16, 0, 1)), z = x.z; if (z <= .01) return;
  c.save(); const jolt = x.t > BONE_HIT ? Math.max(0, 1 - (x.t - BONE_HIT) / .3) : 0; if (jolt) c.translate(Math.sin(x.t * 90) * W * .006 * jolt, Math.cos(x.t * 77) * W * .005 * jolt);
  c.fillStyle = `rgba(5,9,18,${.8 * z})`; c.fillRect(-W, -H, W * 3, H * 3); let p; if (x.real) { c.save(); c.globalAlpha = z; p = anatShow(c, W, H, F, fx, x, h); c.restore(); } else p = XRAY[x.part](c, P, S, J, x.k, z, h, x.g); if (p && h > 0) { sore(c, p, S * (.13 + .02 * Math.sin(x.t * 9)), h * z * (x.real && x.part === "종아리" ? .32 : 1)); if (jolt) { c.strokeStyle = `rgba(255,236,200,${jolt})`; c.lineWidth = S * .006; for (let i = 0; i < 10; i++) { const a = i * .628 + .3, r = S * (.05 + .1 * (1 - jolt)); c.beginPath(); c.moveTo(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r); c.lineTo(p[0] + Math.cos(a) * (r + S * .035), p[1] + Math.sin(a) * (r + S * .035)); c.stroke(); } } }
  c.restore();
  if (h > 0) { const d = Math.min(devicePixelRatio || 1, 2), f = 18 * d, t = `${x.part === "갈비" ? "" : x.side + " "}${boneName(x)}`, w0 = 12 * d; c.save(); c.globalAlpha = h * z; c.font = `700 ${f}px Pretendard, sans-serif`; const w = c.measureText(t).width + w0 * 2, X = W / 2 - w / 2, Y = H * .86 - f; c.fillStyle = "#c8202c"; c.fillRect(X, Y, w, f * 1.7); c.fillStyle = "#fff"; c.textBaseline = "middle"; c.fillText(t, X + w0, Y + f * .87); c.restore(); }
}
