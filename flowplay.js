/* 서서 싸우는 대목을 새 움직임(flow.js)으로 보여 준다.
   몇 초 앞을 조금씩 미리 계산해 두고, 붙잡기 · 쓰러짐 · 회전 공격은 예전 그림과 부드럽게 잇는다.
   경기 셈은 건드리지 않는다: 언제 무엇을 했는지는 그대로이고, 보이는 몸과 서 있는 자리만 바뀐다 */
const FP_IN = .35, FP_OUT = .3, FP_LEN = 6.4, FP_MIX = .28, FP_SM = x => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
/* 가드마다 쉬는 손의 자리: 기록의 손에서 [앞, 위, 오른쪽] m */
const FP_GD = { "두 뺨 가리기": [[-.03, .13, .03, .02], [.01, .14, -.05, .02]], "긴 앞손": [[.13, .08, .03, -.04], [.02, .1, 0]], "내린 앞손": [[.09, -.14, .02, -.2], [.02, .1, 0]], "벌린 두 손": [[.08, .06, -.06, -.06], [.09, .06, .06, -.06]], "반듯한 가드": [[.02, .1, 0], [.02, .1, 0]], "두 손 내리기": [[.1, -.1, -.03, -.17], [.05, .02, .02, -.1]], "긴 두 팔": [[.11, .12, 0, -.02], [.09, .12, 0, -.02]] };
/* 리듬마다 닮은 기록: 통통 뛰는 사람 2 · 1, 묵직한 사람 3 */
const FP_WHO = { "통통 뛰기": 2, "잔걸음": 2, "앞뒤로 흔들기": 1, "머리 흔들기": 1, "묵직하게 서기": 3, "앞발 톡톡": 3 };
/* 예전 그림으로 보여 줄 혼자 하는 동작 */
const FP_OLD = c => { const k = CL[c]; return !!k && (k.kind === "fall" || k.kind === "loop" || /^(spin|fknee|shotM)/.test(c)); };
/* 두 사람이 서 있는 대목들 { a 시작, b 끝, to 무엇으로 끝나나 } */
function fpSpans(acts, t0, t1, held) {
  const L = []; let s = held ? null : t0, free = null, down = false; const close = (t, to) => { if (s != null && t - s > .6) L.push({ a: s, b: t, to, k: L.length }); s = null; };
  for (const x of acts) {
    if (free != null && x.s >= free) { s = free; free = null; }
    if (PR[x.c] || /^(gStruggle|gPound|gElbow|gButt|gBackHit)/.test(x.c)) { close(x.s, "pair"); down = x.c === "rise"; free = PR[x.c] && PR[x.c].solo ? x.s + PR[x.c].d : null; continue; }
    const c = CL[x.c]; if (!c) continue; if (s == null && !down && c.kind !== "fall" && c.kind !== "loop" && (free != null || !/^(feint|back)$/.test(x.c))) { s = x.s; free = null; }
    if (c.kind === "loop") { close(x.s, "end"); down = true; } else if (c.kind === "fall") { close(x.s + .5, "fall"); down = true; }
  }
  if (s == null && free != null) s = free; close(t1, "end"); return L;
}
class FlowShow {
  constructor(g, acts, tr, held) {
    this.g = g; this.a = acts; this.tr = tr; this.t0 = tr[0][0] < .6 ? 0 : tr[0][0]; this.sp = fpSpans(acts, this.t0, tr[tr.length - 1][0], held); this.ch = []; this.job = null; /* 아무도 치지 않는 틈의 속이는 몸짓 */ this.fk = this.sp.flatMap(p => Flow.fakes(acts, p.a, p.b)); this.k = 0; this.last = 0; this.ms = [0, 0];
    /* 이 사이에는 예전 그림 */ this.old = [0, 1].map(i => acts.filter(x => x.who === i && FP_OLD(x.c)).map(x => { const C = CL[x.c], k = C.kind, n = acts.find(y => y.who === i && y.s > x.s + .01 && CL[y.c]); return { a: x.s, b: k === "hit" || k === "def" ? Math.min(x.s + C.d - .12, n ? Math.max(n.s, x.s + (C.h || 0) + .1) : 1e9) : 1e9 }; }));
  }
  /* 두 사람의 몸과 버릇 */
  men() {
    return this.mn ||= [0, 1].map(i => { const L = Flow.lib(), Q = this.g.body[i], B = this.g.base[i] || {}, bias = new Float32Array(L.N), me = FP_WHO[B.beat] || 2; let h = ((this.g.f[i].id || 0) * 7919 + i * 131 + 977) >>> 0; for (let n = 0; n < L.N; n++) { h = Math.imul(h ^ h >>> 15, 2246822507) >>> 0; h = h + 0x6d2b79f5 >>> 0; bias[n] = h / 4294967296 * .01 + (L.src[L.seg[n]] === me ? 0 : .05) + /* 얼어 있는 듯한 기록은 덜 고른다 */ clamp((.45 - L.AC[n]) / .3, 0, 1) * .1; } return { m: this.g.south[i] ? -1 : 1, need: this.g.need && this.g.need[i], bias, bd: { leg: Q.leg, tor: Q.tor, arm: Q.arm, sho: Q.sho, th: .42 * Q.leg, sh: .43 * Q.leg, ua: .295 * Q.arm, fa: .255 * Q.arm + .085 } }; });
  }
  /* 지치면 손이 내려간다 */
  man() { return this.men().map((m, i) => { const G = FP_GD[(this.g.base[i] || {}).guard] || FP_GD["반듯한 가드"], t = this.g.tired[i] || 0, /* 지치면 손이 처진다 (이미 내린 손은 그대로) */ d = v => { const q = v[1] < -.2 ? 0 : t; return [v[0] - .03 * q, v[1] - .09 * q, v[2], (v[3] ?? -.05) - .12 * q]; }; return { ...m, gd: { l: d(G[0]), r: d(G[1]) } }; }); }
  /* 경기 셈이 준 길 */
  path(s) { const T = this.tr; let k = Math.min(this.k, T.length - 2); while (k > 0 && T[k][0] > s) k--; while (k < T.length - 2 && T[k + 1][0] < s) k++; this.k = k; const a = T[k], b = T[k + 1], e = clamp((s - a[0]) / (b[0] - a[0] || 1), 0, 1), q = n => a[n] + (b[n] - a[n]) * e; return [[q(1), q(2)], [q(3), q(4)]]; }
  /* ── 계산 ── s 까지 봤을 때 다음에 할 일 */
  todo(s, far) {
    const c = this.ch.at(-1), e = c && c.pc.at(-1);
    if (c && !c.done) { const end = e.t0 + (e.T - 1) / 60; if (end - .3 > s) { const lo = Math.max(end - 2.4, s + .2, e.t0 + .4), hi = Math.max(end - 1, s + .3); if (lo > s + far) return null; const cut = this.cut(e, lo, Math.min(hi, end - .3)); return { c, sp: c.sp, t0: e.t0 + cut / 60, e, cut }; } /* 너무 늦었다: 새로 시작 */ c.done = 1; c.b = Math.min(c.b, end - FP_OUT); }
    let k = c ? c.sp.k : 0; while (k < this.sp.length && this.sp[k].b < s + .8) k++; const sp = this.sp[k]; if (!sp) return null; const t0 = Math.max(sp.a, c && c.sp === sp ? c.b + FP_OUT : sp.a, s > sp.a + .02 ? s + .12 : sp.a); if (t0 > s + far || sp.b - t0 < .8) return null; return { c: null, sp, t0 };
  }
  /* 이어 붙이기 좋은 장: 두 사람 다 발을 디디고, 주고받는 때가 아니고, 방금 기록을 옮긴 때도 아닌 */
  cut(e, lo, hi) {
    const a = Math.max(2, Math.ceil((lo - e.t0) * 30)), b = Math.max(a, Math.floor((hi - e.t0) * 30)), ev = [...e.r.B.map(x => [x.n, x.h.k ? 26 : 19]), ...e.r.E.flat().filter(x => x.def).map(x => [x.n, 20])]; let bm = b, bs = 1e9;
    for (let q = b; q >= a; q--) { const m = q * 2; let v = (b - q) * .02; for (const [n, w] of ev) v += 6 * Math.max(0, 1 - Math.abs(n - m) / w); for (const X of e.r.X) { const R = X.R; let r = R.length - 1; while (r > 0 && R[r][0] > q) r--; if (r && q - R[r][0] < 11) v += 3 * (1 - (q - R[r][0]) / 11); v += 1.2 * (X.FT[0].air[m] + X.FT[1].air[m]); } for (const O of e.r.O) if (O.st[m]) v += .8; if (v < bs) { bs = v; bm = q; } }
    return bm * 2;
  }
  /* 이어받을 모습 */
  state(e, m) { return { th: e.r.TS[m], who: e.r.X.map((X, i) => { const q = m >> 1, R = X.R; let r = R.length - 1; while (r > 0 && R[r][0] > q) r--; return { k: X.S[Math.min(q, X.S.length - 1)], age: Math.min(99, q - R[r][0] + (r ? 0 : 99)), p: [0, 1].map(x => X.pq[m * 2 + x] + e.r.O[i].wx[m * 2 + x]), feet: [0, 1].map(j => [0, 1].map(x => X.FT[j].b[m * 2 + x] + e.r.O[i].wf[j][m * 2 + x])), O: e.r.O[i].st[m] && { ...e.r.O[i].st[m], x: 0, x0: e.r.O[i].st[m].x0 - e.r.O[i].st[m].x, fl: e.r.O[i].st[m].fl - e.r.O[i].st[m].x, fr: e.r.O[i].st[m].fr - e.r.O[i].st[m].x } }; }) }; }
  begin(w) {
    const { sp, t0, e, cut } = w, last = sp.b + FP_OUT + .1, len = !e && !this.sync && t0 < this.t0 + .1 ? 3.6 : FP_LEN, T = Math.round((Math.min(last - t0, last - t0 < len * 1.35 ? 1e9 : len)) * 60) + 1, t1 = t0 + T / 60;
    this.job = { w, T, g: Flow.plan({ t0, T, man: this.man(), st: e ? this.state(e, cut) : { th: null, who: [{ k: -1 }, { k: -1 }] }, at: s => this.path(s), cage: CAGE_IN, A: this.a.filter(x => x.s > t0 - 1 && x.s < t1 + 1 && !PR[x.c]).concat(this.fk.filter(x => x.s > t0 - 1 && x.s < t1 + 1)), hold: sp.to === "pair" && t1 > sp.b ? sp.b : null }) };
  }
  put(r, s) {
    const { w, T } = this.job; this.job = null; let c = w.c; if (!c) this.ch.push(c = { sp: w.sp, a: this.sync ? Math.max(w.t0, s) : Math.max(w.t0, s + .06) /* 바뀌기 직전 모습을 적어 둘 틈 */, b: w.sp.b, pc: [], done: 0 }); const e = { t0: w.t0, T, P: r.P, r, in: Math.max(w.t0, s) }; /* 외치면 지금 보이는 대목에서 이어야 하므로 앞 대목까지는 남긴다 */ if (c.pc.length > 1) c.pc.at(-2).r = null; c.pc.push(e); if (w.t0 + (T - 1) / 60 >= w.sp.b + FP_OUT) c.done = 1;
    /* 지나간 대목은 버린다 */ if (this.live) { while (c.pc.length > 2 && c.pc[1].in + 1 < s) c.pc.shift(); while (this.ch.length > 1 && this.ch[0].b + 2 < s) this.ch.shift(); }
  }
  /* ms 만큼만 계산한다. 넉넉히 앞서 있으면 쉰다 */
  run(s, ms, far = 3.6) { const t = performance.now(); let n = 0; do { if (!this.job) { const w = this.todo(s, far); if (!w) break; this.begin(w); } const r = this.job.g.next(); if (r.done) this.put(r.value, s); n++; } while (performance.now() - t < ms); if (n) { this.ms[0] += performance.now() - t; this.ms[1] = Math.max(this.ms[1], performance.now() - t); } return n; }
  /* a 에서 b 까지 한꺼번에 (다시 보기) */
  all(a, b) { for (let i = 0; i < 40; i++) { const c = this.ch.at(-1), e = c && c.pc.at(-1); if (e && !this.job && e.t0 + e.T / 60 > b + .3) break; if (!this.run(a, 1e9, b - a + 1)) { const sp = this.sp.find(p => p.a > a && p.a < b && !this.ch.some(c => c.sp === p)); if (!sp) break; a = sp.a; } else a = Math.max(a, (this.ch.at(-1) || { a }).a); } }
  /* 같은 장면을 처음부터 다시: 계산해 둔 것을 그대로 쓴다 */
  again() { const c = this.ch[0]; if (c && c.sp.a <= this.t0 + .01) { c.a = this.t0; c.pc[0].in = this.t0; } this.iz = null; this.k = 0; this.last = 0; return this; }
  /* ── 보기 ── */
  chain(s) { for (let i = this.ch.length - 1; i >= 0; i--) { const c = this.ch[i]; if (s >= c.a && s < c.b + FP_OUT) return c; } return null; }
  /* 그 순간 새 움직임을 얼마나 쓰나 */
  cover(s, c = this.chain(s)) { if (!c) return 0; const e = c.pc.at(-1); if (s > e.t0 + (e.T - 1) / 60) return 0; const st = c.a <= this.t0 + .01 ? 1 : FP_SM((s - c.a) / FP_IN); return st * (1 - FP_SM((s - c.b) / FP_OUT)); }
  /* 그 순간의 관절 (링 좌표): 앞 대목과 뒤 대목이 겹치는 동안은 섞는다 */
  at(c, i, k, s, o) {
    const L = c.pc; let j = L.length - 1; while (j > 0 && s < L[j].in) j--; const get = (e, q) => { const f = clamp((s - e.t0) * 60, 0, e.T - 1.001), n = Math.floor(f), u = f - n, a = e.P[i][k], b = n * 3; q[0] = a[b] + (a[b + 3] - a[b]) * u; q[1] = a[b + 1] + (a[b + 4] - a[b + 1]) * u; q[2] = a[b + 2] + (a[b + 5] - a[b + 2]) * u; return q; };
    get(L[j], o); if (j && s < L[j].in + FP_MIX) { const w = FP_SM((s - L[j].in) / FP_MIX), p = get(L[j - 1], [0, 0, 0]); for (let x = 0; x < 3; x++) o[x] = p[x] + (o[x] - p[x]) * w; } return o;
  }
  /* 두 사람의 자리: 디딘 발이 옮겨 간 곳 */
  spot(s, c) { const a = this.at(c, 0, "pel", s, [0, 0, 0]), b = this.at(c, 1, "pel", s, [0, 0, 0]), dx = b[0] - a[0], dz = b[2] - a[2], d = Math.hypot(dx, dz) || .001, h = Math.max(.1, d - this.g.far) / 2 / d, mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2; return [[mx - dx * h, mz - dz * h], [mx + dx * h, mz + dz * h]]; }
  place(s, P) {
    const c = this.chain(s); let w = this.cover(s, c), Q; if (w) Q = this.spot(s, c); else { /* 아직 계산하지 않은 앞날: 지금 어긋난 만큼 그대로 */ const c = this.ch.at(-1); if (!c || c.done || !c.pc.length || s < c.a) return P; const e = c.pc.at(-1), l = e.t0 + (e.T - 2) / 60; if (s < l) return P; const q = this.spot(l, c), p = this.path(l); w = Math.exp(-(s - l) / 1.4); Q = P.map((v, i) => [v[0] + q[i][0] - p[i][0], v[1] + q[i][1] - p[i][1]]); }
    return P.map((v, i) => [v[0] + (Q[i][0] - v[0]) * w, v[1] + (Q[i][1] - v[1]) * w]);
  }
  /* 새 움직임을 보일 때인가. 회전 공격은 예전 그림 */
  on(i, s, c) { if (!c || s < c.a || s >= c.b) return 0; const e = c.pc.at(-1); if (s > e.t0 + (e.T - 1) / 60) return 0; for (const o of this.old[i]) { if (s < o.a + .03) break; if (s < o.b) return 0; } return 1; }
  /* 무대의 두 사람 F 에 새 몸을 입힌다. 예전 그림과 바뀌는 순간에는 바뀌기 직전 모습과의 차이를 남겨 두었다가 서서히 없앤다 */
  dress(F, A, s) {
    const c = this.chain(s), I = this.iz ||= [{}, {}], N = F.slice(); for (const k in F) N[k] = F[k]; let any = 0; const W = q => [A.x[0] * q[0] + A.z[0] * q[2], q[1], A.x[1] * q[0] + A.z[1] * q[2]], L = q => [A.x[0] * q[0] + A.x[1] * q[2], q[1], A.z[0] * q[0] + A.z[1] * q[2]], m = [A.m[0], 0, A.m[1]];
    for (const i of [0, 1]) {
      const J = F[i]; if (!J) continue; const z = I[i], w = this.on(i, s, c), dt = s - (z.s ?? -9), sw = J.m > 0; let P; if (w) { P = {}; const q = [0, 0, 0]; for (const k of Flow.JN) { this.at(c, i, k, s, q); const n = sw || !/^[lr][A-Z]/.test(k) ? k : (k[0] === "l" ? "r" : "l") + k.slice(1); P[n] = k === "face" ? V.nor(L(q)) : L(V.sub(q, m)); } for (const c of ["l", "r"]) P[c + "Wr"] = V.lerp(P[c + "El"], P[c + "Hd"], .75); P.pt = [0, 0, 0]; P.ct = [0, 0, 0]; const b = this.men()[i].bd; fpFirm(P, b, 1); }
      const cut = z.w != null && z.w !== w && dt > 0 && dt < .12; if (!w && !z.d && !cut && !this.soon(i, s, c)) { z.w = w; z.s = s; z.P = null; continue; }
      if (!P) { const O = anatPose(J); P = {}; for (const k in O) P[k] = O[k]; }
      const G = {}; for (const k of FP_K) if (P[k]) G[k] = FP_DIR(k) ? W(P[k]) : V.add(W(P[k]), m);
      if (cut && z.P) { /* 바뀌는 순간 */ z.d = {}; z.t = s; const v = Math.min(1, dt / .017); for (const k of FP_K) { const p = z.P[k], q = G[k]; if (!p || !q) continue; const u = z.V && z.V[k] ? z.V[k] : [0, 0, 0]; z.d[k] = [V.sub(V.add(p, u, dt), q), u]; } }
      else if (dt >= .12 || dt < 0) z.d = null;
      if (z.d) { const t = s - z.t; if (t > .5) z.d = null; else { if (z.g && dt > 0) { for (const k in z.d) if (z.g[k] && G[k]) { let v = V.sub(z.d[k][1], V.mul(V.sub(G[k], z.g[k]), 1 / dt)); const l = V.len(v); if (l > 5) v = V.mul(v, 5 / l); z.d[k][1] = v; } z.g = null; } else if (!t) z.g = G; P = fpInert(P, z.d, t, L, this.men()[i].bd, w); } }
      const S = {}; for (const k of FP_K) if (P[k]) S[k] = FP_DIR(k) ? W(P[k]) : V.add(W(P[k]), m); if (dt > 0) { z.V = z.P && dt < .12 ? {} : null; if (z.V) for (const k in S) if (z.P[k]) { const u = V.mul(V.sub(S[k], z.P[k]), 1 / dt), l = V.len(u); z.V[k] = l > 5 ? V.mul(u, 5 / l) : u; } z.P = S; } z.w = w; z.s = s; if (w || z.d) { any = 1; const k = z.d ? w ? Math.min(1, (s - z.t) / .3) : 1 - FP_SM((s - z.t) / .45) : 1; N[i] = fpJoint(J, k > .01 ? fpSink(P, k) : P); }
    }
    return any ? N : F;
  }
  /* 곧 새 움직임으로 바뀌는가 (바뀌기 직전 모습을 적어 두어야 하는 때) */
  soon(i, s, c) { if (this.on(i, s + .09, c)) return 1; const n = this.ch.at(-1); return !!n && n.a > s && n.a < s + .09; }
}
const FP_K = ["pel", "spi", "che", "nek", "hed", "top", "lSh", "rSh", "lEl", "rEl", "lHd", "rHd", "lHp", "rHp", "lKn", "rKn", "lAn", "rAn", "lTo", "rTo", "pt", "ct", "face"], FP_DIR = k => k === "face";
/* 남은 차이 d 를 더한다: 처음 빠르기를 이어받아 .3초쯤에 사라진다 */
function fpInert(P, d, t, L, bd, own) {
  const w = 15, e = Math.exp(-w * t), R = { ...P }, off = k => { const [x, v] = d[k] || [[0, 0, 0], [0, 0, 0]]; return L([0, 1, 2].map(j => (x[j] + (v[j] + w * x[j]) * t) * e)); }, ln = (Q, a, b) => V.len(V.sub(Q[a], Q[b]));
  for (const k of FP_K) if (P[k]) R[k] = V.add(P[k], off(k)); /* 멀리 옮겨야 하는 발은 살짝 들어서 */ for (const c of ["l", "r"]) { const x = d[c + "To"] && d[c + "To"][0], l = x ? Math.hypot(x[0], x[2]) : 0; if (l > .05) { const y = Math.min(.07, l * .3) * Math.sin(Math.PI * Math.min(1, t / .28)); R[c + "To"] = V.add(R[c + "To"], [0, y, 0]); R[c + "An"] = V.add(R[c + "An"], [0, y, 0]); } if (R[c + "To"][1] < .02) R[c + "To"] = [R[c + "To"][0], .02, R[c + "To"][2]]; }
  /* 차이를 더해도 몸통은 굳은 뼈로. 예전 그림의 몸통은 제 모양에서 벗어난 만큼을 그대로 둔다 */ if (own) fpFirm(R, bd); else { const A = fpFirm({ ...P }, bd); fpFirm(R, bd); for (const k of FP_RG) R[k] = V.add(R[k], V.sub(P[k], A[k])); }
  const fix = (a, m, b, l1, l2, o) => { const q = V.sub(R[b], R[a]), l0 = V.len(q) || .001, l = Math.min(l0, (l1 + l2) * .999), n = V.mul(q, 1 / l0), x = (l1 * l1 - l2 * l2 + l * l) / 2 / l, h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = V.sub(R[m], V.add(R[a], n, x)); let u = V.add(p, n, -V.dot(p, n)); const z = V.len(u); /* 팔다리가 거의 펴졌을 때 굽는 쪽이 뒤집히지 않게 */ if (z < .06) u = V.add(u, V.add(o, n, -V.dot(o, n)), (.06 - z)); const y = V.len(u) || .001; R[b] = V.add(R[a], n, l); R[m] = V.add(V.add(R[a], n, x), u, h / y); };
  for (const c of ["l", "r"]) { const t = V.sub(R[c + "To"], R[c + "An"]), f = ln(P, c + "To", c + "An"); fix(c + "Hp", c + "Kn", c + "An", ln(P, c + "Hp", c + "Kn"), ln(P, c + "Kn", c + "An"), P.face); R[c + "To"] = V.add(R[c + "An"], t, f / (V.len(t) || .001)); const w = P[c + "Wr"] || V.lerp(P[c + "El"], P[c + "Hd"], .75); /* 손이 제 어깨 속을 지나지 않게 앞으로 돌아간다 */ { let v = V.sub(R[c + "Hd"], R[c + "Sh"]), d = V.len(v); if (d < .26) { v = V.add(v, R.face, .16 * (1 - d / .26)); d = V.len(v) || .001; if (d < .26) v = V.mul(v, (.18 + (d / .26) ** 2 * .08) / d); R[c + "Hd"] = V.add(R[c + "Sh"], v); } } fix(c + "Sh", c + "El", c + "Hd", ln(P, c + "Sh", c + "El"), V.len(V.sub(P[c + "El"], w)) + V.len(V.sub(w, P[c + "Hd"])), [0, -1, 0]); R[c + "Wr"] = V.lerp(R[c + "El"], R[c + "Hd"], .75); } R.face = V.nor(R.face); return R;
}
/* 몸통을 굳은 뼈로 다시 세운다. 팔다리는 손발을 둔 채 새 어깨와 엉덩이에서 다시 푼다 (arms = 1) */
const FP_RG = ["spi", "che", "nek", "hed", "top", "lSh", "rSh", "lHp", "rHp", "pt", "ct"];
function fpFirm(P, bd, arms) {
  for (const k of FP_RG) P[k] = P[k].slice(); if (!arms) { /* 섞은 그림은 골반과 가슴의 위쪽 점에서 읽는다 */ const h = V.nor(V.sub(P.rHp, P.lHp)), c = V.nor(V.sub(P.rSh, P.lSh)), flat = (v, a) => V.nor(V.add(v, a, -V.dot(v, a))), u = flat(V.sub(P.pt, P.pel), h), w = V.cross(u, h), g = flat(V.sub(P.ct, P.nek), c), q = V.cross(g, c), v = V.add(V.mul(g, .9907), q, -.1357), n = V.cross(v, c), m = V.lerp(P.lSh, P.rSh, .5); P.spi = V.add(V.add(P.pel, u, .1406), w, -.0523); P.che = V.add(V.add(m, v, -.175), n, -.03); }
  const S = arms && { l: P.lSh.slice(), r: P.rSh.slice(), lh: P.lHp.slice(), rh: P.rHp.slice() }; Flow.rigid(P, 0, 1, bd.tor, bd.sho); if (!arms) return P;
  for (const c of ["l", "r"]) { if (V.len(V.sub(P[c + "Sh"], S[c])) > 5e-4) [P[c + "El"], P[c + "Hd"]] = fpLimb(P[c + "Sh"], P[c + "Hd"], bd.ua, bd.fa, P[c + "El"]); if (V.len(V.sub(P[c + "Hp"], S[c + "h"])) > 5e-4) { const [k, a] = fpLimb(P[c + "Hp"], P[c + "An"], bd.th, bd.sh, P[c + "Kn"]); P[c + "To"] = V.add(P[c + "To"], V.sub(a, P[c + "An"])); P[c + "Kn"] = k; P[c + "An"] = a; } P[c + "Wr"] = V.lerp(P[c + "El"], P[c + "Hd"], .75); } return P;
}
/* 두 발이 다 떠 있으면 낮은 발이 바닥에 닿게 온몸을 낮춘다 (달려들 때 붕 뜨지 않게) */
function fpSink(P, k) { const y = Math.min(P.lTo[1], P.rTo[1]) - .035; if (y < .008 || P.pel[1] < .55) return P; const d = y * y * y / (y * y + 4e-4) * k, R = { ...P }; for (const n in P) if (n !== "face" && Array.isArray(P[n])) R[n] = [P[n][0], P[n][1] - d, P[n][2]]; return R; }
/* 두 마디: 뿌리 a, 끝 b, 가운데는 지금 굽은 쪽으로 */
function fpLimb(a, b, l1, l2, m) { const q = V.sub(b, a), l0 = V.len(q) || .001, l = Math.max(Math.abs(l1 - l2) + .02, Math.min(l0, (l1 + l2) * .9995)), n = V.mul(q, 1 / l0), x = (l1 * l1 - l2 * l2 + l * l) / 2 / l, h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = V.sub(m, a), u = V.nor(V.add(p, n, -V.dot(p, n))); return [V.add(V.add(a, n, x), u, h), V.add(a, n, l)]; }
/* 골반과 가슴이 향하는 위쪽 */
function fpUps(P) { const c = V.nor(V.sub(P.rSh, P.lSh)), v = V.sub(P.ct, P.nek), g = V.nor(V.add(v, c, -V.dot(v, c))); return [V.nor(V.sub(P.pt, P.pel)), V.add(V.mul(g, .9907), V.cross(g, c), -.1357)]; }
/* 카메라, 물방울, 옛 그림이 읽는 값도 새 몸에 맞춘다 */
function fpJoint(J, P) {
  const D = Object.create(J), [pu, cu] = fpUps(P), m = V.lerp(P.lSh, P.rSh, .5); D.fp = P; D.pel = D.pelvis = P.pel; D.u = V.nor(V.sub(P.nek, P.pel)); D.cu = cu; D.pu = pu; D.che = V.add(m, cu, -.055); D.hed = D.head = V.lerp(P.hed, P.top, .42); D.hu = V.nor(V.sub(P.top, P.hed)); D.hn = P.face; const sd = V.nor(V.sub(P.lSh, P.rSh)); D.n = D.nn = V.nor(V.cross(sd, D.u)); D.s = V.mul(sd, J.m); D.neck = P.nek; D.chest = V.add(D.che, D.n, .1); D.belly = V.add(V.lerp(P.pel, P.nek, .4), D.n, .12);
  for (const c of ["l", "r"]) { const o = anatSide(J, c); D[c + "s"] = V.add(P[o + "Sh"], cu, -.055); D[c + "e"] = P[o + "El"]; D[c + "h"] = P[o + "Wr"]; D[c + "hip"] = P[o + "Hp"]; D[c + "k"] = D[c + "knee"] = P[o + "Kn"]; D[c + "f"] = P[o + "An"]; D[c + "t"] = P[o + "To"]; D[c + "calf"] = V.lerp(P[o + "Kn"], P[o + "An"], .45); D[c + "thi"] = V.lerp(P[o + "Hp"], P[o + "Kn"], .6); } return D;
}
/* ── 무대와 재생에 끼우기 ── */
const fpKept = new WeakMap();
{
  const S = Stage.prototype, frame0 = S.frame, reset0 = S.reset, R = Replay.prototype, at0 = R.at, step0 = R.step;
  S.reset = function () { this.fs = null; this.F2 = null; return reset0.call(this); };
  S.frame = function () { const F = frame0.call(this); this.F2 = null; if (!this.fs || this.fst < this.fsk /* 보이지 않고 지나가는 장 */) return F; const N = this.fs.dress(F, this.A, this.fst); if (N !== F) this.F2 = N; return N; };
  /* 예전 그림으로 들어가 치는 사람은 상대의 보이는 몸을 보고 거리를 잡는다 */
  const lunge0 = S.lunge; S.lunge = function (i, n, t) { const F = this.F, N = this.F2 && this.F2[1 - i]; if (!F || !N || !N.fp || this.S[i].dc === this.clock) return lunge0.call(this, i, n, t); const X = Object.create(N), d = i ? -1 : 1, x = d * this.A.g / 2, a = this.fs && this.fs.a.find(q => q.who === i && q.c === n && q.s > this.fst - 1 && q.s < this.fst + .7); X.raw = { ...N.raw, root: x }; /* 피하는 상대는 쫓지 않는다: 원래 머리가 있던 자리로 친다 */ if (a && a.miss && /lean|back|slip|duck/.test(a.df || "")) X[CL[n].part] = [x + d * (this.nom[i][n] - .1), 0, 0]; this.F = F.slice(); this.F[1 - i] = X; try { return lunge0.call(this, i, n, t); } finally { this.F = F; } };
  /* 맞은 자리의 물방울과 피는 보이는 몸에서 */
  for (const k of ["impact", "wet", "blow"]) { const f = S[k]; S[k] = function (...a) { const F = this.F; if (this.F2) this.F = this.F2; try { return f.apply(this, a); } finally { this.F = F; } }; }
  R.at = function (s) { const P = at0.call(this, s); return this.fs ? this.fs.place(s, P) : P; };
  /* 빨리 넘기는 동안은 다음 큰 장면 앞만 준비한다 */
  const fast = r => typeof opt === "object" && opt.hl === 1 && typeof P === "object" && P && P.rp === r && !bigNear(P.time);
  R.step = function (dt) {
    const f = this.fs; if (f) { const now = performance.now(), s = this.s + dt; if (typeof P === "object" && P && P.rp === this) f.live = 1; if (f.sync) f.all(s, s + .1); else if (fast(this)) { const b = P.big.find(t => t - 3.5 > s); if (b != null && b - 3.5 - s < 9 && now - f.last > 6) { f.run(Math.max(s, b - 3.6), 5, .5); f.last = performance.now(); } } else if (now - f.last > 6) { const c = f.chain(s), e = c && c.pc.at(-1), h = e ? e.t0 + e.T / 60 - s : 0; f.run(s, f.ch.length ? h < 1 ? 11 : h < 1.8 ? 6 : 2.5 : 24); f.last = performance.now(); } }
    step0.call(this, dt); this.g.fs = f; this.g.fst = this.s;
  };
  /* 다시 보기처럼 한 대목만 볼 때: 미리 다 계산한다 */
  R.ready = function (a, b) { const f = this.fs; if (f) { f.sync = 1; f.live = 0; const k = fpKept.get(this.src); /* 막대를 끌 때마다 다시 계산하지 않게 */ if (k && k.a === a && k.b === b) f.ch = k.ch; else { f.all(a, b); fpKept.set(this.src, { a, b, ch: f.ch }); } } return this; };
  /* 외친 뒤: 지금 움직임에서 이어서 새 앞날을 계산한다 */
  R.turn = function (n) { const o = this.fs, f = n.fs; if (!f) return; this.fs = f; if (!o) return; const s = this.s, c = o.chain(s); f.ch = []; if (c && !c.done || c && c.b > s + 1) { const sp = f.sp.find(p => p.a <= s && p.b > s); if (sp) { const e = c.pc.find((e, k) => e.t0 <= s && (!c.pc[k + 1] || c.pc[k + 1].in > s)); if (e && e.r) { c.pc.length = c.pc.indexOf(e) + 1; c.sp = sp; c.b = sp.b; c.done = 0; e.T = Math.min(e.T, Math.max(60, Math.round((s + 1.3 - e.t0) * 60))); f.ch = [c]; } } } };
}
/* 재생마다 하나 */
function flowTo(rp, held) { const T = rp.tr; if (typeof FLOWDATA === "undefined" || !T || T.length < 3 || !rp.a.length) return null; const f = new FlowShow(rp.g, rp.a, T, held); return f; }
/* 경기가 아닌 화면에서도 같은 움직임으로: 첫 화면의 시연, 경기를 앞두고 마주 선 두 사람. 제자리에 머무는 길을 만들어 준다 */
const fpStay = (g, len) => [0, len / 2, len].map(t => [t, ...g.P[0], ...g.P[1]]);
function fpIdle(g) { if (typeof FLOWDATA === "undefined") return null; const r = new Replay(g, [], fpStay(g, 3600)); r.fs = new FlowShow(g, [], r.tr); r.fs.live = 1; return r; }
/* 경기가 시작될 때 멈칫하지 않게, 화면이 한가할 때 기록을 풀어 두고 계산을 한 번 돌려 본다 */
function flowWarm() {
  const L = Flow.lib(), bd = { leg: 1, tor: 1, arm: 1, sho: 1, th: .42, sh: .43, ua: .295, fa: .34 }, m = i => ({ m: i ? -1 : 1, need: null, bias: new Float32Array(L.N), bd, gd: { l: [0, 0, 0], r: [0, 0, 0] } }), A = [["jab", 0, .3], ["block", 1, .4], ["cross", 0, .9, .8], ["calf", 1, 1.5, .6], ["hook", 0, 2.1, 1.1], ["stagger", 1, 2.3], ["bodyk", 0, 2.9, .5]].map(([c, who, s, f]) => ({ c, who, s, f: f || 0, miss: !f && CL[c].kind === "hit" ? 1 : 0, df: "block" }));
  return Flow.plan({ t0: 0, T: 240, man: [m(0), m(1)], st: { th: null, who: [{ k: -1 }, { k: -1 }] }, at: () => [[-.7, 0], [.7, 0]], cage: CAGE_IN, A, hold: null });
}
if (typeof window !== "undefined" && typeof FLOWDATA !== "undefined") window.addEventListener("load", () => {
  let g = null; const idle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 4000 }) : setTimeout(() => f({ timeRemaining: () => 6 }), 40), go = d => { /* 경기가 이미 돌고 있으면 그쪽이 한다 */ if (typeof P === "object" && P && P.rp && P.rp.fs) return; try { if (!g) { g = flowWarm(); return idle(go); } const t = performance.now(), n = Math.max(3, Math.min(8, d.timeRemaining())); while (performance.now() - t < n) if (g.next().done) return; idle(go); } catch (e) { } }; setTimeout(() => idle(go), 1200);
});
