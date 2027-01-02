/* 2D 무대. 두 선수가 저마다 동작을 하고, 케이지 안의 실제 자리에 서 있다.
   카메라는 두 선수를 옆에서 보도록 따라 돌고, 뒤 배경(철망, 바닥)이 그만큼 돈다. 디딘 발은 걸음을 뗄 때까지 바닥에 붙어 있다 */
const SKIN = [["#e7aa7e", "#bb7750"], ["#f2c8a2", "#c98f66"], ["#a9683f", "#774425"], ["#6f4229", "#4a2817"], ["#ffdcc4", "#d9a688"], ["#8a5433", "#5d351d"]], HAIR = ["#2b1a15", "#120d0c", "#5a3a22", "#8a6a3a", "#d0ab5e", "#8f9096", "#96401f"];
const lookOf = (f, blue) => ({ skin: SKIN[f.look.skin][0], shade: SKIN[f.look.skin][1], hair: HAIR[f.look.hair], beard: f.look.beard, hs: f.look.hs, line: "#1c0f0a", ...(blue ? { short: "#2f6be8", short2: "#1b439e", glove: "#2f6be8" } : { short: "#d42433", short2: "#8f1420", glove: "#d42433" }) });
/* 선수 유형마다 다른 준비 자세 */
/* 기록에서 온 서 있는 몸짓은 발걸음까지 섞여 있어 몸통이 옆으로 홱홱 움직인다. 앞뒤 0.1초를 고르게 섞고, 옆 움직임은 줄여서 쓴다 */
const idleCalm = MOCAP.idle.map(M => { const T = M.tr.slice(0, -1), D = M.tr.at(-1)[0], G = [.75, .75, .32], mixAt = (t, f) => { let s = 0, w = 0; for (const [u, q] of T) { let e = Math.abs(u - t) % D; e = Math.min(e, D - e); const k = Math.exp(-((e / .13) ** 2)); s += f(q) * k; w += k; } return s / w; }; return M.tr.map(([t, q]) => { const o = { ...q }; for (const k of ["a", "b", "y"]) o[k] = mixAt(t, q => q[k]); for (const k of ["p", "h", "lh", "rh"]) o[k] = q[k].map((_, j) => mixAt(t, q => q[k][j]) * (k === "p" ? G[j] : 1)); return [t, o]; }); });
const guardOf = (f, B = moveOf(f)) => { const g = { p: [-0.04 + (B.px || 0), .912 - B.low, 0], h: [B.hx || 0, 0], c: B.cv || 0, a: B.a, lh: B.lh, rh: B.rh }; const M = idleCalm[(f.id || 0) % idleCalm.length], ad = (p, q, k = 1) => p.map((v, i) => v + (q[i] || 0) * k); return M.map(([t, q]) => [t, ST, { ...g, a: g.a + q.a * .45, b: q.b * .5, y: .5 + (B.yw || 0) + q.y * .6, ep: [ST.ep[0], ST.ep[1] + .5 * Math.max(0, B.el || 0), ST.ep[2] * (1 + (B.el || 0))], p: ad(g.p, q.p, 1), h: q.h, lh: ad(g.lh, q.lh), rh: ad(g.rh, q.rh), lf: ad(ST.lf, [0, q.ly]), rf: ad(ST.rf, [0, q.ry]) }]); };
/* 가만히 있을 때의 리듬: 통통 튀기, 앞뒤 흔들기, 머리 흔들기, 앞발 들기 */
const roundUp = s => (Math.sqrt(s * s + .1) - .316) / .733 /* 통통 뛰되 내려앉을 때는 둥글게 */, beatOf = (B, t, k) => { const w = t * B.hz * Math.PI, up = roundUp(Math.sin(w)), tp = Math.max(0, Math.sin(t * B.hz * Math.PI * .5)) ** 6; return { y: (B.hop * up - (B.dip || 0) * (.5 - .5 * Math.cos(w))) * k, x: B.sway * Math.sin(w * .5) * k, b: B.roll * Math.sin(w * .5 + .6) * k, foot: Math.max(0, up - .15) ** 2 * B.hop * 1.15 * k, tap: B.tap * tp * k }; };
/* 몸짓에 쓰는 지친 정도 0~1: 체력 80 부터 조금씩, 가드 힘이 40 아래면 그만큼 더. h = { sta, gd } */
const tiredOf = h => clamp(Math.max((80 - h.sta) / 70, (40 - (h.gd ?? 100)) / 50), 0, 1);
/* 다 지쳤을 때: 두 손은 가슴 아래, 팔꿈치는 벌어지고, 숙인 몸으로 숨을 몰아쉰다 */
const TIRED = { x: -.045, y: -.055, a: .37, lh: [.27, -.19, .13], rh: [.2, -.2, -.16], ep: [-.1, -.72, 1.05] };
/* 숨: [멀쩡할 때 1분에 몇 번, 다 지치면 더해지는 번수, 멀쩡할 때 크기]. 실제 격투 경기에서 잰 값 = 평균 36~37번, 가장 가쁠 때 40~41번, 한참 쉰 뒤 17번 */
const BREATH = [24, 17, .15];
const ramp = (v, a, b) => ease(clamp((v - a) / (b - a), 0, 1));
const HAND = { cross: "rh", over: "rh", upper: "rh", spin: "rh", butt: "rh", jab: "lh", bjab: "lh", hook: "lh", bhook: "lh", low: "lf", teep: "lf", obl: "lf" };
/* 어느 손발인지를 뗀 동작 이름 */
const bare = n => (n || "").replace(/2$/, "").replace(/^(hook|upper|bhook|calf|bodyk|high|low|teep|obl)[LR]$/, "$1");
const velOf = (a, b, h) => { const o = {}; for (const k in a) if (b[k] != null) o[k] = Array.isArray(a[k]) ? a[k].map((v, i) => (v - b[k][i]) / h) : (k === "t" ? wrapPi(a[k] - b[k]) : a[k] - b[k]) / h; return o; };
const onward = (a, v, h) => { const o = { ...a }; for (const k in v) o[k] = Array.isArray(a[k]) ? a[k].map((x, j) => x + v[k][j] * h) : a[k] + v[k] * h; return o; };
/* 목표를 부드럽게 따라감: o[k] 값, o[k + "V"] 빠르기, T 따라잡는 시간 */
const CAMT = 1, minJerk = t => t * t * t * (t * (t * 6 - 15) + 10) /* 멈춘 데서 시작해 멈춘 데로 끝나는 가장 고른 움직임 */;
const follow = (o, k, to, dt, T) => { const w = 2 / T, x = w * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x), c = o[k] - to, v = o[k + "V"] || 0, m = (v + w * c) * dt; o[k + "V"] = (v - w * m) * e; return o[k] = to + (c + m) * e; };
/* 공격마다 맞는 순간 골반이 나가 있는 거리 */
const XHM = {}, XH = n => XHM[n] ?? (XHM[n] = pose(CL[n].tr, CL[n].h, [[CL[n].h]], 0).x);
/* 바닥 싸움은 누가 위든, 어느 손 선수든 늘 같은 쪽에서 보인다: 필요하면 동작의 좌우를 바꾼다 (f 제 몸, w 상대) */
const otherSide = n => n[0] === "l" ? "r" + n.slice(1) : n[0] === "r" ? "l" + n.slice(1) : n;
const flipPose = (q, f, w) => { const z = v => f ? [v[0], v[1], -v[2]] : v, tg = v => Array.isArray(v) ? z(v) : v.g ? { g: z(v.g) } : v.k ? { ...v, k: [v.k[0], f ? -v.k[1] : v.k[1]] } : v.t ? { t: w ? otherSide(v.t) : v.t, o: z(v.o), st: v.st } : v, o = { ...q }; for (const [a, b] of [["lh", "rh"], ["lf", "rf"]]) { o[a] = tg(q[f ? b : a]); o[b] = tg(q[f ? a : b]); }
  if (f) { for (const k of ["b", "y", "t", "v", "pv"]) o[k] = -(q[k] || 0); o.p = z(q.p); o.h = [q.h[0], -q.h[1]]; o.epl = q.epr || q.ep; o.epr = q.epl || q.ep; o.kpl = q.kpr || q.kp; o.kpr = q.kpl || q.kp; } return o; };
