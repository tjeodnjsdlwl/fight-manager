/* 몸 비춰 보기: 살 · 근육 · 뼈를 선수 체형에 맞춰 그린다. 여러 화면이 같이 쓰는 도구.

   BV.load("muscle" | "bone") → Promise<true | false>   처음 볼 때만 받는다(게임을 켤 때 부르지 않는다). 못 받으면 false 이고 그림은 살로 나온다. 다시 부르면 다시 받아 본다
   BV.ok(kind)                 지금 그 그림을 그릴 수 있나 (살은 새 몸이 준비됐을 때)
   BV.draw(ctx, 몸, look, view, { kind, force, tired, hurt }) → 그린 종류("skin" | "muscle" | "bone") 또는 ""
       몸 = 게임 자세 J 또는 관절 P. look = 게임 look(fx.look) 또는 figLook 결과. view = { S, pj } 또는 draw2d 처럼 { S, cam, gy, W }
       두 선수를 한 번에 그리려면 몸 · look 을 배열로, 값도 [{ force, tired, hurt }, …] 를 per 에 넣는다 (앞뒤로 제대로 겹친다)
       force = 힘쓰는 근육(밝은 주황) · tired = 지친 근육(어둡고 탁함) · hurt = 다친 곳(빨강). 모두 { 부위: 0~1 }. force 에는 BV.force · BV.move 결과를 그대로 넣어도 된다
       살과 뼈 그림에서는 hurt 만 빨간 빛으로 보인다
   BV.still(canvas, 선수 또는 look, { turn, kind, force, tired, hurt, zoom, focus, bg }) → { kind, S, pj, P, at(부위) }
       조용히 선 몸. turn = "앞" | "뒤" | "옆" 또는 각도(라디안, 0 옆 · -1.45 앞 · 1.5 뒤). focus = 부위(그쪽으로 다가감), zoom = 배율, bg = 바닥 색(없으면 비침)
       받기 전에는 살로 그린다: 받은 뒤 한 번 더 부르면 된다. at(부위) = { x, y, front } 는 canvas 칸 단위, front < 0 이면 몸 뒤에 가려진 곳
   BV.force(자세 | 자세 배열, { at, fps }) → { 부위: 0~1 }   그 순간 힘쓰는 근육. 배열이면 앞뒤 움직임까지 보고 셈한다(fps 기본 60, at 기본 가운데). muscle 을 받은 뒤에만, 아니면 null
   BV.move("cross" | ["jab", "cross"], { south }) → { hit, peak }   게임 동작(CL)에서 셈한 맞는 순간의 힘 / 동작 내내 가장 세게 쓴 힘. 여러 개면 가장 큰 값. CL 에 없는 이름은 건너뛴다(모두 없으면 전부 0). muscle 을 받기 전에는 null
   BV.spot(P, look, 부위) → { p: [x, y, z], n: [x, y, z] }   그 부위 겉면의 자리와 바깥쪽
   BV.side(J, "l" | "r") → "왼" | "오른"   게임의 앞손 · 앞발(l), 뒷손 · 뒷발(r)이 실제 어느 쪽인지
   BV.groups = 부위 이름. "왼 앞허벅지" 처럼 왼 · 오른을 붙이면 한쪽만, 안 붙이면 두 쪽 다
   BV.credit = 출처 글. 근육이나 뼈가 보이는 화면에는 꼭 넣는다 */
