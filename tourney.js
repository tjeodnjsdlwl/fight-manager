/* 토너먼트와 번호 붙은 대회. 화면 없이도 돈다 */
/* ── 집중 훈련은 3개까지 ── 더 찍으려면 하나를 빼야 한다. 특기도 한 자리 */
const WANT_MAX = 3;
const wantList = f => Object.keys(f.want || {}).filter(k => f.want[k] > 0);
/* 새로 넣는 것(K)은 남기고, 넘치면 표시가 약한 것부터 뺀다. 빠진 이름을 돌려준다 */
function wantPut(f, K, v = 0) {
  const W = f.want = f.want || {}; K = K.slice(0, WANT_MAX); if (v) K.forEach(k => W[k] = Math.max(W[k] || 0, v)); const L = wantList(f), cut = [];
  while (L.length - cut.length > WANT_MAX) { const k = L.filter(k => !K.includes(k) && !cut.includes(k)).sort((a, b) => W[a] - W[b] || L.indexOf(b) - L.indexOf(a))[0]; cut.push(k); delete W[k]; } return cut;
}

/* ── 토너먼트 ── 한 체급 128명, 지면 끝. 일곱 번 이겨야 우승. 동네는 반년마다, 국내와 세계는 해마다 한 번
   t = { id, o: 단체, c: 체급, w: [라운드마다 주 7개], st: 0 신청 받는 중 · 1~7 지금 라운드 · 8 끝, me: 우리 선수, g: 예선 선수 [[이름, 고향, 유형, 총합, 나이, 승, 패]…], nm: {id: 이름}, al: 살아남은 단체 선수 id, r: [[128강 64경기] … [결승]] }
   한 경기 = { a, b, w: 이긴 쪽 0 1 (아직이면 없음), how, by, rd, tie: 무승부 뒤 채점, out: 부전승 }. a, b 가 음수면 t.g 의 예선 선수. 우리와 만날 때만 진짜 선수로 만든다 */