const flipClip = (p, fa, fb) => { const k = (fa ? 1 : 0) + (fb ? 2 : 0); if (!k) return p; p.alt ||= {}; const tr = (L, f, w) => { const o = L.map(([t, q, x]) => [t, flipPose({ ...ST, ...q, ...x }, f, w), {}]); if (L.lag) o.lag = 1; if (L.lp) o.lp = L.lp; if (L.landP) { o.landP = L.landP; o.landA = L.landA; } return o; }; return p.alt[k] ||= { ...p, alt: null, /* 좌우를 바꿨는지: 제 몸, 상대 */ fa, fb, a: tr(p.a, fa, fb), b: tr(p.b, fb, fa) }; };
/* 부딪힘에 밀리는 자리: 목, 허리, 다리, 가린 팔이 저마다 [돌아오는 빠르기, 덜 출렁이는 정도]. 때리는 데 실리는 무게 kg: 주먹, 팔꿈치, 무릎, 발 */
const JAR = { h: [15, .55], c: [10, .6], p: [6.5, .75], a: [17, .55], t: [11, .62] }, HEFT = { h: 2.7, e: 3.6, k: 14, f: 5.5 }, ENDS = ["lh", "rh", "le", "re", "lk", "rk", "lf", "rf"];
/* 철망까지: 가운데에서 여덟 면까지 m, 그 자리에서 가장 가까운 면이 바깥으로 향하는 쪽 */
const CAGE_IN = 4.268, LEAN = .04, panelOf = p => { const a = Math.round(Math.atan2(p[1], p[0]) / (Math.PI / 4)) * Math.PI / 4; return [Math.cos(a), Math.sin(a)]; };
/* 바닥에서 버티는 자세: 가드, 사이드, 마운트, 백, 철망에 기대앉음 */
/* 걸음: [느린 걸음에 걸리는 초, 빨라질수록 줄어드는 만큼, 가장 짧은 걸음, 발이 이만큼 어긋나면 옮긴다 m, 곧 이만큼 어긋날 것 같아도 옮긴다 m]. 사람 기록 = 한 걸음 .28~.38초, 50~60cm */
const TS = [.36, .07, .24, .18, .33];
/* 차기 전에 만드는 자리: [딱 닿는 거리에서 더하는 m, 가장 많이 벌리는 m, 몇 초 전부터, 차고 나서 몇 초 만에 돌아오나]. KNEAR = 딱 닿는 거리보다 덜 다가가는 m */
const KROOM = [.1, .95, .85, 1];
const KNEAR = { high: -.15, bodyk: -.11, low: -.14, calf: -.09, teep: -.05 };
const legK = n => { const c = CL[n]; return !!(c.own && c.kf && !c.knee && /f$/.test(c.hk || "rf") && c.sup); };
/* 들어오는 손발에 가드가 비켜나는 만큼: [앞, 위, 옆으로, 팔꿈치 벌림] */
const GAPS = { upper: [-.03, .04, .09, 1.1], bhook: [.02, .14, .04, .9], bjab: [.02, .12, .04, .8], teep: [-.02, .14, .06, 1] };
/* 표에서 읽기: 칸 사이를 부드럽게 잇는다 */
const locoAt = (M, x, loop) => { const n = M.length, i = Math.floor(x), r = x - i, g = k => M[loop ? (k % n + n) % n : clamp(k, 0, n - 1)], p = g(i - 1), a = g(i), b = g(i + 1), q = g(i + 2); return a.map((v, j) => v + .5 * r * (b[j] - p[j] + r * (2 * p[j] - 5 * v + 4 * b[j] - q[j] + r * (3 * (v - b[j]) + q[j] - p[j])))); };
/* 발을 옮기는 모양 (사람 기록): 앞으로 갈 때 앞발은 바닥을 스치듯 2cm, 뒷발은 뒤꿈치부터 들려 7cm. 뒤로 갈 때는 앞발 3cm, 뒷발 6cm. [빠를 때 더해지는 높이] */
const STEPUP = { fl: [.022, .05], fr: [.068, .02], bl: [.028, .055], br: [.06, .03] };
const GAITK = [1, 0.75, 0.7];
const GLOOP = ["gGuard", "gSide", "gMount", "gBack", "gSit"];
class Stage {
  constructor(canvas, a, b) {
    this.d0 = this.dice = 7 + (a.id || 0) * 13 + (b.id || 0) * 31; this.dr = 1 + this.d0;
    this.c = canvas; this.f = [a, b]; this.look = [lookOf(a, 0), lookOf(b, 1)]; this.body = [bodyOf(a), bodyOf(b)]; this.south = [a.st === "사우스포", b.st === "사우스포"]; this.dmg = [0, 0]; this.cut = [0, 0]; this.hurt = [[0, 0], [0, 0]]; this.drops = []; this.tired = [0, 0]; this.base = [moveOf(a), moveOf(b)]; this.guard = [guardOf(a, this.base[0]), guardOf(b, this.base[1])]; this.quiet = 99;
    this.lung = [0, .37]; this.sh = [0, 0]; this.P = [[-.6, 0], [.6, 0]]; this.V = [[0, 0], [0, 0]]; this.S = [0, 1].map(i => this.fresh(i)); this.pair = null; this.far = 0; this.path = null; this.next = [null, null]; this.vw = null; this.zoom = 1; this.clock = 0; this.fx = null; this.wets = []; this.wq = []; this.F = null;
    /* 이 체형으로 동작마다 딱 닿는 거리 */
    this.nom = [{}, {}]; this.up = [{}, {}] /* 키가 다르면 팔꿈치와 무릎을 그만큼 높이거나 낮춘다 */; this.need = [0, 1].map(i => { const o = {}; for (const n in CL) { const c = CL[n]; if (c.kind !== "hit") continue; let g = 1.7 /* 어떤 체형도 닿지 않는 거리에서 시작해 팔다리가 닿을 때까지 다가간다 */; for (let k = 0; k < 4; k++) { const P = []; P[i] = pose(c.tr, c.h, [[c.h]], i); this.own(i, n, c, c.h, P[i]); P[1 - i] = pose([[0, ST], [9, ST]], 0, [], 1 - i); const F = build(P, 0, { gap: g, body: this.body, souths: this.south }), J = F[i], h = c.hk || HAND[n] || "rf", d = c.hdb ? Math.max(0, (F[1 - i].hed[0] - J.hed[0]) * J.d - .19) : c.knee || c.elb ? Math.max(0, (F[1 - i].hed[0] - (c.elb ? J.re : J.rk)[0]) * J.d - .1) : V.len(V.sub(J[h + "T"], J[h])); if (c.knee || c.elb) this.up[i][n] = clamp(F[1 - i].hed[1] - (c.elb ? J.re[1] : J.rk[1] + .07), -.16, c.elb ? .07 : .16); if (c.hdb) this.up[i][n] = clamp(F[1 - i].hed[1] - J.hed[1] - .01, -.13, .07); if (d < .012) break; g -= d; } { const J = build([0, 1].map(k => pose([[0, ST], [9, ST]], 0, [], k)), 0, { gap: 1, body: this.body, souths: this.south })[1 - i]; this.nom[i][n] = (J[c.part][0] - J.raw.root) * (i ? -1 : 1); } o[n] = g - (c.near || 0); /* 굽혀 치는 주먹은 팔이 다 펴지지 않게 더 가까이 */ } return o; }); this.frame();
  }
  /* 같은 장면을 다시 틀면 숨과 헛동작까지 똑같게, 시계와 주사위도 처음으로 */
  fresh(i) { return { n: "idle", t: i * .5, C: null, soft: { need: 0, k: 0, off: null, last: null }, age: 9, dur: .2, feet: null, rx: 0, wv: 0, rr: 0, rb: null, pl: null, bz: 0, vl: 0, hy: 0, bzV: 0, vlV: 0, hyV: 0, iw: 1, fn: .6 + i * .7, fk: null }; }
  reset() { this.lung = [0, .37]; this.wets = []; this.wq = []; this.vw = null; this.sh = [0, 0]; this.pair = null; this.F = null; this.fx = null; this.hot = null; this.gpos = 0; this.clock = 0; this.dice = this.d0; this.dr = 1 + this.d0; this.V = [[0, 0], [0, 0]]; this.S = [0, 1].map(i => this.fresh(i)); this.next = [null, null]; this.gt = this.gf = this.near = null; }
  clip(i) { return CL[this.S[i].n]; }
  /* 바뀌는 순간의 자세를 기억했다가 그 차이를 줄여 감 */
  soften(i, d) { const s = this.S[i]; if (this.F) { s.soft.vel = null; s.pv = s.k1 && s.kd > 0 && s.m1 === s.m0 ? velOf(this.F[i].keep, s.k1, s.kd) : null; s.soft.last = s.pv ? onward(this.F[i].keep, s.pv, Math.min(.05, Math.max(0, this.clock - (s.kc ?? this.clock)))) : this.F[i].keep; s.soft.need = 1; s.soft.k = s.soft.kt = 1; s.soft.kv = s.soft.kvt = 0; s.soft.off = null; s.fresh = 1; } s.age = 0; s.dur = s.durT = d; }
  /* 되풀이하는 동작은 지금 몸과 가장 비슷한 대목부터 이어 붙인다. 발을 가장 무겁게 본다 */
  join(C, who) {
    const r = this.rand() * C.d, F = this.F; if (!F || !F[0].keep.lf) return r; let e0 = 1e9, best = r; const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    for (let k = 0; k < 10; k++) { const t = (r + k * C.d / 10) % C.d; if (C.no && t > C.no[0] && t < C.no[1]) continue; /* 다리가 얽히는 대목에서는 시작하지 않는다 */ const N = build([0, 1].map(i => pose(i === who ? C.a : C.b, t, [], i)), this.clock, { gap: 1, body: this.body, souths: this.south, dmgs: this.dmg, feet: [], soft: [], bob: [1, 1], dn: [0, 0], flex: [], solid: 0, face: 0 }); let e = 0; N.forEach((J, i) => { const a = J.keep, b = F[i].keep; e += far(a.lf, b.lf) + far(a.rf, b.rf) + .35 * (far(a.lh, b.lh) + far(a.rh, b.rh)) + .6 * far(J.pel, F[i].pel); }); e += this.dull(C, t); if (e < e0) { e0 = e; best = t; } }
    return best;
  }
  /* 그 대목부터 1.2초가 얼마나 잠잠한가 (0 바쁨 ~ .5 거의 멈춤). 이어 붙이자마자 멈춘 그림이 되지 않게 */
  dull(C, t) { const D = C.dull ||= {}, k = Math.round(t / C.d * 40) % 40; return D[k] ??= (() => { let m = 0; for (const tr of [C.a, C.b]) { let o = null; for (let u = 0; u <= 1.2; u += .15) { const q = pose(tr, (k / 40 * C.d + u) % C.d, [], 0); if (o) m += Math.abs(q.a - o.a) + Math.abs(q.b - o.b) + .5 * Math.abs(q.y - o.y) + 2 * Math.hypot(q.p[0] - o.p[0], q.p[1] - o.p[1], q.x - o.x); o = q; } } return .5 * Math.exp(-m / .5); })(); }
  play(n, who, o = {}) {
    if (n === "rise") { const G0 = this.pair; this.pair = null; const w = who, l = 1 - who; this.solo(w, o.calm ? "docWait" : "cheer", { soft: .7 }); this.solo(l, G0 && /^s/.test(G0.n) ? "lieTap" : "lie", { soft: .5 }); return; }
    let N = n; if (o.tap && PR[n + "T"]) N = n + "T"; if (o.on != null && PR[n + o.on]) N = n + o.on; if (n === "gStruggle" && PR[n + (this.gpos || 0)]) N = n + (this.gpos || 0); if (n === "gStruggleB") N = "gStruggle3";
    const p = PR[N]; if (p) { if (p.pos != null) this.gpos = p.pos; if (p.wall && p.loop) this.wl = N; if (p.stride) this.pm = null; if (this.pair && this.pair.n === N && this.pair.who === who && p.loop) return; const up = (n, w) => /^(s(Tri|Heel)|gButtU)/.test(n) ? 1 - w : w, G0 = this.pair && /^(g[A-Z]|s[A-Z])/.test(this.pair.n) ? this.pair : null, over = G0 && /^(g[A-Z]|s[A-Z])/.test(N) && up(G0.n, G0.who) !== up(N, who), d = over ? .9 : o.slow || (!this.pair && this.S.some(s => s.n === "kd") ? .34 : p.soft); const gr = /^([gw]p?[A-Z]|s[A-Z])/.test(N) && !/^sGuil/.test(N), cn = /^(clinch|clinchPull|cknee|celbow|cupper|cbutt|trip|break)$/.test(N), fl = i => cn ? i !== who && this.south[0] !== this.south[1] : gr && (who ? -1 : 1) * (this.south[i] ? -1 : 1) * (p.far ? -1 : 1) < 0, fa = fl(who), C = flipClip(fa && /^gPound/.test(N) ? PR[N.replace(/[RL](?=\d)/, c => c === "R" ? "L" : "R")] : p, fa, fl(1 - who)); this.pair = { n: N, who, t: p.loop ? this.join(C, who) : 0, C, miss: o.miss, o }; this.hot = [who, 0]; this.soften(0, d); this.soften(1, d); return; }
    if (!CL[n]) return; if (this.pair) { if (!this.pair.C.solo && !["feint", "back"].includes(n)) this.unpair(); else if (this.pair.C.solo) this.unpair(); else return; }
    const s = this.S[who], c = this.clip(who); if (o.lo && c && (c.kind === "hit" && s.t < c.d * .8 || c.kind === "fall" || c.kind === "hurt" && s.t < c.d * .5)) return; if (c && c.kind === "fall" && CL[n].kind !== "fall") return; this.solo(who, n, o);
  }
  solo(i, n, o = {}) { if (n === "cheer") n = this.base[i].cheer || n; /* 같은 주먹도 두 가지 기록을 번갈아 */ if (CL[n + "2"] && (s2 => s2.alt = !s2.alt)(this.S[i])) n += "2"; const s = this.S[i], c = CL[n]; if (c && (c.kind === "fall" || c.kind === "loop")) s.rx = null; else if (s.rx == null && this.F) { const K = this.F[i].keep; s.rx = (i ? -1 : 1) * K.root + K.x + (o.abs ? K.p[0] - ST.p[0] : 0) + this.axis().g / 2; s.wv = 0; } this.soften(i, o.soft || (c ? c.kind === "hit" ? Math.max(c.soft, Math.min(.2, c.h * .8)) : c.soft : .22 + this.tired[i] * .26 /* 지치면 손이 늦게 돌아온다 */)); { const q = CL[s.n]; s.w0 = q && /hit|def|hurt/.test(q.kind) ? s.wN ?? 1 : 1; } s.n = n; s.t = o.t0 || 0; s.o = o; s.ex = 0; if (c && c.kind === "hit") this.hot = [i, c.h]; }
  unpair() { const abs = this.pair && this.pair.C.abs; this.pair = null; for (const i of [0, 1]) { this.stand(i); this.solo(i, "idle", abs ? { abs } : undefined); } }
  /* 얽힌 동작에서 풀렸을 때: 지금 발이 있는 자리에서, 발끝이 향하던 쪽 그대로 선다 */
  stand(i) { const A = this.A || this.axis(), J = this.F && this.F[i], s = this.S[i], W = v => [A.x[0] * v[0] + A.z[0] * v[2], A.x[1] * v[0] + A.z[1] * v[2]]; s.feet = {}; for (const c of ["l", "r"]) { const k = J && J.keep[c + "f"], w = k && W(k), t = J && W(V.sub(J[c + "t"], J[c + "f"])), l = t ? Math.hypot(...t) : 0; s.feet[c] = { p: k ? [A.m[0] + w[0], A.m[1] + w[1]] : this.home(i, c), y: ST[c + "f"][1], sw: null, hw: 0, dir: l > .06 ? [t[0] / l, t[1] / l] : null }; } }
  /* 자리: 케이지 좌표 m. 부르지 않으면 가운데에 가만히 */
  place(p, dt) { for (const i of [0, 1]) { if (dt) for (const k of [0, 1]) this.V[i][k] += ((p[i][k] - this.P[i][k]) / dt - this.V[i][k]) * .3; this.P[i] = [...p[i]]; } }
  /* t초 뒤의 자리. 재생할 때는 갈 길을 이미 알고, 아니면 지금 빠르기로 어림한다 */
  ahead(t) { return !t ? this.P : this.path ? this.path(t) : this.P.map((p, i) => [p[0] + this.V[i][0] * t, p[1] + this.V[i][1] * t]); }
  axis(t = 0) { const [a, b] = this.ahead(t), g = Math.hypot(b[0] - a[0], b[1] - a[1]) || .001, x = [(b[0] - a[0]) / g, (b[1] - a[1]) / g]; return { g: g + this.far, x, z: [-x[1], x[0]], m: [(a[0] + b[0]) / 2 + this.sh[0], (a[1] + b[1]) / 2 + this.sh[1]] }; }
  /* 누운 몸은 길어서, 철망 옆 바닥 싸움은 안쪽으로 당김. 철망에 기댄 동작(C.wall)은 몰린 선수의 등이 철망에 딱 닿게 옮긴다 */
  inside(dt) {
    const [a, b] = this.P, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q = this.pair, r = Math.hypot(...m); let to = [0, 0], T = 3.5;
    if (q && q.C.wall) { const n = panelOf(m), rib = this.body[q.C.pin ? q.who : 1 - q.who].rib, k = (this.cin || CAGE_IN) + LEAN - q.C.wall - .12 * (rib - 1) - (m[0] * n[0] + m[1] * n[1]); to = [n[0] * k, n[1] * k]; T = 7; } else if (q && !/^(c|w|break)/.test(q.n) && r > 2.7 - (this.cin ? CAGE_IN - this.cin : 0)) { const k = (2.7 - (this.cin ? CAGE_IN - this.cin : 0)) / r - 1; to = [m[0] * k, m[1] * k]; }
    /* 끌려가는 빠르기는 1.3m/초까지. 갑자기 미끄러지지 않는다 */
    const D = this.sh.map((v, i) => (to[i] - v) * Math.min(1, dt * T)), l = Math.hypot(...D), k = l > 1.3 * dt ? 1.3 * dt / l : 1; this.sh = this.sh.map((v, i) => v + D[i] * k);
  }
  step(dt) {
    this.clock += dt; for (const i of [0, 1]) this.lung[i] = (this.lung[i] + dt * (BREATH[0] + BREATH[1] * this.tired[i]) / 60) % 1; this.inside(dt);
    if (this.pair) { const q = this.pair, t0 = q.t; q.t += q.C.stride ? this.trod(dt) / q.C.stride * q.C.d : dt; const h = q.C.hit[0]; if (h && !q.miss && t0 < h[0] && q.t >= h[0]) { this.impact(1 - q.who, h[2], q.o.f || h[3]); if (!q.C.b.landP) this.blow(q.who, h[2], q.o.f || h[3]); } for (const i of [0, 1]) { const L = i === q.who ? q.C.a : q.C.b; if (L.landP && t0 < L.landP && q.t >= L.landP) this.thud(i, 1); if (L.landA && t0 < L.landA && q.t >= L.landA) this.thud(i, 0); } if (q.t >= q.C.d) { if (q.C.loop) q.t %= q.C.d; else if (q.C.hold) q.t = q.C.d - .001; else if (q.C.end) this.play(q.C.end, q.n === "sGuil" ? 1 - q.who : q.who, { slow: .3 }); else if (q.C.solo) this.unpair(); else if (q.C.back) typeof q.C.back === "string" ? this.play(q.C.back, q.who, { slow: .3 }) : this.play(this.wl || "wHold", q.C.pin ? 1 - q.who : q.who, { slow: .22 }); else if (/^c/.test(q.n)) this.play("clinch", q.who, { slow: .2 }); else this.play(GLOOP[this.gpos || 0], /^(s(Tri|Heel)|gButtU)/.test(q.n) ? 1 - q.who : q.who, { slow: .25 }); } }
    this.S.forEach((s, i) => { s.age += dt; { const r = Math.min(1, s.age / s.dur); s.soft.k = 1 - ease(r); s.soft.kv = s.dur * r * (1 - r) * (1 - r); const T = Math.max(s.dur, s.durT || 0), q = Math.min(1, s.age / T); s.soft.kt = 1 - ease(q); s.soft.kvt = T * q * (1 - q) * (1 - q); } if (this.pair) return; const c = this.clip(i), t0 = s.t; s.t += dt; if (!c) { s.t %= this.guard[i].at(-1)[0]; } else { if (c.kind === "hit" && t0 < c.h && s.t >= c.h) { if (!s.o?.miss) this.impact(1 - i, c.part, s.o?.f || .6); if (!s.o?.miss || /block|check|parry/.test(s.o.df || "")) this.blow(i, c.part, s.o?.f || .6, s.o?.miss ? s.o.df : ""); } if (c.kind === "fall" && c.tr.landP) { if (t0 < c.tr.landP && s.t >= c.tr.landP) this.thud(i, 1); if (t0 < c.tr.landA && s.t >= c.tr.landA) this.thud(i, 0); } if (s.t >= c.d) { if (c.kind === "loop") s.t %= c.d; else if (c.kind === "fall") s.t = c.d; else this.solo(i, "idle"); } } });
    if (this.F && this.A) this.cut.forEach((k, i) => { if (k > .12 && this.rnd() < dt * k * 2.2) this.drip(this.F[i].hed, .008 + this.rnd() * .014); });
    this.S.forEach((s, i) => s.pl = this.aim(i)); this.alarm(dt); if (!this.pair) { this.fake(dt); this.feet(dt); this.turnFeet(dt); } this.weigh(dt); this.sway(dt); this.jar(dt); this.S.forEach((s, i) => s.go = this.pair || !s.feet ? null : this.gaitOf(i, dt)); { const g = this.pair && /^(g[A-Z]|s[A-Z])/.test(this.pair.n) ? 1 : 0; for (const s of this.S) { s.lk ||= 0; follow(s, "lk", g, dt, .22); } } if (this.fx) { this.fx.k += dt / .24; if (this.fx.k >= 1) this.fx = null; } if (this.wets.length) this.wets = this.wets.filter(w => (w.t += dt) < .72); if (this.wq.length) { for (const w of this.wq) this.wet(w); this.wq = []; }
  }
  /* 붙어서 옮겨 간 거리 m. 걸음이 바닥에서 미끄러지지 않게 이만큼만 발을 놀린다 */
  trod(dt) { const [a, b] = this.P, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], o = this.pm; this.pm = m; return o && dt ? Math.min(.1, Math.hypot(m[0] - o[0], m[1] - o[1])) : 0; }
  /* 철망이 휘는 자리와 깊이 m: 등을 기대면 조금, 부딪히는 순간에는 깊게 휘었다가 출렁인다 */
  lean() { const q = this.pair; if (!q || !q.C.wall || q.C.solo) return null; const [a, b] = this.P, n = panelOf([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), m = this.axis().m, k = q.C.bump ? q.t - (q.C.bump > .3 ? q.C.bump : .04) : -1, d = LEAN + (k > 0 ? .085 * Math.exp(-k * 5) * Math.cos(k * 17) : 0); return { p: [m[0] + n[0] * .6, m[1] + n[1] * .6], n, d, y: /^g/.test(q.n) || q.n === "wTake" && q.t > .8 ? .5 : 1.12 }; }
  impact(i, part, f) { const blood = part === "head" && this.cut[i] > .05; this.fx = { i, part, f, k: 0 }; this.wq.push({ i, part, f, blood: blood ? this.cut[i] : 0 }); this.beat = true; if (blood && this.F && f > .5) for (let k = 0; k < 4; k++) this.drip(this.F[i].hed, .006 + this.rnd() * .012, .3); }
  /* 땀: 맞은 자리에서 튀어 떨어지는 물방울. 셀수록, 지쳐서 젖었을수록 많다. 찢어진 얼굴에서는 피가 섞인다 (at 맞은 자리, u 주먹이 간 쪽) */
  wet({ i, part, f, u, blood, at }) {
    const A = this.A, J = this.F && this.F[i]; if (!A || !J) return; const head = part === "head", d = i ? -1 : 1, D = u || [-d, .1, 0], skin = head || at ? 0 : /calf|knee|thi/.test(part) ? .05 : .13, o = V.add(at || J[part] || J.hed, D, -skin), to = skin ? -.6 : .7, g = clamp((f - .25) / .95, 0, 1), n = Math.round((head ? 16 + 62 * g ** 1.3 : part === "guard" ? 4 + 5 * g : 6 + 13 * g) * (.8 + .45 * (this.tired[i] || 0))), r = head ? .112 : .06, L = [];
    let z = this.wn = ((this.wn || 7) * 48271) % 2147483647; const R = () => (z = z * 48271 % 2147483647) / 2147483647;
    for (let k = 0; k < n; k++) {
      const a = R() * 6.283, y = R() * 2 - 1, q = Math.sqrt(1 - y * y), e = V.nor([q * Math.cos(a) + D[0] * to, y + .5 + D[1] * .3, (q * Math.sin(a) + D[2] * to) * .4]), s = (.35 + 3.1 * R() ** 2) * (.5 + .75 * g), b = (.2 + 1.1 * R()) * (.4 + .9 * g) * (skin ? -.4 : 1), p = V.add(o, e, r), v = [e[0] * s + D[0] * b, e[1] * s + D[1] * b * .5 + .45, e[2] * s + D[2] * b], h = R();
      L.push({ p: [A.m[0] + A.x[0] * p[0] + A.z[0] * p[2], p[1], A.m[1] + A.x[1] * p[0] + A.z[1] * p[2]], v: [A.x[0] * v[0] + A.z[0] * v[2], v[1], A.x[1] * v[0] + A.z[1] * v[2]], T: .24 + .46 * R(), z: h < .66 ? 0 : h < .93 ? 1 : 2, red: R() < Math.min(.55, (blood || 0) * 1.1) ? 1 : 0, bk: 1 });
    }
    this.wets.push({ t: 0, L });
  }
  /* 떠 있는 물방울을 굵기 · 색 · 앞뒤 · 옅어진 정도로 묶는다. 공기에 밀려 느려지면서 떨어진다 */
  sprays() {
    const A = this.A, G = {}, c = 2.4, at = (d, t) => { const e = (1 - Math.exp(-c * t)) / c, x = d.p[0] + d.v[0] * e - A.m[0], z = d.p[2] + d.v[2] * e - A.m[1]; return [x * A.x[0] + z * A.x[1], d.p[1] + (d.v[1] + 9.8 / c) * e - 9.8 * t / c, x * A.z[0] + z * A.z[1]]; };
    for (const w of this.wets) for (const d of w.L) { if (w.t >= d.T) continue; const p = at(d, w.t); if (p[1] < .015) continue; const a = Math.min(3, Math.ceil((1 - w.t / d.T) * 4)); (G[[d.z, d.red, d.bk, a]] ||= { z: d.z, red: d.red, bk: d.bk, a: a / 3, L: [] }).L.push([at(d, Math.max(0, w.t - .01)), p]); }
    return Object.values(G);
  }
  /* 몸이 얻은 빠르기 v (m/s, 짝 좌표) 를 그 자리에 더한다. at: h 머리, c 가슴, p 골반, a 가린 팔 */
  bump(i, at, v, k = 1) { const s = this.S[i], b = s.bp ||= Object.fromEntries(Object.entries(JAR).map(([n, [w, z]]) => [n, { x: [0, 0, 0], v: [0, 0, 0], w, z }])); b[at].v = V.add(b[at].v, v, k); }
  /* 한 방: 때린 팔다리의 무게 × 빠르기가 맞은 몸으로 넘어간다. 막으면 가린 팔을 지나 덜 넘어간다 (j 때린 쪽) */
  blow(j, part, f, df) {
    const F = this.F, vs = this.S[j].ends, i = 1 - j; if (!F || !F[0] || !F[1] || !vs) return; const J = F[j], K = F[i], q = K[part] || K.hed, pr = this.pair, n = pr ? pr.n : this.S[j].n, c = pr ? null : CL[n], hk = c && (c.hk || HAND[n] || "rf"); let k = c ? c.hdb ? "hed" : c.elb ? "re" : c.knee ? "rk" : hk : "", e = 9;
    if (/^(cb|wB|wpB)utt$/.test(n)) k = "hed"; /* 이마로 받았다 */
    if (!k) for (const m of ENDS) { const d = V.len(V.sub(J[m], q)); if (d < e) { e = d; k = m; } }
    const v = vs[k], sp = V.len(v); if (sp < .5) return; const M = kgOf(this.f[i]) / 77, to = V.sub(K.pel, J.pel); to[1] = 0; const low = pr && /^[gs][A-Z]/.test(pr.n), /* 오른손은 오른쪽에서 왼쪽으로 지나간다 */ side = k === "hed" ? [0, 0, 0] : V.nor(V.sub(J[k[0] === "l" ? "rs" : "ls"], J[k[0] + "s"])), d0 = V.nor(low ? V.add(V.mul(v, 1 / sp), side, .7) : V.add(V.mul(v, 1 / sp), V.nor(to), .6)), /* 바닥에 눌린 머리는 더 내려갈 데가 없다: 옆으로 휙 돌아가며 살짝 튄다 */ dir = low && d0[1] < 0 && K.hed[1] < .3 ? V.nor([d0[0] + side[0] * .5, -.3 * d0[1], d0[2] + side[2] * .5]) : d0, teep = /^(teep|obl)/.test(n) ? 2.2 : 1, I = HEFT[k[1]] * Math.min(sp, 13) * teep * (.5 + .8 * f), go = (at, w, mx) => this.bump(i, at, dir, clamp(I * w / M, -mx, mx));
    { const w = this.wq.find(w => w.i === i && !w.u); if (w && !df) w.u = dir; else if (df) this.wq.push({ i, part: "guard", f, u: dir, at: /calf|leg|knee/.test(part) ? q : V.lerp(J[k], q, .35) }); }
    if (df && /calf|leg|knee/.test(part)) { go("p", .009, .7); return; } if (df) { go("a", .13, 3.4); go("h", .055, 1.9); go("c", .014, 1.7); go("p", .008, 1.4); return; }
    if (part === "head" && low) { /* 바닥에서는 주먹의 빠르기가 비슷해서 맞은 세기로 정한다: 보통 한 방 2m/s, 가장 센 한 방 3.8m/s */ const u = clamp((f - .3) / .9, 0, 1), z = .7 + 3.1 * u, h = z * .9; this.bump(i, "h", dir, h); this.bump(i, "c", dir, .17 * z); this.bump(i, "a", dir, .32 * z); const b = this.S[i].bp; b.h.w = 15 - 4.5 * u; /* 세게 맞을수록 고개가 늦게 돌아온다 */ if (K.hu && K.hn) this.bump(i, "t", [Math.sign(V.dot(V.cross(K.hu, K.hn), V.add(dir, side))) || 1, 0, 0], 2 + 19 * u); return; }
    if (part === "head") { if (pr) go("h", .06, 3.6); go("c", .01, .9); go("p", .004, .4); } else if (/calf|leg|knee/.test(part)) go("p", .008, .8); else { go("c", k[1] === "k" ? -.006 : .016, 1.5); go("p", teep > 1 ? .017 : .013, 2.3); if (teep > 1) this.S[i].bp.p.w = 4.6; }
  }
  /* 바닥에 떨어지는 순간: 떨어지던 빠르기만큼 튀고, 머리와 팔은 한 박자 늦게 바닥을 친다 */
  thud(i, hip) { const s = this.S[i], v = s.fall || 0; if (v < .4) return; if (hip) { this.bump(i, "p", [0, .15 * v, 0]); this.bump(i, "h", [0, -.35 * v, 0]); } else { this.bump(i, "c", [0, .3 * v, 0]); this.bump(i, "h", [0, -.7 * v, 0]); this.bump(i, "p", [0, .13 * v, 0]); } }
  /* 밀린 몸은 목, 허리, 다리 힘으로 돌아온다. 머리는 바닥을 뚫지 못하고 튄다 */
  jar(dt) {
    if (!dt) return; const n = Math.ceil(dt / .006), h = dt / n; this.S.forEach((s, i) => { const b = s.bp, J = this.F && this.F[i]; if (!b) return; let e = 0; const y0 = J ? J.hed[1] - (b.y || 0) : 1;
      for (let m = 0; m < n; m++) { for (const k in JAR) { const q = b[k]; for (const j of [0, 1, 2]) { q.v[j] -= (q.w * q.w * q.x[j] + 2 * q.z * q.w * q.v[j]) * h; q.x[j] += q.v[j] * h; } } const y = y0 + b.p.x[1] + 1.4 * b.c.x[1] + b.h.x[1]; if (y < .115 && b.h.v[1] < 0) { b.h.v[1] *= -.45; b.h.x[1] += Math.min(.02, .115 - y); } }
      b.y = b.p.x[1] + 1.4 * b.c.x[1] + b.h.x[1]; for (const k in JAR) e += V.len(b[k].v) + 12 * V.len(b[k].x); if (e < .03) s.bp = null; });
  }
  /* 바닥 한 방의 세기를 자세에 싣는다: 때리는 쪽은 감는 크기, 맞는 쪽은 맞은 뒤 흔들리는 크기. 닿는 순간과 처음, 끝 자세는 그대로다 */
  force(P, q, i, t) {
    const h = q.C.hit[0], me = i === q.who; if (!P || !h || q.miss || h[2] !== "head" || !/^g/.test(q.n) || (me ? t >= h[0] : t <= h[0])) return P;
    const f = q.o.f || h[3], k = me ? clamp(.72 + (f - .3) * .7, .72, 1.25) - 1 : clamp(.5 + (f - .3) * .95, .5, 1.25) - 1, tr = me ? q.C.a : q.C.b, t0 = me ? 0 : h[0], t1 = me ? h[0] : q.C.d - .001, E = (q.ends ||= [])[i] ||= [pose(tr, t0, [], i), pose(tr, t1, me ? q.C.hit : [], i)], e = ease((t - t0) / (t1 - t0)), sw = (v, a, b) => v + (v - a - (b - a) * e) * k;
    for (const n of ["a", "b", "y", "c", "v"]) P[n] = sw(P[n], E[0][n], E[1][n]); for (const n of ["p", "h"]) P[n] = P[n].map((v, j) => sw(v, E[0][n][j], E[1][n][j])); return P;
  }
  /* 밀린 만큼을 자세에 얹는다 */
  shove(i, P) {
    const b = this.S[i].bp, J = this.F && this.F[i]; if (!b || !J || !P) return; const D = V.dot, L = LEN.spine * J.Q.tor, A = J.raw.a, B = J.raw.b, m = J.m, c = b.c.x, h = b.h.x, p = b.p.x, a = b.a.x, ca = Math.cos(A), sa = Math.sin(A);
    P.p = [P.p[0] + D(p, J.Fw), P.p[1] + p[1], P.p[2] + D(p, J.Sw) * m]; P.a += clamp((D(c, J.Fw) * ca - c[1] * sa * Math.cos(B)) / L, -.32, .32); P.b += clamp((D(c, J.Sw) * m * Math.cos(B) - c[1] * ca * Math.sin(B)) / L, -.32, .32);
    P.h = [P.h[0] + clamp(D(h, J.hb), -.12, .12), P.h[1] + clamp(D(h, J.hS) * m, -.12, .12)]; P.sk = (P.sk || 0) - clamp(D(h, J.hu0) / .055, -1, 1);
    if (Math.abs(a[0]) + Math.abs(a[1]) + Math.abs(a[2]) > .002) { const o = [D(a, J.n) / J.Q.arm, D(a, J.u), D(a, J.s) * m]; P.K = P.K.map(q => { const r = { ...q }; for (const k of ["lh", "rh"]) if (Array.isArray(q[k])) r[k] = V.add(q[k], o); return r; }); }
  }
  /* 팔다리 끝과 몸이 움직이는 빠르기 m/s. 몸과 몸이 부딪히면 다가오던 빠르기를 무게대로 나눠 갖는다 */
  gauge(F) {
    if (!F[0] || !F[1]) return; const h = this.clock - (this.gt ?? this.clock), o = this.gf; if (o && h <= 0) return; this.gt = this.clock; const at = F.map(J => { const r = { pel: J.pel, che: J.che, hed: J.hed }; for (const k of ENDS) r[k] = J[k]; return r; }); this.gf = at; if (!o || h > .1) return;
    this.S.forEach((s, i) => { const e0 = s.ends || {}; s.ends = {}; for (const k in at[i]) { const v = V.mul(V.sub(at[i][k], o[i][k]), 1 / h), u = e0[k] && V.mul(e0[k], Math.exp(-h / .05)); /* 닿기 직전에 느려져도 실린 힘은 남아 있다 */ s.ends[k] = u && k !== "pel" && k !== "che" && V.len(u) > V.len(v) ? u : v; } const y = -Math.min(s.ends.pel[1], s.ends.che[1]); s.fall = Math.max(y, (s.fall || 0) * Math.exp(-h / .05)); });
    const q = this.pair; if (q && /^[gs][A-Z]/.test(q.n) && !/^sGuil/.test(q.n) || (q ? /^(cb|wB|wpB)utt$/.test(q.n) : this.S.some(s => CL[s.n] && CL[s.n].hdb && s.t < .5)) /* 이마로 받는 힘은 blow 가 넘긴다 */) { this.near = null; return; }
    /* 가장 가까운 두 곳: 몸통 · 머리 · 허벅지 */ const seg = J => [[J.pel, J.che, .115 * J.Q.rib, 0], [J.che, J.hed, .09, 1], [J.lhip, J.lk, .08, 2], [J.rhip, J.rk, .08, 2]], X = seg(F[0]), Y = seg(F[1]); let g = 9, w = null; X.forEach((a, m) => Y.forEach((b, n) => { if (m > 1 && n > 1) return; const d = nearSeg(a[0], a[1], b[0], b[1]) - a[2] - b[2]; if (d < g) { g = d; w = { a: a[3] ? a[3] === 1 ? 1 : 0 : NR[0], b: b[3] ? b[3] === 1 ? 1 : 0 : NR[1], n: V.nor([NR[2], NR[3], NR[4]]) }; } }));
    const N = this.near; this.near = { g, v: N ? Math.max((N.g - g) / h, N.v * Math.exp(-h / .06)) : 0, at: N ? N.at : -9 }; const v = Math.min(3.2, this.near.v); if (!N || g > .02 || v < .7 || this.clock - N.at < .45) return; this.near.at = this.clock;
    const m = [0, 1].map(i => kgOf(this.f[i])), T = m[0] + m[1]; [0, 1].forEach(i => { const u = V.mul(w.n, (i ? -1 : 1) * v * m[1 - i] / T * 1.1), s = i ? w.b : w.a; u[1] *= .4; this.bump(i, "p", u, 1 - .55 * s); this.bump(i, "c", u, s > .5 ? .8 * s : -.45); this.bump(i, "h", u, -.35); });
  }
  rnd() { this.dr = (this.dr * 16807) % 2147483647; return this.dr / 2147483647; }
  /* 바닥에 떨어지는 핏방울 (케이지 좌표) */
  drip(p, r, w = .1) { const A = this.A, x = p[0] + (this.rnd() - .5) * w * 2, z = p[2] + (this.rnd() - .5) * w * 2; this.drops.push(this.yc ? [x + this.yc.x, z, r, 1] : [A.m[0] + A.x[0] * x + A.z[0] * z, A.m[1] + A.x[1] * x + A.z[1] * z, r]); if (this.drops.length > 140) this.drops.shift(); }
  /* 치는 동안 몸을 얼마나 밀어 넣었나 (0~1) */
  into(c, t) { return t <= 0 ? 0 : t < c.h ? ease(t / c.h) : t < c.h + .04 ? 1 : 1 - ease(Math.min(1, (t - c.h - .04) / Math.max(.05, c.d - c.h - .04))); }
  /* 몸을 h 만큼 높인다. 뛰어올라 치는 무릎은 뜬 발도 같이 */
  lift(P, c, h) { P.p = [P.p[0], P.p[1] + h, P.p[2]]; if (c.knee) P.K = P.K.map(q => { const o = { ...q }; for (const k of ["lf", "rf"]) if (q[k] && q[k].g && q[k].g[1] > .3) o[k] = { ...q[k], g: [q[k].g[0], q[k].g[1] + h, q[k].g[2]] }; return o; }); }
  /* t초 뒤에 몸이 앞으로(+) 얼마나 가 있을까 */
  rootOf(i, t, A) { const N = this.axis(t), d = i ? -1 : 1, a = N.m[0] - A.m[0] - (N.x[0] * N.g - A.x[0] * A.g) / 2 * d, b = N.m[1] - A.m[1] - (N.x[1] * N.g - A.x[1] * A.g) / 2 * d; return (a * A.x[0] + b * A.x[1]) * d; }
  /* 이번 공격에서 앞발이 내디딜 거리: 맞는 순간의 거리 - 팔다리가 닿는 거리 */
  lunge(i, n, t) { const J = this.F && this.F[1 - i], d = i ? -1 : 1, s = this.S[i]; if (J && s.dc !== this.clock) { const K = legK(n), o = this.S[1 - i], oc = this.clip(1 - i), /* 상대도 치러 들어오는 중이면 그만큼 미리 셈한다 */ come = K && o.pl && o.rx != null ? clamp(o.pl.x - o.rx, 0, .6) * clamp(t / Math.max(.05, o.pl.t), 0, 1) : 0, v = clamp((J[CL[n].part][0] - J.raw.root) * d - this.nom[i][n] - come + (K ? KNEAR[bare(n)] ?? -.08 : 0), K ? -.6 : -.25, K ? .2 : .3), h = this.clock - (s.dc ?? -9); if (s.dn0 === n && h < .1) follow(s, "dv", v, h, .09); else { s.dv = v; s.dvV = 0; } s.dc = this.clock; s.dn0 = n; } return clamp(this.axis(Math.max(0, t)).g + (s.dv || 0) - this.need[i][n], legK(n) ? -.75 : -.3, CL[n].elb || CL[n].hdb ? .62 : .5); }
  /* 발이 t초 뒤에 있어야 할 자리. 가만히 서 있을 때도 걸음 폭을 조금씩 바꾼다 */
  home(i, c, t = 0, flat) {
    const s = this.S[i], p = flat ? null : s.pl, cl = this.clip(i), f = c === "l", A = this.axis(p && (f || p.own) ? p.t : t), m = this.south[i] ? -1 : 1, d = i ? -1 : 1, Q = this.body[i], b0 = ST[c + "f"], W = this.base[i].feet, k = f ? 1 : -1, w = (this.clock + t) * 1.7 + i * 5.1 + (f ? 0 : 2.3), idle = s.iw;
    let sh = 0, bx = (b0[0] - .085 + W[0] * k) * Q.leg /* 몸은 두 발 가운데보다 살짝 앞발 쪽에 */, bz = b0[2] + W[1] * k; if (p) { if (p.own && p.sup && !p.kf.includes(c)) { bx = p.sup[0] * Q.leg; bz = p.sup[2]; sh = p.x; } else if (!p.own) sh = f ? p.x + p.hx : p.x * .5; } else if (!flat && cl && cl.kind === "hit" && s.t >= cl.h) sh = (s.lgf || 0) * (1 - ease(clamp((s.t + t - cl.h - .1) / .24, 0, 1))) * (f ? 1 : .5);
    if (p) s.lgf = p.x + (p.own ? 0 : p.hx);
    const x = d * (-A.g / 2 - (Q.arm - 1) * (Q.arm < 1 ? 1.2 : .42) + bx + idle * (.045 * Math.sin(w) + .025 * Math.sin(w * 1.63 + 1)) + (f && s.fk ? s.fk.fx : 0) + sh), z = -d * (bz + idle * .025 * Math.sin(w * .71 + .7)) * m;
    const q = [A.m[0] + A.x[0] * x + A.z[0] * z, A.m[1] + A.x[1] * x + A.z[1] * z]; if (q[0] * q[0] + q[1] * q[1] > (this.cin ? (this.cin - .395) ** 2 : 15)) for (let k = 0; k < 2; k++) { const n = panelOf(q), v = q[0] * n[0] + q[1] * n[1] - (this.cin || CAGE_IN) + .13; if (v > 0) { q[0] -= n[0] * v; q[1] -= n[1] * v; } } return q;
  }
  /* 발은 골반에서 다리가 편하게 닿는 데까지만 나간다. 몸이 따라오면 그만큼 더 나간다 */
  within(i, c, p, bk = .62, fr = .54, t = 0) { const J = this.F && this.F[i], A = this.A; if (!J || !A) return p; const d = i ? -1 : 1, w = [A.m[0] + A.x[0] * J.pel[0], A.m[1] + A.x[1] * J.pel[0]]; if (t) { /* t초 뒤 골반 */ const M = this.axis(t), N = this.axis(); for (const k of [0, 1]) w[k] += M.m[k] - N.m[k] - (M.x[k] * M.g - N.x[k] * N.g) / 2 * d; } const r = ((p[0] - w[0]) * A.x[0] + (p[1] - w[1]) * A.x[1]) * d, L = this.body[i].leg, k = clamp(r, -bk * L, fr * L) - r; return k ? [p[0] + A.x[0] * k * d, p[1] + A.x[1] * k * d] : p; }
  /* 발이 골반보다 다리 길이의 몇 배만큼 앞에 있나 */
  footAt(i, p) { const J = this.F && this.F[i], A = this.A; if (!J || !A) return 0; const w = [A.m[0] + A.x[0] * J.pel[0], A.m[1] + A.x[1] * J.pel[0]]; return ((p[0] - w[0]) * A.x[0] + (p[1] - w[1]) * A.x[1]) * (i ? -1 : 1) / this.body[i].leg; }
  apart(i, c, p) { const s = this.S[i], q = s.pl; if (q && q.own) return p; const A = this.A || this.axis(), d = i ? -1 : 1, o = s.feet[c === "l" ? "r" : "l"], z = o.sw && o.sw.x != null ? [o.sw.x, o.sw.y] : o.p, r = ((p[0] - z[0]) * A.x[0] + (p[1] - z[1]) * A.x[1]) * d, W = (.52 + this.base[i].feet[0] * 2) * this.body[i].leg * .66, k = c === "l" ? Math.max(0, W - r) : Math.min(0, -W - r); return k ? [p[0] + A.x[0] * k * d, p[1] + A.x[1] * k * d] : p; }
  liftOf(i, c, fw, sp, w) { const q = STEPUP[(fw < 0 ? "b" : "f") + c], z = clamp((sp - .7) / .9, 0, 1), L = Math.hypot((w.x ?? w.a[0]) - w.a[0], (w.y ?? w.a[1]) - w.a[1]); w.lf ??= .8 + (this.base[i].lift - .05) * 6; return (q[0] + q[1] * z) * clamp(L / .4, .35, 1.25) * w.lf; }
  /* 걸음에 맞춰 온몸이 움직이는 몫 (사람 기록). 지금 뜬 발과 그 뒤로 지난 시간에서 한 바퀴 가운데 어디인지 안다 */
  gaitOf(i, dt) {
    const s = this.S[i], G = MOCAP.loco.gait, A = this.A || this.axis(), v = this.V[i], sp = Math.hypot(...v), fw = (v[0] * A.x[0] + v[1] * A.x[1]) * (i ? -1 : 1), q = s.gt ||= { w: 0, z: 0, d: fw < 0 ? -1 : 1, o: Array(16).fill(0) }, f = s.feet, sw = f && (f.l.sw ? "l" : f.r.sw ? "r" : ""), since = this.clock - (s.stepT ?? -9);
    if (!sw || !q.k) q.d = Math.abs(fw) > .12 ? Math.sign(fw) : q.d; if (s.stepT !== q.t0) { q.t0 = s.stepT; q.k = s.stepC; const u = f && s.stepC && f[s.stepC].sw; q.T = u ? u.T * 1.36 : .42; q.len = clamp((u ? Math.max(sp * q.T * 1.25, .1) : .3) / .55, .2, 1.15); }
    const on = q.k && since < q.T * 1.15 ? 1 : 0; follow(q, "w", on * (q.len || 0), dt, on ? .07 : .13); follow(q, "z", clamp((sp - .8) / .8, 0, 1), dt, .15); if (q.w < .003 || !q.k) return null;
    const u = Math.min(1, since / q.T) + ((q.k === "l") === (q.d > 0) ? 0 : 1), M = q.d > 0 ? [G.adv, G.qadv] : [G.ret, G.qret], x = locoAt(M[0], u * 8, 1), y = locoAt(M[1], u * 8, 1);
    /* 걸음이 갑자기 바뀌어도 몸은 부드럽게 따라간다 */ for (let j = 0; j < 16; j++) follow(q.o, j, x[j] + (y[j] - x[j]) * q.z, dt, .045); return q.o.map(p => p * q.w);
  }
  /* 가만히 서 있을 때의 잔움직임 (사람 기록): 통통 뛰는 선수와 차분한 선수 */
  restOf(i) { const B = this.base[i], R = MOCAP.loco.rest, hop = B.hop > .012 ? 1 : 0, [h, M] = hop ? R.hop : R.calm, t = (this.clock + i * 3.7 + (B.air ? B.air[2] : 0)) * (hop ? clamp(B.hz / 2.15, .85, 1.2) : (B.fidget || [1, 1])[1]); return { hop, o: locoAt(M, t / h, 1) }; }
  loco(P, o, k, hand = 1) { const m = GAITK[0] * k; P.a += o[0] * m; P.b += o[1] * m; P.y += o[2] * m; P.t += o[3] * m; P.v += o[4] * m * GAITK[1]; P.h = [P.h[0] + o[5] * m, P.h[1] + o[6] * m]; P.p = [P.p[0] + o[7] * m * .7, P.p[1] + o[8] * m, P.p[2] + o[9] * m * GAITK[2]]; const H = m * hand; return { lh: [o[10] * H, o[11] * H, o[12] * H], rh: [o[13] * H, o[14] * H * .8, o[15] * H] }; }
  /* 걸음: 갈 곳을 내다보고 발이 먼저 나간다. 앞으로 갈 때는 앞발, 뒤로 빠질 때는 뒷발부터. 두 발을 옮기고 나면 잠깐 버틴다 */
  feet(dt) {
    const A = this.axis(); this.S.forEach((s, i) => {
      const cl = this.clip(i), B = this.base[i]; if (cl && cl.kind === "fall") { s.feet = null; return; }
      if (!s.feet) this.stand(i);
      const hit = cl && cl.kind === "hit", own = cl && cl.own && s.t < cl.d - .12, v = this.V[i], sp = Math.hypot(...v), fw = (v[0] * A.x[0] + v[1] * A.x[1]) * (i ? -1 : 1), T = clamp(TS[0] - sp * TS[1], TS[2], TS[0]) * (.6 + .4 * B.T), tk = this.tired[i], hold = clamp(.07 + sp * .13, .07, .21);
      for (const c of ["l", "r"]) { const f = s.feet[c]; const lp = s.pl && !s.pl.own && c === "l"; if (f.sw) { const w = f.sw; if (lp && !w.q && s.pl.t > .12 && s.pl.t < .3) { w.a = [...f.p]; w.y0 = f.y - ST.lf[1]; w.t = 0; w.T = clamp(s.pl.t - .06, .11, .24); w.q = true; w.r0 = w.b0 = null; w.h = Math.min(w.h, .6); w.x = w.y = null; } w.t += dt; const k = Math.min(1, w.t / w.T), g0 = this.apart(i, c, this.home(i, c, Math.max(0, w.T - w.t) + hold)), g = w.q ? g0 : this.within(i, c, g0, 0.5, 0.5, Math.max(0, w.T - w.t) + hold * .6), late = w.x != null && k > (w.q ? .8 : .66), to = late ? [w.x, w.y] /* 내려놓을 자리는 정해졌다: 닿기 전에 발이 느려진다 */ : [w.x == null ? (w.x = g[0]) : follow(w, "x", g[0], dt, .06), w.y == null ? (w.y = g[1]) : follow(w, "y", g[1], dt, .06)]; const o0 = f.p, kk = minJerk(w.q ? k ** .75 : k); f.p = [w.a[0] + (to[0] - w.a[0]) * kk, w.a[1] + (to[1] - w.a[1]) * kk]; if (w.q) { w.r0 ??= clamp(this.footAt(i, w.a), .3, 1); w.b0 ??= Math.max(.62, -this.footAt(i, w.a)); f.p = this.within(i, c, f.p, w.b0 + (.62 - w.b0) * k, w.r0 + (.62 - w.r0) * k); } /* 발도 초속 6.5m보다 빨리 날아가지는 못한다 */ const fv = Math.hypot(f.p[0] - o0[0], f.p[1] - o0[1]), slowF = fv > 6.5 * dt; if (slowF) f.p = [0, 1].map(z => o0[z] + (f.p[z] - o0[z]) * 6.5 * dt / fv); /* 무릎이 먼저 나가고 발은 마지막에 뻗는다 */; f.y = ST[c + "f"][1] + Math.sin((w.q ? ease(k) : c === "r" ? k ** .85 : k) * Math.PI) * (w.q ? B.lift * w.h : this.liftOf(i, c, fw, sp, w)) * (w.q ? 1 : 1 - .6 * tk) /* 지치면 발을 거의 끌며 옮긴다 */ + (w.y0 || 0) * (1 - ease(k)); if (k >= 1 && !slowF) { f.sw = null; f.y = ST[c + "f"][1]; } } const h = this.home(i, c); f.e = Math.hypot(h[0] - f.p[0], h[1] - f.p[1]); }
      for (const c of ["l", "r"]) s.feet[c].free = !!(own && (cl.kf || "").includes(c) && !(cl.kind === "hit" && cl.kf.length < 2 && s.t < cl.h * .32)), s.feet[c].fix = !!(own && cl.sup && !cl.kf.includes(c)); /* 몸이 멀리 나가면 남은 발은 바닥에 끌리지 않고, 낮게 떠서 따라붙는다 */ if (!own) for (const c of ["l", "r"]) { const f = s.feet[c]; if (f.sw) continue; const q = this.within(i, c, f.p, 0.52, 0.56), o = s.feet[c === "l" ? "r" : "l"].sw, u = Math.hypot(q[0] - f.p[0], q[1] - f.p[1]); /* 두 발이 한꺼번에 뜨지 않게: 다른 발이 딛고 나서 */ if (u > (o && o.t / o.T < .55 ? .1 : .004)) { s.stepT = this.clock; s.stepC = c; f.sw = { a: [...f.p], t: 0, T: clamp(.24 - sp * .02, .17, .22), h: .55, low: 1 }; } }
      if (own) { /* 차는 동안에는 디딘 발은 그대로, 찬 발은 내려놓을 자리로 */ for (const c of cl.kf || "") { const f = s.feet[c]; if (cl.mo && cl.dn) { /* 기록대로 차는 발: 뗄 때까지는 그 자리, 그다음은 골반 밑에 내려놓을 자리로 */ const J = this.F && this.F[i], L = this.body[i].leg, b = ST[c + "f"], W = this.base[i].feet, k = c === "l" ? 1 : -1, d = i ? -1 : 1; if (f.sw) f.sw = null; f.y = b[1]; if (s.t > cl.up + .1 && s.t < cl.dn && J) { const x = J.pel[0] + d * (b[0] - .04 + W[0] * k) * L, z = J.pel[2] - d * (b[2] + W[1] * k) * (this.south[i] ? -1 : 1), q = 1 - Math.exp(-dt / .05); f.p = [f.p[0] + (A.m[0] + A.x[0] * x + A.z[0] * z - f.p[0]) * q, f.p[1] + (A.m[1] + A.x[1] * x + A.z[1] * z - f.p[1]) * q]; } continue; } if (s.t < cl.h * .32) continue; const h = this.home(i, c), q = 1 - Math.exp(-dt / .05); f.p = [f.p[0] + (h[0] - f.p[0]) * q, f.p[1] + (h[1] - f.p[1]) * q]; f.sw = null; f.y = ST[c + "f"][1] + .09 * Math.sin(Math.PI * clamp((s.t - cl.h * .32) / (cl.h * .63), 0, 1)); } for (const c of ["l", "r"]) { const f = s.feet[c]; if ((cl.kf || "").includes(c) || f.sw || !s.pl || s.pl.t < .14 || !cl.sup) continue; const h = this.home(i, c, .15), e = Math.hypot(h[0] - f.p[0], h[1] - f.p[1]); if (e > .06) { s.stepT = this.clock; s.stepC = c; f.sw = { a: [...f.p], t: 0, T: clamp(s.pl.t - .08, .1, .17), h: clamp(.5 + e * 2, .6, 1.3) }; } } return; }
      const L = s.feet.l, R = s.feet.r, sw = L.sw || R.sw, go = this.rootOf(i, T + hold, A), lead = go > .08 ? "l" : go < -.08 ? "r" : "", again = lead && this.clock - (s.stepT ?? -9) < .3 && s.stepC === lead, near = Math.min(.06, T), rest = this.clock - (s.stepT ?? -9); let far = null, fd = 0, fe = 0;
      for (const c of ["l", "r"]) { const f = s.feet[c]; if (f.sw || c === "r" && (hit && s.t < cl.h + .05 || s.pl && !s.pl.own && (L.sw || s.pl.t < .1))) continue; /* 치는 동안 뒷발은 바닥을 밀고 있다 */ const at = t => { const h = this.within(i, c, this.apart(i, c, this.home(i, c, t)), 0.5, 0.5, t); return Math.hypot(h[0] - f.p[0], h[1] - f.p[1]); }, e = at(T + hold); if (c === "l" && (e < .25 && s.pl && !s.pl.own && s.pl.t < .17 || hit && s.t < cl.h + .1 && at(near) < .3)) continue;
        /* 지금 어긋난 만큼이 한 걸음 값이 될 때까지 발은 바닥에 붙어 있다 */ const quick = s.pl && !s.pl.own && c === "l" && s.pl.t < .3, urge = quick ? (e > .05 ? 9 : 0) : hit ? e / .09 : Math.max(at(near) / clamp(TS[3] + sp * .08, TS[3], .27), e / clamp(TS[4] + sp * .22, TS[4], .54)) + (lead === c && !again ? .2 : 0); if (urge > fd) { fd = urge; fe = e; far = c; } }
      if (far && fd > (rest < .22 && !s.pl && !hit ? 1.25 : 1) && (!sw || sw.t / sw.T > (sp > 1 || hit || s.pl ? .62 : .95) || fe > .44)) s.stepT = this.clock, s.stepC = far, s.feet[far].sw = { a: [...s.feet[far].p], t: 0, q: s.pl && far === "l" && s.pl.t < .3, T: s.pl && far === "l" && s.pl.t < .3 ? clamp(s.pl.t - .06, .11, .24) : Math.max(.13, fe * .34 /* 멀리 딛는 걸음은 그만큼 오래: 발이 날아가지 않게 */, T * clamp(.75 + fe * .8, .8, 1.25)) * (1 + .22 * tk), h: s.pl && far === "l" && s.pl.t < .3 ? .6 : clamp(.5 + fe * 2, .6, 1.5) };
      /* 뛰는 발, 들었다 놓는 앞발 */
      if (!cl) { const q = this.rhythm(i); for (const c of ["l", "r"]) if (!s.feet[c].sw) s.feet[c].y = ST[c + "f"][1] + q.foot + (c === "l" && sp < .8 && !R.sw ? q.tap : 0); }
    });
  }
  /* 발끝이 향하는 쪽. 디딘 발은 그대로 있다가, 몸이 많이 돌면 발볼을 축으로 뒤꿈치가 돈다. 뗀 발은 몸을 따라 돈다 */
  turnFeet(dt) {
    const A = this.A; if (!A || !this.F) return; this.S.forEach((s, i) => { const J = this.F[i]; if (!J || !s.feet) return; for (const c of ["l", "r"]) { const f = s.feet[c], n = toeWay(J, c), w = [A.x[0] * n[0] + A.z[0] * n[2], A.x[1] * n[0] + A.z[1] * n[2]]; if (!f.dir) { f.dir = w; continue; } const a = Math.atan2(f.dir[0] * w[1] - f.dir[1] * w[0], f.dir[0] * w[0] + f.dir[1] * w[1]), air = f.sw || f.free, cl = f.fix && this.clip(i), m = f.fix ? cl && cl.kind === "hit" && s.t > cl.h + .06 ? .08 : .3 : .42, r = air ? a * (1 - Math.exp(-dt / .06)) : Math.abs(a) > m ? (a - Math.sign(a) * m) * (1 - Math.exp(-dt / .04)) : 0; if (!r) continue; const k = Math.cos(r), q = Math.sin(r), d = [f.dir[0] * k - f.dir[1] * q, f.dir[0] * q + f.dir[1] * k]; if (!air) f.p = [f.p[0] + (f.dir[0] - d[0]) * BALL, f.p[1] + (f.dir[1] - d[1]) * BALL]; f.dir = d; } });
  }
  /* 앞으로 맞을 순간: 지금 치는 중이면 그 공격, 아니면 곧 나올 공격. x = 그 순간 골반이 있어야 할 자리 */
  aim(i) {
    const s = this.S[i], c = this.clip(i), q = this.next[i]; if (this.pair || c && (c.kind === "fall" || c.kind === "loop")) return null; let n, t, o = 0;
    if (c && c.kind === "hit" && s.t < c.h) { n = s.n; t = c.h - s.t; o = s.ex || 0; } else if (q && !(c && c.kind === "hurt" && s.t < .12)) { n = q.n; t = q.t; } else return null;
    if (!(c && n === s.n && s.t < c.h) && !(s.pl && s.pl.n === n) && t > clamp(.19 + Math.abs(this.rootOf(i, t, this.axis()) + XH(n) + this.lunge(i, n, t) - (s.rx || 0)) * .3, .26, .48)) return null;
    return { n, t, own: CL[n].own, kf: CL[n].kf || "", hx: CL[n].hx || 0, sup: CL[n].sup, x: XH(n) + this.lunge(i, n, t) + o };
  }
  /* 엉덩이는 두 발 가운데로 끌려간다. 발이 나갈 때 몸이 실리고, 닿으면 멈춘다 */
  weigh(dt) {
    const A = this.axis(); this.S.forEach((s, i) => {
      const cl = this.clip(i), d = i ? -1 : 1, own = cl && cl.own && s.t < cl.d - .12, f = s.feet, L = this.body[i].leg, W = this.base[i].feet, v = this.V[i], B = [A.m[0] - A.x[0] * A.g / 2 * d, A.m[1] - A.x[1] * A.g / 2 * d], mv = s.rb ? ((B[0] - s.rb[0]) * A.x[0] + (B[1] - s.rb[1]) * A.x[1]) * d : 0; let x = 0, z = 0; s.rb = B;
      if (f && !this.pair) { const C = own ? ["l", "r"].filter(c => !(cl.kf || "").includes(c)) : ["l", "r"]; for (const c of C) { const h = this.home(i, c, 0, 1), p = f[c].p; x += ((p[0] - h[0]) * A.x[0] + (p[1] - h[1]) * A.x[1]) * d / C.length; z += ((p[0] - h[0]) * A.z[0] + (p[1] - h[1]) * A.z[1]) / C.length; } if (own && C[0] === "l" && cl.sup) x += (ST.lf[0] + W[0] - cl.sup[0]) * L; }
      follow(s, "bz", clamp(z * .8, -.1, .1), dt, .1);
      if (this.pair || cl && (cl.kind === "fall" || cl.kind === "loop")) { s.rx = null; s.wv = 0; }
      else {
        if (s.rx == null) { s.rx = 0; s.wv = 0; } const r0 = s.rx, P = r0 - mv, a = s.pl;
        if (a) { /* 맞을 순간까지 남은 시간에 딱 맞춰 들어감 */ const T = Math.max(.05, a.t), u = Math.min(1, dt / T), u2 = u * u, u3 = u2 * u, G = this.rootOf(i, a.t, A) + a.x; s.rx = (2 * u3 - 3 * u2 + 1) * P + (u3 - 2 * u2 + u) * T * s.wv + (3 * u2 - 2 * u3) * G; s.wv = ((6 * u2 - 6 * u) * P + (3 * u2 - 4 * u + 1) * T * s.wv + (6 * u - 6 * u2) * G) / T; }
        else { const k = own ? .9 : .8, T = cl && cl.kind === "hit" ? .2 : cl ? .09 : .13; s.rx = P; s.rxV = s.wv; follow(s, "rx", clamp(x * k, -.3, .34) + (cl && cl.kind !== "hit" ? pose(cl.tr, Math.min(s.t, cl.d), [], i).x : 0) + this.rootOf(i, T, A), dt, T); s.wv = s.rxV; }
        s.rr = (s.rx - r0) / dt; s.fd = s.rx - P;
      }
      /* 무릎은 늘 비슷하게 굽힌다: 발이 모이면 몸이 솟고, 벌어지면 가라앉는다 */
      const hip = D => Math.sqrt(Math.max(.1, .66 - D * D)), y = f && !this.pair && !own ? clamp((hip(Math.hypot(f.l.p[0] - f.r.p[0], f.l.p[1] - f.r.p[1]) / 2 / L) - hip(Math.hypot(.52 + W[0] * 2, .27 + W[1] * 2) / 2)) * L, -.03, .09) : 0; follow(s, "hy", y * 0.25 /* 보폭이 달라져도 무릎이 받아 주어 엉덩이 높이는 거의 그대로다 */, dt, .1);
      follow(s, "vl", (v[0] * A.x[0] + v[1] * A.x[1]) * d, dt, .16); follow(s, "iw", cl || this.next[i] ? 0 : 1 - this.tired[i] * .5, dt, .2);
      if (f) for (const c of ["l", "r"]) follow(f[c], "hw", f[c].free ? 0 : 1, dt, .14);
    });
    /* 두 몸은 한자리에 설 수 없다: 골반 사이가 54cm 안으로 가까워지면 다가서던 몸이 점점 막히고, 38cm 에서 멈춘다 */
    const J = this.F, [a, b] = this.S; if (!J || !J[0] || !J[1] /* 혼자 서 있는 그림 */ || this.pair || a.rx == null || b.rx == null || !dt) return; const D = Math.hypot(J[0].pel[0] - J[1].pel[0], J[0].pel[2] - J[1].pel[2]), /* 날아드는 무릎은 허벅지 길이만큼 앞에서 막힌다 */ kn = this.S.some(s => s.n === "fknee" && s.t > .2 && s.t < .7) ? .16 : 0; if (D > .54 + kn) return;
    const cl = a.fd + b.fd, sum = Math.max(0, a.fd) + Math.max(0, b.fd), cut = cl > 0 ? cl * (1 - clamp((D - .38 - kn) / .16, 0, 1)) : 0, out = D < .38 + kn ? Math.min(.38 + kn - D, dt * (kn ? 2.4 : 1)) / 2 : 0;
    for (const s of this.S) { const q = cut ? cut * Math.max(0, s.fd) / sum : 0; s.rx -= q + out; s.wv -= q / dt; s.rr -= (q + out) / dt; }
  }
  /* 몸통은 막대가 아니다. 가슴은 골반보다 한 박자 늦게 따라오다가 살짝 더 가고, 돌 때는 골반이 앞장선다 */
  sway(dt) {
    this.S.forEach((s, i) => { const J = this.F && this.F[i]; if (!J || !dt) return; const r = J.raw, w = s.wh || (s.wh = { a: r.a, b: r.b, y: r.y, av: 0, bv: 0, yo: r.y, yv: 0 }), n = Math.ceil(dt / .012), h = dt / n; if (Math.abs(r.a - w.a) + Math.abs(r.b - w.b) > 1.6) { w.a = r.a; w.b = r.b; w.av = w.bv = 0; }
      for (let k = 0; k < n; k++) { w.av += ((r.a - w.a) * 210 - w.av * 17) * h; w.a += w.av * h; w.bv += ((r.b - w.b) * 210 - w.bv * 17) * h; w.b += w.bv * h; } w.yv += (clamp((r.y - w.yo) / dt, -14, 14) - w.yv) * (1 - Math.exp(-dt / .035)); w.yo = r.y;
      s.fx = { c: clamp((w.a - r.a) * 1.15, -.42, .42), s: clamp((w.b - r.b) * 1.15, -.36, .36), y: clamp(w.yv * .035, -.3, .3) }; });
  }
  /* 서 있을 때의 헛동작: 주저앉기, 앞손 찌르는 척, 뒷손 던지는 척, 머리 빼기. 1~3초에 한 번 */
  rand() { this.dice = (this.dice * 16807) % 2147483647; return this.dice / 2147483647; }
  fake(dt) {
    const g = this.axis().g, idle = this.S.every((s, i) => !this.clip(i) && !this.next[i]); this.S.forEach((s, i) => { s.hbT = (s.hbT ?? 1.2 + i * 1.7) - dt; if (this.pair || this.clip(i)) { s.fk = null; s.fn = Math.max(s.fn, .35); return; } if (s.fk) { const f = s.fk; if (this.next[i] && f.t < f.d * .38) f.t = f.d * (.38 + .62 * (1 - f.w / f.g)); f.t += dt * (this.next[i] || f.hb && !idle ? f.hb ? 3 : 2.2 : 1); const u = f.t / f.d; if (u >= 1) { s.fk = null; s.fn = .7 + this.rand() * 1.9 + this.tired[i] * 2; return; } f.w = (u < .38 ? ease(u / .38) : 1 - ease((u - .38) / .62)) * f.g; if (f.hb) f.w = ease(Math.min(1, u / .22, (1 - u) / .25)); f.fx = f.k === 1 ? .08 * f.w : f.k === 0 ? .04 * f.w : 0; return; } /* 떨어져 있고 잠깐 틈이 날 때 저마다의 몸짓 */ if (idle && s.hbT <= 0 && s.age > .35 && g > 1.3 && this.quiet > 1.25 && this.tired[i] < .75) { const L = this.base[i].habit, h = L[Math.floor(this.rand() * L.length)]; s.hbT = this.base[i].every * (.7 + this.rand() * .7); s.fk = { k: 9, hb: h, t: 0, d: Math.min(HABITS[h] * (.92 + this.rand() * .2), this.quiet), g: 1, w: 0, fx: 0, sd: 1 }; return; } s.fn -= dt; if (this.next[i]) return; if (s.fn > 0 || s.age < .3 || g > 2.5 || this.tired[i] > .7) return; const W = this.base[i].fake || [1, 1, .6, .7]; let r = this.rand() * W.reduce((p, x) => p + x, 0), k = 0; while (k < 3 && (r -= W[k]) > 0) k++; s.fk = { k, t: 0, d: [.56, .42, .46, .6][k] * (.9 + this.rand() * .3), g: .75 + this.rand() * .45, w: 0, fx: 0, sd: this.rand() < .5 ? -1 : 1 }; });
  }
  /* 서 있는 자세에 얹는 살아 있는 움직임 */
  live(i, P) {
    const s = this.S[i], [fk] = this.base[i].fidget || [1, 1], k = clamp((s.age - .1) / .35, 0, 1) * (1 - this.tired[i] * .6), off = { lh: [0, 0, 0], rh: [0, 0, 0] }, put = r => { off.lh = V.add(off.lh, r.lh); off.rh = V.add(off.rh, r.rh); };
    { const G = s.go, gw = s.gt ? clamp(s.gt.w, 0, 1) : 0, r = this.restOf(i); if (G) put(this.loco(P, G, k, .8)); put(this.loco(P, r.o, k * (1 - .75 * gw) * (r.hop ? .55 * clamp(this.base[i].hop / .03, .5, 1.3) : 1.25 * fk), 1)); }
    P.a += clamp(s.vl * 0.07, -0.07, 0.11);
    const f = s.fk, w = f ? f.w : 0; if (w && f.hb) habitOn(P, f.hb, f.t / f.d, w); else if (w) { const add = (q, v) => off[q] = V.add(off[q], v, w); if (f.k === 0) { P.p[1] -= .1 * w; P.a += .24 * w; add("lh", [.08, -.14, 0]); add("rh", [.05, -.06, 0]); } if (f.k === 1) { P.y += .3 * w; P.a += .1 * w; P.p[1] -= .03 * w; add("lh", [.2, .02, 0]); } if (f.k === 2) { P.y -= .5 * w; P.a += .12 * w; P.p[1] -= .04 * w; add("rh", [.1, .02, .03]); } if (f.k === 3) { P.b += .2 * w * f.sd; P.h = [P.h[0], P.h[1] + .06 * w * f.sd]; P.p[1] -= .05 * w; P.a += .08 * w; } }
    /* 가까이 붙을수록 내려 두던 손도 올라온다 */ const nr = ease(clamp((1.34 - this.axis().g) / .34, 0, 1)); if (nr) for (const h of ["lh", "rh"]) { const v = this.base[i][h]; if (v[1] < .06) off[h] = V.add(off[h], [0, (.06 - v[1]) * .8 * nr, 0]); }
    /* 치기 바로 전: 무게를 뒷발에 싣고 살짝 주저앉음 */
    const q = this.next[i]; if (q) { const u = ease(clamp((q.pre - (q.t - CL[q.n].h)) / q.pre, 0, 1)); P.p[1] -= .035 * u; P.p[0] -= .03 * u; P.a += .05 * u; }
    P.K = P.K.map(z => ({ ...z, lh: Array.isArray(z.lh) ? V.add(z.lh, off.lh) : z.lh, rh: Array.isArray(z.rh) ? V.add(z.rh, off.rh) : z.rh }));
  }
  /* 지치거나 막 동작을 끝냈으면 리듬이 작다 */
  rhythm(i) { const s = this.S[i], q = beatOf(this.base[i], this.clock + i * .37, clamp((s.age - .1) / .35, 0, 1) * (1 - this.tired[i]) ** 1.3), f = s.fk; if (f && f.hb === "제자리 뛰기") { const up = roundUp(Math.sin(f.t / f.d * Math.PI * 3)); q.y += .055 * up * f.w; q.foot += Math.max(0, up - .15) ** 2 * .062 * f.w; } return q; }
  /* 정해진 동작에 그 선수의 몸을 입힌다: 시작과 끝은 제 준비 자세, 치는 손이 아닌 손은 제 가드, 치는 모양도 저마다 조금씩 */
  own(i, n, c, t, P) {
    const B = this.base[i]; if (!P || c.kind === "fall" || c.kind === "loop" || n === "feint") return P; const hit = c.kind === "hit", e = c.d - t, into = hit ? this.into(c, t) : ease(clamp(t / .2, 0, 1)) * ease(clamp(e / .22, 0, 1)) * (/^(duck|slip)/.test(n) ? .95 : c.kind === "def" ? .55 : .7), /* 이어서 칠 때는 앞 동작에서 제 자세로 돌아온 만큼에서 시작한다 */ w = (1 - into) * (t < (c.h || .2) ? this.S[i].w0 ?? 1 : 1), hk = c.hk || HAND[n] || "rf", fist = hit && hk[1] === "h" && !c.elb && !c.knee && !c.hdb, G = q => q[0] === "l" ? B.lh : B.rh;
    this.S[i].wN = w; P.a += (B.a - ST.a) * w * .9; P.y += (B.yw || 0) * w; P.c += (B.cv || 0) * w; P.p = [P.p[0] + (-0.02 + (B.px || 0)) * w, P.p[1] + (.062 - B.low) * w, P.p[2]];
    let k = 0, dn = 0; if (hit) { const u = clamp(t / (c.h * .62), 0, 1), L = Math.sin(Math.PI * u) ** 2 * (B.wind || 0) * clamp((c.h - .15) / .2, 0, 1), sd = hk[0] === "l" ? -1 : 1; if (!c.own) { P.y += .24 * L * sd; P.p = [P.p[0] - .03 * L, P.p[1] - .025 * L + (B.level || 0) * into, P.p[2]]; P.b += (B.tilt || 0) * into; P.a += (B.reach || 0) * into; } if (fist) { k = B.keep || 0; dn = (B.drop || 0) * Math.sin(Math.PI * clamp((t - c.h - .06) / Math.max(.1, c.d - c.h - .06), 0, 1)) ** 2; } else if (c.own && hk === "rf") { k = B.khand || 0; if (k) P.epr = V.lerp(P.epr, ST.ep, k * .75); } }
    /* 기본 손 자리는 제 가드로, 놀고 있는 손은 반쯤 제 가드로 */
    P.K = P.K.map(q => { let o = q; for (const h of ["lh", "rh"]) { let v = q[h]; if (!Array.isArray(v)) continue; if (v === ST[h]) v = G(h); else if (c.mo) v = V.add(v, V.sub(G(h), ST[h]), w); if (v !== G(h) && k && h !== hk && !(c.warp && c.warp.k === h)) v = V.lerp(v, G(h), k * .75); if (dn && h === hk) v = [v[0] - dn * .25, v[1] - dn, v[2] + (h === "lh" ? .25 : -.25) * dn]; if (v !== q[h]) o = { ...(o === q ? q : o), [h]: v }; } return o; }); return P;
  }
  /* 지친 선수는 뻗은 주먹을 천천히 거둔다. 맞는 순간까지는 그대로, 발도 그대로 */
  slow(i, c, t) { const a = c.h + .06; return c.kind !== "hit" || c.own || t <= a ? t : a + (t - a) * (1 - .38 * this.tired[i]); }
  /* 맞은 만큼 흔들린다: 톡 맞으면 조금, 제대로 맞으면 크게. 훅은 옆으로, 올려치면 턱이 들리고, 내려치면 고개가 숙는다 */
  jolt(i, P, t) {
    const o = this.S[i].o || {}, f = o.hf ?? .6, k = clamp(.36 + f * .92, .5, 1.6), n = bare(o.by), c = CL[o.by], e = Math.exp(-Math.max(0, t - .07) / .16), T = (v, b) => b + (v - b) * k;
    P.x *= k; P.a = T(P.a, ST.a); P.b *= k; P.y = T(P.y, ST.y); P.p = P.p.map((v, j) => T(v, ST.p[j])); P.h = P.h.map(v => v * k);
    const wp = t < .13 ? ease(t / .13) : 1 - ease(clamp((t - .15) / .42, 0, 1)), W = c ? clamp((f - 0.12) * 0.8, 0, 0.5) * wp * (this.S[i].n === "stagger" ? .35 : 1) : 0;
    if (c && c.part !== "head") { if (!/calf|leg|knee/.test(c.part)) { P.a += .6 * W; P.c += .8 * W; P.p = [P.p[0] - .10 * W, P.p[1] - .06 * W, P.p[2]]; } return; } if (!c) return;
    { const s = n === "over" ? 0 : n === "hook" || n === "high" || n === "spin" ? .55 : 1; P.a -= W * s; P.c -= .7 * W * s; P.p = [P.p[0] + .05 * W * s, P.p[1] - .05 * W, P.p[2]]; P.x -= .12 * W; }
    const hk = c.hk || HAND[o.by] || "r", dir = ((hk[0] === "l") === !this.south[1 - i] ? 1 : -1) * (this.south[i] ? -1 : 1), g = e * k;
    if (n === "hook" || n === "high" || n === "spin") { P.h = [P.h[0] * .55, P.h[1] * .2 + .1 * dir * g]; P.b += (.15 * g + .5 * W) * dir; P.y += (.3 * g + .5 * W) * dir; } else if (n === "upper" || n === "fknee") { P.sk = -1.5 * g; P.a -= .12 * g; P.h = [P.h[0] - .02 * g, P.h[1] * .3]; } else if (n === "over") { P.a += .2 * g; P.h = [P.h[0] * .4 + .03 * g, .05 * dir * g]; P.sk = .5 * g; } else { P.h = [P.h[0], P.h[1] * .3 + .03 * dir * g]; P.y += .22 * dir * g; }
  }
  act(i, c, t) { const h = c.h ? [[c.h]] : [], P = pose(c.tr, this.slow(i, c, t), h, i); if (P && c.kind === "hurt") this.jolt(i, P, t); if (P) this.own(i, this.S[i].n, c, t, P); if (P && c.face) P.t += c.face * (i ? 1 : -1) * (this.south[i] ? -1 : 1); if (P && this.tired[i] && c.kind === "hit" && !c.own) { const o = pose(c.tr, t, h, i); for (const k of ["from", "to", "e"]) P[k] = o[k]; P.KF = o.K; P.LF = o.L; } return P; }
  /* 지친 만큼 자세가 무너진다. 치는 손과 몸은 맞는 순간 제자리, 막는 손은 막는 동안 제자리 */
  weary(i, P) {
    const s = this.S[i], c = this.clip(i), k = this.tired[i]; if (c && (c.kind === "fall" || c.kind === "loop")) return;
    /* 숨: 들이쉴 때 빠르게, 내쉴 때 천천히. 지칠수록 어깨가 크게 들썩인다 */
    const q = this.lung[i], br = q < .42 ? -Math.cos(Math.PI * q / .42) : Math.cos(Math.PI * (q - .42) / .58), calm = BREATH[2] * (s.iw || 0) * (1 - k); P.sk = (P.sk || 0) + -0.15 /* 턱을 당기고 어깨를 올린다 */ - .36 * calm * br; P.a -= .024 * calm * br; P.p = [P.p[0], P.p[1] + .006 * calm * br, P.p[2]]; if (!k) return; let u = k, l = k, r = k; const t = s.t;
    if (c) { if (c.kind === "hit") { u = k * (t < c.h ? 1 - ramp(t, 0, c.h * .6) : ramp(t, c.h + .06, c.d)); const w = c.hk || HAND[s.n] || "rf"; l = w === "lh" ? u : k * .8; r = w === "rh" ? u : k * .8; } else if (c.kind === "hurt") u = k * .6; else if (/^(block|bblock|parry)$/.test(s.n)) { u = k * .5; l = r = k * ramp(t, c.d * .55, c.d); } else { u = k * .5; l = r = k * (/^(shotM|feint|drop)$/.test(s.n) ? .4 : 1); } }
    const up = u * u * br;
    P.sk = (P.sk || 0) + u - .36 * up; P.a += (c ? .1 : Math.max(TIRED.a, P.a + .08) - P.a) * u - .024 * up; P.p = [P.p[0] + TIRED.x * u, P.p[1] + TIRED.y * u + .008 * up, P.p[2]];
    const y0 = c ? 0 : .1, dn = (q, T, w) => !Array.isArray(q) || !w ? q : c ? [q[0], Math.max(Math.min(q[1], T[1]), q[1] - .3 * w), q[2] + (T[2] < 0 ? -.03 : .03) * w] : V.lerp(q, [T[0], Math.min(T[1], q[1] - y0), T[2]], w);
    P.K = P.K.map(q => ({ ...q, lh: dn(q.lh, TIRED.lh, l), rh: dn(q.rh, TIRED.rh, r) })); if (!c || c.kind !== "hit") { P.epl = V.lerp(P.epl, TIRED.ep, l); P.epr = V.lerp(P.epr, TIRED.ep, r); }
  }
  /* 손을 내리고 서는 선수도 주먹이 날아오거나 막 맞았을 때는 두 손이 얼굴 앞으로 올라온다. 치는 손은 그대로 */
  alarm(dt) { this.S.forEach((s, i) => { const c = this.clip(i), o = this.clip(1 - i), n = this.next[1 - i]; s.hz = c && c.kind === "hurt" ? .75 : Math.max(0, (s.hz || 0) - dt); const on = !this.pair && (s.hz > 0 || o && o.kind === "hit" && this.S[1 - i].t < o.h + .08 || n && n.t < .26); s.wy ||= 0; follow(s, "wy", on ? 1 : 0, dt, on ? .08 : .3); }); }
  cover(i, P) {
    const s = this.S[i], c = this.clip(i), w = clamp(s.wy || 0, 0, 1) * (1 - .6 * this.tired[i]); if (w < .01 || c && (c.kind === "fall" || c.kind === "loop" || /^(stagger|foldB)$/.test(s.n))) return; const hk = c && c.kind === "hit" ? c.hk || HAND[s.n] || "rf" : "", B = this.base[i];
    P.K = P.K.map(q => { let o = q; for (const h of ["lh", "rh"]) { const v = q[h]; if (h === hk || !Array.isArray(v) || v[1] > .1) continue; const k = w * clamp((.1 - v[1]) / .22, 0, 1) * (B.guard === "내린 앞손" && h === "lh" ? .35 : .85); o = { ...o, [h]: V.lerp(v, [Math.max(.2, v[0] * .75), .14, v[2] * .5], k) }; } return o; });
  }
  part(i, P) {
    const o = this.S[1 - i], c = this.clip(1 - i), m = this.clip(i), v = c && c.kind === "hit" && !(o.o && o.o.miss) && GAPS[bare(o.n)]; if (!v || m && /fall|loop|def/.test(m.kind)) return;
    const w = ease(clamp((o.t - c.h + .2) / .16, 0, 1)) * (1 - ease(clamp((o.t - c.h - .06) / .24, 0, 1))), hk = m && m.kind === "hit" ? m.hk || HAND[this.S[i].n] || "rf" : ""; if (w < .01) return;
    P.K = P.K.map(q => { let z = q; for (const h of ["lh", "rh"]) if (h !== hk && Array.isArray(q[h])) z = { ...z, [h]: V.add(q[h], [v[0], v[1], v[2] * (h === "lh" ? 1 : -1)], w) }; return z; });
    P.epl = V.lerp(P.epl, [P.epl[0], P.epl[1], v[3]], w); P.epr = V.lerp(P.epr, [P.epr[0], P.epr[1], v[3]], w);
  }
  frame() {
    const A = this.axis(), PP = [], feet = [], q = this.pair; let gap = A.g; const near = this.hot ? this.hot[0] : 0;
    if (q) { gap = 1; const t = Math.min(q.t, q.C.d - .001); for (const i of [0, 1]) { const tr = i === q.who ? q.C.a : q.C.b; PP[i] = this.force(pose(tr, t, i === q.who ? q.C.hit.filter(h => h[1]) : [], i), q, i, t); } if (q.miss) PP[q.who].miss = [-.04, .02, .13]; }
    else for (const i of [0, 1]) { const s = this.S[i], c = this.clip(i); if (!c) { PP[i] = pose(this.guard[i], s.t, [], i); { const q = this.rhythm(i); PP[i].p = [PP[i].p[0] + q.x * .7, PP[i].p[1] + q.y * .6 - (q.tap ? .008 : 0), PP[i].p[2]]; PP[i].b += q.b; this.live(i, PP[i]); } } else { PP[i] = this.act(i, c, Math.min(s.t, c.d)); if (c.kind === "hit") { /* 거리에 맞춰 몸을 밀어 넣는 만큼 */ if (s.rx == null) { if (s.t <= c.h) s.lgf = this.lunge(i, s.n, c.h - s.t); PP[i].x += (s.lgf || 0) * this.into(c, s.t); } if (this.up[i][s.n]) this.lift(PP[i], c, this.up[i][s.n] * this.into(c, s.t)); /* 상대가 움직여서 모자란 만큼 몸을 더 밀어 넣음 */ const nr = Math.max(0, 1 - Math.abs(s.t - c.h) / (c.h * .55)), J = this.F && this.F[i], hk = c.hk || HAND[s.n] || "rf"; if (J && !s.o?.miss && s.t <= c.h && s.t > c.h * .3 && this.clock !== s.xc) { const g = c.hdb ? [s.t > c.h * .86 ? Math.max(0, (this.F[1 - i].hed[0] - J.hed[0]) * J.d - .19) * J.d : 0, 0, 0] : V.sub(J[hk + "T"], J[hk]); s.ex = clamp((s.ex || 0) + (g[0] * J.d + Math.hypot(g[1], g[2]) * .5) * .3, 0, .34); } if (s.t > c.h + .03) s.ex = (s.ex || 0) * .93; s.xc = this.clock; } if (s.o?.miss) PP[i].miss = this.dodge(i, c); } this.weary(i, PP[i]); this.cover(i, PP[i]); this.part(i, PP[i]); if (s.rx != null) PP[i].x = s.rx; PP[i].p = [PP[i].p[0], PP[i].p[1] + s.hy, PP[i].p[2] - s.bz * (i ? -1 : 1) * (this.south[i] ? -1 : 1)]; if (s.feet) feet[i] = { l: this.toPair(s.feet.l, A), r: this.toPair(s.feet.r, A) }; }
    for (const i of [0, 1]) this.shove(i, PP[i]);
    const opt = { gap, body: this.body, souths: this.south, dmgs: this.dmg, feet, soft: this.S.map(s => s.soft), bob: this.base.map(b => b.air || 1), dn: this.S.map(s => s.dn || 0), flex: this.S.map(s => s.fx), solid: !!q, /* 서서 붙은 동작: 뒷발은 발볼로 디딘다 */ tuck: q && !/^(g(?!Walk|Struggle4)|s[A-Z])/.test(q.n), hold: q ? this.hold ||= { t: this.clock } : this.hold = null, pin: q ? this.pins(A) : null, face: this.S.map(s => s.lk || 0), turn: this.S.map(s => s.bp ? s.bp.t.x[0] : 0) };
    /* 이어 붙일 때는 자세 차이뿐 아니라 움직이던 속도까지 이어받는다 */
    const fresh = this.S.some(s => s.soft.need);
    const F = build(PP, this.clock, opt);
    if (fresh) { const h = 1 / 60, P2 = [], P1 = [], q2 = this.pair, clean = o => build(o, this.clock + h, { ...opt, soft: [], solid: 0, face: 0 }); for (const i of [0, 1]) { const s = this.S[i], c = this.clip(i); P2[i] = q2 ? this.force(pose(i === q2.who ? q2.C.a : q2.C.b, Math.min(q2.t + h, q2.C.d - .001), i === q2.who ? q2.C.hit.filter(h => h[1]) : [], i), q2, i, Math.min(q2.t + h, q2.C.d - .001)) : c ? this.act(i, c, Math.min(s.t + h, c.d)) : pose(this.guard[i], s.t + h, [], i); P1[i] = q2 ? PP[i] : c ? this.act(i, c, Math.min(s.t, c.d)) : pose(this.guard[i], s.t, [], i); if (!q2) { const x = PP[i].x - P1[i].x, m = (i ? -1 : 1) * (this.south[i] ? -1 : 1); P1[i].x += x; P2[i].x = P1[i].x + (s.rr || 0) * h; P2[i].p = [P2[i].p[0], P2[i].p[1] + (s.hyV || 0) * h, P2[i].p[2] - (s.bzV || 0) * h * m]; } }
      const N0 = build(P1, this.clock, { ...opt, soft: [], solid: 0, face: 0 }), N1 = clean(P2); this.S.forEach((s, i) => { if (s.fresh && s.pv) { const n = velOf(N1[i].keep, N0[i].keep, h), v = {}; const mv = c => s.feet && s.feet[c[0]].sw && !this.pair, W = q2 && /^(g|s[A-Z])/.test(q2.n) ? 1.2 : 9; for (const k in s.pv) if ((k === "lf" || k === "rf") && mv(k)) v[k] = [0, 0, 0]; else v[k] = Array.isArray(n[k]) ? s.pv[k].map((x, j) => clamp(x - n[k][j], -W, W)) : clamp(s.pv[k] - n[k], -W, W); /* 다가서던 빠르기까지 이어받아 붙는다 */ if (q2 && !s.m0 && s.pv.root) v.x = clamp(v.x + (i ? -1 : 1) * s.pv.root, -W, W); s.soft.vel = v; } }); }
    this.S.forEach((s, i) => { if (s.kc !== this.clock) { s.kd = s.k0 ? this.clock - s.kc : 0; s.k1 = s.k0; s.m1 = s.m0; s.m0 = this.pair ? 1 : 0; s.kc = this.clock; /* 무릎 굽힘은 스프링처럼 따라감 */ const q = 1 - Math.exp(-Math.min(.1, s.kd) / .07); s.d1 = (s.d1 || 0) + (F[i].DN - (s.d1 || 0)) * q; s.dn = (s.dn || 0) + (s.d1 - (s.dn || 0)) * q; } s.k0 = F[i].keep; });
    /* 멀리 옮겨야 하는 자세일수록 오래 섞음 */
    this.S.forEach(s => { if (s.fresh && s.soft.off) { s.fresh = 0; const o = s.soft.off, m = Math.hypot(o.x || 0, ...o.p) + Math.abs(o.a || 0) * .5; if (this.pair || m > .5) s.dur = Math.max(s.dur, Math.min(.45, m * .42)); else { /* 몸통은 옮길 거리가 멀수록 오래: 머리가 1초에 3g 넘게 튀지 않게 */ const c = CL[s.n], M = Math.hypot((o.x || 0) + o.p[0] + .7 * (o.a || 0) + o.h[0], o.p[1], o.p[2] + .7 * (o.b || 0) + o.h[1]); if (!c || c.kind !== "hurt") s.durT = clamp(Math.sqrt(6 * M / 28), s.dur, c && c.kind === "hit" ? Math.max(s.dur, Math.min(.32, c.h * 1.25)) : .4); } } });
    F.forEach((J, i) => J.at = i === near ? 1 : 0); F.top = q && /^g[GSMPE]|^sArm|^sGuilX/.test(q.n) ? q.who : q && /^(tackle|single|trip)/.test(q.n) ? q.who : near; if (q && /^(gBack|sRnc|gStruggle3)/.test(q.n)) F.top = 1 - q.who; if (q && /^sTri/.test(q.n)) F.top = q.who; if (q && /^gButt/.test(q.n)) F.top = /^gButt(\d|U3)/.test(q.n) ? q.who : 1 - q.who; this.F = F; this.A = A; this.tread(F, A); this.gauge(F); return F;
  }
  /* 붙어 섰을 때의 발: 둘이 밀고 도는 동안에도 디딘 발은 바닥에 박혀 있다가, 자리가 어긋난 만큼 한 발씩 옮긴다.
     옮기는 발은 한 장마다 지금 자리 · 빠르기에서 내려놓을 자리까지 가장 고른 길을 다시 잡는다: 동작이 바뀌어도 한 장 만에 튀지 않는다 */
  pins(A) { return this.S.map(s => s.pin && Object.fromEntries(["l", "r"].map(c => { const f = s.pin[c], r = [f.p[0] - A.m[0], f.p[1] - A.m[1]]; return [c, { p: [r[0] * A.x[0] + r[1] * A.x[1], 0, r[0] * A.z[0] + r[1] * A.z[1]], y: f.y, w: f.w }]; }))); }
  tread(F, A) {
    const h = Math.min(.05, this.clock - (this.pt ?? this.clock)), W = v => [A.m[0] + A.x[0] * v[0] + A.z[0] * v[2], A.m[1] + A.x[1] * v[0] + A.z[1] * v[2]], gone = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); this.pt = this.clock; if (!this.pair) { this.tq = null; for (const s of this.S) s.pin = null; return; } if (!h && this.tq) return; const nw = this.pair !== this.tq; this.tq = this.pair;
    const own = this.pair.C.abs; /* 발을 바닥의 자리로 적은 동작은 스스로 걷는다 */ this.S.forEach((s, i) => { const J = F[i], on = J.pel[1] > .6 && !own, leg = (LEN.th + LEN.sh) * J.Q.leg * .975, foot = c => ({ p: W(J[c + "fT"]), y: 0, yV: 0, w: 0, wV: 0, sw: null, dg: 0, v: [0, 0] }); s.pin ||= { l: foot("l"), r: foot("r") };
      for (const c of ["l", "r"]) { const f = s.pin[c], o = s.pin[c === "l" ? "r" : "l"], q = J[c + "f0"], g = W(q), at = J[c + "fT"], k3 = c + "f", hip = J[c + "hip"], hp = W(hip);
        /* 자세가 바라는 자리와 그 빠르기 */ if (f.g && !nw && h) f.v = f.v.map((x, k) => x + ((g[k] - f.g[k]) / h - x) * Math.min(1, h * 12)); f.g = g; const m = Math.hypot(...f.v), k = m > 2 ? 2 / m : 1, goal = t => [g[0] + f.v[0] * k * (t * .75 + .03), g[1] + f.v[1] * k * (t * .75 + .03)], long = E => clamp(.13 + E * .33, .17, .34);
        /* 발볼로 버티는 발은 발목이 높아도 디딘 발이다: 동작이 발을 들어 옮기는 중이거나 무릎을 꿇을 때만 놓아 준다 */ const up = f.y1 == null || nw || !h ? 0 : (q[1] - f.y1) / h; f.y1 = q[1]; const down = on && !J.a[k3].k && !J.b[k3].k && (f.dn ? q[1] < .15 || q[1] < .24 && up < .7 : (q[1] < .135 || q[1] < .24 && Math.abs(up) < .5) && at[1] < Math.max(.13, q[1] + .04));
        const swing = () => { const w = f.sw; if (nw) w.T = Math.max(w.T, w.t + long(gone(goal(.2), f.p)) * .8); const D = w.T - w.t, to = D > .09 || !w.to ? goal(D) : w.to; w.to = to; w.t += h; if (D <= h * 1.01) { f.p = to; f.sw = null; } else { const x = h / D; f.p = f.p.map((p, k) => { const d = to[k] - p, v = w.v[k] * D, a = w.a[k] * D * D, c3 = 10 * d - 6 * v - 1.5 * a, c4 = -15 * d + 8 * v + 1.5 * a, c5 = 6 * d - 3 * v - .5 * a; w.v[k] = (v + x * (a + x * (3 * c3 + x * (4 * c4 + x * 5 * c5)))) / D; w.a[k] = (a + x * (6 * c3 + x * (12 * c4 + x * 20 * c5))) / (D * D); return p + x * (v + x * (a / 2 + x * (c3 + x * (c4 + x * c5)))); }); } follow(f, "y", f.sw ? w.h * Math.sin(Math.PI * Math.min(1, w.t / w.T)) ** 2 : 0, h, .03); };
        if (!down) { f.dn = 0; if (f.sw) swing(); else follow(f, "y", 0, h, .04); follow(f, "w", 0, h, .075); if (f.w < .02) { f.w = 0; f.p = g; f.sw = null; } continue; }
        if (!f.dn) { /* 내려놓는 순간 지금 있는 그 자리에 박힌다 */ f.dn = 1; f.p = W(at); f.w = 1; f.wV = 0; f.sw = null; for (const u of [s.soft.off, s.soft.vel]) if (u && u[k3]) u[k3] = [0, u[k3][1], 0]; }
        if (f.sw) { swing(); continue; } follow(f, "y", 0, h, .03);
        /* 다리가 다 펴지도록 몸이 멀어지면 발은 뜨지 않고 바닥을 끌며 따라온다 */ const R = Math.sqrt(Math.max(.02, leg * leg - (hip[1] - q[1]) ** 2)), far = gone(hp, f.p); { const x = Math.max(0, far - R) * Math.min(1, h / .07); follow(f, "dg", x / h, h, .05); if (f.dg > .02 && far > .05) f.p = [0, 1].map(k => f.p[k] + (hp[k] - f.p[k]) * Math.min(.9, f.dg * h / far)); }
        const e = gone(goal(.05), f.p); if (e > (o.sw && far < R * .96 ? .3 : .1)) f.sw = { t: 0, T: long(gone(goal(.2), f.p)), h: clamp(.045 + e * .08, .055, .1), v: [0, 0], a: [0, 0] }; } });
  }
  /* 빗나간 공격이 향하는 자리 (맞을 자리에서 [앞, 위, 왼쪽] 으로 얼마나): 피한 머리 바로 옆을 스치고, 막은 손에는 부딪힌다 */
  dodge(i, c) {
    const s = this.S[i], J = this.F && this.F[i], K = this.F && this.F[1 - i], n = bare(s.n), /* 반대쪽 손발이면 좌우도 반대 */ sd = n === s.n.replace(/2$/, "") ? 1 : -1, hk = c.hk || HAND[s.n] || "rf", ma = this.south[i] ? -1 : 1, md = this.south[1 - i] ? -1 : 1, df = s.o.df || "", leg = hk[1] === "f"; let z = s.o.off ? [-.16, .02, .12 * sd] : [-.02, .02, .12 * sd];
    if (leg) { if (n === "high") z = df === "duck" ? [0, .47, 0] : df === "lean" || df === "back" ? [-.14, .04, 0] : [-.115, 0, 0]; else if (n === "bodyk") z = df === "back" ? [-.26, .02, 0] : [-.125, 0, 0]; else z = /check|block/.test(df) ? [n === "low" ? -.03 : -.09, 0, 0] : s.o.off ? [-.16, .02, .12 * sd] : [-.08, .02, .06 * sd]; }
    else if (c.part !== "head") z = df === "bblock" ? n === "bhook" ? [-.05, 0, .08 * sd] : [-.08, 0, 0] : z;
    else if (n === "upper" && df !== "block") z = /^slip/.test(df) ? [-.02, .04, md * (df === "slipL" ? 1 : -1) * .17 * ma] : [-.2, .02, 0] /* 턱 앞으로 헛올려친다 */; else if (n === "hook" && /^slip|duck/.test(df)) z = [.03, .35, -.06 * sd] /* 휘두른 팔이 머리 위로 지나간다 */; else if (/^slip/.test(df)) z = [.04, .05, md * (df === "slipL" ? 1 : -1) * (n === "over" ? .19 : .16) * ma]; else if (df === "duck") z = [.05, .24, 0]; else if (df === "lean") z = [n === "hook" || n === "over" ? -.09 : -.04, .02, 0]; else if (df === "back") z = [-.05, 0, 0]; else if (df === "parry") z = [.02, .04, .14];
    else if (df === "block") { if (n === "hook") z = [-.02, .01, .07 * sd]; else if (n === "over") z = [-.07, .05, 0]; else if (n === "upper") z = [-.07, -.05, 0]; else if (J && K) { /* 가린 손 가운데 주먹이 오는 쪽 글러브 앞 */ const k = (hk[0] === "l" ? 1 : -1) * ma * md < 0 ? "l" : "r", g = V.add(K[k + "h"], V.nor(V.sub(K[k + "h"], K[k + "e"])), .067), w = V.sub(g, K.hed); z = [clamp(V.dot(w, J.Fw) - .132 + .185, -.24, 0), clamp(w[1] + .01, -.12, .08), clamp(V.dot(w, J.Sw) * J.m, -.1, .1)]; } }
    const o = s.ms ||= { a: z[0], b: z[1], c: z[2] }, h = Math.min(.05, this.clock - (s.msT ?? this.clock)); s.msT = this.clock; if (s.msO !== s.o) { s.msO = s.o; Object.assign(o, { a: z[0], b: z[1], c: z[2], aV: 0, bV: 0, cV: 0 }); } else if (h > 0) { follow(o, "a", z[0], h, .05); follow(o, "b", z[1], h, .05); follow(o, "c", z[2], h, .05); } return [o.a, o.b, o.c];
  }
  toPair(f, A) { const r = [f.p[0] - A.m[0], f.p[1] - A.m[1]]; return Object.assign([r[0] * A.x[0] + r[1] * A.x[1], f.y, r[0] * A.z[0] + r[1] * A.z[1]], { dir: f.dir ? [f.dir[0] * A.x[0] + f.dir[1] * A.x[1], 0, f.dir[0] * A.z[0] + f.dir[1] * A.z[1]] : null, sw: !!f.sw, free: !!f.free, hw: f.hw, fix: !!f.fix, ld: f.sw ? clamp((f.sw.t / f.sw.T - .15) / .5, 0, 1) : 1, sk: f.sw ? Math.sin(Math.PI * Math.min(1, f.sw.t / f.sw.T)) : 0 }); }
  /* 카메라. 발걸음마다 따라 튀지 않게, 앞뒤 CAMT 초 동안 두 선수가 지나는 길을 고르게 평균 낸 곳을 본다. 앞뒤를 같이 보기 때문에 뒤처지지도 앞서가지도 않는다.
     케이지는 이 카메라로 그리고, 선수는 이 카메라에서 본 제자리에 그린다 */
  view(dt, W, H, F) {
    const A = this.A, n = 9, o = { x: 0, y: 0, u: 0, v: 0, g: 0, k: 0 }; for (let i = -n; i <= n; i++) { const N = this.axis(i / n * CAMT), k = .5 + .5 * Math.cos(Math.PI * i / (n + 1)); o.x += (N.m[0] - this.sh[0]) * k; o.y += (N.m[1] - this.sh[1]) * k; o.u += N.x[0] * k; o.v += N.x[1] * k; o.g += N.g * k; o.k += k; }
    /* 얽힌 자세에서 몸이 가운데서 벗어난 만큼, 철망에서 당겨 온 만큼, 당겨 보기는 따로 부드럽게 */
    const mx = midX(F), to = { x: A.x[0] * mx + this.sh[0], y: A.x[1] * mx + this.sh[1], z: this.pair ? /* 뛰어오르는 동작은 머리끝까지 화면에 담는다 */ this.pair.C.hi && this.pair.t < this.pair.C.hit[0][0] + .15 ? Math.min(1, H / Math.min(H / 2.2, W / 2.6) / (this.pair.C.hi + .27)) : 1 : Math.min(clamp(1.62 / (o.g / o.k + .42), .8, 1) * (this.zf || 1), W / Math.min(H / 2.2, W / 2.6) / (o.g / o.k + 1.35)) }; const down = !this.pair && this.S.some((s, i) => (this.clip(i) || {}).kind === "fall"); if (down) { /* 쓰러진 몸은 길다: 머리끝부터 발끝까지 둘 다 화면에 담는다 */ let a = 9, b = -9; F.forEach((J, i) => { for (const k of ["hed", "pel", "lh", "rh", "lf", "rf"]) { a = Math.min(a, J[k][0]); b = Math.max(b, J[k][0]); } /* 넘어가는 중이면 머리가 닿을 곳까지 미리 */ const s = this.S[i], l = J.hed[0] - J.pel[0]; if ((this.clip(i) || {}).kind === "fall" && s.t < 1 && Math.abs(l) > .1) { const e = J.pel[0] + Math.sign(l) * 1.15; a = Math.min(a, e); b = Math.max(b, e); } }); const m = (a + b) / 2; to.x = A.x[0] * m + this.sh[0]; to.y = A.x[1] * m + this.sh[1]; to.z = Math.min(to.z, W / Math.min(H / 2.2, W / 2.6) / (b - a + .7)); }
    if (this.shinAt != null) { /* 부러진 정강이 쪽으로 바짝 */ const J = F[this.shinAt], k = legOf(J, this.f[this.shinAt], this.nside), m = (J[k + "k"][0] + J[k + "f"][0]) / 2; to.x = A.x[0] * m + this.sh[0]; to.y = A.x[1] * m + this.sh[1]; to.z = 1.75; }
    let C = this.vw; if (!C || Math.abs(this.clock - C.at) > .35) C = this.vw = { d: { ...to } };
    if (dt) { const t = Math.min(dt, .1); follow(C.d, "x", to.x, t, down ? .22 : .34); follow(C.d, "y", to.y, t, down ? .22 : .34); follow(C.d, "z", to.z, t, down ? .24 : .5); C.gx = (C.gx ?? 1) + ((this.pair ? .55 : A.g / 2 + .55) - (C.gx ?? 1)) * Math.min(1, t * 5); } C.at = this.clock; C.x = o.x / o.k + C.d.x; C.y = o.y / o.k + C.d.y; C.z = C.d.z; if (Math.hypot(o.u, o.v) > .05 * o.k) C.th = Math.atan2(o.v, o.u); C.th ??= Math.atan2(A.x[1], A.x[0]);
    const x = [Math.cos(C.th), Math.sin(C.th)], z = [-x[1], x[0]], S = Math.min(H / 2.2, W / 2.6) * C.z, gy = H - S * .27 - (1 - C.z) * H * .12, r = [A.m[0] - C.x, A.m[1] - C.y], Z = r[0] * z[0] + r[1] * z[1], q = CAM.D / Math.max(1.2, CAM.D - Z);
    return { S, gy, cam: 0, A: { m: [C.x, C.y], x, z, th: C.th, gx: C.gx }, Sf: S * q, gf: gy + CAM.CH * S * (q - 1), camF: -(r[0] * x[0] + r[1] * x[1] + Z * CAM.yaw) };
  }
  draw(dt = 0) {
    const c = this.c, d = Math.min(devicePixelRatio || 1, 2), W = Math.round(c.clientWidth * d), H = Math.round(c.clientHeight * d); if (!W || !H) return; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const F = this.frame(), v = this.view(dt, W, H, F), S = v.Sf, fx = { look: this.look, cam: v.camF, S, gy: v.gf, bg: (c, W, H, cam, s, gy) => { const k = s / S; if (this.yc) return ycBg(this, c, W, H, (cam - v.camF) * S / v.S, v.S * k, gy - (v.gf - v.gy) * k, v.A); drawCage(c, W, H, (cam - v.camF) * S / v.S, v.S * k, gy - (v.gf - v.gy) * k, v.A, this.clock, this.drops, this.lean()); }, wound: this.cut.map((c, i) => ({ cut: c, head: this.hurt[i][0], body: this.hurt[i][1], eye: this.eye?.[i] })) };
    if (this.snapd && !this.xray) { const b = this.snapd, k = legOf(F[b.v], this.f[b.v], b.side), J = F[b.v], o = F[1 - b.v], n = o.lf[1] > o.rf[1] ? "l" : "r";
      /* 부딪치는 순간 찬 정강이가 상대 정강이 겉면에 닿게 몸을 그만큼 밀어 넣는다 */ if (b.t < .03) this.shinD = clamp((o[n + "k"][0] + o[n + "f"][0]) / 2 - J.d * .1 - (J[k + "k"][0] * .35 + J[k + "f"][0] * .65), -.24, .24); const w = b.t < 0 ? ease(clamp((b.t + .15) / .14, 0, 1)) : 1 - ease(clamp((b.t - .1) / .45, 0, 1));
      fx.brk = { v: b.v, k, t: b.t, dx: (this.shinD || 0) * w }; if (b.t >= 0) J.brk = k === "l" ? -1 : 1; }
    if (this.guest && !this.xray) fx.ext = this.guest(F);
    if (this.wets.length) fx.wet = this.sprays();
    if (this.fx) { const h = this.fx; if (h.f > .8) fx.shake = [Math.sin(h.k * 40) * .02 * h.f * (1 - h.k), Math.cos(h.k * 34) * .014 * h.f * (1 - h.k)]; }
    if (this.xray) Object.assign(fx, boneCam(this, F, W, H, S, fx.cam, fx.gy), { wet: this.xray.z > .05 ? null : fx.wet, shake: 0 }); draw2d(c.getContext("2d"), W, H, F, fx); if (this.xray) boneDraw(c.getContext("2d"), W, H, F, fx, this.xray);
  }
}
/* 정지 그림 · 첫 화면 시범 */
const demoActs = [[.3, 0, "jab"], [.62, 0, "cross"], [.75, 1, "snap"], [1.02, 0, "calf"], [1.42, 1, "buckle"], [2.6, 1, "jab"], [2.68, 0, "slipR"], [2.95, 0, "hook"], [3.19, 1, "reelL"], [4.3, 0, "teep"], [4.64, 1, "foldS"], [5.8, 1, "cross"], [5.86, 0, "duck"], [6.2, 0, "tackle"], [8.4, 0, "gPoundR", 0], [9.1, 0, "gPoundL", 0], [9.8, 0, "gSide"], [11, 0, "gMount"], [12.2, 0, "gElbow", 2], [13.2, 0, "sArmbar"], [16.2, 0, "up"], [18.4, 1, "low"], [18.7, 0, "buckleS"]];
/* 계산된 라운드를 무대에 틀기: 시간순 동작 + 자리 */
/* 태클 그림은 결과보다 .5초 먼저 시작하므로, 먼저 나간 주먹 · 막기와 겹칠 수 있다. 그 주먹이 닿고 나서 파고든다. 그래도 겹치는 것은 뺀다 */
const DIVE = /^(tackle|single|trip|sprawl|wShoot|clinch|clinchPull)$/, afterHits = A => {
  if (!A.some(x => DIVE.test(x.c))) return A; const cut = new Set(), out = A.map((x, k) => {
    if (!DIVE.test(x.c)) return x; const D = PR[x.c].loop ? .6 : PR[x.c].d * .75; let e = x.s; const L = [];
    for (let j = k - 1; j >= 0 && k - j < 60; j--) { const y = A[j], c = CL[y.c]; if (PR[y.c]) { if (y.s > x.s - .3) break; continue; } if (!c || y.s > x.s + D || c.kind === "fall") continue; const end = y.s + (c.kind === "hit" ? c.h + .05 : .15); if (end > x.s) { L.push([y, end]); e = Math.max(e, end); } }
    e = Math.min(e, x.s + .5); for (const [y] of L) if (y.s >= e) cut.add(y); return e > x.s ? { ...x, s: e, s0: x.s } : x; });
  return cut.size ? out.filter(x => !cut.has(x)) : out; };
