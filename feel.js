/* 타격감. 맞는 순간 화면이 멈칫하고 흔들리고, 맞은 몸이 밀리고, 다운과 KO 는 잠깐 느려지고, 묵직한 소리가 난다.
   그림과 소리에만 쓰고 경기 셈에는 들어가지 않는다. 숫자는 세기: stop 멈칫 · shake 흔들림 · push 밀림 · slow 느린 화면 · snd 소리 */
const FEEL = { stop: 1.15, shake: 2, push: 1.35, slow: 1, snd: 1.15 };
{
  /* 톡 건드린 주먹 0 ~ 가장 센 한 방 1 */
  const power = f => clamp((f - .25) / 1.05, 0, 1), legHit = p => /calf|leg|knee|thi/.test(p);
  const S = Stage.prototype, R = Replay.prototype, impact0 = S.impact, shove0 = S.shove, gauge0 = S.gauge, thud0 = S.thud, draw0 = S.draw, view0 = S.view, reset0 = S.reset, blow0 = S.blow, at0 = R.at, step0 = R.step;
  /* 훅과 하이킥은 옆에서 온다: 치는 손발이 몸의 어느 쪽인지 */
  const hkSide = (g, j, n) => { const J = g.F && g.F[j], h = (CL[n] && CL[n].hk) || HAND[n] || "rf", o = h[0] === "l" ? ["rs", "ls"] : ["ls", "rs"]; return J ? Math.sign(J[o[0]][2] - J[o[1]][2]) || 1 : 1; };
  /* 닿았을 때 손발 끝마디와 맞은 곳 가운데 사이 거리 m */
  const touch = (k, part) => part === "head" ? k[1] === "h" ? .185 : k[1] === "f" ? .25 : .2 : k[1] === "f" ? .22 : .14;
  /* 치는 손발의 끝마디 이름 */
  const limb = (c, n) => { const h = c.hk || HAND[n] || "rf"; return c.hdb ? "hed" : c.elb ? h[0] + "e" : c.knee ? h[0] + "k" : h; };
  const fresh = () => ({ fx: [0, 0], hx: 0, lead: 0, hold: 0, slow: 0, slowD: 1, slowK: 1, t: 9, A: 0, dir: [1, 0], p: null });
  const quake = (q, A, dir) => { if (A > q.A * Math.exp(-q.t / .11)) { q.A = A; q.t = 0; if (dir) q.dir = dir; } };
  Object.assign(S, {
    reset() { reset0.call(this); this.fl = fresh(); },
    /* 멈칫과 흔들림은 보통 빠르기로 보는 경기에서만. 빨리 넘기기 · 다시 보기 · 미리 보기에서는 끈다 */
    pace(on) { if (this.feel && !on) Object.assign(this.fl, { hold: 0, lead: 0, slow: 0, A: 0 }); return this.feel = on; },
    /* 이 한 방에 휘청이면 1, 쓰러지면 2 */
    falls(i) { const r = this.reel; if (!r) return 0; let k = 0; for (let j = Math.max(0, r.i - 4); j < r.a.length && r.a[j].s <= r.s + .12; j++) { const x = r.a[j], c = CL[x.c]; if (x.who !== i || !c || x.s < r.s - .1) continue; if (c.kind === "fall") k = 2; else if (x.c === "stagger") k = Math.max(k, 1); } return k; },
    impact(i, part, f) {
      impact0.call(this, i, part, f); const q = this.fl ||= fresh(), s = power(f), dn = this.falls(i), J = this.F && this.F[i], n = this.pair ? this.pair.n : this.S[1 - i].n.replace(/2$/, ""), d = i ? 1 : -1;
      q.dir = V.nor(/upper|knee/.test(n) ? [.45 * d, -1, 0] : n === "over" || legHit(part) ? [.8 * d, .6, 0] : [d, .12, 0]); q.p = J ? J[part] || J.hed : q.p; q.s = s; q.i = i; q.part = part; q.g = 0; q.by = this.S[1 - i].n; this.meet(q, i, part, J);
      if (this.feel) {
        q.lead = .012; q.hold = Math.max(q.hold, (.03 + .125 * s + (dn > 1 ? .05 : 0)) * FEEL.stop); if (dn && s > .55) { q.slow = q.slowD = dn > 1 ? .62 : .36; q.slowK = dn > 1 ? .32 : .45; }
        if (!still) { if (this.fx) this.fx.f = Math.min(this.fx.f, .8); quake(q, (.005 + .036 * s ** 1.25 + (dn > 1 ? .012 : 0)) * FEEL.shake); }
      }
      if (!this.pair) { const u = [d, /upper|knee/.test(n) ? .5 : .05, 0], k = FEEL.push * s; if (!legHit(part)) { this.bump(i, "p", u, 1.25 * k); this.bump(i, "c", u, 1.1 * k); if (part === "head") this.bump(i, "h", /hook|high|spin|bhook/.test(n) ? [u[0] * .7, .1, hkSide(this, 1 - i, n) * .7] : u, (dn > 1 ? 3.4 : 1.2) * k); if (part === "head" && J && J.hu && J.hn) { /* 맞은 얼굴은 손발이 지나간 쪽으로 홱 돌아간다 */ const A = this.F[1 - i], hk = (CL[n] && CL[n].hk) || HAND[n] || "rf", sd = V.nor(V.sub(A[hk[0] === "l" ? "rs" : "ls"], A[hk[0] + "s"])), w = Math.sign(V.dot(V.cross(J.hu, J.hn), V.add([d, 0, 0], sd))) || 1; this.bump(i, "t", [w, 0, 0], (/hook|high|spin|elbow/.test(n) ? 21 : /upper|knee/.test(n) ? 4 : 11) * k); } } else this.bump(i, "p", [d * .4, -.5, 0], .8 * k); }
      if (this.onhit) this.onhit(i, part, f, dn);
    },
    /* 닿은 자리를 적어 둔다. 멈칫하는 동안 맞은 몸은 이 자리에 붙어 있고, 벌어져 있던 틈은 둘이 나눠 좁힌다.
       손발은 상대를 따라 겨누므로 지금 손발까지의 거리로 재면 몸만 계속 끌려간다 */
    meet(q, i, part, J) {
      const b = this.pair ? null : CL[q.by], O = this.F && this.F[1 - i], m = b && b.kind === "hit" && limb(b, q.by), d = i ? 1 : -1; q.at = null; if (!m || !J || !O || !O[m]) return;
      const a = O[m], h = J[part] || J.hed, l = V.len(V.sub(a, h)), gap = clamp(l - touch(m, part), 0, .2), x = (h[0] - a[0]) * d, s = l - gap, y = h[1] - a[1], z = h[2] - a[2]; q.at = { x: a[0], d, f: q.fx[1 - i], go: gap * .4, dx: Math.max(Math.min(x, Math.sqrt(Math.max(0, s * s - y * y - z * z))), x - gap * .6) };
    },
    /* 가드에 막힌 한 방도 툭 부딪힌다 */
    blow(j, part, f, df) { blow0.call(this, j, part, f, df); if (!df || this.pair) return; const q = this.fl ||= fresh(), big = HEFT[((CL[this.S[j].n] || {}).hk || HAND[this.S[j].n] || "rf")[1]] > 4 ? 1 : .6; if (this.feel) { if (q.hold <= 0) q.g = 1; q.hold = Math.max(q.hold, .022 * big * FEEL.stop); if (!still) quake(q, .007 * big * FEEL.shake, [j ? -1 : 1, .1, 0]); } if (this.onhit) this.onhit(1 - j, "guard", big, 0); },
    /* 실린 주먹: 닿기 직전부터 멈칫이 끝날 때까지 손발이 맞은 자리에 붙어 있고, 모자라면 몸이 따라 들어간다. 맞은 몸은 그동안 부르르 떤다 */
    shove(i, P) {
      shove0.call(this, i, P); const q = this.fl; if (!q || !P) return; const s = this.S[i], c = this.pair ? null : this.clip(i), on = c && c.kind === "hit" && !s.o?.miss, J = this.F && this.F[i], O = this.F && this.F[1 - i], hk = c && (c.hk || HAND[s.n] || "rf"), key = c && limb(c, s.n), h = Math.min(.05, this.clock - (q.sc?.[i] ?? this.clock)); (q.sc ||= [])[i] = this.clock;
      if (on && J && O && J[key]) { const held = q.hold > 0 && !q.g && q.at && q.i === 1 - i && q.by === s.n && s.t >= c.h, e = held ? q.at.f + q.at.go - q.fx[i] : s.t < c.h && s.t > c.h - .06 && J[hk + "T"] ? V.len(V.sub(J[hk + "T"], J[hk])) : 0; if (c.knee && s.t < c.h) { /* 뛰어들며 차는 무릎: 머리까지 모자란 만큼 더 깊이 뛰어든다 */ const go = ((O.hed[0] - J.pel[0]) * (i ? -1 : 1) + q.fx[i] - .39); q.fx[i] = clamp(go, 0, .45) * minJerk(clamp((s.t - c.h + .3) / .28, 0, 1)); } else if (held || e > 0) q.fx[i] = clamp(q.fx[i] + Math.max(0, e) * .45, 0, Math.max(q.fx[i], c.own ? .08 : .16)); else q.fx[i] *= Math.exp(-h / (c.knee ? .35 : .12)); } else q.fx[i] *= Math.exp(-h / .12);
      if (c && c.kind === "fall" && /^ko/.test(s.n)) { /* 정신을 잃은 목: 앞으로 고꾸라지면 턱이 떨어지고, 뒤로 넘어가면 고개가 젖혀진다 */ const e = c.tr.landA || .6, w = ease(clamp(s.t / .05, 0, 1)) * (1 - ease(clamp((s.t - e) / .3, 0, 1))), f = s.n === "koF" ? -1 + 2 * ease(clamp((s.t - .09) / .2, 0, 1)) : -1; P.sk = (P.sk || 0) + .95 * f * w; P.h = [P.h[0] + .06 * f * w, P.h[1] * (1 + .6 * w)]; }
      if (q.i === i) { /* 맞은 쪽: 멈칫하는 동안은 손발이 닿은 자리에 그대로 붙어 있다가, 풀리는 순간 튕겨 나간다 */ const n = this.S[1 - i].n, b = this.pair ? null : this.clip(1 - i), k = q.at; if (q.hold > 0 && !q.g && q.by === n && k && J) q.hx = clamp(q.hx + (((J[q.part] || J.hed)[0] - k.x) * k.d - (q.fx[1 - i] - k.f) - k.dx) * .55, 0, .28); else q.hx *= Math.exp(-h / .05); if (q.hx > .001) { /* 쓰러지기 시작한 몸은 발이 바닥에 박혀 있지 않다: 발은 두고 허리 위만 끌려간다 */ if (c && c.kind === "fall") { P.p = [P.p[0] + q.hx * .45, P.p[1], P.p[2]]; P.a += q.hx * .8; } else P.x += q.hx; } }
      if (q.fx[i] > .001) P.x += q.fx[i]; if (q.hold > 0 && !q.g && q.i === i && !this.pair) { const k = .016 * (q.s || 0) * FEEL.stop * clamp(q.hold / .12, 0, 1) * (q.n = -(q.n || 1)); P.p = [P.p[0] + k, P.p[1] + k * .3, P.p[2]]; }
    },
    /* 쓰러진 몸이 바닥을 칠 때도 화면이 쿵 */
    thud(i, hip) { const s = this.S[i], q = this.pair; /* 태클로 메쳐진 몸은 상대 몸무게까지 실려 떨어진다 */ if (q && hip && i !== q.who && /^(tackle|single|trip|wTake)/.test(q.n)) s.fall = Math.max(s.fall || 0, 2.4); const v = s.fall || 0; thud0.call(this, i, hip); if (v < .8) return; if (this.feel && !still) quake(this.fl ||= fresh(), Math.min(.03, .012 * v) * FEEL.shake, [.15, -1, 0]); if (this.onland) this.onland(i, v, hip); },
    /* 멈칫한 동안의 자리는 빠르기로 치지 않는다 */
    gauge(F) { if (this.fl && this.fl.hold > 0) { this.gf = null; return; } gauge0.call(this, F); },
    /* 실제로 흐른 시간 → 경기 그림이 흐를 시간 */
    feelDt(dt) {
      const q = this.fl; let left = dt, out = 0;
      while (left > 1e-7) { if (q.lead > 0) { const a = Math.min(left, q.lead); q.lead -= a; left -= a; out += a; } else if (q.hold > 0) { const a = Math.min(left, q.hold); q.hold -= a; left -= a; out += a * .09; } else if (q.slow > 0) { const u = 1 - q.slow / q.slowD; out += left * (q.slowK + (1 - q.slowK) * ease(clamp((u - .6) / .4, 0, 1))) * FEEL.slow + left * (1 - FEEL.slow); q.slow -= left; left = 0; } else { out += left; left = 0; } } return out;
    },
    view(dt, W, H, F) { return this.vv = view0.call(this, dt, W, H, F); },
    /* 흔들리는 화면: [배율, 옆으로, 아래로]. 흔들려도 가장자리가 비지 않게 그만큼 살짝 키운다 */
    feelCam(dt, W, H) {
      const q = this.fl, v = this.vv; if (!q || !this.feel) return null; q.t += Math.min(dt, .05); const e = q.A * Math.exp(-q.t / .11); if (e < .0006 || !v) return null;
      const a = Math.cos(q.t * 82) * e, b = Math.sin(q.t * 109 + .7) * e * .45, sx = (q.dir[0] * a - q.dir[1] * b) * v.Sf, sy = (q.dir[1] * a + q.dir[0] * b) * v.Sf, z = 1 + 2.3 * e * v.Sf / Math.min(W, H), p = q.p, x = p ? clamp(W / 2 + (p[0] - v.camF) * v.Sf, W * .25, W * .75) : W / 2, y = p ? clamp(v.gf - p[1] * v.Sf, H * .2, H * .8) : H / 2;
      return [z, x - x * z + sx, y - y * z + sy];
    },
    draw(dt = 0) { const c = this.c, d = Math.min(devicePixelRatio || 1, 2), m = c.getContext && this.feelCam(dt, c.clientWidth * d, c.clientHeight * d); if (!m) return draw0.call(this, dt); const x = c.getContext("2d"); x.save(); x.setTransform(m[0], 0, 0, m[0], m[1], m[2]); draw0.call(this, dt); x.restore(); }
  });
  /* 밀림: 센 한 방을 맞으면 그 자리에서 뒤로 물러난다. 이어서 치면 때린 쪽이 따라 들어가고, 아니면 맞은 쪽이 제 자리로 돌아온다 */
  const PUSH = { butt: .2, teep: .5, bodyk: .3, high: .2, spin: .3, fknee: .28, knee: .2, obl: .12, calf: .07, low: .08, over: .22, cross: .3, hook: .24, upper: .2, jab: .22, bjab: .12, bhook: .2 };
  const room = (p, u) => { let m = 9; for (let k = 0; k < 8; k++) { const n = [Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)], v = u[0] * n[0] + u[1] * n[1]; if (v > .05) m = Math.min(m, (CAGE_IN - .55 - p[0] * n[0] - p[1] * n[1]) / v); } return Math.max(0, m); };
  const plan = r => {
    const H = r.a.filter(x => CL[x.c] && CL[x.c].kind === "hit").map(x => ({ n: x.c.replace(/2$/, ""), t: x.s + CL[x.c].h - (x.t0 || 0), w: x.who, f: x.miss ? 0 : x.f || .6 })).sort((a, b) => a.t - b.t), G = r.a.filter(x => PR[x.c]).map(x => x.s), L = [];
    H.forEach((h, k) => {
      const fall = r.a.some(x => x.who !== h.w && CL[x.c] && CL[x.c].kind === "fall" && Math.abs(x.s - h.t) < .12), D0 = (PUSH[h.n] ?? .15) * power(h.f) ** .9 * (fall ? 1.25 : 1); if (!h.f || D0 < .035) return;
      const P = at0.call(r, h.t), i = 1 - h.w, g = Math.hypot(P[i][0] - P[h.w][0], P[i][1] - P[h.w][1]) || 1, u = [(P[i][0] - P[h.w][0]) / g, (P[i][1] - P[h.w][1]) / g], D = Math.min(D0, room(P[i], u)); if (D < .03) return;
      const nx = Math.min(H.slice(k + 1).find(x => x.t > h.t + .04)?.t ?? 1e9, G.find(t => t > h.t) ?? 1e9) - h.t, near = nx < (fall ? 1e6 : 1.25); L.push({ i, u, D, t: h.t, nx: near ? nx : 0, fall, end: h.t + (near ? nx + 2.6 : fall ? 1e9 : 1.5) });
    }); return L;
  };
  const walk = function (s) {
    const P = at0.call(this, s); if (!this.tr.length) return P; const L = this.shoves ||= plan(this); let o = null;
    for (const e of L) { if (e.t > s) break; if (e.end < s) continue; o ||= [[0, 0], [0, 0]]; const t = s - e.t, D = e.D * FEEL.push, up = D * (e.fall ? /* 넘어지는 동안 조금씩: 디딘 발이 얼음판처럼 미끄러지지 않게 */ ease(clamp((t - .03) / .62, 0, 1)) : 1 - Math.exp(-t / .075) * (1 + t / .075)); let a = up, b = 0; if (e.nx) { b = D * ease(clamp((t - .03) / Math.max(.06, e.nx - .07), 0, 1)); const k = 1 - minJerk(clamp((t - e.nx) / 2.6, 0, 1)); a *= k; b *= k; } else if (!e.fall) a *= 1 - minJerk(clamp((t - .35) / 1.15, 0, 1)); for (const j of [0, 1]) { o[e.i][j] += e.u[j] * a; o[1 - e.i][j] += e.u[j] * b; } }
    return o ? P.map((p, i) => [p[0] + o[i][0], p[1] + o[i][1]]) : P;
  };
  R.step = function (dt) { this.g.reel = this; step0.call(this, dt); };
  R.at = function (s) { const P = walk.call(this, s), j = this.join, k = j ? 1 - minJerk(clamp((s - j.s) / .7, 0, 1)) : 0; return k > 0 ? P.map((p, i) => [p[0] + j.d[i][0] * k, p[1] + j.d[i][1] * k]) : P; };
  /* 경기 중에 외쳐서 남은 라운드를 다시 셈했을 때: 지금 선 자리에서 끊기지 않고 새 흐름으로 이어진다 */
  R.turn = function (n) { const p = this.at(this.s); for (const k of ["a", "tr", "hit", "dash", "room"]) this[k] = n[k]; this.shoves = this.join = null; const i = this.a.findIndex(x => x.s > this.s); this.i = i < 0 ? this.a.length : i; const q = this.at(this.s); this.join = { s: this.s, d: p.map((v, i) => [v[0] - q[i][0], v[1] - q[i][1]]) }; };
}
/* ── 소리. 겉살이 짝, 몸이 퍽, 경기장이 웅. 작은 스피커에서도 무겁게 들리도록 낮은 음에 배음을 얹고, 경기장 울림을 살짝 섞는다 ── */
function feelBus() {
  if (SND.hitBus && SND.hitBus.c === SND.c) return SND.hitBus; const c = SND.c, w = c.createWaveShaper(), n = 512, a = new Float32Array(n), lp = c.createBiquadFilter(), g = c.createGain(), dry = c.createGain(), rv = c.createConvolver(), wet = c.createGain(), L = Math.round(c.sampleRate * .5), B = c.createBuffer(2, L, c.sampleRate);
  for (let i = 0; i < n; i++) a[i] = Math.tanh((i / (n - 1) * 2 - 1) * 4.2 + .35) - Math.tanh(.35); w.curve = a; lp.type = "lowpass"; lp.frequency.value = 950; lp.Q.value = .5; g.gain.value = .8;
  for (let k = 0; k < 2; k++) { const d = B.getChannelData(k); let y = 0; for (let i = 0; i < L; i++) { const t = i / c.sampleRate; y += ((Math.random() * 2 - 1) - y) * .32; d[i] = t < .012 ? 0 : y * Math.exp(-t / .1); } } rv.buffer = B; wet.gain.value = .5;
  w.connect(lp); lp.connect(g); g.connect(dry); dry.connect(SND.out); dry.connect(rv); rv.connect(wet); wet.connect(SND.out); return SND.hitBus = { c, low: w, dry };
}
function feelHit(part, f, dn = 0) {
  const t = SND.c.currentTime, s = clamp((f - .25) / 1.05, 0, 1), L = FEEL.snd ** .5, r = .94 + Math.random() * .12, leg = part === "다리", body = part === "몸통", v = (.3 + .7 * s) * L, { low, dry } = feelBus();
  nz(t, .016, v * (body ? 1.1 : 2.2), "bandpass", (leg ? 2900 : 2400) * r, 1500, .6, dry); nz(t, .05 + .04 * s, v * (body ? 2.6 : leg ? 3.6 : 3.1), "bandpass", (leg ? 1250 : body ? 620 : 980) * r, leg ? 620 : 330, .75, dry);
  tn(t, .09 + .16 * s, (.07 + .75 * s) * L, "sine", (leg ? 235 : body ? 165 : 200) * r, leg ? 95 : 62, low, .0015); if (s > .15) { tn(t, .2 + .12 * s, .5 * v * s, "sine", 88, 40, dry); nz(t + .012, .16 + .24 * s, .5 * v * s, "lowpass", 700, 170, .6, dry); }
  if (dn > 1) { tn(t + .02, .55, .6 * L, "sine", 74, 30, dry); nz(t + .03, .5, .8 * L, "lowpass", 520, 110, .6, dry); }
  /* 센 한 방에는 관중이 순간 숨을 멈췄다가 터진다 */
  if (SND.crowd && s > .6) { const g = SND.crowd.g.gain; g.cancelScheduledValues(t); g.setTargetAtTime(SND.lvl * .25, t, .02); g.setTargetAtTime(SND.lvl + (dn > 1 ? .62 : .2 + .24 * s), t + .16 + .05 * s, .06); g.setTargetAtTime(SND.lvl, t + (dn > 1 ? 1.5 : .7), dn > 1 ? .9 : .5); }
}
/* 가드에 막힌 소리는 둔하고 짧게, 쓰러진 몸이 바닥을 치는 소리는 낮고 넓게, 큰 손발이 오기 직전에는 바람 가르는 소리 */
function feelGuard(k = 1) { const t = SND.c.currentTime, { dry } = feelBus(); nz(t, .045, 1.1 * k, "bandpass", 760, 380, .8, dry); tn(t, .06, .16 * k, "sine", 190, 110, dry); }
function feelLand(v) { const t = SND.c.currentTime, k = clamp(v / 3, .3, 1) * FEEL.snd ** .5, { low, dry } = feelBus(); tn(t, .3, .55 * k, "sine", 130, 48, low); tn(t, .42, .6 * k, "sine", 82, 34, dry); nz(t, .24, 1.7 * k, "lowpass", 800, 150, .6, dry); nz(t + .03, .09, .6 * k, "bandpass", 1300, 600, .7, dry); }
const feelWind = s => nz(SND.c.currentTime, .1 + .05 * s, .2 + .5 * s, "bandpass", 420, 1500, 1.1);
/* 경기 화면의 무대에 거는 소리: 그림에서 실제로 닿은 순간에 난다 */
const feelLive = g => Object.assign(g, {
  onhit(i, part, f, dn) { if (!g.feel || !sndOn() || g.pair && /^(tackle|single|trip|wTake)/.test(g.pair.n)) return; part === "guard" ? feelGuard(f) : feelHit(/calf|leg|knee|thi/.test(part) ? "다리" : part === "head" ? "머리" : "몸통", f, dn); },
  onland(i, v, hip) { if (!g.feel || !sndOn() || g.pair && !hip) return; feelLand(v); if (g.pair) crowdUp(.35, 1.2); }
});