const TN_R = ["128강", "64강", "32강", "16강", "8강", "4강", "결승"], TN_SIZE = 128, TN_LAST = TN_R.length, TN_DONE = TN_LAST + 1, TN_BIG = 4 /* 8강부터 대진표로 */, TN_GAP = [1, 1, 2], TN_OPEN = 10, TN_DRAW = 4, TN_PRIZE = [600, 4000, 30000], TN_2ND = .3, TN_PAY = [.4, .45, .5, .6, .8, 1, 1.2], TN_EVERY = [26, 52, 52], TN_FROM = [12, 18, 24];
const TN_WIN = [{ pop: 8, fame: 4 }, { pop: 12, fame: 7 }, { pop: 18, fame: 12 }], TN_SEED = 32, TN_GUEST = [[280, 340], [322, 396], [385, 466]];
/* 대회 동안은 라운드 사이가 짧은 만큼 이긴 경기의 피로와 부상을 덜어 준다 */
const TN_FAT = 14, TN_HURT = .3;
const tnName = t => `${ORG[t.o]} ${WC[t.c].n} 토너먼트`;
/* 이 단체와 체급의 다음(또는 지금 열리는) 128강 주 */
const tnStart = (o, c, week) => { const s = TN_FROM[o] + WCO.indexOf(c) % 4 * (o === 2 ? 2 : 3), e = TN_EVERY[o]; return s + Math.max(0, Math.ceil((week + TN_DRAW + 1 - s) / e)) * e; };
const tnOf = (G, o, c) => (G.tn || []).find(t => t.o === o && t.c === c), tnById = (G, id) => (G.tn || []).find(t => t.id === id);
const tnOn = t => t.st > 0 && t.st < TN_DONE, tnG = (t, id) => t.g[-id - 1];
/* 대진표에 살아남아 있거나, 다음 대회 카드에 오른 선수는 다른 경기를 안 잡는다 */
const cardHeld = (G, id) => (G.tn || []).some(t => tnOn(t) && t.al.includes(id)) || !!(G.ev && G.ev.next && G.ev.next.L.some(x => x.a === id || x.b === id));
const tnSigned = (G, f) => (G.tn || []).find(t => t.st === 0 && t.me === f.id), tnRun = (G, f) => (G.tn || []).find(t => tnOn(t) && t.me === f.id);
/* 못 나가는 까닭. 빈 글자면 신청할 수 있다 */
function tnNo(G, t, f) {
  const b = G.books.find(b => b.a === f.id), d = t.w[0] - TN_DRAW, hurt = Math.max(0, ...f.inj.map(i => i.weeks));
  return f.org !== t.o || wcOf(f) !== t.c ? "단체나 체급이 달라요" : isChamp(G, f) ? "챔피언은 벨트를 지켜야 해서 안 나가요" : f.bow ? "마지막 경기를 앞두고 있어요" : f.abroad ? "유학 중이에요" : banned(G, f) ? "출전 정지 중이에요" : f.left < 1 ? "계약부터 다시 맺어야 해요" : b && b.week >= d ? `${b.week - G.week}주 뒤 경기와 겹쳐요` : G.week + hurt > d ? `다친 곳이 나으려면 ${hurt}주 걸려요` : "";
}
const tnCan = (G, t) => mine(G).filter(f => !tnNo(G, t, f)).sort((a, b) => b.elo - a.elo);
function tnSign(G, t, f) { if (t.st !== 0 || tnNo(G, t, f)) return false; t.me = f.id; G.offers = G.offers.filter(o => o.a !== f.id || o.week < t.w[0] - TN_DRAW); news(G, `${f.name}, ${tnName(t)}에 참가 신청을 했습니다.`, "대회", f.id); return true; }
/* 예전 저장도 여기서 채운다. 8명이 나오던 때의 대회는 접고 다음 대회부터 128강으로 연다 */
function tnInit(G) {
  if (!G) return G; G.tn = G.tn || []; G.tnw = G.tnw || []; G.ev = G.ev || { next: null, past: [] };
  const old = G.tn.filter(t => t.w.length !== TN_LAST); if (old.length) { G.tn = G.tn.filter(t => !old.includes(t)); G.books.forEach(b => { if (b.tn && old.some(t => t.id === b.tn)) { delete b.tn; b.tag = ""; } }); }
  if (!G.gym) return G; G.fs.filter(f => f.mine && !f.retired && wantList(f).length > WANT_MAX).forEach(f => { const c = wantPut(f, []); news(G, `집중 훈련은 이제 ${WANT_MAX}개까지입니다. ${f.name}의 ${c.join(", ")} 표시를 뺐습니다.`, "훈련", f.id); }); return G;
}
const tnPool = (G, o, c) => G.fs.filter(f => !f.mine && !f.retired && f.org === o && wcOf(f) === c && !isChamp(G, f) && !f.inj.length && !busy(G, f.id) && koBan(G, f) < TN_DRAW).sort((a, b) => b.elo - a.elo);
/* 예선을 거쳐 온 선수. 이름과 세기만 적어 둔다 */
function tnGuest(G, o) { const [lo, hi] = TN_GUEST[o], s = lo + Math.round(rnd(G) ** 1.3 * (hi - lo)), town = rnd(G) < [.15, .3, .85][o] ? farTown(G) : pick(G, TOWN), n = ri(G, 2, 9 + o * 5), w = Math.round(n * (.4 + rnd(G) * .4)); return [randomName(G, town), town, pick(G, Object.keys(STYLES)), s, ri(G, 19, 33), w, n - w]; }
/* 대진 추첨: 단체 선수는 네 자리마다 한 명씩 흩어 놓고, 가장 잘하는 네 명은 4강에서야 만난다. 나머지는 예선을 거친 선수 */
function tnDraw(G, t) {
  const me = t.me && F(G, t.me); if (me && (!me.mine || me.retired || tnNo(G, t, me) || busy(G, me.id))) { news(G, `${me.name}, ${tnName(t)}에 나가지 못하게 됐습니다.`, "대회", me.id); t.me = 0; }
  const L = tnPool(G, t.o, t.c).slice(0, TN_SEED - (t.me ? 1 : 0)); if (t.me) L.push(me); L.sort((a, b) => b.elo - a.elo);
  const mix = A => { for (let i = A.length - 1; i > 0; i--) { const k = ri(G, 0, i); [A[i], A[k]] = [A[k], A[i]]; } return A; }, top = mix([0, 1, 2, 3]).map(q => q * 8 + ri(G, 0, 7)), rest = mix(Array.from({ length: TN_SEED }, (_, i) => i).filter(i => !top.includes(i))), S = Array(TN_SIZE).fill(0);
  L.forEach((f, i) => S[(i < 4 ? top[i] : rest[i - 4]) * 4 + ri(G, 0, 3)] = f.id); t.g = []; S.forEach((x, i) => { if (!x) { t.g.push(tnGuest(G, t.o)); S[i] = -t.g.length; } });
  t.nm = {}; L.forEach(f => t.nm[f.id] = f.name); t.al = L.map(f => f.id); t.r = [Array.from({ length: TN_SIZE / 2 }, (_, i) => ({ a: S[i * 2], b: S[i * 2 + 1] }))]; t.st = 1; if (t.me) t.my = t.me;
  if (L.length && caresFor(G, t.c) && mine(G).some(f => f.org === t.o && wcOf(f) === t.c)) news(G, `${tnName(t)} ${TN_SIZE}강 대진표가 나왔습니다. 1번 시드는 ${L[0].name}.`, "대회", L[0].id); tnBook(G, t);
}
const tnMine = t => t.me && tnOn(t) ? t.r[t.st - 1].find(m => m.w === undefined && (m.a === t.me || m.b === t.me)) : null;
/* 예선 선수를 진짜 선수로 */
function tnReal(G, t, id) {
  const g = tnG(t, id), wins = t.st - 1, f = makeFighter(G, { name: g[0], town: g[1], style: g[2], sum: g[3], age: g[4], wc: t.c, org: t.o === 2 ? 1 : 0, elo: t.o === 2 ? Math.round(1100 + (g[3] - 374) * 2.4) : Math.round(950 + (g[3] - 325) * 2.4), pot: ri(G, 6, 15) });
  f.w = g[5] + wins; f.l = g[6]; f.ko = Math.round(f.w * .35); f.sub = Math.round(f.w * .2); G.fs.push(f); t.nm[f.id] = f.name; t.al.push(f.id); t.r.forEach(r => r && r.forEach(m => { if (m.a === id) m.a = f.id; if (m.b === id) m.b = f.id; })); return f;
}
/* 이번 라운드에 우리 선수 경기를 잡는다 */
function tnBook(G, t) {
  const m = tnMine(t), f = m && F(G, t.me); if (!f || !f.mine || G.books.some(b => b.a === f.id)) return; const k = t.st - 1, id = m.a === f.id ? m.b : m.a, o = id < 0 ? tnReal(G, t, id) : F(G, id), p = Math.max(10, Math.round(purseOf(G, f, o, false) * TN_PAY[k] / 10) * 10);
  tcFoe(G, t, o, k); f.left = Math.max(1, f.left); accept(G, { a: f.id, b: o.id, week: t.w[k], show: p, win: p, until: G.week, org: t.o, tag: `토너먼트 ${TN_R[k]}`, tn: t.id, k, ...(t.o === 2 ? { far: evCity(t.w[k]) } : {}) }); tcAsk(G, t, f, k); G.ask.push({ k: "tnb", t: t.id, f: f.id });
}
const hasShot = f => !!f.tshot && f.tshot[0] === f.org && f.tshot[1] === wcOf(f);
const tnWinner = R => R.win >= 0 ? R.win : (R.S[1].dealt || 0) > (R.S[0].dealt || 0) ? 1 : 0;
const tnPut = (t, m, w, R) => { Object.assign(m, { w, ...(R ? { how: R.how, by: R.by, rd: R.round, ...(R.win < 0 ? { tie: 1 } : {}) } : { out: 1 }) }); const l = w ? m.a : m.b; t.al = t.al.filter(x => x !== l); };
/* 한 라운드가 다 끝나면 이긴 선수끼리 다음 칸으로 */
function tnNext(G, t) {
  while (tnOn(t) && t.r[t.st - 1].every(m => m.w !== undefined)) {
    const W = t.r[t.st - 1].map(m => m.w ? m.b : m.a); if (t.st === TN_LAST) { t.st = TN_DONE; t.al = []; tnEnd(G, t, W[0]); return; }
    t.r.push(W.filter((_, i) => i % 2 === 0).map((a, i) => ({ a, b: W[i * 2 + 1] }))); t.st++;
    /* 우리와 상관없는 대회는 8강 앞 기록을 지워 저장을 가볍게 */
    if (!t.my && t.st === TN_BIG + 1) { const K = new Set(W); for (let i = 0; i < TN_BIG; i++) t.r[i] = 0; t.g = t.g.map((g, i) => K.has(-i - 1) ? g : 0); }
    tnBook(G, t);
  }
}
const tnNm = (G, t, id) => id < 0 ? (tnG(t, id) || ["예선 선수"])[0] : (F(G, id) || { name: t.nm[id] || "은퇴한 선수" }).name;
const tcPz = (t, f) => 1 + (tcSum(tcOf(t, f.id)).purse || 0) / 100;
function tnEnd(G, t, id) {
  const m = t.r[TN_LAST - 1][0], f = F(G, id), s = F(G, m.w ? m.a : m.b), P = TN_PRIZE[t.o], X = TN_WIN[t.o]; G.tnw.unshift({ y: dateOf(G.week).y, w: G.week, o: t.o, c: t.c, id: f ? id : 0, n: tnNm(G, t, id) }); if (G.tnw.length > 160) G.tnw.length = 160;
  if (caresFor(G, t.c)) news(G, `${tnName(t)} 우승은 ${tnNm(G, t, id)}! 상금 ${won(P)}${t.o ? "과 타이틀 도전권" : ""}`, "대회", f ? id : undefined);
  if (s) s.pop = clamp(s.pop + X.pop / 3, 0, 100); if (s && s.mine) { const p = Math.round(P * TN_2ND * tcPz(t, s)), c = Math.round(p * s.share / 100); G.money += c; G.ask.push({ k: "tnend", t: t.id, f: s.id, c, p, win: 0 }); cup(G, `${ORG[t.o]} 토너먼트 준우승`, s.name); }
  if (!f) return; f.pop = clamp(f.pop + X.pop, 0, 100); if (t.o && f.org === t.o) f.tshot = [t.o, t.c]; /* 국내와 세계는 우승하면 벨트에 도전 */
  if (!f.mine) return; const p = Math.round(P * tcPz(t, f)), c = Math.round(p * f.share / 100); G.money += c; G.fame = clamp(G.fame + X.fame, 0, 100); f.trust = clamp(f.trust + 6, 0, 100); f.morale = clamp(f.morale + 12, 0, 100); cup(G, `${ORG[t.o]} 토너먼트 우승`, f.name);
  G.ask.push({ k: "tnend", t: t.id, f: f.id, c, p, win: 1 }); if (tcOf(t, f.id).length) G.ask.push({ k: "tnkeep", t: t.id, f: f.id }); if (!t.o && !G.ask.some(a => a.k === "promo" && a.f === f.id)) G.ask.push({ k: "promo", f: f.id });
}
/* 우리 경기가 아닌 경기 하나. 단체 선수끼리 만난 8강부터만 진짜로 계산한다 */
const tnPw = s => s / 42 + .4;
function tnDuel(G, t, m, real) {
  const k = t.st - 1, a = m.a > 0 ? F(G, m.a) : 0, b = m.b > 0 ? F(G, m.b) : 0, bad = (id, f) => id > 0 && (!f || f.retired || f.inj.length), na = bad(m.a, a), nb = bad(m.b, b);
  if (na || nb) return tnPut(t, m, na && !nb ? 1 : 0);
  if (a && b) { const R = (real && k >= TN_BIG ? autoFight : quickFight)(G, a, b, {}); record(G, a, b, R, {}); tnPut(t, m, tnWinner(R), R); if (t.o === 2 && k >= TN_BIG) evAdd(G, a, b, R, { tn: TN_R[k] }); return; }
  const P = (f, id) => f ? power(f) : tnPw(tnG(t, id)[3]), w = rnd(G) < 1 / (1 + Math.exp(-(P(a, m.a) - P(b, m.b)) * .62)) ? 0 : 1, fin = rnd(G) < .54, sub = fin && rnd(G) < .3;
  tnPut(t, m, w, { win: w, how: !fin ? "판정" : sub ? "서브미션" : "KO", by: !fin ? "만장일치" : sub ? pick(G, ["뒤에서 목조르기", "암바", "길로틴"]) : pick(G, ["왼손 훅", "오른손 훅", "스트레이트", "오버핸드", "하이킥"]), round: fin ? ri(G, 1, 3) : 3 });
  [[a, 0], [b, 1]].forEach(([f, i]) => { if (!f) return; f.last = G.week; if (w === i) { f.w++; f.streak = Math.max(0, f.streak) + 1; f.elo += 3; } else { f.l++; f.streak = Math.min(0, f.streak) - 1; f.elo -= 14; } });
}
function tnWeek(G) {
  tnInit(G);
  for (let o = 0; o < 3; o++) for (let c = 0; c < WC.length; c++) {
    const s = tnStart(o, c, G.week), old = tnOf(G, o, c); if (G.week >= s - TN_OPEN && G.week < s - TN_DRAW && (!old || old.st === TN_DONE)) { G.tn = G.tn.filter(t => t !== old); G.tn.push({ id: `${o}-${c}-${s}`, o, c, w: TN_R.map((_, i) => s + TN_GAP[o] * i), st: 0, me: 0 }); }
    const t = tnOf(G, o, c); if (!t || t.st === TN_DONE) continue;
    if (t.st === 0) { if (G.week >= t.w[0] - TN_DRAW) tnDraw(G, t); else if (!t.q && !t.me && tnCan(G, t).length) { t.q = 1; G.ask.push({ k: "tn", t: t.id }); } continue; }
    /* 우리 선수 경기가 사라졌으면 기권한 것 */
    const mm = tnMine(t); if (mm && !G.books.some(b => b.tn === t.id)) { const x = F(G, t.me), me = mm.a === t.me; tnPut(t, mm, me ? 1 : 0); news(G, `${x ? x.name : "선수"}, ${tnName(t)} ${TN_R[t.st - 1]}에 나가지 못했습니다. ${j(tnNm(G, t, me ? mm.b : mm.a), "이/가")} 부전승으로 올라갑니다.`, "대회", x ? x.id : undefined); t.me = 0; t.gone = 1; }
    if (G.week < t.w[t.st - 1]) continue; const real = !!t.me; t.r[t.st - 1].forEach(m => { if (m.w === undefined && !(t.me && (m.a === t.me || m.b === t.me))) tnDuel(G, t, m, real); }); tnNext(G, t);
  }
}
/* 우리 선수의 토너먼트 경기가 끝난 뒤. 결과 화면에 쓸 것을 돌려준다 */
function tnFight(G, b, R) {
  const t = b.tn && tnById(G, b.tn), m = t && tnMine(t); if (!m) return null; const k = t.st - 1, w = tnWinner(R); tnPut(t, m, m.a === b.a ? w : 1 - w, R); if (w) t.me = 0; const won = w === 0; tnNext(G, t); return { t: t.id, r: k, win: won, tie: R.win < 0 };
}