/* 머리를 세게 맞고 정신을 잃으면 그 자리에 주저앉지 않고 맞은 쪽으로 넘어간다 */
const koBack = A => A.map(x => x.c === "koS" && A.some(h => h.who !== x.who && h.at != null && h.part === "머리" && Math.abs(h.at - x.s) < .06) ? { ...x, c: "koB" } : x);
/* 붙잡기가 풀리며 둘이 한꺼번에 멀리 옮겨질 때: 순간 이동하지 않고 1초쯤에 걸쳐 같이 걸어 나온다 (둘 사이 거리는 그대로) */
const walkOut = T => { let o = null; for (let k = 1; k < T.length; k++) { const a = T[k - 1], b = T[k], h = b[0] - a[0], m = [0, 2].map(i => [b[1 + i] - a[1 + i], b[2 + i] - a[2 + i]]), x = (m[0][0] + m[1][0]) / 2, y = (m[0][1] + m[1][1]) / 2, D = Math.hypot(x, y); if (!(h > 0) || D < .7 || D / h < 2.8 || m.some(v => (v[0] * x + v[1] * y) / D < D * .4)) continue; o ||= T.map(q => [...q]); const Z = clamp(D / 2, .5, 1.25); for (let j = k; j < T.length && T[j][0] < a[0] + h + Z; j++) { const w = 1 - ease((T[j][0] - a[0]) / (h + Z)); o[j][1] -= x * w; o[j][2] -= y * w; o[j][3] -= x * w; o[j][4] -= y * w; } } return o || T; };
class Replay {
  constructor(stage, acts, track) {
    this.g = stage; this.a = afterHits(koBack(acts)).map((x, i) => [x, i]).sort((x, y) => x[0].s - y[0].s || x[1] - y[1]).map(x => x[0]); { /* 붙어서 친 한 방에 쓰러질 때: 맞는 그림이 보이고 나서 무너진다 */ const L = this.a.filter(x => x.at != null && /^(c(knee|elbow|upper|butt)|wp?(Knee|Elbow|Short|Punch|Butt))$/.test(x.c)); if (L.length) this.a = this.a.map(x => CL[x.c] && CL[x.c].kind === "fall" && L.some(h => h.who !== x.who && Math.abs(h.at - x.s) < .004) ? { ...x, s: x.s + .05 } : x).sort((x, y) => x.s - y.s); }
    /* 맞는 몸짓마다 무엇에 얼마나 세게 맞았는지 */ this.a = this.a.map(x => { if (!CL[x.c] || CL[x.c].kind !== "hurt") return x; const h = this.a.find(y => y.who !== x.who && y.at != null && Math.abs(y.at - x.s) < .035 && CL[y.c]); return h ? { ...x, by: h.c, hf: h.f } : x; });
    /* 빗나간 공격마다 상대가 무엇으로 피했는지 */ this.a = this.a.map(x => { const c = x.miss && CL[x.c]; if (!c || c.kind !== "hit") return x; const at = x.s + c.h, d = this.a.find(y => y.who !== x.who && Math.abs(y.s + .145 - at) < .045 && CL[y.c] && CL[y.c].kind === "def"); if (!d) return x; /* 제 주먹을 내느라 피하는 몸짓이 나오지 않을 때는, 닿지 않고 앞에서 멈춘 것으로 */ const busy = d.lo && /^(slip|duck|lean|back)/.test(d.c) && this.a.some(y => y.who === d.who && y.s <= d.s && CL[y.c] && CL[y.c].kind === "hit" && d.s - y.s < CL[y.c].d * .8); return busy ? { ...x, off: x.off || 1 } : { ...x, df: d.c }; });
    this.i = 0; this.tr = track = walkOut(track); this.k = 0; this.s = 0; stage.reset(); this.hit = [[], []]; /* 넓게 서서 싸우는 만큼 화면에서는 조금 더 떨어져 선다 */ stage.far = track.length ? 0.25 : 0;
    /* 앞 주먹이 닿기 전에 다음 주먹의 준비 동작이 시작되면 앞 주먹이 사라진다: 닿은 뒤로 미루고, 늦은 만큼 준비 동작을 건너뛰어 닿는 때는 그대로 */
    { const last = [null, null]; this.a = this.a.map(x => { const c = CL[x.c]; if (!c || c.kind !== "hit") return x; const e = last[x.who], t0 = e != null && x.s < e + .03 && x.s > e - c.h * .6 ? e + .03 - x.s : 0; last[x.who] = x.s + c.h; return t0 ? { ...x, s: x.s + t0, t0 } : x; }).sort((x, y) => x.s - y.s); }
    for (const x of this.a) { const c = CL[x.c]; if (c && c.kind === "hit") this.hit[x.who].push({ n: x.c, s: x.s, at: x.s + c.h - (x.t0 || 0) }); }
    /* 들어가며 치기: 걸어가 멈춘 뒤에 치는 것이 아니라, 참았다가 치는 순간에 맞춰 뛰어든다 */
    this.dash = this.hit.map((H, i) => H.filter((h, k) => track.length > 2 && (!k || h.at - H[k - 1].at > .75)).map(h => { const own = CL[h.n].own, e = h.at - (own ? CL[h.n].h * .55 : .015), A = this.raw(e), B = A[1 - i], u = V.nor([B[0] - A[i][0], 0, B[1] - A[i][1]]), f = (p, q) => (p[0] - q[0]) * u[0] + (p[1] - q[1]) * u[2]; /* 사람이 낼 수 있는 빠르기(초속 3m)로 닿을 만큼 일찍 나선다 */ for (let T = .19; ; T += .03) { const m = e - T, b = m - clamp(.42 - T * .55, .06, .3), o = this.raw(b)[i], D = f(A[i], o), h = clamp(f(this.raw(b + .1)[i], o), -.12, .12) - (own ? .03 : .06); if ((D - h) * 1.5 / T <= 3 || T > .85) return { b, m, e, u, o, f, D, h }; } }).filter(d => d.b > 0 && d.D > -.12));
    /* 다리를 뻗을 자리 만들기: 너무 붙어서 차면 다리가 접힌다. 차기 직전에 모자란 만큼 둘이 물러나고, 차고 나면 돌아온다 */
    { const all = this.hit.flat().map(h => h.at).sort((x, y) => x - y), grip = this.a.filter(x => PR[x.c]).map(x => x.s);
      this.room = track.length > 2 ? this.hit.flatMap((H, i) => H.filter(h => CL[h.n].kf && CL[h.n].own && !CL[h.n].knee).map(h => { const A = this.raw(h.at), g = Math.hypot(A[1][0] - A[0][0], A[1][1] - A[0][1]) + stage.far, w = clamp(stage.need[i][h.n] + KROOM[0] - g, 0, KROOM[1]), p = Math.max(h.at - KROOM[2], ...all.filter(t => t < h.at - .05).map(t => t - .04)), q = grip.find(t => t > h.at); return { i, w, a: Math.min(p, h.at - .24), b: h.at - .05, c: h.at + .14, d: Math.min(h.at + KROOM[3], Math.max(h.at + .3, q ?? 1e9)) }; }).filter(r => r.w > .01)) : []; }
    stage.path = t => this.at(this.s + t); if (track.length) stage.place(this.at(0), 0);
  }
  raw(s) { const T = this.tr; let k = Math.min(this.k, T.length - 1); while (k > 0 && T[k][0] > s) k--; while (k < T.length - 2 && T[k + 1][0] < s) k++; const a = T[k], b = T[k + 1] || a, z = T[k - 1] || a, d = T[k + 2] || b, e = b === a ? 0 : clamp((s - a[0]) / (b[0] - a[0]), 0, 1), e2 = e * e, e3 = e2 * e, q = n => a[n] + .5 * ((b[n] - z[n]) * e + (2 * z[n] - 5 * a[n] + 4 * b[n] - d[n]) * e2 + (3 * a[n] - z[n] - 3 * b[n] + d[n]) * e3); return [[q(1), q(2)], [q(3), q(4)]]; }
  at(s) { if (!this.tr.length) return this.g.P; const P = this.raw(s); this.dash.forEach((L, i) => { for (const d of L) { if (d.b > s) break; if (d.e < s) continue; const p = d.f(P[i], d.o), w = ease(clamp((s - d.b) / .18, 0, 1)), to = d.h + (d.D - d.h) * ease(clamp((s - d.m) / (d.e - d.m), 0, 1)), k = (to - p) * w; P[i] = [P[i][0] + d.u[0] * k, P[i][1] + d.u[2] * k]; break; } }); return this.spread(P, s); }
  spread(P, s) {
    let w = 0; for (const r of this.room || []) { if (s <= r.a || s >= r.d) continue; const k = r.w * (s < r.b ? minJerk((s - r.a) / (r.b - r.a)) : s < r.c ? 1 : 1 - minJerk((s - r.c) / (r.d - r.c))); w = Math.max(w, k); } if (w < .001) return P;
    const [a, b] = P, g = Math.hypot(b[0] - a[0], b[1] - a[1]) || .001, u = [(b[0] - a[0]) / g, (b[1] - a[1]) / g], /* 철망까지 남은 자리 */ left = (p, d) => { let m = 9; for (let k = 0; k < 8; k++) { const n = [Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)], v = d[0] * n[0] + d[1] * n[1]; if (v > .05) m = Math.min(m, ((this.g.cin || CAGE_IN) - .5 - p[0] * n[0] - p[1] * n[1] + .3 * (1 - clamp((v - .05) / .5, 0, 1))) / v); } return Math.max(0, m); };
    const L = left(a, [-u[0], -u[1]]), R = left(b, u), soft = (x, m) => m * (1 - Math.exp(-x / Math.max(.001, m))), x = Math.min(w / 2, soft(w / 2, L * 2)), y = Math.min(w / 2, soft(w / 2, R * 2)), p = Math.min(L, x + (w / 2 - y)), q = Math.min(R, y + (w / 2 - x));
    return [[a[0] - u[0] * p, a[1] - u[1] * p], [b[0] + u[0] * q, b[1] + u[1] * q]];
  }
  step(dt) { this.s += dt; const g = this.g; { const T = this.tr; while (this.k < T.length - 2 && T[this.k + 1][0] < this.s) this.k++; } for (const i of [0, 1]) { const H = this.hit[i]; while (H.length && H[0].s <= this.s) H.shift(); const h = H[0], pre = .16; g.next[i] = h && (h.s - this.s < pre || h.at - this.s < .5) ? { n: h.n, t: h.at - this.s, pre } : null; } g.quiet = this.i < this.a.length ? this.a[this.i].s - this.s : 99; if (this.tr.length) g.place(this.at(this.s), dt); g.step(dt); while (this.i < this.a.length && this.a[this.i].s <= this.s) { const x = this.a[this.i++]; g.play(x.c, x.who, x); } }
}
