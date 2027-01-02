/* 감독이 만든 콤비네이션: 기술 2~4개를 이어 이름을 붙이고, 캠프에서 익혀, 경기에서 꺼낸다. 자주 쓰면 상대가 읽는다. 화면 없이도 돈다 */
const KB_MAX = 2, KB_USE = ["작전 줄에서만", "", "자주", "주력"];
const kbMax = G => KB_MAX + bossLv(G, "combo");
/* 넣을 수 있는 기술. 속임 동작은 맨 앞, 태클은 맨 뒤에만 */
const KB_MORE = ["박치기", "백스핀 엘보", "플라잉 니", "페인트", "태클"];
/* 두 줄로 나눈 표: 왼쪽 칸 = 왼손(발), 오른쪽 칸 = 오른손(발). 잽과 스트레이트처럼 자세가 정하는 기술은 그 손 쪽 칸에만 */
const kbRows = f => { const L = leadS(f), one = (a, b) => L === "왼" ? [a, b] : [b, a], two = (w, t) => ["왼", "오른"].map(s => `${s}${w} ${t}`); return [["주먹", "손", [one("잽", "스트레이트"), ["왼손 훅", "오른손 훅"], two("손", "어퍼컷"), two("손", "보디 훅"), one("보디 잽", "오버핸드")]], ["발", "발", TWO["발"].map(t => two("발", t))]]; };
const kbCan = (C, t) => C.length < 4 && !C.includes("태클") && (t !== "페인트" || !C.length) && (t !== "태클" || C.some(x => TECH[x]));
const kbOk = C => C.length > 1 && C.length < 5 && C.some(t => TECH[t]);
/* 앞 기술에서 다음 기술로 이어지는 매끄러움. 좌우를 번갈아 쓰면 좋고, 발 뒤에 또 발은 어색하다 */
function flowOf(p, t, f) {
  if (!p) return TECH[t] && TECH[t].d > 7 ? -4 : 0; if (p === "페인트") return 4; const A = TECH[p]; if (t === "태클") return A.use[0] === "손" ? 3 : -5; if (p === "박치기" || t === "박치기") { const o = p === "박치기" ? t : p; return o === "박치기" ? -6 : TECH[o].use[0] === "발" ? -5 : HKS[o] || ["어퍼컷", "보디 훅"].includes(baseT(o)) ? 4 : 1; /* 가까이 붙는 주먹과 잘 이어진다 */ } const B = TECH[t], ka = A.use[0] === "발", kb = B.use[0] === "발", x = sideOf(f, p) !== sideOf(f, t);
  if (ka && kb) return x ? -5 : -7; if (ka) return x ? 1 : -3; if (kb) return x ? 4 : 1; return x ? 4 : /* 같은 손으로 몸통, 머리를 잇는 훅 */ baseT(p) === "보디 훅" && HKS[t] ? 4 : p === t && t === "잽" ? 1 : -4;
}
const flowN = v => v >= 4 ? "아주 매끄러움" : v > 0 ? "매끄러움" : v > -3 ? "보통" : v > -6 ? "어색함" : "아주 어색함";
/* 처음 만들었을 때의 익힘: 원래 잘 쓰던 기술일수록, 콤비네이션 능력치가 높을수록 */
const kbFam0 = (f, C) => { const L = C.filter(t => t !== "페인트"); return Math.round(clamp(L.reduce((s, t) => s + famOf(f, t), 0) / L.length * .45 + attr(f, "콤비네이션") * 1.1, 8, 60)); };
/* 길수록 천천히 익는다 */
const KB_EASE = { 2: .7, 3: .55, 4: .42 };
/* 한 경기에서 쓸 모습으로 */
const kbSide = f => f.sets && f.sets.length ? f.sets.map((c, i) => ({ i, nm: c.n, C: c.C.map(t => canon(f, t)), N: c.C.map(t => sayT(f, t)), fam: c.fam, old: c.old || 0, use: c.use, fl: c.C.map((t, n) => flowOf(c.C[n - 1], t, f)), n: 0, hit: 0, full: 0, rd: 0, fin: 0 })) : null;
/* 상대가 읽을 확률 %. 이번 경기에서 쓴 횟수, 지난 경기들에서 알려진 정도, 상대의 경기 운영 */
const kbRead = (b, c) => Math.round(clamp(5 + c.old + c.n * 3 + (b.s["경기 운영"] - 10) - (c.fam - 50) * .06, 3, 75));
const kbLast = c => c.fam * .003; /* 마지막 한 방의 힘 */
function myAttack(G, F, i, no, wd) {
  const a = F.S[i], b = F.S[1 - i], o = a.only; if (o && o.c === undefined) return rnd(G) < o.p && !no(o.t) ? { C: planned(G, o.t, no, a.f) } : null;
  const L = (a.cbs || []).filter(c => !c.C.some(no) && (!wd || c.C.some(t => TECH[t] && TECH[t].a === wd.a))); if (!L.length) return null; let u = rnd(G), cb = null; const ex = clamp(.75 + a.s["작전 수행"] * .025, .75, 1.25);
  if (o) { if (u < o.p) cb = L.find(c => c.i === o.c); } else for (const c of L) { u -= [0, 0, .18, .34][c.use] * ex * (.6 + c.fam * .004); if (u <= 0) { cb = c; break; } }
  if (!cb) return null; const read = rnd(G) * 100 < kbRead(b, cb); cb.n++; if (read) { cb.rd++; if (F.s - (F.rdAt ?? -30) > 25) { F.rdAt = F.s; say(F, 1 - i, "step", `${nm(b)}, 「${cb.nm}」 연결을 읽고 있습니다.`); } } return { C: cb.C, cb: { ...cb, read } };
}
/* 적중률 줄: 미리 정한 작전, 콤비네이션 익힘, 이어지는 매끄러움 */
function onlyHit(L, a, t, c) {
  const o = a.only, cb = c.cb; if (o && (cb ? o.c === cb.i : o.c === undefined && o.t === t)) L.push(["미리 정한 작전", o.hit]); if (!cb) return;
  if (cb.read) L.push([`「${cb.nm}」 연결을 읽힘`, -14]); else { const v = (cb.fam - 28) * .11; if (Math.abs(v) >= 1) L.push([`콤비네이션 「${cb.nm}」 (익힘 ${Math.round(cb.fam)}%)`, v]); } const w = cb.fl[c.n ?? cb.C.length - 1]; if (w) L.push([w > 0 ? "연결이 매끄러움" : "연결이 어색함", w]);
}
/* 몸에 붙은 연결은 힘이 덜 들고 빈틈이 작다. 읽히면 받아치기를 당하기 쉽다 */
const kbCost = cb => cb ? cb.read ? 1.1 : 1 - cb.fam * .002 : 1, kbGap = cb => cb ? cb.read ? 1.5 : 1 - cb.fam * .003 : 1;
const kbPow = (cb, n, C) => cb && !cb.read && n === C.length - 1 ? 1 + kbLast(cb) : 1;
/* 맞았을 때 기록. 마지막까지 모두 들어가면 full */
function kbHit(a, K, C, n, over) { const c = a.cbs && a.cbs.find(c => c.i === K.o.cb.i); if (!c) return; c.hit++; if (n === C.length - 1 && K.hits.length + (C[n] === "태클" ? 1 : 0) === C.filter(t => t !== "페인트").length) c.full++; if (over) c.fin = 1; }
/* 경기 뒤: 많이 쓴 연결은 다음 상대들도 알고 온다 */
function kbAfter(f, R, org) { const L = R.S[0].cbs || []; L.forEach(c => { const m = (f.sets || [])[c.i]; if (!m || !c.n) return; m.used = (m.used || 0) + c.n; m.full = (m.full || 0) + c.full; m.last = [c.n, c.full, c.rd]; m.old = Math.min(35, (m.old || 0) + Math.min(10, c.n * .6) * (1 + org * .3)); m.fam = Math.min(100, m.fam + c.n * .3); }); }
/* 만들 때 보여 주는 숫자: 우리 선수와 실력이 비슷한 보통 선수를 상대로 셈한다. 읽힐 확률은 한 경기 평균 (많이 쓸수록 오른다) */
const KB_SEEN = { 0: 2, 2: 5, 3: 9.5 };
function kbGuess(G, f, C, fam, old = 0, use = 2) {
  C = C.map(t => canon(f, t));
  const g = { ...G, seed: 7, news: [], ask: [] }, v = Math.round(sumAt(f) / ATTRS.length), foe = { ...structuredClone({ ...f, hist: [], sets: null }), id: -9, mine: false, sp: null, tm: [], gr: "", inj: [], weak: {}, holes: [], patch: {}, def: {}, fam: {}, use: {}, st: "오소독스", south: 5, fat: 0, know: 100, koW: null, style: "타격가", at: Object.fromEntries(ATTRS.map(k => [k, v])) };
  const R = newFight(g, f, foe, { crew: { j: [0, 1, 2], r: 1 } }), a = R.S[0], b = R.S[1], cb = { i: 0, nm: "", C, fam, old, n: 0, fl: C.map((t, n) => flowOf(C[n - 1], t, f)) }; [[a, f], [b, foe]].forEach(([s, x]) => { const m = modsOf(x); ATTRS.forEach(k => s.s[k] = attr(x, k, m)); }); R.round = 1; R.s = 10; R.p = [[-.5, 0], [.5, 0]];
  const P = C.map((t, n) => t === "페인트" ? null : t === "태클" ? clamp(33 + (a.s["테이크다운"] - v) * 1.7 + (n ? 10 : 0) + (fam - 28) * .11 + cb.fl[n], 4, 85) : hitChance(R, 0, t, { cb, n, prev: n > 0 && C[n - 1] !== "페인트", high: n > 0 && TECH[C[n - 1]] && TECH[C[n - 1]].a === "머리", low: n > 0 && (C[n - 1] === "페인트" || TECH[C[n - 1]].a !== "머리") }).p), Q = P.filter(p => p !== null);
  return { P, all: Q.reduce((s, p) => s * p / 100, 1) * 100, sum: Q.reduce((s, p) => s + p / 100, 0), n: Q.length, last: Math.round(kbLast(cb) * 100), read: kbRead(b, { ...cb, n: KB_SEEN[use] ?? 5 }) };
}
/* 이름 짓기 */
const KB_NAME = ["번개", "소나기", "망치질", "회오리", "불꽃", "낫질", "쌍포", "파도", "지름길", "칼바람", "종소리", "벼락"];
/* 예전에 만든 것은 쪽이 안 적혀 있다. 실제로 같은 손발이면 같은 연결이다 */
const kbSame = (f, c, C) => !!c && c.C.map(t => canon(f, t)).join() === C.map(t => canon(f, t)).join();
function kbMake(G, f, C, n, i) { if (!kbOk(C)) return null; const L = f.sets = f.sets || [], fam = kbFam0(f, C), old = i !== undefined && L[i]; if (!old && L.length >= kbMax(G)) return null; const same = kbSame(f, old, C), c = same ? { ...old, n } : { n, C: [...C], fam, use: old ? old.use : 2, old: 0, w: G.week }; if (old) L[i] = c; else L.push(c); return c; }
/* 지우면 그 연결을 부르던 작전 줄도 함께 지운다 */
function kbDrop(f, i) { f.sets.splice(i, 1); if (f.lines) f.lines = f.lines.filter(l => l.a !== "c" + i).map(l => /^c\d$/.test(l.a) && +l.a[1] > i ? { ...l, a: "c" + (+l.a[1] - 1) } : l); }