const BV = (() => {
  /* 부위 → 근육 이름과 몫 */
  const ALL = s => Object.fromEntries(s.split(" ").map(k => { const [n, w] = k.split(":"); return [n, w ? +w : 1]; }));
  const MUS = {
    "목": ALL("scm nk hyo:.9 chin:.7"), "어깨": ALL("delF delM delR"), "가슴": ALL("pecC pecS"), "배": ALL("rec"), "옆구리": ALL("obl ser:.9"), "등": ALL("trap lat inf tmj tmn rho tlf"),
    "위팔 앞": ALL("biL biS bra"), "위팔 뒤": ALL("trL trA trM anc"), "아래팔": ALL("brd ecrl ecrb ed edm ecu apl fcu fcr pal fds pt"),
    "엉덩이": ALL("gmx gmd tfl:.8"), "앞허벅지": ALL("rf vl vm sar:.8 ilp:.8 adl:.55"), "뒤허벅지": ALL("bf st sm adm:.7 gra:.6"), "종아리": ALL("gm gl sol dfl fib:.8 ach:.5")
  };
  /* 뼈가 가까워 근육 이름이 없는 곳. 다친 자리로만 쓴다 */
  const PLACE = ["머리", "갈비", "무릎", "정강이", "손"], groups = [...Object.keys(MUS), ...PLACE];
  /* 겉면의 자리 [뼈, 쉬는 몸의 자리(오른쪽), 바깥쪽]. 뼈 100 넘으면 팔다리(쪽마다 7 + 16) */
  const AT = {
    "머리": [6, [.10, 1.665, .045], [1, 0, .5]], "목": [5, [.02, 1.515, .062], [.3, 0, 1]], "어깨": [101, [.015, 1.425, .245], [.3, .3, 1]], "가슴": [3, [.130, 1.345, .085], [1, 0, .25]], "배": [1, [.125, 1.10, .035], [1, 0, 0]], "옆구리": [1, [.03, 1.10, .140], [.2, 0, 1]], "갈비": [3, [.095, 1.21, .118], [.8, 0, .8]], "등": [3, [-.105, 1.34, .085], [-1, 0, .15]],
    "위팔 앞": [103, [.055, 1.33, .28], [1, 0, 0]], "위팔 뒤": [103, [-.050, 1.34, .265], [-1, 0, 0]], "아래팔": [106, [.12, 1.17, .45], [.4, 0, 1]], "손": [108, [.25, 1.07, .53], [.5, 0, 1]],
    "엉덩이": [0, [-.115, .93, .085], [-1, 0, .2]], "앞허벅지": [110, [.095, .70, .13], [1, 0, .15]], "뒤허벅지": [110, [-.060, .68, .12], [-1, 0, .1]], "무릎": [112, [.065, .495, .130], [1, 0, 0]], "정강이": [113, [.040, .29, .165], [1, 0, .1]], "종아리": [112, [-.070, .33, .165], [-1, 0, .1]]
  };
  const split = k => /^왼 /.test(k) ? [k.slice(2), 0] : /^오른 /.test(k) ? [k.slice(3), 1] : [k, 2], kc = v => Math.max(0, Math.min(1, +v || 0));
  const got = { muscle: false, bone: false }, wait = {};
  const load = kind => {
    if (kind === "skin") return figLoad().then(() => true, () => false); if (got[kind]) return Promise.resolve(true);
    return wait[kind] ||= (async () => { try { if (kind === "bone") { await anatLoad(); if (!anatOk) throw Error("뼈를 못 받음"); } else { await figLoad(); if (typeof ANATMUS === "undefined") await addJs("anatm.js"); await ANATMUS.ready; } return got[kind] = true; } catch (e) { wait[kind] = null; return false; } })();
  };
  const ok = kind => figOn === 1 && (kind === "skin" || !!got[kind] || kind === "bone" && anatOk);

  /* { 부위: 값 } → 근육마다의 표 [왼쪽 NL 개, 오른쪽 NL 개]. 셈한 힘(raw)은 근육마다 따로 있는 값을 그대로 */
  let idx = null;
  const spread = (o, raw) => {
    const N = ANATMUS.NL, T = new Float32Array(N * 2); if (!o) return T; if (raw && o.raw) return o.raw.map(k => kc(k + (k - .3) * (k > .3 ? .5 : .35)));
    idx ||= Object.fromEntries(ANATMUS.lab.map((l, i) => [l, i])); for (const k in o) { const [n, s] = split(k), M = MUS[n], v = kc(o[k]); if (M) for (const e of s === 2 ? [0, 1] : [s]) for (const l in M) { const i = e * N + idx[l]; T[i] = Math.max(T[i], v * M[l]); } } return T;
  };
  const places = o => { const T = new Float32Array(10); for (const k in o || {}) { const [n, s] = split(k), i = PLACE.indexOf(n); if (i >= 0) for (const e of s === 2 ? [0, 1] : [s]) T[i * 2 + e] = Math.max(T[i * 2 + e], kc(o[k])); } return T; };
  const read = raw => { const N = ANATMUS.NL, o = {}; idx ||= Object.fromEntries(ANATMUS.lab.map((l, i) => [l, i])); for (const n in MUS) [0, 1].forEach(e => { let v = 0; for (const l in MUS[n]) if (MUS[n][l] === 1) v = Math.max(v, raw[e * N + idx[l]]); o[(e ? "오른 " : "왼 ") + n] = Math.round(v * 100) / 100; }); Object.defineProperty(o, "raw", { value: raw }); return o; };

  const poseOf = J => J.Q ? anatPose(J) : J, lookFix = (L, J) => { const k = L.shorts ? L : figLook(L); return { ...k, mo: k.mo || (J && J.Q ? J.Q.mo : undefined) }; };
  const viewOf = v => v.pj ? v : { ...v, pj: figPj(v.W, v) };
  function spot(P, look, key) {
    const [n, s] = split(key), a = AT[n]; if (!a) return null; const e = s === 2 ? 1 : s, m = e ? 1 : -1, b = a[0] >= 100 ? a[0] - 100 + 7 + e * 16 : a[0], q = ANATKIT.BODY.bones(P, look).q, o = b * 8, [x, y, z, w, X, Y, Z, W] = q.subarray(o, o + 8), r = [a[1][0], a[1][1], a[1][2] * m], u = [x, y, z], rot = v => { const t = V.mul(V.cross(u, v), 2); return V.add(V.add(v, t, w), V.cross(u, t)); }, p = rot(r);
    return { p: [p[0] + 2 * (w * X - W * x + y * Z - z * Y), p[1] + 2 * (w * Y - W * y + z * X - x * Z), p[2] + 2 * (w * Z - W * z + x * Y - y * X)], n: V.nor(rot([a[2][0], a[2][1], a[2][2] * m])) };
  }
  /* 살 · 뼈 위의 다친 자리: 빨간 빛. 몸 밖으로는 번지지 않고, 몸 뒤에 있는 곳은 옅게 */
  const SIZE = { "머리": .11, "목": .07, "갈비": .09, "가슴": .11, "배": .11, "등": .13, "앞허벅지": .12, "뒤허벅지": .12, "엉덩이": .12, "정강이": .09, "종아리": .09 };
  function glow(c, P, look, view, hurt, kind) {
    for (const k in hurt || {}) { const v = kc(hurt[k]), [n, s] = split(k); if (v < .02 || !AT[n]) continue; for (const e of s === 2 ? [0, 1] : [s]) { const a = spot(P, look, (e ? "오른 " : "왼 ") + n), f = kind === "bone" ? 1 : Math.max(0, Math.min(1, a.n[2] * 1.6 + .45)); if (f <= 0) continue; const [x, y] = view.pj(a.p), r = (SIZE[n] || .08) * view.S * (.8 + .35 * v), g = c.createRadialGradient(x, y, 0, x, y, r), A = v * f;
      g.addColorStop(0, `rgba(255,46,40,${.80 * A})`); g.addColorStop(.35, `rgba(240,26,30,${.55 * A})`); g.addColorStop(1, "rgba(220,10,20,0)"); c.save(); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.restore(); } }
  }
  let pad = null; const padOf = c => { const k = pad ||= document.createElement("canvas"), e = c.canvas; if (k.width !== e.width || k.height !== e.height) { k.width = e.width; k.height = e.height; } const x = k.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, k.width, k.height); x.setTransform(c.getTransform()); return x; };
  function draw(c, B, look, view, o = {}) {
    if (figOn !== 1) return ""; const L = Array.isArray(B) ? B : [B], K = Array.isArray(look) ? look : [look], per = o.per || [o], kind = ok(o.kind || "skin") ? o.kind || "skin" : "skin", v = viewOf(view), figs = L.map((b, i) => ({ P: poseOf(b), look: lookFix(K[i], b) }));
    if (kind === "muscle") ANATMUS.draw(c, figs.map((f, i) => { const q = per[i] || {}; return { ...f, ac: spread(q.force, 1), td: spread(q.tired), hu: spread(q.hurt), ph: places(q.hurt) }; }), v);
    else {
      const D = q => kind === "bone" ? ANATBONE.draw(q, figs, v) : ANATKIT.BODY.draw(q, figs, v), red = figs.some((f, i) => Object.values((per[i] || {}).hurt || {}).some(v => v >= .02)); if (!red) { D(c); return kind; }
      const x = padOf(c); D(x); x.globalCompositeOperation = "source-atop"; figs.forEach((f, i) => glow(x, f.P, f.look, v, (per[i] || {}).hurt, kind)); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(x.canvas, 0, 0); c.restore();
    }
    return kind;
  }

  /* 조용히 선 자세: 게임의 자세 셈을 그대로 써서 키 · 팔다리 길이가 선수와 같다 */
  const CALM = { ...ST, p: [0, .895, 0], a: .02, y: 0, h: [-.035, 0], lh: [.05, -.53, .24], rh: [.05, -.53, -.24], lf: [.02, .07, .145], rf: [-.02, .07, -.145], kp: [1, 0, .22], ep: [-.7, -.4, .5] };
  const stand = body => { const t = [[0, CALM], [1, CALM]], J = build([0, 1].map(i => pose(t, 0, [], i)), 0, { gap: 1, body: [body, body], souths: [false, false], bob: 0 })[0], P = anatPose(J), o = J.pel; P.face = [1, 0, 0]; for (const k in P) if (k !== "face") P[k] = [P[k][0] - o[0], P[k][1], P[k][2] - o[2]]; return P; };
  const TURN = { "앞": -1.38, "뒤": 1.72, "옆": 0 };
  const spin = (P, r) => { const c = Math.cos(r), s = Math.sin(r), o = {}; for (const k in P) { const p = P[k]; o[k] = [p[0] * c + p[2] * s, p[1], p[2] * c - p[0] * s]; } return o; };
  function still_(cv, who, o = {}) {
    const f = who.skin && typeof who.skin === "string" ? null : who, L = f ? lookOf(f, 0) : who, body = f ? bodyOf(f) : who.body || BODY["보통"], look = { ...(L.shorts ? L : figLook(L)), mo: L.mo || body.mo, wd: [] };
    const d = Math.min(window.devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight, W = w ? Math.round(w * d) : cv.width, H = w ? Math.round(h * d) : cv.height; if (!W || !H) return null; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const c = cv.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); if (o.bg) { c.fillStyle = o.bg; c.fillRect(0, 0, W, H); } if (figOn !== 1) return null;
    const P = spin(stand(body), typeof o.turn === "number" ? o.turn : TURN[o.turn || "앞"]), top = P.top[1] + .12, S0 = Math.min(H / (top + .16), W / 1.02), S = S0 * (o.zoom || (o.focus ? 2.2 : 1)), a = o.focus && spot(P, look, o.focus), mid = a ? a.p : [0, (top - .02) / 2, 0], cy = a ? H * .5 : H * .5, pj = p => [W / 2 + (p[0] - mid[0]) * S, cy - (p[1] - mid[1]) * S + (p[2] - mid[2]) * .1 * S];
    if (o.shade !== false) { const [x, y] = pj([0, 0, 0]); c.fillStyle = "rgba(0,0,0,.32)"; c.beginPath(); c.ellipse(x, y, S * .33, S * .045, 0, 0, 7); c.fill(); }
    const kind = draw(c, P, look, { S, pj, k: 2 }, o); return { kind, S, pj, P, look, at: k => { const q = spot(P, look, k); if (!q) return null; const [x, y] = pj(q.p); return { x, y, front: q.n[2] }; } };
  }

  /* ── 힘쓰는 근육 셈 ── */
  const at = (F, i) => { const a = Math.max(0, Math.min(F.length - 1, i)), k = Math.min(F.length - 2, Math.floor(a)), t = a - k, o = {}; for (const n in F[k]) o[n] = V.lerp(F[k][n], F[k + 1][n], t); return o; };
  const tableOf = (F, fps) => { const n = Math.max(2, Math.round((F.length - 1) * 60 / fps) + 1), G = fps === 60 ? F : Array.from({ length: n }, (_, i) => at(F, i * fps / 60)); return ANATMUS.table(G.map(P => [P, P])); };
  function force(seq, o = {}) {
    if (!got.muscle) return null; if (!Array.isArray(seq)) return read(ANATMUS.act(poseOf(seq))); const F = seq.map(poseOf); if (F.length < 2) return read(ANATMUS.act(F[0])); const fps = o.fps || 60, i = o.at ?? (F.length - 1) / 2; return read(tableOf(F, fps).get(0, i * 60 / fps, new Float32Array(ANATMUS.NL * 2)));
  }
  const seen = {};
  function move(names, o = {}) {
    if (!got.muscle) return null; const N = ANATMUS.NL * 2, sum = [new Float32Array(N), new Float32Array(N)];
    for (const n of [].concat(names)) { const c = CL[n]; if (!c) continue; const key = n + (o.south ? "s" : ""); if (!seen[key]) {
      const F = [], idle = [[0, ST], [9, ST]]; for (let t = 0; t <= c.d + .001; t += 1 / 60) F.push(anatPose(build([pose(c.tr, t, c.h ? [[c.h]] : [], 0), pose(idle, 0, [], 1)], 0, { gap: 1.05, body: [BODY["보통"], BODY["보통"]], souths: [!!o.south, false], bob: 0 })[0]));
      const T = tableOf(F, 60), hit = T.get(0, (c.h || c.d / 2) * 60, new Float32Array(N)), top = new Float32Array(N), v = new Float32Array(N); for (let i = 0; i < F.length; i += 2) { T.get(0, i, v); for (let j = 0; j < N; j++) if (v[j] > top[j]) top[j] = v[j]; } seen[key] = [hit, top]; }
      seen[key].forEach((a, i) => { for (let j = 0; j < N; j++) if (a[j] > sum[i][j]) sum[i][j] = a[j]; }); }
    return { hit: read(sum[0]), peak: read(sum[1]) };
  }
  const credit = `<p class="cr">뼈와 근육 그림: BodyParts3D, © The Database Center for Life Science licensed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC Attribution 4.0 International</a>. 게임 몸에 맞게 줄이고 고쳤어요. 차기, 훅, 피하기, 걷기, 서 있기 움직임: Open Motion Project by ACCAD/The Ohio State University, licensed under <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>. 게임 몸에 맞게 고쳤어요. 주먹, 걸음 움직임: mocap.cs.cmu.edu (NSF EIA-0196217). 붙잡고 겨루는 자세: GrappleMap.</p>`;
  return { load, ok, draw, still: still_, force, move, spot, groups, credit, side: (J, c) => anatSide(J, c) === "l" ? "왼" : "오른", places: PLACE, stand, spin };
})();