/* ── 번호 붙은 대회 ── 세계 단체는 두 주에 한 번, 짝수 주에 연다. 지난 대회가 끝나면 다음 대진이 나오고, 메인 경기 1 · 메인 카드 4 · 나머지는 앞 경기
   G.ev = { next: { w, L: [{ a, b, c, t, p }] }, past: [{ w, L: [{ a, b, n, m, c, t, tn, p, win, how, by, rd, tm, war, wow }] }] } */
const EV_NO = 270, EV_KEEP = 10, EV_MAIN = 5, EV_SLOT = ["메인 경기", "메인 카드", "앞 경기"], EV_POP = [4, 2, 0];
const evUp = w => w + w % 2 /* 가장 가까운 대회 주 */, evNo = w => EV_NO + Math.ceil(w / 2), evName = w => `${ORG[2]} ${evNo(w)}`, evCity = w => Math.floor(hash("ev" + w) * CITY.length);
/* 우리 선수가 다른 도시에서 싸우기로 했으면 그 대회는 그 도시에서 열린다 */
const evTown = (G, w) => { const b = G.books.find(b => b.org === 2 && b.week === w && b.far !== undefined), e = G.ev && G.ev.past.find(e => e.w === w); return b ? b.far : e && e.far !== undefined ? e.far : evCity(w); };
const evRk = (G, f) => f.org === 2 ? Math.min(20, rankOf(G, f)) : 20;
const evP = (G, a, b, o = {}) => Math.round((o.title ? 400 : o.tn === "결승" || o.tag === "토너먼트 결승" ? 300 : 0) + 60 - evRk(G, a) - evRk(G, b) + (a.pop + b.pop) / 12);
const evSort = L => [...L].sort((x, y) => y.p - x.p);
const evSlot = (L, x) => { const i = evSort(L).indexOf(x); return i < 1 ? 0 : i < EV_MAIN ? 1 : 2; };
const evAt = (G, w) => G.ev.past.find(e => e.w === w) || (G.ev.past.unshift({ w, L: [] }), G.ev.past.length = Math.min(EV_KEEP, G.ev.past.length), G.ev.past[0]);
function evAdd(G, a, b, R, o = {}) { const e = evAt(G, G.week), x = { a: a.id, b: b.id, n: a.name, m: b.name, c: wcOf(a), ...(o.title ? { t: 1 } : {}), ...(o.tn ? { tn: o.tn } : {}), p: o.p ?? evP(G, a, b, o), win: R.win, how: R.how, by: R.by, rd: R.round, tm: Math.round(R.time || 0), war: Math.round(R.war || 0), wow: Math.round(R.wow || 0) }; e.L.push(x); return x; }
/* 다음 대회 대진 */
function evDraw(G, W) {
  const L = [], used = [];
  for (let c = 0; c < WC.length; c++) {
    const ch = champIn(G, c, 2); if ((W / 2 + c * 4) % 11 || !ch || ch.mine || ch.retired || ch.inj.length || busy(G, ch.id)) continue;
    const P = worldOf(G, c).filter(f => f.id !== ch.id && !f.mine && !f.inj.length && !busy(G, f.id) && !koBan(G, f)), q = P.find(hasShot) || P.find(f => !ch.hist.slice(-2).some(h => h.id === f.id)); if (q) { L.push({ a: ch.id, b: q.id, c, t: 1, p: evP(G, ch, q, { title: true }) }); used.push(ch.id, q.id); }
  }
  for (let c = 0; c < WC.length; c++) if ((W / 2 + c) % 2 === 0) aiPairs(G, 2, 3, used, c).forEach(([a, b]) => L.push({ a: a.id, b: b.id, c, p: evP(G, a, b) }));
  G.ev.next = { w: W, L };
}
/* 이번 주 대회를 치른다. 다친 선수 자리는 같은 체급에서 급히 채운다 */
function evRun(G) {
  tnInit(G); if (G.week % 2) return; const N = G.ev.next && G.ev.next.w === G.week ? G.ev.next.L : []; G.ev.next = null; const real = G.books.some(b => b.week === G.week && b.org === 2), held = new Set(N.flatMap(x => [x.a, x.b])), ok = f => f && !f.retired && f.org === 2 && !f.inj.length && !busy(G, f.id) && !koBan(G, f); evAt(G, G.week);
  for (const x of N) {
    let a = F(G, x.a), b = F(G, x.b); if (x.t && (!ok(a) || !isChamp(G, a))) continue; const sub = o => G.fs.filter(f => !f.mine && ok(f) && wcOf(f) === x.c && !isChamp(G, f) && !held.has(f.id) && G.week - f.last > 4).sort((p, q) => Math.abs(p.elo - o.elo) - Math.abs(q.elo - o.elo))[0];
    if (!ok(a) && ok(b)) { a = sub(b); } else if (!ok(b) && ok(a)) { b = sub(a); } if (!ok(a) || !ok(b)) continue; held.add(a.id).add(b.id); const o = x.t ? { title: true } : {}, R = (real ? autoFight : quickFight)(G, a, b, o); record(G, a, b, R, o); evAdd(G, a, b, R, { ...o, p: x.p });
    if (x.t && isChamp(G, a) && caresFor(G, x.c)) news(G, `${a.name}, ${evName(G.week)}에서 ${WC[x.c].n} 세계 타이틀을 지켰습니다. 상대는 ${b.name}`, "벨트", a.id);
  }
}
/* 대회가 끝났거나 아직 대진이 없으면 다음 대진을 뽑는다 */
const evWeek = G => { if (!G.ev.next || G.ev.next.w <= G.week) evDraw(G, evUp(G.week + 1)); };
/* 그날의 상: 가장 멋진 경기, KO, 서브미션 */
const evAward = L => { const top = (A, k) => [...A].sort((x, y) => y[k] - x[k])[0], K = L.filter(x => x.how === "KO" || x.how === "TKO"), S = L.filter(x => x.how === "서브미션"), W = x => [x.win === 1 ? x.b : x.a]; return [...(K.length ? [["오늘의 KO", W(top(K, "wow"))]] : []), ...(S.length ? [["오늘의 서브미션", W(top(S, "wow"))]] : []), ...(L.length ? [["오늘의 명승부", [top(L, "war").a, top(L, "war").b]]] : [])]; };
/* 우리 경기가 있는 밤: 이미 치른 경기들을 정산 화면에 넘긴다 */
const evCard = G => evAt(G, G.week).L.map(x => ({ a: F(G, x.a), b: F(G, x.b), R: { win: x.win, how: x.how, by: x.by, round: x.rd, war: x.war, wow: x.wow } })).filter(x => x.a && x.b);
/* 우리 경기를 대회에 적고, 오른 자리만큼 인기를 준다 */
function evMine(G, b, f, o, R) { if (b.org !== 2) return null; const x = evAdd(G, f, o, R, { title: b.title, tag: b.tag, p: evP(G, f, o, b), ...(b.tn ? { tn: b.tag.replace("토너먼트 ", "") } : {}) }), e = evAt(G, G.week), s = evSlot(e.L, x); if (b.far !== undefined) e.far = b.far; f.pop = clamp(f.pop + EV_POP[s], 0, 100); return { w: G.week, s, pop: EV_POP[s] }; }
/* 잡힌 경기가 지금 대진으로 어느 자리인지. 대진이 나오기 전이면 -1 */
const evSlotOf = (G, b) => { const N = G.ev && G.ev.next && G.ev.next.w === b.week ? G.ev.next.L : G.week === b.week && G.ev ? (G.ev.past.find(e => e.w === b.week) || { L: [] }).L : null; if (!N) return -1; const x = { p: evP(G, F(G, b.a), F(G, b.b), b) }; return evSlot([...N, x], x); };
