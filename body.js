/* 선수 몸: 이음새 없는 새 몸을 게임 자세에 입힌다. 받는 동안은 경기장만 그리고, 못 받거나 기기가 못 그리면 draw2d.js 의 옛 그림을 쓴다 */
let figOn = 0, figWait = null; /* 0 받는 중 · 1 새 몸 · 2 옛 그림 */
const addJs = u => new Promise((r, x) => { const s = document.createElement("script"); s.src = u; s.onload = r; s.onerror = x; document.head.append(s); });
const figSet = n => { if (figOn === n) return; figOn = n; /* 한 번만 그려 둔 그림들도 새로 */ if (typeof shots === "function") shots(); document.querySelectorAll("canvas[data-poster]").forEach(c => c._w = 0); if (typeof posterPaint === "function") posterPaint(); };
const figLoad = () => figWait ||= (async () => { try { if (typeof ANATKIT === "undefined") await addJs("anat.js"); await ANATKIT.BODY.ready; figWarm(); figSet(1); } catch (e) { figWait = null; figSet(2); throw e; } })();
if (typeof document !== "undefined") { figLoad().catch(() => { }); setTimeout(() => { if (!figOn) figSet(2); }, 12000); }

/* 게임 자세(앞손 · 뒷손) → 새 몸의 관절(왼쪽 · 오른쪽) */
const anatSide = (J, c) => J.m > 0 ? c : c === "l" ? "r" : "l";
/* 몸 모형은 골반과 가슴이 조금 기울어진 채로 만들어졌다 */
const PELT = 0, CHET = .137;
function anatPose(J) {
  const { LEN: N, limb } = ANATKIT, A = V.add, tor = J.Q.tor, up = .055, P = {}, u = J.u, n = J.n, a = 20.4 / 57.3;
  const cu = J.cu || u, cn = J.cn || n, pu = J.pu || u, pn = V.nor(A(n, pu, -V.dot(n, pu))); P.pel = J.pel; P.spi = A(A(J.pel, pu, .15 * tor * Math.cos(a)), pn, -.15 * tor * Math.sin(a)); P.che = A(A(J.pel, u, .34 * tor), n, -.03);
  const sm = A(V.lerp(J.ls, J.rs, .5), cu, up); P.nek = A(A(sm, cu, .035), cn, -.012); P.pt = A(A(J.pel, pu, .2), pn, .2 * PELT); P.ct = A(A(P.nek, cu, .2), cn, .2 * CHET); const hu = J.hu || V.nor(A(V.nor(V.sub(J.hed, P.nek)), u, .35)); P.hed = A(P.nek, J.nd || V.nor(V.sub(A(J.hed, hu, -.05), P.nek)), N.nk); P.top = A(P.hed, hu, N.hh); P.face = V.nor(A(J.hn, hu, -V.dot(J.hn, hu) * .5));
  for (const c of ["l", "r"]) { const o = anatSide(J, c), k = J.Q.arm, sh = P[o + "Sh"] = A(J[c + "s"], cu, up), w = J[c + "h"], md = V.lerp(sh, w, .5); let pole = V.sub(J[c + "e"], md); if (V.len(pole) < .03) pole = A(pole, J[c + "eq"], .1); const [el, wr] = limb(sh, w, N.ua * k, N.fa * k, pole); P[o + "El"] = el; P[o + "Wr"] = wr; P[o + "Hd"] = A(wr, V.nor(V.sub(wr, el)), N.hd); P[o + "Hp"] = J[c + "hip"]; P[o + "Kn"] = J[c + "k"]; P[o + "An"] = J[c + "f"]; P[o + "To"] = J[c + "t"]; }
  return P;
}
const figLooks = new WeakMap();
/* 맨손: 장갑 자리를 칠하는 식이 색을 밝히므로 그만큼 어둡게 준다 */
const figHand = c => "#" + [1, 3, 5].map(i => Math.max(0, Math.round((parseInt(c.slice(i, i + 2), 16) - 7) / 1.4)).toString(16).padStart(2, "0")).join("");
const figLook = L => { let k = figLooks.get(L); if (!k) { const h = [...(L.skin + L.hair + (L.beard || ""))].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7); figLooks.set(L, k = { skin: L.skin, hair: L.hair, hairStyle: L.hs || ((h >>> 3) % 5 < 2 ? "buzz" : "short"), beard: L.beard ? 1 : 0, shorts: L.short, trim: "#f3f3f5", glove: L.bare ? L.hand || figHand(L.skin) : "#1c1c21", wrap: L.bare ? L.skin : L.short, ...(L.top ? { top: L.top, pants: L.pants, shoe: L.shoe, trim: L.short } : {}), wd: [] }); } return k; };
/* 다친 자리: 쉬는 자세의 몸 좌표(m). x 앞, y 위, z 오른쪽이 + */
function figWounds(J, w, beard) {
  const o = [], bru = (x, y, z, r, k) => k > .02 && o.push([[x, y, z, r], [1, Math.min(1, k), 0, 0]]), run = (x, y, z, l, wd, k = .95) => o.push([[x, y, z, .05], [2, k, l, wd]]), s = J.m > 0 ? -1 : 1 /* 앞다리 쪽 */;
  if (J.brk) bru(.03, .295, J.brk * .165, .075, .95); if (J.dm > .05) { bru(-.01, .33, .165 * s, .1, .3 + J.dm); bru(.03, .68, .16 * s, .11, J.dm * 1.1); }
  if (!w) return o; const ey = beard ? 1.67 : 1.686, e = w.eye === "왼쪽" ? -1 : 1;
  if (w.head > .25) { bru(.105, ey - .012, .036 * e, .034, (w.head - .15) * 1.2); bru(.09, ey - .045, -.05 * e, .034, (w.head - .35) * 1.2); }
  if (w.body > .25) { bru(.085, 1.13, .1, .075, (w.body - .15) * 1.1); bru(.07, 1.16, -.11, .075, (w.body - .15) * 1.1); }
  if (w.cut > .01) { const k = Math.min(1, .25 + w.cut); run(0, ey + .026, .034 * e, .03 + .13 * k, .005 + .012 * w.cut); if (w.cut > .1) run(0, ey + .03, -.012 * e, .05 + .1 * k, .004 + .008 * w.cut); if (w.cut > .4) run(0, ey + .03, -.04 * e, .02 + .1 * k, .004 + .007 * w.cut); if (w.cut > .55) run(0, 1.43, .02 * e, .1 + .16 * w.cut, .008 + .008 * w.cut, .85); }
  return o;
}
/* 게임 좌표 → 화면. 옛 그림은 깊이를 옆으로 밀어 그리므로 뼈 장면도 이 값을 같이 쓴다 [옆으로, 아래로] */
const figZ = () => figOn < 2 ? [0, .1] : [.3, .2];
const figPj = (W, { cam, S, gy }) => (p, r = 0) => [W / 2 + (p[0] - cam) * S, gy - (p[1] - .02) * S + p[2] * .1 * S, r * S];
/* 부러진 정강이: 꺾이는 곳, 꺾이는 축, 각도. x = { k 다친 다리 l r, t 부러진 뒤 흐른 초 }. 다리가 누우면 아래로, 서 있으면 앞으로 꺾인다 */
function figBreak(P, x, d) {
  const K = P[x.k + "Kn"], A = P[x.k + "An"], u = V.nor(V.sub(A, K)), T = V.nor([d * .8, -1, .25]), ax = V.cross(u, T), n = Math.hypot(...ax), t = x.t, e = t < 0 ? 0 : 1.2 * (1 - Math.exp(-t / .045) * Math.cos(t * 26)) + .12 * Math.exp(-t * 2.2) * Math.sin(t * 24);
  return { c: V.lerp(K, A, .5), s: x.k === "l" ? -1 : 1, a: n > .05 ? V.mul(ax, 1 / n) : [0, 0, d], e: Math.max(0, e) };
}
function figDraw(c, F, fx, pj) {
  const figs = F.map(J => { const k = figLook(fx.look[J.i]); return { P: anatPose(J), look: { ...k, mo: J.Q.mo, wd: figWounds(J, fx.wound?.[J.i], k.beard), ...(fx.brk && fx.brk.v === J.i && fx.brk.t > -.01 ? { bk: figBreak(anatPose(J), fx.brk, J.d > 0 ? 1 : -1) } : {}) } }; }).concat(fx.ext || []);
  if (fx.brk && fx.brk.dx) F.forEach((J, i) => { if (J.i !== fx.brk.v) return; const P = figs[i].P = { ...figs[i].P }; for (const k in P) if (k !== "face" && Array.isArray(P[k])) P[k] = [P[k][0] + fx.brk.dx, P[k][1], P[k][2]]; if (figs[i].look.bk) figs[i].look.bk.c = [figs[i].look.bk.c[0] + fx.brk.dx, figs[i].look.bk.c[1], figs[i].look.bk.c[2]]; });
  figPace(); if (figs.length) ANATKIT.BODY.draw(c, figs, { S: fx.S, pj, k: FQ[fq.i] });
}
/* 화면이 1초에 38장보다 느리면 몸의 선명도를 한 칸씩 낮춘다. 낮춰도 그대로면 되돌리고 그만둔다 */
const FQ = [2, 1.4, 1], fq = { i: 0, t: 0, n: 0, s: 0, was: 0 };
function figPace() {
  const t = performance.now(), d = t - fq.t; fq.t = t; if (fq.end || d > 200) return; fq.s += d; if (++fq.n < 45) return; const a = fq.s / fq.n; fq.n = fq.s = 0;
  if (fq.was && a > fq.was * .92) { fq.i--; fq.end = 1; } else if (a > 26 && fq.i < FQ.length - 1) { fq.was = a; fq.i++; } else fq.was = 0;
}
/* 머리 모양 · 수염마다 처음 그리는 한 번은 몸이 빠지므로 미리 작게 그려 둔다 */
function figWarm() {
  const c = document.createElement("canvas"); c.width = c.height = 48; const P = { pel: [0, .9, 0], spi: [-.05, 1.05, 0], che: [-.03, 1.25, 0], nek: [0, 1.4, 0], hed: [0, 1.47, 0], top: [.02, 1.67, 0], lSh: [-.03, 1.45, -.19], lEl: [.1, 1.2, -.22], lWr: [.25, 1.4, -.1], lHd: [.29, 1.47, -.08], rSh: [-.03, 1.45, .19], rEl: [.1, 1.2, .22], rWr: [.25, 1.4, .1], rHd: [.29, 1.47, .08], lHp: [0, .9, -.095], lKn: [.1, .49, -.1], lAn: [0, .08, -.1], lTo: [.15, .03, -.1], rHp: [0, .9, .095], rKn: [0, .47, .1], rAn: [-.1, .08, .1], rTo: [.05, .03, .1], face: [1, 0, 0] };
  for (const hairStyle of ["short", "buzz"]) for (const beard of [0, 1]) for (let i = 0; i < 2; i++) ANATKIT.BODY.draw(c.getContext("2d"), [{ P, look: { skin: "#d6a37d", hair: "#1c1512", hairStyle, beard, shorts: "#a8242d", trim: "#ffffff", glove: "#1c1c21", wrap: "#a8242d" } }], { S: 20, pj: p => [24 + p[0] * 20, 44 - p[1] * 20 + p[2] * 2] });
}
