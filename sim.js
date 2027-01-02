/* 경기 계산.
   0.25초마다 두 선수가 따로 판단한다: 어디로 움직일지, 때릴지, 막을지.
   할 일은 후보마다 점수(솜씨 × 거리 × 체력 × 작전 × 지금까지 통했는지)를 곱해 고르고, 맞았는지와 얼마나 세게 맞았는지는 따로 굴린다.
   서서 싸우기 → 붙잡기 → 바닥을 오가고, 확률을 이룬 줄은 사건에 그대로 남긴다. 화면 1초 = 경기 시계 2초 */
const RS0 = 150, CLK = 2, TICK = .25, CAGE = 4.1; /* 라운드 화면 초, 시계 배속, 판단 간격, 몸이 갈 수 있는 반지름 m */
let RS = RS0, RK = 1; /* 길거리 싸움은 시간제한이 없고 자리가 좁다: 싸움을 계산하는 동안에만 바뀐다 */
const TECH = {
  /* 부위, 기본 적중률 %, 힘, 쓰는 손발, 동작, 동작 시작부터 맞을 때까지 초, 때리는 거리 m */
  "잽": { a: "머리", p: 34, d: 1.5, use: "손앞", c: "jab", h: .17, r: 1.06 },
  "스트레이트": { a: "머리", p: 31, d: 3, use: "손뒤", c: "cross", h: .21, r: 1 },
  "왼손 훅": { a: "머리", p: 29, d: 3.5, use: "손앞", c: "hook", h: .24, r: .92 },
  "오버핸드": { a: "머리", p: 25, d: 4.7, use: "손뒤", c: "over", h: .36, r: .98 },
  "어퍼컷": { a: "머리", p: 29, d: 3.7, use: "손뒤", c: "upper", h: .27, r: .88 },
  "보디 잽": { a: "몸통", p: 60, d: 1.4, use: "손앞", c: "bjab", h: .23, r: 1.02 },
  "보디 훅": { a: "몸통", p: 58, d: 3.2, use: "손앞", c: "bhook", h: .28, r: .88 },
  "카프킥": { a: "다리", p: 54, d: 5.4, use: "발뒤", c: "calf", h: .4, r: 1.08 },
  "로킥": { a: "다리", p: 70, d: 2.7, use: "발앞", c: "low", h: .3, r: 1.05 },
  "오블리크 킥": { a: "다리", p: 50, d: 2.6, use: "발앞", c: "obl", h: .32, r: 1.2 },
  "보디킥": { a: "몸통", p: 54, d: 4.6, use: "발뒤", c: "bodyk", h: .43, r: 1.12 },
  "앞차기": { a: "몸통", p: 56, d: 2.3, use: "발앞", c: "teep", h: .34, r: 1.25 },
  "하이킥": { a: "머리", p: 12, d: 9.5, use: "발뒤", c: "high", h: .45, r: 1.1 },
  "백스핀 엘보": { a: "머리", p: 17, d: 8, use: "손뒤", c: "spin", h: .43, r: .95 },
  "플라잉 니": { a: "머리", p: 11, d: 10, use: "발뒤", c: "fknee", h: .42, r: .95 },
  "니킥": { a: "몸통", p: 60, d: 3.4, use: "발뒤", c: "cknee", h: .3, r: .65 },
  "팔꿈치": { a: "머리", p: 40, d: 3.6, use: "손뒤", c: "celbow", h: .25, r: .65 },
  "짧은 어퍼컷": { a: "머리", p: 44, d: 2, use: "손뒤", c: "cupper", h: .24, r: .65 },
  /* 이마로 받는다. 붙잡고도, 바짝 다가서서도 */
  "박치기": { a: "머리", p: 36, d: 3.7, use: "몸앞", c: "butt", h: .3, r: .74 },
  /* 쓰러진 상대에게만. 초 = 머리 쪽으로 돌아 들어가 맞을 때까지 */
  "사커킥": { a: "머리", p: 52, d: 7.2, use: "발뒤", c: "gSoccer", h: 1, r: 1.3 },
  "뛰어 밟기": { a: "머리", p: 42, d: 9.2, use: "발뒤", c: "gStomp", h: 1.25, r: 1.3 }
};
/* 붙어야 나가는 기술, 쓰러진 상대에게만 나가는 기술. 둘 다 서서 치는 몫에서는 뺀다 */
const DOWN_T = ["사커킥", "뛰어 밟기"], SHORT_T = ["니킥", "팔꿈치", "짧은 어퍼컷", ...DOWN_T];
/* 왼손과 오른손, 왼발과 오른발.
   그냥 「어퍼컷」은 그 선수의 자세에서 원래 나가는 쪽이고, 「왼손 어퍼컷」처럼 쪽을 정하면 자세와 상관없이 그쪽이다.
   훅은 두 손이 아예 다른 기술이다. 원래 나가는 쪽이 아니면 앞손(발)은 가깝고 빠르지만 덜 아프고, 뒷손(발)은 느리지만 더 아프다 */
TECH["왼손 훅"].side = "왼"; TECH["오른손 훅"] = { ...TECH["왼손 훅"], side: "오른" };
const TWO = { "손": ["어퍼컷", "보디 훅"], "발": ["카프킥", "로킥", "보디킥", "하이킥", "앞차기", "오블리크 킥"] };
for (const w in TWO) for (const t of TWO[w]) for (const s of ["왼", "오른"]) TECH[`${s}${w} ${t}`] = { ...TECH[t], base: t, side: s };
const leadS = f => f.st === "사우스포" ? "오른" : "왼", otherS = s => s === "왼" ? "오른" : "왼", natS = (f, T) => T.use[1] === "앞" ? leadS(f) : otherS(leadS(f));
/* 쪽을 뗀 이름, 그 선수가 실제로 쓰는 쪽, 원래와 반대쪽인가 */
const baseT = t => (TECH[t] && TECH[t].base) || t, sideOf = (f, t) => TECH[t].side || natS(f, TECH[t]), offT = (f, t) => !!TECH[t] && !!TECH[t].side && TECH[t].side !== natS(f, TECH[t]);
/* 반대쪽으로 칠 때: [동작, 적중 %p, 힘 배, 동작 시작부터 맞을 때까지 초] */
const OFFS = { hook: ["hookR", -1, 1.14, .27], bhook: ["bhookR", -1, 1.12, .29], upper: ["upperL", 1, .86, .25], calf: ["calfL", 2, .84, .38], bodyk: ["bodykL", 2, .84, .41], high: ["highL", 0, .88, .43], low: ["lowR", -2, 1.16, .33], teep: ["teepR", -1, 1.18, .37], obl: ["oblR", -1, 1.14, .35] }, turned = {};
const tOf = (f, t) => { if (!offT(f, t)) return TECH[t]; const T = TECH[t], o = OFFS[T.c]; return turned[t] ||= { ...T, use: T.use[0] + (T.use[1] === "앞" ? "뒤" : "앞"), c: o[0], p: T.p + o[1], d: Math.round(T.d * o[2] * 10) / 10, h: o[3] }; };
/* 쪽을 정한 이름이 원래 나가는 쪽이면 쪽을 뗀다. 특기와 익힘이 그대로 먹게 */
const canon = (f, t) => TECH[t] && TECH[t].base && !offT(f, t) ? TECH[t].base : t;
/* 감독에게 보여 줄 이름: 두 쪽 다 되는 기술은 늘 쪽을 붙인다 */
const sayT = (f, t) => { const T = TECH[t], w = T && T.use[0]; return T && !T.side && (TWO[w] || []).includes(t) ? `${natS(f, T)}${w} ${t}` : t; };
/* 표는 왼손이 앞인 선수로 적혀 있다. 사우스포는 앞손 훅이 오른손 훅 */
const HKS = { "왼손 훅": "오른손 훅", "오른손 훅": "왼손 훅" }, hkT = (f, t) => f.st === "사우스포" ? HKS[t] || t : t, hkC = (f, C) => f.st === "사우스포" ? C.map(t => HKS[t] || t) : C;
/* 쪽을 정하지 않은 첫 공격은 가끔 반대쪽으로 나간다. 두 손발의 솜씨가 비슷할수록 자주 */
const sideMix = (G, a, t) => { const T = TECH[t], w = T && T.use[0]; if (!w || !(TWO[w] || []).includes(t) || a.sp && a.sp[0] === t) return t; const n = natS(a.f, T), o = otherS(n); return rnd(G) < clamp(.1 + (a.s[o + w] - a.s[n + w]) * .02, .02, .3) ? `${o}${w} ${t}` : t; };
/* 연결 기술. [순서, 자주 쓰는 정도]. 격투기 도장에서 가르치는 기본 조합에서 고름 */
const COMBO = [
  [["잽"], 20], [["잽", "잽"], 8], [["잽", "스트레이트"], 17], [["스트레이트"], 6], [["왼손 훅"], 6], [["오버핸드"], 3.2], [["보디 잽"], 5],
  [["잽", "잽", "스트레이트"], 7], [["잽", "스트레이트", "왼손 훅"], 9], [["스트레이트", "왼손 훅"], 5], [["스트레이트", "왼손 훅", "스트레이트"], 4], [["잽", "어퍼컷", "왼손 훅"], 3.5], [["잽", "오버핸드"], 4], [["보디 잽", "오버핸드"], 3], [["보디 훅", "왼손 훅"], 5], [["잽", "스트레이트", "보디 훅"], 9], [["잽", "스트레이트", "왼손 훅", "스트레이트"], 3],
  [["카프킥"], 9], [["로킥"], 9], [["잽", "스트레이트", "카프킥"], 9], [["잽", "카프킥"], 7], [["왼손 훅", "카프킥"], 2.6], [["잽", "스트레이트", "왼손 훅", "카프킥"], 2.6],
  [["오른손 훅"], 2], [["잽", "오른손 훅"], 2.6], [["왼손 훅", "오른손 훅"], 3], [["보디 훅", "오른손 훅"], 1.6], [["오른손 훅", "왼손 훅"], 2], [["왼손 훅", "오른손 훅", "왼손 훅"], 1.6], [["오른손 훅", "로킥"], 1],
  [["박치기"], .5], [["잽", "박치기"], .9], [["왼손 훅", "박치기"], .7], [["박치기", "어퍼컷"], .4],
  [["오블리크 킥"], 4], [["잽", "오블리크 킥"], 2.2], [["보디킥"], 5], [["앞차기"], 6], [["앞차기", "스트레이트"], 1.6], [["잽", "스트레이트", "보디킥"], 1.7], [["하이킥"], 1.7], [["잽", "스트레이트", "하이킥"], 1.8], [["로킥", "스트레이트"], 1.6]
];
const GPOS = ["가드", "사이드", "마운트", "백"];
const sgn = v => (v > 0 ? "+" : "") + Math.round(v * 10) / 10 + "%";
const foot = f => attr(f, "왼발") > attr(f, "오른발") ? "왼" : "오른";

/* 기술마다 0 안 씀, 1 보통, 2 자주, 3 주력. 특기는 정해 주지 않아도 주력 */
const useOf = f => ({ ...(f.sp && (TECH[f.sp[0]] || f.sp[0] === "싱글렉") ? { [f.sp[0] === "싱글렉" ? "태클" : f.sp[0]]: 3 } : {}), ...(f.use || {}) });
/* 서서 공격할 기회 가운데 고른 기술에 쓰는 몫 [기술, 비율]. 나머지는 선수가 알아서 */
function shareOf(use, ex, fam) {
  const L = Object.entries(use).filter(([t, v]) => v > 1 && !SHORT_T.includes(t)).map(([t, v]) => [t, (v === 3 ? TECH[t] && TECH[t].d > 7 ? .46 : t === "보디킥" || t === "카프킥" ? .16 : .38 : .18) * clamp(.75 + ex * .025, .75, 1.25) * (fam ? .6 + fam(t) * .004 : 1)]), n = L.reduce((s, l) => s + l[1], 0);
  return n > .85 ? L.map(([t, v]) => [t, v / n * .85]) : L;
}
/* 고른 기술을 꺼내는 방법: 바로, 잽 뒤에, 연결 끝에, 속임 동작 뒤에 */
function planned(G, t, no, f) {
  const HK = leadS(f) + "손 훅", W = TECH[t] && t === otherS(leadS(f)) + "손 훅" ? [[[t], 4], [["잽", t], 3], [[HK, t], 3], [["잽", "잽", t], 1.6], [[t, HK], 3], [["페인트", t], 1.4]] : t === "태클" ? [[["태클"], 5], [["잽", "태클"], 3], [["잽", "스트레이트", "태클"], 3]] : t === "클린치" ? [[["클린치"], 5], [["잽", "클린치"], 2]] : t === "잽" ? [[["잽"], 3], [["잽", "잽"], 3], [["잽", "스트레이트"], 4], [["잽", "잽", "스트레이트"], 2.5], [["잽", "스트레이트", HK], 2.5]] : [[[t], 4], [["잽", t], 3], [["잽", "스트레이트", t], 3], [["스트레이트", HK, t], t === HK || t === "스트레이트" ? 0 : 1.2], [[t, "스트레이트"], TECH[t].d < 4 && t !== "스트레이트" ? 3 : 0], [[t, HK], t === "스트레이트" ? 3 : 0], [["페인트", t], TECH[t].d > 4 ? 2.5 : 0]];
  const L = W.filter(([C]) => C.every(x => x === t || !no(x))); let q = rnd(G) * L.reduce((s, l) => s + l[1], 0); for (const l of L) { q -= l[1]; if (q <= 0) return l[0]; } return [t];
}
/* 「안 씀」을 뺀 연결. 다 막혔으면 잽 하나 */
const okC = (G, a, L) => { const K = L.map(C => hkC(a.f, C)).filter(C => C.every(t => a.use[t] !== 0)); return K.length ? pick(G, K) : ["잽"]; };
const tally = (a, t, ok) => { const c = a.stat[t] = a.stat[t] || [0, 0]; c[0]++; if (ok) c[1]++; };
function side(G, f, foe, o) {
  const m = modsOf(f), s = {}; ATTRS.forEach(k => s[k] = attr(f, k, m));
  const add = (k, v) => s[k] = clamp(s[k] + v, 1, 22), all = v => ["펀치 정확도", "킥 정확도", "테이크다운", "발놀림", "테이크다운 방어"].forEach(k => add(k, v));
  let form = Math.round(gauss(G) * (22 - f.hid["꾸준함"]) / 11); if (f.gr === "일진일퇴") form = ri(G, -2, 2); if (form) all(form);
  if (f.gr === "파죽지세") { const v = f.streak >= 2 ? Math.min(3, f.streak - 1) : f.streak < 0 ? -1 : 0; ["펀치 정확도", "테이크다운", "침착함"].forEach(k => add(k, v)); }
  if (o.title) { const v = Math.round((s["큰 경기"] - 10) / 4); add("침착함", v); add("집중력", v); all(Math.trunc(v / 2)); }
  if (f.tm.includes("와신상담") && f.hist.some(h => h.id === foe.id && h.r === "패")) { add("투지", 4); add("집중력", 4); }
  const T = t => f.tm.includes(t), met = f.hist.some(h => h.id === foe.id), rival = foe.dare === f.id || foe.rival || f.rival || o.tag === "라이벌" || o.tag === "체육관 대결";
  if (T("지피지기")) add("경기 운영", met ? 3 : -2); if (T("용호상박")) { if (rival) add("투지", 4); else if (foe.elo < f.elo - 40) add("집중력", -3); } if (T("고군분투") && foe.elo > f.elo) { add("투지", 3); add("침착함", 1); }
  const md = o.mind && (f.mine ? o.mind.me : foe.mine ? o.mind.op : null); if (md) for (const k in md) add(k, md[k]); { const x = farFx(o, f, foe); for (const k in x) add(k, x[k]); } if (o.away) { if (f.mine) { add("침착함", -1); add("집중력", -1); } else add("투지", 2); } if (o.title && foe.reign && isChamp(G, foe)) add("집중력", Math.min(3, Math.ceil(foe.reign.L.length / 2)));
  if (f.fat > 45) add("체력", -Math.round((f.fat - 45) / 14)); if (f.mine) { const m = moodFx(f); for (const k in m) add(k, m[k]); }
  return { f, s, form, sta: 100, gd: 100, head: 0, body: 0, leg: 0, cut: 0, sw: [0, 0], brk: "", bone: [], late: 0, chin: koMore(f, G.week), kd: 0, pts: 0, land: 0, thrown: 0, sig: 0, td: 0, tdTry: 0, ctrl: 0, fen: 0, hands: 0, checked: 0, dealt: 0, tac: [2, 1, 0, 0, 0], sp: f.sp, base: BASE[baseOf(f)], use: useOf(f), stat: {}, hole: f.at ? holesOf(f) : [], fam: f.mine ? t => famOf(f, t) : null, cbs: kbSide(f), patch: k => patchOf(f, k), def: t => guardOfT(f, t), clL: 0, grL: 0, legL: 0, bodyL: 0, sub: 0, mem: {}, seen: {} };
}
function newFight(G, a, b, o = {}) {
  const S = [side(G, a, b, o), side(G, b, a, o)]; S.forEach((s, i) => s.tac = autoTactic(S, i, 0)); if (o.cutman && a.mine) S[0].cutman = 1; if (o.water && o.water.done) { S[0].wt = o.water.ka; S[1].wt = o.water.kb; }
  /* 우리 경기의 상대도 준비해 온다: 제 무기를 자주 쓰고, 머리가 좋으면 우리 빈틈을 노린다 */
  if (o.rep) { const u = S[1].use, w = weaponOf(b); u[w] = Math.max(u[w] || 1, 2); const k = pick(G, holesOf(a)); const gy = gymOf(G, b); if (gy && gy.q > 12 && a.main && !(a.sp && a.sp[0] === a.main)) { o.studied = a.main; const d0 = S[1].def; S[1].def = t => d0(t) + (t === a.main ? gy.q * 2.5 : 0); } if (rnd(G) * 22 < S[1].s["경기 운영"] + (gy ? (gy.q - 10) * .6 : 0)) { const t = pick(G, HOLES[k].by.filter(t => !["플라잉 니", "백스핀 엘보"].includes(t))); u[t] = Math.max(u[t] || 1, 2); } }
  if (o.rep && a.leak && a.main && rnd(G) * 100 < a.leak) { o.leaked = a.main; const d1 = S[1].def; S[1].def = t => d1(t) + (t === a.main ? 40 : 0); }
  if (o.rep) scarPlan(G, S, o, a, b); if (!o.crew) o.crew = crewOf(G);
  if (o.cutPenalty) { S[0].s["맷집"] = Math.max(1, S[0].s["맷집"] - o.cutPenalty); S[0].s["체력"] = Math.max(1, S[0].s["체력"] - o.cutPenalty); }
  if (o.tn) tcLoad(G, S, o.tn);
  const R = { S, crew: o.crew, round: 0, max: o.title ? 5 : 3, o, cards: [[], [], []], rep: o.rep, studied: o.studied, leaked: o.leaked, rl: [], keys: [], orders: [], ords: [], over: false, win: -1, how: "", by: "", war: 0, wow: 0, ground: null, x: 0 };
  if (o.yc != null) R.yc = ycNew(o.yc); else if (o.rep && a.mine && b.cow === a.id) ycCow(R); return R;
}
/* 상대 감독의 작전도 같은 작전판을 쓴다 */
function autoTactic(S, i, diff) {
  const s = S[i], e = S[1 - i], st = s.s, strike = st["펀치 정확도"] + st["펀치력"] + st["킥 정확도"], grap = st["테이크다운"] + st["상위 압박"] + st["서브미션"], u = pressFit(s, e), see = s.f.mine && e.f.know < 40 && !s.thrown || st["경기 운영"] < 8 ? 0 : u > .25 ? 1 : u < -.25 ? -1 : 0;
  return [clamp(2 + (st["공격성"] > 13 ? 1 : st["공격성"] < 7 ? -1 : 0) + see + (diff < 0 ? 1 : 0) - (s.sta < 45 ? 1 : 0), 0, 4), grap > strike + 3 ? 0 : st["발놀림"] > e.s["발놀림"] + 1 ? 2 : 1, woundPick(s, e) ? 3 : s.sp && s.sp[0] === "카프킥" || e.leg > 35 ? 2 : e.body > 30 || s.sp && s.sp[0] === "보디킥" ? 1 : 0, e.s["테이크다운"] > st["테이크다운 방어"] + 1 ? 2 : e.s["킥 정확도"] > 13 ? 1 : 0, diff < 0 ? 2 : 0, mixOf(s, e)];
}
/* 레슬링 0 ↔ 타격 100. 내 장점이 상대 약점보다 큰 쪽으로 */
function mixOf(s, e) { const a = s.s, b = e.s, hit = (a["펀치 정확도"] + a["펀치력"] + a["킥 정확도"]) / 3 - b["발놀림"], td = (a["테이크다운"] * 2 + a["상위 압박"]) / 3 - b["테이크다운 방어"]; const v = clamp(Math.round((50 + (hit - td) * 4) / 10) * 10, 10, 90), k = s.sp && SPECIALTY[s.sp[0]]; return !k ? v : k[0] === "타격" ? Math.max(80, v) : Math.min(40, v); /* 외골수는 제 특기 쪽으로 */ }
/* 밀어붙이기가 통하는 정도 -1 ~ 1. 내 체력, 콤비네이션, 케이지 활용, 맷집이 앞서거나 상대가 지치면 +, 상대가 받아치기와 거리에 능하면 - */
/* 성향 한 칸의 크기: 맞을 위험, 체력, 적중률. ru 와 hu 는 상대와의 궁합만큼 */
const TB = { r: 8, ru: 14, s: 5, h: 2, hu: 9 };
function pressFit(s, e) {
  const a = s.s, b = e.s;
  return clamp(((a["체력"] - b["체력"]) * .9 + a["콤비네이션"] - b["카운터"] + a["케이지 활용"] - b["거리 조절"] + (a["맷집"] - b["펀치력"]) * .8) / 16 + (s.sta - e.sta) / 60 + (2 - e.tac[0]) * .12, -1, 1);
}
/* 작전판 숫자. 작전 수행이 높을수록 크게 먹힌다. u = 밀어붙이기가 통하는 정도 */
function tacticFx(t, ex, s, e) {
  const u = s && e ? pressFit(s, e) : 0;
  const k = t[0] - 2, d = t[1], a = t[2], c = t[3], q = .5 + ex / 20, m = ((t[5] ?? 50) - 50) / 50; /* m: -1 레슬링만, 1 타격만 */
  const O = ordFx(t); /* 코너의 외침 */
  return { vol: (O[0] + m * 16 + k * 15 + [0, 0, -10][d] + [0, 0, -5][c]) * q, risk: (O[1] + k * (TB.r - u * TB.ru) + [5, 0, -8][d] + [0, -3, 0][c]) * q, sta: (k * TB.s + [2, 0, -2][d]) * q, ko: (k * 2 + [3, 0, -3][d] + [5, 0, -2, 2][a] + O[5]) * q, tda: (O[3] - m * 12 + k * 4 + [6, 0, -8][d] + [0, 0, -12][c]) * q, hit: (k * (TB.h + u * TB.hu) + m * 2.5) * q, call: O[4] * q, grab: O[6] * q, wr: O[2] * Math.exp((50 - (t[5] ?? 50)) / 50 * 1.5 * Math.min(1.2, q)) * ((t[5] ?? 50) > 95 ? .1 : 1), mix: t[5] ?? 50, aim: a, dist: d, guard: c, q, u };
}
function skillOf(s, t) {
  const T = TECH[t], which = sideOf(s.f, t) + T.use[0]; if (T.use[0] === "몸") return s.s["클린치 타격"] * .6 + s.s["힘"] * .4;
  const v = T.use[0] === "손" ? s.s["펀치 정확도"] * .65 + s.s[which] * .35 : s.s["킥 정확도"] * .6 + s.s[which] * .4; return s.sp && s.sp[0] === t ? Math.max(v, s.sp[1]) : v;
}
/* 가드가 닳아 늘어난 적중을 기본에서 뺀다 */
let HIT_CUT = 6.5, KO_MUL = 1;
/* 적중률: [이름, %] 줄을 쌓아 더함. c = 앞뒤 상황 (연결, 카운터, 몰림) */
/* 상대의 빈틈에 맞는 기술인지, 상대가 막기를 연습했는지 */
function hole(b, t, L) { t = baseT(t); b.hole.forEach(k => { if (HOLES[k].by.includes(t)) { const v = HOLE * (1 - b.patch(k) * .008); if (v >= 1) L.push([`빈틈: ${HOLES[k].t}`, v]); } }); const d = b.def(t); if (d >= 10) L.push([`상대가 ${t} 막기를 연습함`, -d * .1]); }
function hitChance(F, i, t, c = {}) {
  const a = F.S[i], b = F.S[1 - i], T = tOf(a.f, t), t0 = baseT(t), x = tacticFx(a.tac, a.s["작전 수행"], a, b), y = tacticFx(b.tac, b.s["작전 수행"], b, a), L = [["기본 적중률", T.p - (T.p > 20 ? HIT_CUT : 1)]], inCl = c.clinch;
  if (Math.max(a.sw[0], a.sw[1]) >= SW2) L.push(["내 눈이 감겨 거리를 못 잼", -3]); if (T.a === "머리") { const k = armOf(a, t), v = blind(b, k); if (v >= 1) L.push([`상대 ${EYE[k === "오른" ? 0 : 1]}이 부어 안 보임`, v]); }
  if (!inCl && a.cut > 34) L.push(["피가 눈에 들어감", -Math.min(6, Math.round((a.cut - 24) / 10))]);
  const slow = Math.floor(b.leg / 24) * 2, atk = Math.round(inCl ? (a.s["클린치 타격"] * .7 + skillOf(a, t) * .3) : skillOf(a, t)), dn = inCl ? "클린치 싸움" : t0 === "하이킥" ? "집중력" : T.a === "다리" ? "킥 체크" : T.a === "머리" ? "머리 움직임과 발" : "가드와 발", foot = b.s["발놀림"] - slow, def = Math.max(1, dn === "머리 움직임과 발" ? Math.round(b.s["머리 움직임"] * .6 + foot * .4) : dn === "가드와 발" ? Math.round(b.s["가드"] * .5 + foot * .5) : dn === "킥 체크" ? b.s[dn] - slow : b.s[dn]);
  L.push([`${a.sp && a.sp[0] === t ? t : inCl ? "클린치 타격" : T.use[0] === "손" ? `펀치 정확도와 ${sideOf(a.f, t)}손` : T.use[0] === "몸" ? "클린치 타격과 힘" : `킥 정확도와 ${sideOf(a.f, t)}발`} ${atk} - 상대 ${dn} ${def}${slow && (dn.endsWith("발") || dn === "킥 체크") ? ` (다리 손상)` : ""}`, (atk - def) * 2]);
  if (!inCl && scarOn(a, T.a)) L.push(["예전 상처를 노리는 걸 눈치챔", -SCAR_SEEN]); { const w = woundAim(a, b); if (w && w.a === T.a) L.push(["다친 곳만 노리는 걸 눈치챔", -WND.seen]); }
  if (c.prev) L.push(["앞 타격이 들어가 자세가 흔들림", 7]); if (c.high && T.a !== "머리") L.push(["머리를 막느라 가드가 올라감", 9]); if (c.low && T.a === "머리") L.push(["아래를 의식해 가드가 내려감", 8]);
  if (T.a !== "다리") { const v = gdHit(b, F.s); if (v >= 1) L.push([`상대 가드가 떨어짐 (내구도 ${Math.round(gdOf(b))})`, v]); }
  if (c.counter) L.push([`카운터 ${a.s["카운터"]} 타이밍`, 4 + a.s["카운터"]]); if (c.rock) L.push(["상대가 흔들리는 중", 16]); if (c.wall) L.push([`상대가 케이지에 몰림 (케이지 활용 ${a.s["케이지 활용"]} 대 ${b.s["케이지 활용"]})`, clamp(6 + (a.s["케이지 활용"] - b.s["케이지 활용"]) * .7, 1, 13)]); if (c.bent) L.push(["상대가 고개를 숙이고 다리를 감음", T.a === "머리" ? WALLT.low : 0]); if (c.far) L.push(["거리가 모자람", -c.far * clamp(1.4 - a.s["거리 조절"] * .04, .6, 1.3)]); if (!inCl) { const dv = (a.s["거리 조절"] - b.s["거리 조절"]) * .65; if (Math.abs(dv) >= 1) L.push([`거리 조절 ${a.s["거리 조절"]} 대 ${b.s["거리 조절"]}`, clamp(dv, -7, 7)]); }
  const sn = Math.min(T.d > 7 ? 9 : 7, (b.seen[t0] || 0) * (T.d > 7 ? .8 : .5)) * (b.s["경기 운영"] / 11); if (sn >= 2) L.push(["같은 기술을 여러 번 봐서 읽힘", -sn]); const us = a.use[t0] || 1; if (us > 1 && !(a.sp && a.sp[0] === t)) { const fm = a.fam ? Math.round(a.fam(t)) : 60, v = (us === 3 ? 10 : 7) * (fm - 20) / 80; if (Math.abs(v) >= 1) L.push([`캠프에서 연습한 기술 (익힘 ${fm}%)`, v]); } hole(b, t, L);
  if (x.hit) L.push([`작전: ${TACTIC["성향"][a.tac[0]]}`, x.hit]); if (x.call) L.push(["코너의 외침", x.call]); if (a.only || c.cb) onlyHit(L, a, t, c); if (y.risk) L.push(["상대가 " + (y.risk > 0 ? "앞으로 나옴" : "조심함"), T.p * y.risk / 130]);
  if (y.guard === 1 && T.use[0] === "발") L.push(["상대가 킥을 경계함", -9 * y.q]);
  const r = inCl ? 0 : (a.f.reach - b.f.reach) * [-.4, .2, .7][a.tac[1]] * (.6 + (a.f.reach > b.f.reach ? a : b).s["거리 조절"] * .04); if (Math.abs(r) >= 1) L.push([`리치 ${a.f.reach - b.f.reach > 0 ? "+" : ""}${a.f.reach - b.f.reach}cm, ${TACTIC["거리"][a.tac[1]]}`, clamp(r, -8, 8)]);
  if (a.f.st === "사우스포" && b.f.st !== "사우스포" && b.f.south < 4) L.push([`상대의 사우스포 경험 ${b.f.south}번`, 5 - b.f.south * 1.2]);
  if (a.sta < 80) L.push(["내 체력이 떨어짐", -(80 - a.sta) * .16]); { const w = tiredDef(b); if (w >= 1) L.push(["상대가 지쳐서 손이 내려감", w]); } gasL(L, b, GAS.hit); hitBad(L, a, b, T, inCl); const iq = (a.s["경기 운영"] + a.s["침착함"] - b.s["경기 운영"] - b.s["집중력"]) * .4; if (Math.abs(iq) >= 1) L.push(["경기 운영과 침착함 차이", clamp(iq, -7, 7)]);
  if (a.sp && a.sp[0] === t && a.f.org === 1) L.push(["상대가 특기를 연구함", -4]);
  if (b.f.style === "올라운더") L.push(["상대가 올라운더라 읽기 어려움", -BAL.all[0]]); if (a.f.style === "올라운더" && BAL.all[2]) L.push(["올라운더의 섞어 쓰기", BAL.all[2]]); if (a.sp && a.sp[0] === t && BAL.hit[t]) L.push([BAL.hit[t] > 0 ? `특기 감각: ${t}` : "상대가 특기를 경계함", BAL.hit[t]]); if (b.sp && b.sp[0] === "잽" && !inCl && t !== "잽") L.push(["상대 잽이 길목을 막음", -8]);
  if (F.round >= 3 && a.f.tm.includes("후반지배")) L.push(["후반지배", 5]); if (a.f.tm.includes("사생결단") && (a.head > 45 || a.sta < 40)) L.push(["사생결단", 3]); bxL(L, a, b, "hit", "dodge");
  return { p: clamp(L.reduce((s, l) => s + l[1], 0), 4, 92), L };
}
/* 지치면 막는 쪽도 무너진다. 체력 30 이면 타격 +9, 태클 +11 */
const tiredDef = s => Math.max(0, 70 - s.sta) * .22, tiredTd = s => Math.max(0, 80 - s.sta) * .22;
/* 피를 흘리면 체력이 빨리 준다. 출혈 10 부터, 40 에서 20% */
const cutBurn = s => 1 + clamp((s.cut - 10) / 150, 0, .2);
const nm = s => s.f.name;
const snapF = F => F.S.map(s => ({ mo: Math.max(0, Math.round(s.mo || 0)), gd: Math.round(gdOf(s)), sta: Math.max(0, Math.round(s.sta)), head: Math.min(100, Math.round(s.head)), body: Math.min(100, Math.round(s.body)), leg: Math.min(100, Math.round(s.leg)), cut: Math.min(100, Math.round(s.cut)), brk: s.brk, bone: s.bone.map(x => ({ ...x })), sw: s.sw.map(Math.round) }));
const gapF = F => Math.hypot(F.p[1][0] - F.p[0][0], F.p[1][1] - F.p[0][1]), radF = q => Math.hypot(q[0], q[1]) * RK;
/* 사건(글과 기록) / 동작(화면에서 움직일 것) */
function say(F, who, mv, txt, x = {}, s = F.s) { F.E.push({ s, t: clamp(Math.round(s * CLK), 0, RS * CLK), who, mv, txt: F.yc ? ycTxt(F, txt) : txt, snap: snapF(F), ground: F.g ? { top: F.g.top, pos: F.g.sit ? 4 : F.g.pos } : null, pos: [(F.p[0][0] + F.p[1][0]) / 2 / CAGE, (F.p[0][1] + F.p[1][1]) / 2 / CAGE], ...x, ...(F.yc && x.L ? { L: ycRows(F, x.L) } : {}) }); }
const act = (F, s, who, c, x) => { if (F.rec) F.acts.push({ s, who, c, ...x }); };
function simRound(G, F) { return F.yc ? ycRun(G, F, () => roundRun(G, F)) : roundRun(G, F); }
function roundRun(G, F) {
  const S = F.S; F.round++; F.E = []; F.acts = []; F.track = []; F.q = []; F.g = F.cl = null; F.s = 0; F.hold = 0; F.path = null; F.quiet = 0; F.wallSay = -20; F.p = [[-.95, 0], [.95, 0]]; F.v = [[0, 0], [0, 0]];
  S.forEach(s => { s.pts = 0; markRound(s); s.quick = F.round === 1 && s.f.tm.includes("후반지배") ? -2 : 0; s.cd = .8 + rnd(G) * 1.5; s.rock = -9; s.in = { k: "hold", until: 0 }; s.busy = 0; s.hi = s.lo = -9; s.reach = 1.2; s.slip = 0; s.go = false; }); F.nearT = 0; F.nearG = 9;
  /* 한 라운드에 쓰는 체력: 보통 17, 무한체력은 절반 아래 */
  S.forEach(s => { const x = tacticFx(s.tac, s.s["작전 수행"]); let c = 12.4 * (1 - (s.s["체력"] - 11) * .045) * (1 - (s.f.chest - 101) * .008) * (1 + x.sta / 100); if (s.f.tm.includes("무한체력")) c *= .4; if (s.f.tm.includes("속전속결") && F.round >= 3) c *= 1.22; c *= 1 - BX(s, "gas") / 100; s.burn = c / RS0; s.eff = c / 13; });
  say(F, 0, "step", F.yc ? "말없이 서로 다가섭니다. 말릴 사람은 없습니다." : F.round === 1 ? "경기 시작. 두 선수가 가운데로 나옵니다." : `${F.round}라운드 시작.`);
  while (F.s < RS && !F.over) {
    F.s = Math.round((F.s + TICK) * 100) / 100; orderTick(G, F); lateTick(G, F); gasSay(G, F); S.forEach(s => gdRest(s, F.s, TICK)); S.forEach(s => s.sta = clamp(s.sta - s.burn * TICK * (s.calm > F.s ? s.calmK : cutBurn(s) * (1 + bodyBad(s) * HB.burn)), 0, 100));
    /* 예약한 타격을 시간 순서대로 처리 */
    F.q.sort((x, y) => x.s - y.s); while (F.q.length && F.q[0].s <= F.s && !F.over) { const q = F.q.shift(); if (q.ok()) q.run(q.s); }
    if (F.over || F.s >= RS) break;
    if (F.s < F.hold) { apart(F); if (F.rec) F.track.push([F.s, ...F.p[0], ...F.p[1]]); continue; }
    if (F.yc ? ycTick(G, F) : docFace(G, F)) continue;
    if (F.path) glideStep(F); if (!F.g && !F.cl && !F.path && !F.q.length && !F.yc && callDoctor(G, F)) continue;
    if (F.g) groundStep(G, F); else if (F.cl) clinchStep(G, F); else { nearStep(G, F); if (!F.path) move(G, F); standStep(G, F); }
    if (F.rec) F.track.push([F.s, ...F.p[0], ...F.p[1]]);
  }
  const t = F.over ? clamp(Math.round(F.s * CLK), 1, RS * CLK) : 300; F.t = t;
  if (!F.over) {
    /* 심판 3명: 저마다 크게 보는 것이 다르다 */
    lateEnd(F); F.cards.forEach((c, n) => { const v = judgeSee(F, F.crew.j[n]), a = v[0] * (.88 + rnd(G) * .24) + rnd(G) * 3, b = v[1] * (.88 + rnd(G) * .24) + rnd(G) * 3, big = Math.abs(a - b) > 44 && Math.max(a, b) > Math.min(a, b) * 2.3; c.push(a >= b ? [10, big ? 8 : 9] : [big ? 8 : 9, 10]); });
    napeCard(F); say(F, 0, "step", "라운드 종료.", { end: true }, RS);
    if (F.round >= F.max) { const v = F.cards.map(c => c.reduce((s, x) => s + x[0] - x[1], 0)), w = v.filter(x => x > 0).length, l = v.filter(x => x < 0).length; F.over = true; F.how = "판정"; F.win = w >= 2 ? 0 : l >= 2 ? 1 : -1; F.by = w === 3 || l === 3 ? "만장일치" : F.win < 0 ? "무승부" : "스플릿"; }
    else S.forEach(s => { s.sta = clamp(s.sta + s.s["회복력"] * .45 * (1 - bodyBad(s) * HB.rest) * (1 - breathBad(s)) * (1 + BX(s, "rest") / 100), 0, 100); gdRound(s); s.mo = (s.mo || 0) * .5; });
  }
  orderEnd(F); if (F.over) finishInfo(F, t); roundLog(F); return F.E;
}
/* 발: 앞으로, 뒤로, 옆으로 돌기. 밀어붙이는 쪽은 길을 막고, 몰린 쪽은 돌아 나온다 */
function move(G, F) {
  const S = F.S, g = gapF(F), old = F.p.map(q => [...q]);
  S.forEach((s, i) => {
    const o = 1 - i, e = S[o], me = F.p[i], op = F.p[o], ux = (op[0] - me[0]) / (g || 1), uy = (op[1] - me[1]) / (g || 1), r = radF(me), back = r > .5 ? -(me[0] * ux + me[1] * uy) / r : 0, foot = Math.max(1, s.s["발놀림"] - Math.floor(s.leg / 24) * 2), hurt = F.s < s.rock;
    const M = s.base, want = [1.08, 1.34, 1.68][s.tac[1]] + M.gap + (s.f.reach - e.f.reach) * .006 + (hurt ? .8 : 0) - (F.s < e.rock ? .4 : 0) - (s.s["공격성"] - 11) * .012, keep = 1 + (s.s["거리 조절"] - 10) * .05, esc = clamp(.4 + s.s["케이지 활용"] * .06, .5, 1.6);
    if (F.s >= s.in.until) {
      const cor = r > 2.9 && back > .35, W = { "in": Math.max(.05, g - want) * 3.2 * (1 + (s.s["공격성"] - 10) * .05) + .25, out: cor ? .02 : Math.max(.03, want - g) * 3 + .2, L: .55 + foot * .035 + (cor ? 2.4 * esc : 0), R: .55 + foot * .035 + (cor ? 2.4 * esc : 0), hold: .5 }; W.in *= keep; if (!cor) W.out *= keep; W.in *= M.mv[0]; if (!cor) W.out *= M.mv[1]; W.L *= M.mv[2]; W.R *= M.mv[2]; W.hold *= M.mv[3];
      /* 돌아 나갈 때는 가운데가 가까운 쪽으로 */
      const side = me[0] * -uy + me[1] * ux; if (cor) W[side > 0 ? "L" : "R"] *= .15; if (s.in.k === "L" || s.in.k === "R") W[s.in.k] *= 1.6;
      if (radF(op) > 2.9 && (e.in.k === "L" || e.in.k === "R") && s.s["공격성"] + s.s["경기 운영"] > 18) W[e.in.k === "L" ? "R" : "L"] += 1.6 * esc; /* 케이지 길목 막기 */
      let q = rnd(G) * Object.values(W).reduce((a, b) => a + b, 0), k = "hold"; for (const n in W) { q -= W[n]; if (q <= 0) { k = n; break; } } s.in = { k, until: F.s + (.7 + rnd(G) * 1.5) * M.turn };
    }
    let sp = M.sp * (.62 + foot * .042) * (.6 + s.sta / 250) * (1 - gasOf(s) * GAS.move), f = 0, l = 0; const k = s.in.k;
    if (F.s < s.busy) { f = clamp((g - s.reach) * 5, -.6, 2.3); } /* 때리러 들어가는 중 */
    else { if (k === "in") f = sp * 1.15; if (k === "out") f = -sp * 1.1; if (k === "L") l = sp; if (k === "R") l = -sp; if (k !== "in" && g > want + .35) f += sp * .5; if (g < want - .3) f -= sp * .55; if (hurt) f = -sp * .9; }
    if (f > .2 && (k === "in" || F.s < s.busy)) s.fwd += TICK * CLK;
    if (F.s < (s.slip || 0)) { f *= 1.25; l *= 1.3; } else l *= clamp(g / 1.7, .5, 1); /* 붙어서는 빙빙 돌지 않음. 빠지거나 돌아 나갈 때는 빠르게 */ const tx = ux * f - uy * l, ty = uy * f + ux * l, m = F.s < s.busy ? .75 : .4; F.v[i][0] += (tx - F.v[i][0]) * m; F.v[i][1] += (ty - F.v[i][1]) * m;
  });
  F.p.forEach((q, i) => { q[0] += F.v[i][0] * TICK; q[1] += F.v[i][1] * TICK; fenceIn(q); });
  /* 겹치지 않게 */
  const n = gapF(F), min = .84; if (n < min) { const dx = (F.p[1][0] - F.p[0][0]) / (n || 1), dy = (F.p[1][1] - F.p[0][1]) / (n || 1), k = (min - n) / 2; F.p[0][0] -= dx * k; F.p[0][1] -= dy * k; F.p[1][0] += dx * k; F.p[1][1] += dy * k; }
  S.forEach((s, i) => { const r = radF(F.p[i]), r0 = radF(old[i]); if (r > 3.7 && r0 <= 3.7 && F.s - F.wallSay > 16 && radF(F.p[1 - i]) < r - .5) { F.wallSay = F.s; S[1 - i].pts += 2; say(F, 1 - i, "step", pick(G, [`${j(nm(S[1 - i]), "이/가")} 앞으로 밀고 나와 ${j(nm(s), "을/를")} 케이지로 몰아갑니다.`, `${nm(s)}, 등이 케이지에 닿습니다. 돌아 나와야 합니다.`])); } });
}
/* 서서: 쉴 만큼 쉬었으면 할 일을 고른다 */
function standStep(G, F) {
  const g = gapF(F), S = F.S, first = rnd(G) < .5 ? 0 : 1;
  for (const i of [first, 1 - first]) {
    const a = S[i], b = S[1 - i]; if (F.s < a.busy || F.s < a.rock - .8 || F.g || F.cl) continue; a.cd -= TICK * (F.s < b.rock ? 3 : 1); if (a.cd > 0) continue;
    const x = tacticFx(a.tac, a.s["작전 수행"], a, b), rate = (.42 + a.s["공격성"] * .017 + a.s["경기 운영"] * .012 + a.s["콤비네이션"] * .008) * (1 + x.vol / 100) * (.55 + a.sta / 220) * (.8 + (a.s["순발력"] + a.quick) * .02) * (F.s < b.busy ? .35 : 1) * (a.rush ? 1.8 : 1) * (1 - gasOf(a) * GAS.rate); if (!a.go && (g > 2.3 || rnd(G) > rate * TICK * 1.2)) continue; a.go = false; if (F.yc && g < 1.6 && rnd(G) < ycFoulP(F, a, b)) { ycFoul(G, F, i); break; }
    const near = x.dist === 0, far = x.dist === 2, sp = a.sp && a.sp[0], W = [], hot = F.s < b.rock, last = F.S[1 - i], wd = woundAim(a, b); if (wd) woundSay(F, i, wd);
    const no = t => a.use[baseT(t)] === 0, LH = leadS(a.f) + "손 훅", RH = HKS[LH], fv = a.base.fav, fit = t => { const T = TECH[t]; if (no(t)) return 0; return (T.use[0] === "발" ? 1 - legBad(a) * HB.kickU : 1) * (fv[T.use[0]] || 1) * (fv[t] || 1) * Math.exp((skillOf(a, t) - 10) * .1) * (wd ? woundFit(a, t, wd) : T.a === ["머리", "몸통", "다리", "머리"][x.aim] ? (x.aim === 1 || x.aim === 2 ? 2.3 : 1.15) : 1) * (t === "박치기" ? buttLike(a) * ycX(F, "butt") * (near ? 1.7 : far ? .3 : 1) : 1) * (sp === t ? BAL.use[t] || 2.6 : 1) * Math.exp((a.mem[t] || 0) * (.04 + a.s["경기 운영"] * .008)) * (far && (t === "잽" || T.use[0] === "발") ? 1.5 : near && (t === LH || t === RH || t === "어퍼컷" || t === "보디 훅") ? 1.7 : 1) * (T.a !== "머리" && F.s - last.hi < 3 ? 1.5 : 1) * (scarOn(a, T.a) ? SCAR_USE : 1); };
    COMBO.forEach(([C0, w]) => { const C = hkC(a.f, C0); W.push([C, w * C.map(fit).reduce((p, q) => p * q, 1) ** (1 / C.length) * Math.exp((a.s["콤비네이션"] - 10) * .1 * (C.length - 1)) * (C.length > 2 && a.sta < 50 ? .5 : 1) * (hot && C.length > 2 ? 2.5 : 1)]); });
    if (sp && TECH[sp] && !["니킥"].includes(sp) && !no(sp)) { const w = ({ "백스핀 엘보": 8, "플라잉 니": 6, "하이킥": 9, "보디킥": 9 }[sp] || 7) * (wd && TECH[sp].a !== wd.a ? WND.off : 1); W.push([[sp], w * 1.6], [["잽", sp], w], [sp === RH ? [LH, sp] : ["잽", "스트레이트", sp], w * .7]); }
    const tdS = sp === "싱글렉" ? Math.max(a.s["테이크다운"], a.sp[1]) : a.s["테이크다운"], td = FEN.td * Math.exp((tdS - 10) * .12) * (near ? 1.4 : far ? .6 : 1) * (sp === "싱글렉" ? 1.35 : 1) * (["뒤에서 목조르기", "힐훅"].includes(sp) ? 1.8 : 1) * Math.exp((a.mem["태클"] || 0) * .1) * x.wr * (1 - legBad(a) * .5) * fv["태클"] * (no("태클") ? 0 : 1), nj = no("잽") ? 0 : 1;
    W.push([["태클"], td * .55], [["잽", "스트레이트", "태클"], td * .3 * nj * (no("스트레이트") ? 0 : 1)], [["잽", "태클"], td * .3 * nj], [["페인트", "오버핸드"], td * .22 * (no("오버핸드") ? 0 : 1)], [["클린치"], (no("클린치") ? 0 : sp === "길로틴" ? 18 : 11) * fv["클린치"] * Math.sqrt(x.wr) * Math.exp((a.s["클린치 싸움"] - 10) * .13) * (near ? 2 : far ? .4 : 1) * (radF(F.p[1 - i]) > 3.3 ? 1.8 : 1)]);
    let q = rnd(G) * W.reduce((p, c) => p + c[1], 0), C = W[0][0]; for (const w of W) { q -= w[1]; if (w[1] && q <= 0) { C = w[0]; break; } }
    let u = rnd(G); for (const [t, v] of shareOf(a.use, a.s["작전 수행"], a.fam)) { if (wd && TECH[t] && TECH[t].a !== wd.a) continue; u -= v; if (u <= 0) { C = planned(G, t, no, a.f); break; } }
    const my = a.only || a.cbs ? myAttack(G, F, i, no, a.only ? null : wd) : null; attack(G, F, i, my ? my.C : C, my && my.cb ? { cb: my.cb } : {}); if (F.s < a.busy) break;
  }
}
/* 연결 공격 예약. 들어가는 시간 → 첫 타격 → 0.3초 남짓마다 다음 타격 */
function attack(G, F, i, C, o) {
  const all = C.length, N0 = o.cb && o.cb.N; if (!o.cb) C = C.map((t, n) => n ? t : sideMix(G, F.S[i], t)); if (F.S[i].brk) C = spare(G, F.S[i], C); const a = F.S[i], b = F.S[1 - i], g = gapF(F), TT = t => tOf(a.f, t), H = t => t === "태클" ? .5 : t === "클린치" ? .35 : t === "페인트" ? .35 : TT(t).h, R0 = t => t === "태클" ? 1.05 : t === "클린치" ? .8 : t === "페인트" ? 1.1 : TT(t).r + (a.f.reach - 177) * .005;
  let s = F.s + Math.max(0, g - R0(C[0])) / 2.1 + H(C[0]) - (o.counter ? .1 : 0); const K = { hits: [], n: 0, prev: false, stop: false, o, /* 중계에 쓸 이름 */ N: N0 && C.length === all ? N0 : C }; a.reach = R0(C[0]); K.id = a.seq = (a.seq || 0) + 1;
  C.forEach((t, n) => {
    if (n) { const p = C[n - 1], kick = TECH[p] && TECH[p].use[0] === "발"; s += Math.max(kick ? .62 : .29, H(t) + .07) + (a.sta < 40 ? .08 : 0); }
    F.q.push({ s, ok: () => !K.stop && a.seq === K.id && !F.g && !F.cl && F.s >= a.rock, run: s => one(G, F, i, t, n, C, K, s) });
  });
  a.busy = s + .22; a.cd = (.9 + rnd(G) * 1.9 - (C.length === 1 ? .5 : 0)) * (a.rush ? .55 : 1); if (a.in.k === "out") a.in.k = "hold"; a.in.until = Math.max(a.in.until, a.busy); K.end = s;
}
/* 그림에서 주먹이 닿기까지 걸리는 시간 */
const hOf = T => T.h;
const LIGHT = { "잽": 1, "보디 잽": 1, "앞차기": 1, "로킥": 1 };
/* 타격 하나를 정해진 순간에 처리 */
/* 빗나간 다리 차기를 정강이로 받아 낼 확률 % */
const checkP = (b, t) => clamp(b.s["킥 체크"] * 4 - 8 - (t === "카프킥" ? 6 : 0), 6, 72);
function one(G, F, i, t, n, C, K, s) {
  const a = F.S[i], b = F.S[1 - i], A = nm(a), B = nm(b), last = n === C.length - 1; a.reach = C[n + 1] && TECH[C[n + 1]] ? TECH[C[n + 1]].r : a.reach;
  if (t === "페인트") { act(F, s - .35, i, "feint"); act(F, s - .12, 1 - i, "drop"); b.lo = s; return; }
  if (t === "태클") return takedown(G, F, i, s, K, C);
  if (t === "클린치") return clinchIn(G, F, i, s);
  const T = tOf(a.f, t), t0 = baseT(t), g = gapF(F), foot = T.use[0] === "발", far = Math.max(0, g - T.r - .16) * 90, ctx = { prev: K.prev, high: s - b.hi < 1.2, low: s - b.lo < 1.2, counter: K.o.counter && !n, rock: s < b.rock, wall: radF(F.p[1 - i]) > 3.8, far: Math.round(far), cb: K.o.cb, n }, { p, L } = hitChance(F, i, t, ctx), ok = rnd(G) * 100 < p;
  a.thrown++; noteTry(a, t0, p, L); tally(a, t0, ok); if (T.use[0] === "손") a.hands++; b.seen[t0] = (b.seen[t0] || 0) + 1; a.sta -= (foot ? .3 : .11) * a.eff * (T.d > 7 ? 2 : 1) * comboCost(n) * kbCost(K.o.cb); K.n++; const clip = T.c, nt = K.N[n]; b[T.a === "머리" ? "hi" : "lo"] = s;
  if (!ok) {
    a.mem[t0] = clamp((a.mem[t0] || 0) - .35, -4, 4); K.prev = false; const blk = t0 === "오블리크 킥" ? false : foot && T.a === "다리" ? rnd(G) * 100 < checkP(b, t0) : rnd(G) < clamp(.45 + (b.s["가드"] - b.s["머리 움직임"]) * .035 - gdLow(b) * .006 - gasOf(b) * GAS.blk, .04, .8), how = far > 15 ? "back" : T.a === "다리" ? blk ? "check" : "back" : T.a === "몸통" ? blk ? "bblock" : "back" : foot ? blk ? "block" : "duck" : blk ? "block" : t0 === "박치기" ? "lean" : pick(G, t === "잽" || t === "스트레이트" ? ["slipL", "slipR", "parry", "lean"] : ["duck", "lean", /R$/.test(clip) ? "slipL" : "slipR"]);
    if (how === "check") { /* 찬 사람의 정강이가 상한다. 세게 찰수록, 상대 킥 체크가 높을수록 크다 */ const hurt = (1.2 + Math.max(0, b.s["킥 체크"] - 5) * .28) * Math.sqrt(T.d / 2.7); a.checked++; a.leg = Math.max(a.leg, Math.min(108, a.leg + hurt)); a.sta -= .5; b.pts += .8; if (!K.told && rnd(G) < .55) { K.told = true; say(F, i, mvOf(t), pick(G, [`${A}의 ${nt}, ${j(B, "이/가")} 정강이로 받아 냅니다!`, `${j(B, "이/가")} 다리를 들어 ${j(nt, "을/를")} 막습니다. 찬 쪽이 더 아픕니다.`]), { miss: true, tech: t, p, L }, s); } if (shinRisk(G, F, i, t, hurt, s)) { K.stop = K.closed = true; act(F, s - hOf(T, clip), i, clip, {}); act(F, s - .16, 1 - i, how, { lo: 1 }); return; } } act(F, s - hOf(T, clip), i, clip, { miss: 1, off: how === "back" || how === "lean" }); act(F, s - (how === "back" || how === "check" ? .16 : .13), 1 - i, how, { lo: 1 });
    if (how === "back" && radF(F.p[1 - i]) < 3.9) F.v[1 - i] = [F.v[1 - i][0] + (i ? -1 : 1) * .0, F.v[1 - i][1]];
    if (how === "block" || how === "bblock") gdWear(G, F, 1 - i, i, T.d, 1, s);
    /* 헛친 틈에 카운터 */
    const cp = Math.max(1.5, b.s["카운터"] * 1.45 - 3.8) * (1 - headBad(b) * HB.ctr) * (T.d > 4.5 ? 1.7 : t === "잽" ? .5 : 1) * (b.sp && b.sp[0] === "왼손 훅" ? 2 : 1) * (how === "block" || how === "back" ? .4 : 1.25) * kbGap(K.o.cb);
    if (s >= b.rock && s > b.busy - .3 && rnd(G) * 100 < cp) { K.stop = true; a.busy = s + .4; b.busy = 0; closeLine(G, F, i, K, C, n, s); const cc = b.sp && b.sp[0] === "왼손 훅" ? ["왼손 훅"] : okC(G, b, [["스트레이트"], ["왼손 훅"], ["스트레이트", "왼손 훅"], ["어퍼컷"], ["오버핸드"], ["왼손 훅", "스트레이트"], ["오른손 훅"]]); F.s2 = F.s; return attack(G, F, 1 - i, cc, { counter: true }); }
    if (last) closeLine(G, F, i, K, C, n, s); return;
  }
  const r = land(G, F, i, t, s, clip, { p, L, mul: (ctx.counter ? .95 + a.s["카운터"] * .04 : 1) * kbPow(K.o.cb, n, C), counter: ctx.counter, combo: K.N, nt, n }); a.mem[t0] = clamp((a.mem[t0] || 0) + .5 + (r.q > 3 ? .8 : 0), -4, 4); K.prev = true; K.hits.push({ t, n, r, p, L }); if (K.o.cb) kbHit(a, K, C, n, F.over);
  if (r.stop) { K.stop = true; return; }
  if (r.told) K.told = true;
  /* 잽을 무기로 쓰면 상대가 들어올 때를 놓친다 */
  if (t === "잽" && a.use[t0] > 1) { b.cd += a.use[t] * .22; a.pts += 1.2; }
  /* 크게 흔들리면 몰아친다 */
  if (r.rock) { a.cd = .15; if (last && rnd(G) < .3 + a.s["공격성"] * .03) { closeLine(G, F, i, K, C, n, s); return attack(G, F, i, okC(G, a, [["스트레이트", "왼손 훅", "스트레이트"], ["왼손 훅", "스트레이트"], ["스트레이트", "왼손 훅", "오른손 훅"], ["왼손 훅", "오른손 훅", "왼손 훅"], ["어퍼컷", "왼손 훅"]]), {}); } }
  if (last) closeLine(G, F, i, K, C, n, s);
}
/* 주고받은 한 묶음을 한 줄로 */
function closeLine(G, F, i, K, C, n, s) {
  if (K.closed || K.told) return; K.closed = true; const a = F.S[i], b = F.S[1 - i], A = nm(a), B = nm(b), all = K.N.slice(0, n + 1).filter(t => TECH[t]), H = K.hits, name = all.join(", "); if (!all.length) return;
  if (!H.length) { if (rnd(G) < (all.length === 1 ? .85 : .4)) return; return say(F, i, mvOf(all[all.length - 1]), all.length > 1 ? pick(G, [`${A}의 ${name}. ${j(B, "이/가")} 모두 피합니다.`, `${j(A, "이/가")} ${j(name, "을/를")} 이어 가지만 닿지 않습니다.`]) : pick(G, [`${A}의 ${j(name, "이/가")} 빗나갑니다.`, `${j(B, "이/가")} ${A}의 ${j(name, "을/를")} 흘려보냅니다.`]), { miss: true, tech: all[all.length - 1] }, s); }
  const h = H.reduce((x, y) => y.r.dmg > x.r.dmg ? y : x), ht = K.N[h.n], base = { hit: true, tech: h.t, area: TECH[h.t].a, dmg: h.r.dmg, p: h.p, L: h.L };
  if (all.length === 1 && !K.o.counter && h.r.q < 3 && rnd(G) < .6) return; const txt = K.o.counter ? `${A}의 카운터 ${ht}! 헛친 틈을 놓치지 않습니다.` : all.length === 1 ? (TECH[h.t].a === "다리" && b.leg > 45 ? `또 ${ht}! ${j(B, "이/가")} 다리를 접니다.` : pick(G, [`${A}, ${ht} 적중.`, `${A}의 ${j(ht, "이/가")} 들어갑니다.`, `${j(A, "이/가")} ${j(ht, "을/를")} 맞힙니다.`])) : K.o.cb && H.length === all.length && n === C.length - 1 ? `${A}의 「${K.o.cb.nm}」! ${name}, 전부 들어갑니다!` : H.length === all.length ? `${A}, ${name}! 전부 들어갑니다!` : H.length > 1 ? `${A}, ${name}. ${H.length}번 맞힙니다.` : pick(G, [`${A}의 ${name}. ${j(ht, "이/가")} 들어갑니다.`, `${A}, 연결 끝에 ${ht} 적중.`]);
  say(F, i, mvOf(h.t), txt, base, s);
}
function finishInfo(F, t) { F.time = t; F.war = S2(F) - Math.abs(F.S[0].dealt - F.S[1].dealt) * .5; F.wow = F.how === "판정" ? 0 : (F.max - F.round) * 300 + 300 - t + (["하이킥", "플라잉 니", "백스핀 엘보", ...DOWN_T].includes(baseT(F.by)) ? 400 : 0) + F.war; }
const S2 = F => F.S[0].dealt + F.S[1].dealt + (F.S[0].kd + F.S[1].kd) * 25;
function finish(F, i, how, by) { F.over = true; F.win = i; F.how = how; F.by = by; }

const mvOf = t => ({ "잽": "jab", "보디 잽": "jab", "스트레이트": "cross", "왼손 훅": "hook", "오른손 훅": "hook", "보디 훅": "hook", "오버핸드": "over", "어퍼컷": "hook", "짧은 어퍼컷": "hook", "카프킥": "calf", "로킥": "calf", "오블리크 킥": "calf", "보디킥": "bodyk", "앞차기": "bodyk", "하이킥": "high", "백스핀 엘보": "hook", "팔꿈치": "elbow", "박치기": "elbow", "플라잉 니": "knee1", "니킥": "knee1", "사커킥": "high", "뛰어 밟기": "high" })[baseT(t)];
/* 맞았을 때. 세기는 다섯 단계로 따로 굴린다: 스침 1, 가벼움 2, 제대로 3, 강하게 4, 정통 5 */
/* 가드가 좋으면 맞아도 팔에 걸려 덜 아프다. 흔들릴 때와 카운터는 가드가 열려 있어 절반만 */
const guardF = (b, s, o) => 1 + (b.s["가드"] - 10) * .03 * (s < b.rock || o.counter ? .5 : 1);
const QUAL = [0, .4, .75, 1.1, 1.75, 2.7];
function land(G, F, i, t, s, clip, o) {
  const a = F.S[i], b = F.S[1 - i], A = nm(a), B = nm(b), T = tOf(a.f, t), nt = o.nt || t, x = tacticFx(a.tac, a.s["작전 수행"]), hand = T.use[0] === "손", butt = T.use[0] === "몸", foot = !hand && !butt; let pw = butt ? (a.s["클린치 타격"] + a.s["힘"]) / 2 : o.clinch ? a.s["클린치 타격"] : hand ? a.s["펀치력"] : a.s["킥력"]; if (a.f.tm.includes("속전속결") && F.round === 1) pw += 3; if (a.sp && a.sp[0] === t) pw = Math.max(pw, (pw + a.sp[1] * 1.15) / 2);
  let z = rnd(G) + (pw - 10) * .008 + (o.counter ? .1 : 0) + (o.n ? .03 : 0) + (s < b.rock ? .06 : 0) + (T.d > 4 ? .02 : 0); const q = z > 1.0 ? 5 : z > .9 ? 4 : z > .52 ? 3 : z > .2 ? 2 : 1;
  const kg = 1 + ((a.wt ?? a.f.base) - (b.wt ?? b.f.base)) * .012, area = { "머리": "head", "몸통": "body", "다리": "leg" }[T.a], weak = b.f.weak && (T.a === "다리" ? b.f.weak["종아리"] || b.f.weak["무릎"] : T.a === "몸통" ? b.f.weak["갈비"] : b.f.weak["머리"] || b.f.weak["눈가"]);
  let dmg = T.d * QUAL[q] * (.55 + pw * .045) * (.85 + rnd(G) * .3) * (o.mul || 1) * kg * (.72 + a.sta / 360) * (1 - gasOf(a) * GAS.dmg) * powBad(a, foot) / (.62 + b.s["맷집"] * .038); if (hand && !/엘보|팔꿈치/.test(t)) dmg *= fistFx(a.f); dmg *= ycArm(F, a); if (weak) dmg *= 1.2; dmg *= scarDmg(a, T.a) * woundDmg(a, b, T.a); if (T.a !== "다리") { dmg /= guardF(b, s, o); dmg *= 1 + gdLow(b) * GD.pow; if (q < 3) gdWear(G, F, 1 - i, i, T.d, .45, s); }
  if (a.sp && a.sp[0] === t && BAL.dmg[t]) dmg *= BAL.dmg[t]; if (brokeOn(a, t) || foot && boneAt(a, "정강이")) dmg *= BRK_POW; dmg *= bxDmg(F, a, b, foot ? "kick" : "punch", T.a === "머리");
  b[area] += dmg * (T.a === "다리" ? .72 : T.a === "머리" ? .5 : .8); a.dealt += dmg; bxHit(a, b, dmg); a.land++; if (T.a === "다리") a.legL++; if (T.a === "몸통") a.bodyL++; a.pts += 1 + dmg * 1.35 + (t === "잽" && a.sp && a.sp[0] === "잽" ? 3.2 : 0); if (T.a === "몸통") b.sta -= dmg * (a.sp && a.sp[0] === "보디킥" ? .4 : .3); b.sta -= dmg * .06;
  if (T.a === "머리" && dmg > (butt ? 2.6 : 4.2) && rnd(G) < (T.c === "celbow" || T.c === "spin" || butt ? .24 : .06 * (hand ? ycX(F, "cut") : 1)) * scarCut(a) * woundCut(a, b)) bleed(F, 1 - i, dmg * 2.7, s); if (butt) buttSelf(G, F, i, dmg, s); if (T.a === "머리") { swell(F, 1 - i, armOf(a, t), dmg, s); handRisk(G, F, i, t, q, s); }
  const D = Math.round(dmg * 10) / 10, base = { hit: true, tech: t, area: T.a, dmg: D, p: o.p, L: o.L }, R0 = { dmg: D, q }, lab = o.combo && o.combo.length > 1 ? o.combo.slice(0, o.n + 1).filter(t => TECH[t]).join(", ") : nt;
  const show = (r, m) => { act(F, s - hOf(T, clip), i, clip, { at: s, part: T.a, f: clamp(dmg / 6, .25, 1.4) }); if (r) act(F, s, 1 - i, r, m); };
  if (T.a === "머리" && !o.clinch && dmg > 2) { const n = napeHit(G, F, i, t, dmg, s, 0); if (n) { act(F, s - hOf(T, clip), i, clip, { at: s, part: T.a, f: clamp(dmg / 5, .5, 1.4) }); if (n < 2) act(F, s, 1 - i, "stagger"); return { ...R0, stop: 1 }; } }
  if (T.a !== "머리" && hitRisk(G, F, i, t, q, s)) { act(F, s - hOf(T, clip), i, clip, { at: s, part: T.a, f: clamp(dmg / 4, .5, 1.4) }); return { ...R0, stop: 1 }; }
  if (T.a === "머리" && dmg > 4.5 && faceRisk(G, F, i, t, dmg, s)) { act(F, s - hOf(T, clip), i, clip, { at: s, part: T.a, f: clamp(dmg / 5, .5, 1.4) }); return { ...R0, stop: 1 }; }
  if (T.a === "머리") {
    /* 쓰러질 확률: 센 정타일수록, 이미 많이 맞았을수록 */
    const kp = clamp((dmg - 6) * KO_MUL * (1 + b.head / 60) * (1 + (11 - b.s["맷집"]) * .05) * (1 + x.ko / 45) * (t === "잽" ? .3 : 1) * (t === "오버핸드" && a.sp && a.sp[0] === t ? 1.75 : 1) * (o.counter && a.sp && a.sp[0] === "왼손 훅" ? 1.7 : 1) * (s < b.rock ? 1.5 : 1) * (1 + gasOf(b) * GAS.ko) * moKO(a) * (1 + b.chin / 100) * bxKo(a, b), 0, 80); surge(F, i, dmg * 1.35);
    if (rnd(G) * 100 < kp || b.head >= 110) {
      b.kd++; a.pts += 24; surge(F, i, 30, 1); const sv = clamp(50 + refOf(F).sv + b.s["투지"] * 1.6 + (b.sta - 60) * .15 - b.head * .3 - (b.kd - 1) * 14 - (dmg - 8) * 2 + (b.f.tm.includes("사생결단") ? 8 : 0), 4, 78), out = rnd(G) * 100 > sv;
      if (out && !bxStand(F, 1 - i, s)) { const fall = baseT(t) === "하이킥" || T.c === "spin" ? "koS" : pick(G, ["koB", "koF", "koS", "koB"]); show(o.clinch ? "koS" : fall); act(F, s + .9, i, "cheer"); finish(F, i, "KO", t); F.s = s; say(F, i, baseT(t) === "하이킥" ? "highko" : "ko", o.counter ? `카운터 ${nt}! ${j(B, "이/가")} 그대로 쓰러집니다! 심판이 말립니다!` : pick(G, [`${A}의 ${lab}! ${j(B, "이/가")} 쓰러집니다! 심판이 말립니다!`, `${nt} 적중! ${B}, 그대로 무너집니다! 경기 끝!`]), { ...base, ko: kp, big: true }, s); return { ...R0, stop: 1 }; }
      const dk = s < RS - 4 ? downPick(G, F, i, 1) : ""; show("kd"); say(F, i, "kd", `${A}의 ${nt}! ${j(B, "이/가")} 쓰러졌지만 아직 정신이 있습니다. ${dk ? `${j(A, "이/가")} 머리 쪽으로 돌아 들어갑니다!` : `${j(A, "이/가")} 덮칩니다.`}`, { ...base, ko: kp, big: true }, s); b.head += 3; toGround(F, i, 0, s + .8); F.g.hot = s + 7; if (dk) downKick(G, F, i, dk, s + .5, 1); else act(F, s + .75, i, "gGuard", { pair: 1, slow: .4 }); return { ...R0, stop: 1 };
    }
  }
  if (T.a !== "머리") surge(F, i, dmg * .9); flowSay(F, i, s);
  if (b.leg >= 112 && T.a === "다리") { show("koS"); act(F, s + .9, i, "cheer"); finish(F, i, "TKO", t); F.s = s; say(F, i, "calf", `또 ${nt}! ${j(B, "이/가")} 다리를 딛지 못합니다. 심판이 경기를 끝냅니다!`, { ...base, big: true }, s); return { ...R0, stop: 1 }; }
  if (b.body >= 74 && T.a === "몸통" && q > 3 && rnd(G) < .4) { show("koF"); act(F, s + .9, i, "cheer"); finish(F, i, "TKO", t); F.s = s; say(F, i, "ko", `${nt}에 ${j(B, "이/가")} 배를 움켜쥐고 주저앉습니다! 경기 끝!`, { ...base, big: true }, s); return { ...R0, stop: 1 }; }
  /* 큰 정타: 휘청거린다 */
  const rock = T.a === "머리" && dmg > 6.2 && rnd(G) < .45;
  show(o.clinch ? 0 : rock ? "stagger" : T.a === "다리" ? (q > 2 || b.leg > 40 ? "buckle" : "buckleS") : T.a === "몸통" ? (q > 3 ? "foldB" : "foldS") : q > 3 ? pick(G, ["reelL", "reelR"]) : "snap", rock || q > 3 ? {} : { lo: 1 });
  if (rock) { b.rock = s + 2.2 + rnd(G); b.busy = 0; say(F, i, mvOf(t), o.counter ? `${A}의 카운터 ${nt}! ${j(B, "이/가")} 휘청거립니다!` : pick(G, [`${A}의 ${lab}! ${j(B, "이/가")} 휘청거립니다!`, `${nt} 정타! ${B}, 다리가 풀렸습니다!`]), { ...base, big: true }, s); return { ...R0, rock: 1, told: 1 }; }
  if (q === 5 || (q === 4 && dmg > 5)) { say(F, i, o.clinch && T.a === "머리" ? "hook" : mvOf(t), pick(G, [`${A}의 강한 ${nt}! ${j(B, "이/가")} 밀려납니다.`, `${nt} 정타! ${B}의 표정이 바뀝니다.`, `${j(A, "이/가")} ${lab === nt ? "" : lab + " 끝에 "}${j(nt, "을/를")} 제대로 꽂습니다.`]), { ...base, big: dmg > 5 }, s); return { ...R0, told: 1 }; }
  return R0;
}
/* 넘어뜨리기 */
function takedown(G, F, i, s, K, C) {
  const a = F.S[i], b = F.S[1 - i], A = nm(a), B = nm(b), y = tacticFx(b.tac, b.s["작전 수행"]), single = a.sp && a.sp[0] === "싱글렉", sk = single ? Math.max(a.s["테이크다운"], a.sp[1]) : a.s["테이크다운"], wall = radF(F.p[1 - i]) > 3.7, pre = C.length > 1, L = [["기본 성공률", 33], [`테이크다운 ${sk} - 상대 방어 ${b.s["테이크다운 방어"]}`, (sk - b.s["테이크다운 방어"]) * 1.7], ["힘 차이", (a.s["힘"] - b.s["힘"]) * .8]]; hole(b, "태클", L); if (a.fam && a.use["태클"] > 1) L.push([`캠프에서 연습한 기술 (익힘 ${Math.round(a.fam("태클"))}%)`, (a.fam("태클") - 20) * .1]); { const g = tacticFx(a.tac, a.s["작전 수행"]).grab; if (g) L.push(["코너의 외침", g]); if (a.only || K.o && K.o.cb) onlyHit(L, a, "태클", { cb: K.o && K.o.cb }); }
  if (pre) L.push([K.prev ? "주먹이 들어간 뒤라 못 봄" : "주먹으로 시선을 올림", K.prev ? 10 : 5]); if (wall) L.push([`상대가 케이지에 기댐 (케이지 활용 ${a.s["케이지 활용"]} 대 ${b.s["케이지 활용"]})`, clamp((F.cl ? -2 : -5) + (a.s["케이지 활용"] - b.s["케이지 활용"]) * .8, -13, 8)]); if (s < b.rock) L.push(["상대가 흔들리는 중", 14]);
  if (b.f.style === "올라운더") L.push(["상대가 올라운더라 읽기 어려움", -BAL.all[1]]); if (a.f.style === "올라운더" && BAL.all[3]) L.push(["올라운더의 섞어 쓰기", BAL.all[3]]); if (a.sp && BAL.td[a.sp[0]]) L.push([BAL.td[a.sp[0]] > 0 ? "특기를 노리는 태클" : "상대가 특기를 경계함", BAL.td[a.sp[0]]]); if (y.tda) L.push(["상대 작전", y.tda * (1 - gasOf(b) * .7)]); if (a.sta < 80) L.push(["내 체력이 떨어짐", -(80 - a.sta) * .2]); { const w = tiredTd(b); if (w >= 1) L.push(["상대가 지쳐서 못 버팀", w]); } gasL(L, b, GAS.td); tdBad(L, a, b); if ((b.seen["태클"] || 0) > 2) L.push(["태클을 여러 번 봐서 읽힘", -Math.min(6, b.seen["태클"])]);
  bxL(L, a, b, "td", "tdd"); const p = clamp(L.reduce((s, l) => s + l[1], 0), 4, 85), ok = rnd(G) * 100 < p; b.seen["태클"] = (b.seen["태클"] || 0) + 1; a.tdTry++; tally(a, "태클", ok); a.sta -= .9 * a.eff; b.sta -= .4; a.seq++; b.seq = (b.seq || 0) + 1; const base = { tech: "태클", p, L }, name = single ? "싱글렉" : "태클"; a.mem["태클"] = clamp((a.mem["태클"] || 0) + (ok ? 1 : -.8), -5, 4);
  if (ok) { a.td++; a.pts += 3.5; surge(F, i, 7); if (K.o && K.o.cb) kbHit(a, K, C, C.length - 1); if (wall) { act(F, s - .5, i, "wShoot", { pair: 1 }); act(F, s + .5, i, "wTake", { pair: 1 }); fenceSit(F, i, s + 2.6); } else { act(F, s - .5, i, single ? "single" : "tackle", { pair: 1 }); toGround(F, i, 0, s + 1.6); } return say(F, i, "tackle", pre ? `${j(A, "이/가")} 주먹 뒤에 ${j(name, "을/를")} 숨겼습니다! ${j(B, "이/가")} 넘어집니다!` : pick(G, [`${A}의 ${name}! ${j(B, "을/를")} 넘어뜨립니다!`, `${j(A, "이/가")} 다리를 잡고 끝까지 밀어 넘어뜨립니다.`]), { ...base, hit: true }, s), ycFall(G, F, i, s + .5); }
  /* 고개 숙인 틈에 길로틴 */
  const gs = b.sp && b.sp[0] === "길로틴" ? b.sp[1] : b.s["서브미션"], gp = b.sp && b.sp[0] === "길로틴" ? 24 : Math.max(0, (gs - 9) * .9); a.busy = b.busy = s + .9;
  /* 힐훅 외골수는 태클이 막히면 그대로 발목으로 */
  if (a.sp && a.sp[0] === "힐훅" && rnd(G) < .38) return submit(G, F, i, "힐훅", a.sp[1], s, true);
  if (rnd(G) * 100 < gp) return submit(G, F, 1 - i, "길로틴", gs, s, true);
  if (b.sp && b.sp[0] === "플라잉 니" && rnd(G) < .3) { say(F, i, "sprawl", `${A}, 태클을 넣지만 ${j(B, "이/가")} 기다렸습니다.`, { ...base, miss: true }, s); act(F, s - .5, i, "shotM"); b.thrown++; land(G, F, 1 - i, "플라잉 니", s + .15, "fknee", { mul: 1.2, counter: 1, n: 0 }); return; }
  const stick = rnd(G) < (wall ? FEN.stick : clamp(.06 + (a.s["케이지 활용"] - 10) * .012 + (a.base.fav["태클"] - .8) * .16, 0, .32)); if (!stick) act(F, s - .5, i, "sprawl", { pair: 1 }); say(F, i, "sprawl", pick(G, [`${j(B, "이/가")} ${A}의 ${j(name, "을/를")} 막아 냅니다.`, `${A}의 ${name}, 실패. ${j(B, "이/가")} 엉덩이를 빼며 버팁니다.`]), { ...base, miss: true }, s);
  if (stick) { F.cl = { who: i, wall: false, low: 1, next: s + 1, n: 0 }; F.S.forEach(z => { z.busy = 0; }); if (wall) { const q = fenceSpot(F, i); act(F, s - .5, i, "wShoot", { pair: 1 }); glide(F, q.to, q.ang, .5, FEN.gap); F.cl.wall = true; F.cl.next = s + 1.2; } else driveTo(G, F, i, s - .1, 1); return; } F.S.forEach(z => z.cd = Math.max(z.cd, 1.1));
}
/* 붙잡기 */
function clinchIn(G, F, i, s, forced, low) {
  const a = F.S[i], b = F.S[1 - i], A = nm(a), B = nm(b), CL = [], p = clamp((hole(b, "클린치", CL), CL.reduce((s, l) => s + l[1], 46)) + (a.s["클린치 싸움"] - b.s["클린치 싸움"]) * 2.5 + gasOf(b) * GAS.cl + (legBad(b) - legBad(a)) * HB.clL - gripBad(a) * HB.grip + tacticFx(a.tac, a.s["작전 수행"]).grab, 12, 92); a.seq = (a.seq || 0) + 1; b.seq = (b.seq || 0) + 1;
  if (!forced && rnd(G) * 100 > p) { a.sta -= .4; act(F, s - .3, i, "feint"); act(F, s - .1, 1 - i, "back", { lo: 1 }); a.busy = s + .3; return say(F, i, "step", `${j(A, "이/가")} 붙으려 하지만 ${j(B, "이/가")} 빠져나갑니다.`, {}, s); }
  F.cl = { who: i, wall: false, low: 0, next: s + .8, n: 0 }; if (radF(F.p[1 - i]) > 3.1) return driveTo(G, F, i, s - .2, low); mid(F, .62); act(F, s - .2, i, "clinch", { pair: 1 }); say(F, i, "step", `${j(A, "이/가")} 목을 감아 붙잡습니다.`, { cl: 1 }, s);
}
/* 두 선수를 가운데 점 기준으로 붙여 놓기 */
function mid(F, g) { F.path = null; const d = gapF(F) || 1, m = [(F.p[0][0] + F.p[1][0]) / 2, (F.p[0][1] + F.p[1][1]) / 2], u = [(F.p[1][0] - F.p[0][0]) / d, (F.p[1][1] - F.p[0][1]) / d]; F.p[0] = [m[0] - u[0] * g / 2, m[1] - u[1] * g / 2]; F.p[1] = [m[0] + u[0] * g / 2, m[1] + u[1] * g / 2]; for (const q of F.p) fenceIn(q, F.p); F.v = [[0, 0], [0, 0]]; }
/* 심판은 위에서 누르기만 하고 성과가 없으면 일으켜 세운다. 같은 선수가 또 그러면 더 빨리: 첫 번째, 두 번째, 세 번째부터 기다려 주는 시간 (시계 초).
   성과 = 들어간 타격이 WORK 만큼 쌓임, 더 좋은 자리, 조르기, 뒤집기 */
const STAND = [32, 20, 12], WORK = 3.5;
/* 성과가 나왔다: 심판이 처음부터 다시 센다. 바닥에서 일을 하는 선수라면 기다려 주는 시간도 한 칸 돌아온다 */
function worked(F, s, i) { const g = F.g; if (!g) return; g.good = s; g.work = 0; g.warn = 0; if (i != null && F.S[i].lay) F.S[i].lay--; }
function toGround(F, top, pos, next) { F.cl = null; F.q = []; F.g = { top, pos, next, from: F.s, good: F.s, work: 0, idle: 0 }; F.S.forEach(s => { s.busy = 0; s.seq = (s.seq || 0) + 1; }); mid(F, 1); }
/* ── 철망 싸움 ── 붙은 두 사람의 가운데 점은 철망 면에서 늘 같은 거리에 선다. 여덟 면 어디서나 같다.
   mid 가운데 점 m, gap 두 사람 사이, side 면 가운데에서 옆으로, run 밀고 가는 빠르기 m/초, out 몸이 갈 수 있는 끝.
   td 서서 태클을 고르는 무게, drive 붙잡은 뒤 철망까지 밀고 갈 확률, stick 막힌 태클이 철망 싸움으로 이어질 확률 */
const FEN = { mid: 3.64, gap: .62, side: 1.2, run: 1.15, out: 3.98, td: 4.6, drive: .12, stick: .18 }, FDIR = Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)]);
/* 지금 자리와 미는 방향에서 가장 가기 쉬운 면 */
const fenceTo = (m, u) => FDIR.map(n => [FEN.mid - m[0] * n[0] - m[1] * n[1] + (u ? (1 - u[0] * n[0] - u[1] * n[1]) * 1.1 : 0), n]).sort((a, b) => a[0] - b[0])[0][1];
/* 철망을 넘은 만큼 안으로. all 을 주면 둘을 함께 */
function fenceIn(q, all) { for (const n of FDIR) { const v = q[0] * n[0] + q[1] * n[1] - FEN.out; if (v > 0) for (const z of all || [q]) { z[0] -= n[0] * v; z[1] -= n[1] * v; } } }
/* 붙은 두 선수를 함께 옮긴다: 가운데 점은 곧게, 마주 선 방향은 부드럽게. o.turn 도는 쪽, o.run 걸어가는 중 */
function glide(F, to, ang, d, g1, o = {}) { const [a, b] = F.p, x = b[0] - a[0], y = b[1] - a[1], a0 = Math.atan2(y, x); let da = Math.atan2(Math.sin(ang - a0), Math.cos(ang - a0)); if (o.turn && da * o.turn < 0) da += o.turn * 2 * Math.PI; F.path = { s: F.s, d, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], to, a0, da, g0: Math.hypot(x, y), g1, run: o.run }; F.v = [[0, 0], [0, 0]]; }
function glideStep(F) {
  const w = F.path, k = clamp((F.s - w.s) / w.d, 0, 1), e = k * k * (3 - 2 * k), q = w.run ? k : e, a = w.a0 + w.da * e, g = (w.g0 + (w.g1 - w.g0) * (w.g1 < w.g0 ? Math.min(1, (F.s - w.s) / .35) : e)) / 2, m = w.m.map((v, i) => v + (w.to[i] - v) * q), c = [Math.cos(a) * g, Math.sin(a) * g];
  F.p = [[m[0] - c[0], m[1] - c[1]], [m[0] + c[0], m[1] + c[1]]]; if (k >= 1) F.path = null;
}
/* 철망에 기대는 자리: 미는 w 가 안쪽, 몰린 쪽이 바깥쪽 */
function fenceSpot(F, w) { const a = F.p[w], b = F.p[1 - w], d = gapF(F) || 1, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = fenceTo(m, [(b[0] - a[0]) / d, (b[1] - a[1]) / d]), t = clamp(m[1] * n[0] - m[0] * n[1], -FEN.side, FEN.side), to = [n[0] * FEN.mid - n[1] * t, n[1] * FEN.mid + n[0] * t]; return { n, to, ang: Math.atan2(n[1], n[0]) + (w ? Math.PI : 0), far: Math.hypot(to[0] - m[0], to[1] - m[1]) }; }
const FHOLD = ["wHold", "wLow", "wOne"], FHIT = { cknee: ["wKnee", "wpKnee"], celbow: ["wElbow", "wpElbow"], cupper: ["wShort", "wpPunch"], butt: ["wButt", "wpButt"] };
/* 붙은 채 철망까지 밀고 간다 */
function driveTo(G, F, w, s, low) {
  const c = F.cl, q = fenceSpot(F, w), A = nm(F.S[w]), B = nm(F.S[1 - w]), T = Math.max(.45, q.far / FEN.run); c.who = w; c.wall = false; c.dr = 1; c.low = low ? 1 : 0; c.far = q.far; glide(F, q.to, q.ang, T, FEN.gap, { run: 1 }); act(F, s, w, low ? "wDriveL" : "wDrive", { pair: 1 });
  if (q.far > 1.1) say(F, w, "step", low ? `${j(A, "이/가")} 다리를 놓지 않고 케이지까지 밀고 갑니다!` : pick(G, [`${A}, 붙잡은 채 케이지까지 밀고 갑니다!`, `${j(A, "이/가")} ${j(B, "을/를")} 끌어안고 케이지로 몰아갑니다.`]), { cl: 1 }, s);
}
/* 넘어뜨려 철망에 기대앉게 한다 */
function fenceSit(F, i, next) { const q = fenceSpot(F, i); toGround(F, i, 0, next); F.g.sit = 1; glide(F, q.to, q.ang, .5, FEN.gap); }
/* 붙어서 짧은 타격을 이어서. 철망에서는 미는 쪽과 몰린 쪽의 동작이 다르다 */
function clinchHits(G, F, w, s) {
  const c = F.cl, a = F.S[w], b = F.S[1 - w], A = nm(a), B = nm(b), n = 1 + (rnd(G) < .3 + a.s["클린치 타격"] * .02 ? 1 : 0) + (rnd(G) < .25 && !c.wall ? 1 : 0), wd = woundAim(a, b), t = shortPick(G, a, wd), T = TECH[t], clip = c.wall ? FHIT[T.c][w === c.who ? 0 : 1] : T.c === "butt" ? "cbutt" : T.c, gap = c.wall ? .8 : t === "박치기" ? .7 : .55; let hits = 0, told = false, best = null;
  for (let k = 0; k < n && !F.over && F.cl; k++) { const at = s + T.h + k * gap, h = hitChance(F, w, t, { clinch: 1, wall: c.wall && w === c.who, prev: hits > 0, bent: c.wall && w !== c.who && c.low }); a.thrown++; a.sta -= .2 * a.eff * comboCost(k); if (T.use[0] === "손") a.hands++; const ok = rnd(G) * 100 < h.p; tally(a, t, ok); if (ok) { hits++; a.clL++; const r = land(G, F, w, t, at, clip, { ...h, clinch: 1, n: k }); if (!best || r.dmg > best.r.dmg) best = { r, h }; if (r.told) told = true; if (r.rock) { F.cl = null; F.path = null; mid(F, 1); } if (r.stop) return; } else { act(F, at - T.h, w, clip, { miss: 1, pairOn: 1 }); if (T.a !== "다리") gdWear(G, F, 1 - w, w, T.d, .5, at); } }
  if (F.cl) c.next = s + n * gap + (c.wall ? .7 : .5) + rnd(G) * .9; if (told) return; const pin = c.wall && w !== c.who;
  say(F, w, t === "니킥" ? "knee1" : "hook", hits ? (n > 1 ? (pin ? `케이지를 등진 ${A}의 ${j(t, "이/가")} 이어집니다. ${hits}번 적중.` : `붙은 채로 ${A}의 ${j(t, "이/가")} 이어집니다. ${hits}번 적중.`) : pin ? `케이지를 등진 채 ${A}의 ${t}!` : c.wall ? `케이지에 붙여 놓고 ${A}의 ${t}!` : t === "니킥" ? `${j(A, "이/가")} 목을 잡고 니킥을 찹니다.` : t === "박치기" ? `${j(A, "이/가")} 머리를 붙잡고 박치기!` : `클린치에서 ${A}의 ${t}!`) : `${A}의 ${j(t, "을/를")} ${j(B, "이/가")} ${t === "박치기" ? "고개를 돌려 피합니다" : "팔로 막습니다"}.`, best ? { hit: true, tech: t, area: T.a, dmg: best.r.dmg, p: best.h.p, L: best.h.L } : { miss: true, tech: t }, s + n * .5);
}
const WALLT = { mine: .57, td: .7, lvl: 1.2, hit: 4.2, hold: .9, turn: 1.4, off: 2.4, phit: 3.4, p0: 20, t0: 22, o0: 34, foot: 1.8, tdk: 1.6, low: 8, sq: 0, sp: .012 };
/* 철망에 기댄 채 한 번씩 주고받는다. 미는 쪽은 넘어뜨리기 · 자세 바꾸기 · 짧은 타격, 몰린 쪽은 자리 바꾸기 · 밀어내기 · 짧은 타격 */
function wallStep(G, F) {
  const c = F.cl, s = F.s, P = c.who, p = F.S[P], q = F.S[1 - P]; c.n++;
  if (F.yc && rnd(G) < .17) { c.next = s + 1.3 + rnd(G) * .8; return ycSlam(G, F, P, s, 1); }
  if (c.n > 5 && rnd(G) < .3) { const m = [(F.p[0][0] + F.p[1][0]) / 4, (F.p[0][1] + F.p[1][1]) / 4]; F.cl = null; act(F, s, P, "break", { pair: 1 }); glide(F, m, Math.atan2(F.p[1][1] - F.p[0][1], F.p[1][0] - F.p[0][0]), 1.7, 1.9); F.S.forEach(z => { z.busy = s + 1.7; z.cd = .6 + rnd(G); }); return say(F, P, "step", "움직임이 없자 심판이 두 선수를 떼어 가운데로 보냅니다.", {}, s); }
  const w = rnd(G) < clamp(WALLT.mine + (p.s["클린치 싸움"] - q.s["클린치 싸움"]) * .015 + (p.s["케이지 활용"] - q.s["케이지 활용"]) * .008 + (gasOf(q) - gasOf(p)) * .25 + (legBad(q) - legBad(p) + gripBad(q) - gripBad(p)) * .1, .3, .85) ? P : 1 - P, a = F.S[w], b = F.S[1 - w], A = nm(a), B = nm(b), x = tacticFx(a.tac, a.s["작전 수행"]);
  if (a.sp && a.sp[0] === "길로틴" && rnd(G) < (w === P ? .06 : .14)) { F.cl = null; return submit(G, F, w, "길로틴", a.sp[1], s, true); }
  const W = w === P ? { td: a.use["태클"] === 0 || a.s["테이크다운"] < 6 ? 0 : WALLT.td * Math.exp((a.s["테이크다운"] - 10) * .07) * clamp(x.wr, .25, 2.2) * (1 - legBad(a) * .4) * (a.sp && ["싱글렉", "뒤에서 목조르기", "힐훅"].includes(a.sp[0]) ? 1.6 : 1), lvl: WALLT.lvl, hit: WALLT.hit * Math.exp((a.s["클린치 타격"] - 10) * .05), hold: WALLT.hold } : { turn: WALLT.turn * Math.exp((a.s["클린치 싸움"] - 10) * .04), off: WALLT.off + c.n * .2, hit: WALLT.phit * Math.exp((a.s["클린치 타격"] - 10) * .05), hold: WALLT.hold };
  let z = rnd(G) * Object.values(W).reduce((u, v) => u + v, 0), k = "hit"; for (const n in W) { z -= W[n]; if (z <= 0) { k = n; break; } }
  const df = n => a.s[n] - b.s[n], row = (n, m) => [`${n} ${a.s[n]} - 상대 ${b.s[n]}`, df(n) * m], sum = L => clamp(L.reduce((u, l) => u + l[1], 0), 4, 78);
  if (k === "td") return wallTd(G, F, w, s);
  if (k === "lvl") { c.low = c.low ? (rnd(G) < .5 ? 0 : 3 - c.low) : rnd(G) < .55 ? 1 : 2; act(F, s, w, FHOLD[c.low], { pair: 1, slow: .4 }); c.next = s + 1 + rnd(G) * .9; if (rnd(G) < .55) return; return say(F, w, "step", [`${j(A, "이/가")} 다시 올라와 겨드랑이를 파고 누릅니다.`, `${j(A, "이/가")} 자세를 낮춰 두 다리를 감습니다.`, `${j(A, "이/가")} 한쪽 다리를 들어 올립니다. ${j(B, "이/가")} 한 발로 버팁니다.`][c.low], { cl: 1 }, s); }
  if (k === "hold") { c.next = s + 1 + rnd(G) * .9; if (w === P) { b.sta -= .3; a.sta -= .1; } if (rnd(G) < .6) return; return say(F, w, "step", w === P ? `${j(A, "이/가")} 몸을 딱 붙이고 체중을 싣습니다. ${B}의 체력이 빠집니다.` : `${j(A, "이/가")} 상대 머리를 밀며 숨을 고릅니다.`, { cl: 1 }, s); }
  if (k === "turn") {
    const L = [["기본 확률", WALLT.t0], row("클린치 싸움", 1.9), row("케이지 활용", 1.3), ["힘 차이", df("힘") * .6]]; gasL(L, b, GAS.cl); if (a.sta < 60) L.push(["내 체력이 떨어짐", -(60 - a.sta) * .25]); const pr = sum(L); a.sta -= .5 * a.eff;
    if (rnd(G) * 100 < pr) { const d = F.p[1][0] - F.p[0][0], e = F.p[1][1] - F.p[0][1]; F.cl.who = w; c.low = 0; c.n = Math.max(0, c.n - 3); a.pts += 1.5; glide(F, [(F.p[0][0] + F.p[1][0]) / 2, (F.p[0][1] + F.p[1][1]) / 2], Math.atan2(e, d) + Math.PI, 2.3, FEN.gap, { turn: P ? -1 : 1 }); act(F, s, w, "wTurn", { pair: 1 }); c.next = s + 2.8 + rnd(G) * .6; return say(F, w, "step", `${j(A, "이/가")} 겨드랑이를 파고 몸을 돌립니다! 이제 ${B}의 등이 케이지에 닿습니다.`, { tech: "자리 바꾸기", p: pr, L, hit: true, cl: 1 }, s + 1); }
    c.next = s + 1 + rnd(G) * .8; if (rnd(G) < .4) return; return say(F, w, "step", `${j(A, "이/가")} 돌아 나오려 하지만 ${j(B, "이/가")} 머리로 눌러 막습니다.`, { tech: "자리 바꾸기", p: pr, L, miss: true, cl: 1 }, s);
  }
  if (k === "off") {
    const L = [["기본 확률", WALLT.o0 + c.n * 2], row("케이지 활용", 1.6), ["힘 차이", df("힘") * .8], [`발놀림 ${a.s["발놀림"]} - 상대 클린치 싸움 ${b.s["클린치 싸움"]}`, (a.s["발놀림"] - b.s["클린치 싸움"]) * WALLT.foot]]; gasL(L, b, GAS.cl); if (a.sta < 60) L.push(["내 체력이 떨어짐", -(60 - a.sta) * .25]); const pr = sum(L); a.sta -= .4 * a.eff;
    if (rnd(G) * 100 < pr) { const n = fenceTo([(F.p[0][0] + F.p[1][0]) / 2, (F.p[0][1] + F.p[1][1]) / 2]), m = [(F.p[0][0] + F.p[1][0]) / 2 - n[0] * .5, (F.p[0][1] + F.p[1][1]) / 2 - n[1] * .5]; F.cl = null; act(F, s, w, "wOff", { pair: 1 }); glide(F, m, Math.atan2(F.p[1][1] - F.p[0][1], F.p[1][0] - F.p[0][0]), .75, 1.4); F.S.forEach(y => { y.busy = s + .75; y.cd = .8 + rnd(G); }); return say(F, w, "step", pick(G, [`${j(A, "이/가")} 밀어내고 케이지에서 떨어집니다.`, `${A}, 팔을 풀어내고 ${j(B, "을/를")} 밀쳐 냅니다.`]), { tech: "밀어내기", p: pr, L, hit: true }, s); }
    c.next = s + .9 + rnd(G) * .8; if (rnd(G) < .5) return; return say(F, w, "step", `${j(A, "이/가")} 밀어내려 하지만 ${j(B, "이/가")} 두 손을 풀지 않습니다.`, { tech: "밀어내기", p: pr, L, miss: true, cl: 1 }, s);
  }
  clinchHits(G, F, w, s);
}
/* 철망에 기댄 상대 넘어뜨리기 */
function wallTd(G, F, i, s) {
  /* 힐훅 외골수는 넘어뜨리는 대신 다리로 파고든다 (서서 하는 태클과 같은 확률) */
  if (F.S[i].sp && F.S[i].sp[0] === "힐훅" && rnd(G) < .38) { F.cl = null; return submit(G, F, i, "힐훅", F.S[i].sp[1], s, true); }
  const c = F.cl, a = F.S[i], b = F.S[1 - i], A = nm(a), B = nm(b), y = tacticFx(b.tac, b.s["작전 수행"]), sl = a.sp && a.sp[0] === "싱글렉", one = c.low === 2 || sl, sk = sl ? Math.max(a.s["테이크다운"], a.sp[1]) : a.s["테이크다운"], L = [["기본 성공률", WALLT.p0], [`테이크다운 ${sk} - 상대 방어 ${b.s["테이크다운 방어"]}`, (sk - b.s["테이크다운 방어"]) * WALLT.tdk], [`케이지 활용 ${a.s["케이지 활용"]} - 상대 ${b.s["케이지 활용"]}`, (a.s["케이지 활용"] - b.s["케이지 활용"]) * .9], ["힘 차이", (a.s["힘"] - b.s["힘"]) * .8]];
  hole(b, "태클", L); if (c.low) L.push(["이미 다리를 감고 있음", 5]); if (y.tda) L.push(["상대 작전", y.tda * .6 * (1 - gasOf(b) * .7)]); if (a.sta < 80) L.push(["내 체력이 떨어짐", -(80 - a.sta) * .15]); { const w = tiredTd(b); if (w >= 1) L.push(["상대가 지쳐서 못 버팀", w]); } if (a.sp && BAL.td[a.sp[0]]) L.push([BAL.td[a.sp[0]] > 0 ? "특기를 노리는 태클" : "상대가 특기를 경계함", BAL.td[a.sp[0]]]); gasL(L, b, GAS.td); tdBad(L, a, b, .8);
  bxL(L, a, b, "td", "tdd"); const p = clamp(L.reduce((u, l) => u + l[1], 0), 4, 80), ok = rnd(G) * 100 < p, base = { tech: "케이지 태클", p, L }; a.tdTry++; a.sta -= .7 * a.eff; b.sta -= .3;
  if (ok) { a.td++; a.pts += 5; surge(F, i, 7); act(F, s, i, one ? "wTakeO" : "wTake", { pair: 1 }); fenceSit(F, i, s + 2.1); return say(F, i, "tackle", one ? `${j(A, "이/가")} 든 다리를 밀며 남은 발을 걷어 넘어뜨립니다!` : pick(G, [`${j(A, "이/가")} 두 다리를 당겨 ${j(B, "을/를")} 케이지 아래에 앉힙니다!`, `케이지에 기댄 ${B}, 다리가 뽑히며 주저앉습니다! ${A}의 태클 성공!`]), { ...base, hit: true }, s + .8), ycFall(G, F, i, s + .9); }
  c.low = 1; act(F, s, i, "wTry", { pair: 1 }); c.next = s + 1.6 + rnd(G) * .7; say(F, i, "sprawl", pick(G, [`${j(A, "이/가")} 들어 올리지만 ${j(B, "이/가")} 다리를 벌리고 버팁니다.`, `${A}의 태클, 케이지에 기댄 ${j(B, "이/가")} 넘어가지 않습니다.`]), { ...base, miss: true }, s + .6);
}
function clinchStep(G, F) {
  const c = F.cl, push = F.S[c.who], held = F.S[1 - c.who]; push.ctrl += TICK * CLK * .5;
  if (c.dr) { if (F.path) return; c.dr = 0; c.wall = true; c.n = 0; c.next = F.s + .9 + rnd(G) * .7; act(F, F.s - .04, c.who, "wSlam", { pair: 1 }); held.sta -= .2; if (F.yc) return ycSlam(G, F, c.who, F.s + .01); return say(F, c.who, "step", c.far > 1.1 ? `${nm(held)}의 등이 케이지에 부딪힙니다.` : `${j(nm(push), "이/가")} ${j(nm(held), "을/를")} 케이지에 밀어붙입니다.`, { cl: 1 }); }
  if (c.wall) { push.fen += TICK * CLK; held.sta -= WALLT.sq; push.sta -= WALLT.sp; if (F.s >= c.next) wallStep(G, F); return; }
  { const o = F.p[1 - c.who], m = F.p[c.who], d = gapF(F) || 1, k = .22 * TICK / d, u = [(o[0] - m[0]) * k, (o[1] - m[1]) * k]; for (const q of F.p) { q[0] += u[0]; q[1] += u[1]; } }
  if (F.s < c.next) return; const s = F.s; c.n++; const w = rnd(G) < .58 + (push.s["클린치 싸움"] - held.s["클린치 싸움"]) * .02 + (gasOf(held) - gasOf(push)) * .25 + (legBad(held) - legBad(push) + gripBad(held) - gripBad(push)) * .1 ? c.who : 1 - c.who, a = F.S[w], b = F.S[1 - w], A = nm(a), B = nm(b), z = rnd(G);
  /* 길로틴 외골수는 붙으면 목부터 찾는다 */
  if (a.sp && a.sp[0] === "길로틴" && rnd(G) < .1) { F.cl = null; return submit(G, F, w, "길로틴", a.sp[1], s, true); }
  /* 철망 싸움에 능하고 힘이 센 쪽은 철망까지 밀고 간다 */
  const dv = clamp(FEN.drive + (a.s["케이지 활용"] - 10) * .016 + (a.s["힘"] - b.s["힘"]) * .012 + (a.base.fav["태클"] - .8) * .12, .06, .5); if (rnd(G) < dv) return driveTo(G, F, w, s);
  if (z < .1 + c.n * .03) { F.cl = null; act(F, s, w, "break", { pair: 1 }); mid(F, 1.25); a.cd = 1 + rnd(G); b.cd = 1 + rnd(G); a.busy = b.busy = s + .5; return say(F, w, "step", c.n > 6 ? "움직임이 없자 심판이 두 선수를 떼어 놓습니다." : pick(G, [`${j(A, "이/가")} 밀어내고 떨어집니다.`, "두 선수, 다시 거리를 벌립니다."]), {}, s); }
  if (z < .3 && a.s["테이크다운"] > 6) { const L = [["기본 성공률", 30], [`테이크다운 ${a.s["테이크다운"]} - 상대 방어 ${b.s["테이크다운 방어"]}`, (a.s["테이크다운"] - b.s["테이크다운 방어"]) * 2.4], ["힘 차이", (a.s["힘"] - b.s["힘"]) * 1]], _ = (tiredTd(b) >= 1 && L.push(["상대가 지쳐서 못 버팀", tiredTd(b)]), gasL(L, b, GAS.td), tdBad(L, a, b, .8), bxL(L, a, b, "td", "tdd")), p = clamp(L.reduce((s, l) => s + l[1], 0), 4, 80), ok = rnd(G) * 100 < p; a.tdTry++; a.sta -= .7 * a.eff; if (ok) { a.td++; a.pts += 6; act(F, s, w, "trip", { pair: 1 }); toGround(F, w, rnd(G) < .3 ? 1 : 0, s + 1.8); return say(F, w, "tackle", `${j(A, "이/가")} 다리를 걸어 넘어뜨립니다!`, { tech: "다리 걸기", p, L, hit: true }, s + .5), ycFall(G, F, w, s + .6); } c.next = s + 1.3; act(F, s, w, "clinchPull", { pair: 1 }); return say(F, w, "step", `${A}의 다리 걸기, ${j(B, "이/가")} 버팁니다.`, { tech: "다리 걸기", p, L, miss: true }, s); }
  clinchHits(G, F, w, s);
}
const SUBS = { "길로틴": "sGuil", "뒤에서 목조르기": "sRnc", "어깨 조르기": "sArmT", "암바": "sArmbar", "힐훅": "sHeel", "삼각 조르기": "sTri" }, GCLIP = ["gGuard", "gSide", "gMount", "gBack"];
function submit(G, F, i, name, sk, s, standing) {
  const a = F.S[i], b = F.S[1 - i], A = nm(a), B = nm(b), sp = a.sp && a.sp[0] === name, L = [["기본 확률", name === "뒤에서 목조르기" ? 10 : 0], [`서브미션 ${sk} - 상대 방어 ${b.s["서브미션 방어"]}`, (sk - b.s["서브미션 방어"]) * 1.6]]; a.sub++;
  if (b.sta < 70) L.push(["상대가 지침", (70 - b.sta) * .3]); gasL(L, b, GAS.sub); subBad(L, a, b); if (b.head > 35) L.push(["상대가 충격을 받음", (b.head - 35) * .2]); if (sp) L.push([`특기: ${name}`, 8 + (BAL.sub[name] || 0)]); if (sp && a.f.org) L.push(["상대가 특기를 연구함", -4]);
  if (BX(a, "sub")) bxL(L, a, b, "sub", "-"); const p = clamp(L.reduce((s, l) => s + l[1], 0) * (sp && name !== "길로틴" ? .72 : .53), 3, 66), in_ = rnd(G) * 100 < p, hd = in_ ? holdTry(G, b) : 0, ok = in_ && hd !== 1; a.pts += 4; a.sta -= .8 * a.eff; b.sta -= 1.3 + (hd ? 4 : 0); const base = { tech: name, p, L, hit: true }, mv = { sGuil: "guil", sTri: "subbot", sHeel: "subbot" }[SUBS[name]] || "subtop";
  if (F.g) F.g.sit = 0; if (standing) toGround(F, 1 - i, 0, s + 4.2); act(F, s - (standing ? .4 : 0), i, SUBS[name], { pair: 1, tap: ok && !hd, slow: .35 });
  if (ok) { F.s = Math.min(RS - .1, s + 3); act(F, F.s + .5, i, "rise"); finish(F, i, "서브미션", name); say(F, i, mv, `${A}의 ${name}! 깊게 들어갔습니다!`, { ...base }, s + .6); if (hd) return holdEnd(G, F, i, name, base, mv); return say(F, i, mv, `${j(B, "이/가")} 탭을 칩니다! ${A}의 ${name}!`, { ...base, big: true, tap: true }, F.s); }
  if (!standing) F.g.next = s + 3.6; worked(F, F.g.next, i === F.g.top ? i : null); act(F, s + (standing ? 3.6 : 3), F.g.top, GCLIP[F.g.pos], { pair: 1, slow: .4 });
  if (hd) return say(F, i, mv, `${A}의 ${j(name, "이/가")} 완전히 들어갔는데 ${j(B, "이/가")} 탭을 치지 않습니다! 버티고, 빠져나왔습니다!`, { ...base, big: true, held: 1 }, s + 2.4);
  say(F, i, mv, pick(G, [`${j(A, "이/가")} ${j(name, "을/를")} 노리지만 ${j(B, "이/가")} 버팁니다.`, `${A}, ${name} 시도! ${j(B, "이/가")} 간신히 빠져나옵니다.`]), base, s + 1.2);
}
function groundStep(G, F) {
  const g = F.g, i = g.top, a = F.S[i], b = F.S[1 - i], A = nm(a), B = nm(b), s = F.s; if (g.out) return downOut(G, F); a.ctrl += TICK * CLK; a.pts += .006; b.sta -= .035; if (s < g.next) return;
  const hot = s < (g.hot || 0), late = !hot && g.warn /* 심판이 재촉했다: 위 선수가 서두른다 */; g.next = s + ((hot ? .75 : 1.9) + rnd(G) * (hot ? .4 : 1.4)) * (a.rush ? .6 : 1) * (late ? .72 : 1); g.idle++;
  /* 심판: 성과 없이 누르고만 있으면 한 번 재촉하고, 그래도 없으면 일으켜 세운다 */
  if (!hot) { const n = Math.min(a.lay || 0, 2), t = (s - g.good) * CLK;
    if (!F.yc && t >= STAND[n]) { a.lay = (a.lay || 0) + 1; act(F, s, i, "up", { pair: 1 }); F.g = null; mid(F, 1.3); F.S.forEach(z => { z.busy = s + 1.3; z.cd = 1.5; }); return say(F, i, "up", [`${j(A, "이/가")} 누르기만 하고 성과가 없자, 심판이 두 선수를 일으켜 세웁니다.`, `${A}, 또 누르기만 합니다. 심판이 이번에는 더 빨리 일으켜 세웁니다!`, `심판이 더는 기다려 주지 않습니다. ${j(A, "을/를")} 곧바로 일으켜 세웁니다!`][n], { tech: "심판", stand: n + 1 }); }
    if (!F.yc && !g.warn && t >= STAND[n] * .6) { g.warn = 1; if (!n) say(F, i, "hold", `심판이 ${A}에게 움직이라고 재촉합니다.`, { tech: "심판" }); } }
  /* 아래 선수 차례: 일어나기, 뒤집기, 아래에서 조르기 */
  if (!hot && rnd(G) < (late ? .24 : .34)) {
    if ((g.pos === 0 || g.pos === 3) && gbuttGo(G, b, "bot")) return groundButt(G, F, 1 - i, s, 0);
    const hh = b.sp && ["힐훅", "길로틴"].includes(b.sp[0]) ? b.sp : null, want = g.pos === 3 ? 0 : hh ? .15 : clamp((b.s["서브미션"] - 8) * .012, .01, .12) * (g.pos ? .4 : 1);
    if (rnd(G) < want) return submit(G, F, 1 - i, hh ? hh[0] : pick(G, ["삼각 조르기", "힐훅"]), hh ? hh[1] : b.s["서브미션"] - 1, s);
    const L = [["기본 확률", 20 - g.pos * 3], [`스크램블 ${b.s["스크램블"]} - 상위 압박 ${a.s["상위 압박"]}`, (b.s["스크램블"] - a.s["상위 압박"]) * 2.4], ["하위 방어", (b.s["하위 방어"] - 10) * .8]]; if (b.sta < 60) L.push(["내 체력이 떨어짐", -(60 - b.sta) * .3 - gasOf(b) * GAS.up]); badL(L, "다리나 갈비를 다쳐 못 일어남", -legBad(b) * HB.up - bodyBad(b) * HB.rib * .7); if (radF(F.p[1 - i]) > 3.6) L.push(["케이지를 등지고 일어남", 7]); if (s < (g.open || 0)) L.push(["박치기를 맞은 상대가 움찔함", GBUTT.open]);
    const p = clamp(L.reduce((s, l) => s + l[1], 0), 4, 75), ok = rnd(G) * 100 < p; b.sta -= .4 * b.eff;
    if (ok && rnd(G) < .16 && g.pos < 3) { g.top = 1 - i; g.pos = 0; g.sit = 0; g.idle = 0; g.next = s + 2; worked(F, s, 1 - i); b.pts += 5; act(F, s, 1 - i, "gGuard", { pair: 1, slow: .55 }); return say(F, 1 - i, "hold", `${j(B, "이/가")} 몸을 뒤집어 위로 올라갑니다!`, { tech: "뒤집기", p, L, hit: true }); }
    if (ok) { b.pts += 2; if (g.sit && rnd(G) < .55) { F.g = null; F.cl = { who: i, wall: true, low: 0, next: s + 2.2 + rnd(G) * .6, n: 1 }; act(F, s, i, "gWalk", { pair: 1 }); return say(F, 1 - i, "up", `${j(B, "이/가")} 케이지를 등으로 타고 일어섭니다. ${j(A, "은/는")} 아직 놓지 않습니다.`, { tech: "일어나기", p, L, hit: true }, s + 1); } act(F, s, i, "up", { pair: 1 }); F.g = null; mid(F, 1.1); F.S.forEach(z => { z.busy = s + 1.3; z.cd = 1.4 + rnd(G); }); return say(F, 1 - i, "up", pick(G, [`${j(B, "이/가")} 몸을 돌려 일어납니다.`, radF(F.p[1 - i]) > 3.6 ? `${B}, 케이지를 등지고 일어섰습니다.` : `${B}, 공간을 만들어 일어섰습니다.`]), { tech: "일어나기", p, L, hit: true }); }
    act(F, s, i, "gStruggle" + (g.pos === 3 ? "B" : ""), { pair: 1, slow: .3 }); if (rnd(G) < .5) return; return say(F, i, "hold", pick(G, [`${j(B, "이/가")} 일어나려 하지만 ${j(A, "이/가")} 눌러 놓습니다.`, `${j(A, "이/가")} 위에서 무게를 싣습니다.`]), { tech: "일어나기", p, L, miss: true });
  }
  /* 가드 위에서 일어나 머리를 차거나 밟는다 */
  if (!hot && !g.sit && !g.pos && s < RS - 5) { const k = downPick(G, F, i, 0); if (k) return downKick(G, F, i, k, s, 0); }
  /* 타격 쪽으로 정했으면 위에서도 일어나 준다 */
  const mx = tacticFx(a.tac, a.s["작전 수행"]).mix; if (!hot && mx > 60 && g.idle > 1 && rnd(G) < (mx - 60) * .005) { act(F, s, i, "up", { pair: 1 }); F.g = null; mid(F, 1.3); F.S.forEach(z => { z.busy = s + 1.3; z.cd = 1.2 + rnd(G); }); return say(F, i, "up", `${j(A, "이/가")} 스스로 일어나 서서 싸우자고 손짓합니다.`); }
  /* 위 선수 차례: 조르기, 자리 잡기, 때리기 */
  const back = a.sp && a.sp[0] === "뒤에서 목조르기", ws = hot ? 0 : back ? .06 + (g.pos === 3 ? .3 : g.pos * .05) : clamp((a.s["서브미션"] - 6) * .004 + (g.pos === 3 ? .07 : g.pos * .008), .008, .15) * (late ? 1.6 : 1), z = rnd(G);
  if (z < ws) { const nm2 = g.pos === 3 ? "뒤에서 목조르기" : back && rnd(G) < .5 ? "뒤에서 목조르기" : pick(G, ["어깨 조르기", "암바"]); if (nm2 === "뒤에서 목조르기") g.pos = 3; return submit(G, F, i, nm2, back ? a.sp[1] : a.s["서브미션"], s); }
  if (z < ws + (hot ? .05 : late ? .3 : .2) && g.pos < 3) {
    const L = [["기본 확률", 40 - g.pos * 4], [`상위 압박 ${a.s["상위 압박"]} - 하위 방어 ${b.s["하위 방어"]}`, (a.s["상위 압박"] - b.s["하위 방어"]) * 2.6]], p = clamp(L.reduce((s, l) => s + l[1], 0), 8, 85); const got = rnd(G) * 100 < p; if (got) worked(F, s, i); if (got && g.sit) { g.sit = 0; g.idle = 0; g.next += .9; a.pts += 1; act(F, s, i, "gDrag", { pair: 1, slow: .3 }); if (back) { g.pos = 1; g.next += .5; act(F, s + 1.15, i, "gSide", { pair: 1, slow: .5 }); return say(F, i, "hold", `${j(A, "이/가")} 다리를 당겨 ${j(B, "을/를")} 눕히고 곧바로 옆을 잡습니다.`, { tech: "자리 잡기", p, L, hit: true }); } return say(F, i, "hold", `${j(A, "이/가")} 다리를 당겨 ${j(B, "을/를")} 케이지에서 끌어내 눕힙니다.`, { tech: "자리 잡기", p, L, hit: true }); } if (got) { g.pos += back && g.pos < 2 ? 2 : 1; g.pos = Math.min(3, g.pos); g.idle = 0; a.pts += 1.8; act(F, s, i, GCLIP[g.pos], { pair: 1, slow: .5 }); g.next += .5; return say(F, i, "hold", ["", `${j(A, "이/가")} 다리를 넘어 옆을 잡습니다.`, `${j(A, "이/가")} 마운트를 잡았습니다!`, `${j(A, "이/가")} 등을 잡았습니다. 위험합니다!`][g.pos], { tech: "자리 잡기", p, L, hit: true }); }
    act(F, s, i, "gStruggle", { pair: 1, slow: .3 }); if (rnd(G) < .5) return; return say(F, i, "hold", `${B}, 다리로 막아 자리를 지킵니다.`, { tech: "자리 잡기", p, L, miss: true });
  }
  /* 머리가 가까우면 이마로 찍는다 */
  if (g.pos < 3 && gbuttGo(G, a, "top")) return groundButt(G, F, i, s, hot);
  /* 파운딩은 한 번에 여러 대 */
  const n = hot ? 3 : 1 + (rnd(G) < (late ? .85 : .5) ? 1 : 0) + (rnd(G) < (late ? .5 : .25) ? 1 : 0), elbow = rnd(G) < .3 && g.pos < 3, name = elbow ? "팔꿈치" : "파운딩", L = [["기본 적중률", 36 + g.pos * 6], [`파운딩 ${a.s["파운딩"]} - 하위 방어 ${b.s["하위 방어"]}`, (a.s["파운딩"] - b.s["하위 방어"]) * 1.6]]; if (hot) L.push(["상대가 쓰러진 직후", 16]); { const v = gdHit(b, s) * .7; if (v >= 1) L.push([`상대 가드가 떨어짐 (내구도 ${Math.round(gdOf(b))})`, v]); }
  gasL(L, b, GAS.pound); const p = clamp(L.reduce((s, l) => s + l[1], 0), 8, 90); let hit = 0, sum = 0; g.idle = Math.max(0, g.idle - 1);
  for (let k = 0; k < n; k++) {
    const at = s + .3 + k * .46, side = k % 2, clip = g.pos === 3 ? "gBackHit" : elbow ? "gElbow" : side ? "gPoundL" : "gPoundR"; a.thrown++; a.sta -= .16 * a.eff * comboCost(k); if (!elbow) a.hands++;
    if (rnd(G) * 100 > p) { act(F, at - .3, i, clip, { pair: 1, miss: 1, on: g.sit ? 4 : g.pos }); if (g.pos < 3) gdWear(G, F, 1 - i, i, 2.4, .6, at); continue; }
    const dmg = (elbow ? 3.6 : 2.9) * (.5 + a.s["파운딩"] * .025 + a.s["힘"] * .025) * (.55 + rnd(G) * .95) * (1 + g.pos * .12) * (hot ? 1.25 : 1) * (a.brk && !elbow && (side ? "왼" : "오른") === a.brk ? BRK_POW : 1) * (elbow ? 1 : fistFx(a.f)) * ycArm(F, a) * bxDmg(F, a, b, "pound", 1) / (.62 + b.s["맷집"] * .038); hit++; swell(F, 1 - i, side ? "왼" : "오른", dmg * .7, at); sum += dmg; a.grL++; a.land++; b.head += dmg * .42; a.dealt += dmg; bxHit(a, b, dmg); a.pts += .4 + dmg * .7; if (g.pos === 3) { const q = napeHit(G, F, i, name, dmg, at, 1); if (q) { act(F, at - .3, i, clip, { pair: 1, at, part: "머리", f: 1.1, on: g.sit ? 4 : g.pos }); g.next = Math.max(g.next, at + 1.3); return; } } if (dmg > 4.5 && faceRisk(G, F, i, elbow ? "팔꿈치" : name, dmg, at)) { act(F, at - .3, i, clip, { pair: 1, at, part: "머리", f: 1, on: g.sit ? 4 : g.pos }); return; } if (rnd(G) < (elbow ? .15 : .03 * ycX(F, "cut"))) bleed(F, 1 - i, dmg * 3.2, at); act(F, at - .3, i, clip, { pair: 1, at, part: "머리", f: clamp(dmg / 5, .3, 1.2), on: g.sit ? 4 : g.pos });
    const st = clamp((b.head - 50) * .18 + (dmg - 5) * 1.25 + (hot ? 4 : 0) - b.s["투지"] * .3, 0, 45) * moKO(a) * refOf(F).st * (1 + b.chin / 100); surge(F, i, dmg * .8);
    if (rnd(G) * 100 < st && !bxStand(F, 1 - i, at)) { act(F, at + .28, i, clip === "gBackHit" || elbow ? clip : "gPoundL", { pair: 1, at: at + .58, part: "머리", f: 1.2, on: g.sit ? 4 : g.pos }); F.s = Math.min(RS - .1, at + .7); act(F, F.s, i, "rise", {}); finish(F, i, "TKO", name); return say(F, i, "poundko", `${A}의 ${j(name, "이/가")} 쏟아집니다! ${j(B, "이/가")} 막지 못합니다! 심판이 말립니다!`, { hit: true, tech: name, area: "머리", dmg: Math.round(dmg * 10) / 10, p, L, big: true }, F.s); }
  }
  g.work += sum; if (g.work >= WORK) worked(F, s + .3, i); g.next = Math.max(g.next, s + .3 + n * .46 + .2); if (hit < 2 && sum < 4 && rnd(G) < .6) return; const D = Math.round(sum * 10) / 10; say(F, i, elbow ? "elbow" : "pound", hit ? (hit > 1 ? `위에서 ${A}의 ${name} ${hit}번 적중!` : pick(G, [`${A}의 ${name} 적중!`, `위에서 ${A}의 ${j(name, "이/가")} 들어갑니다.`])) : `${A}의 ${j(name, "을/를")} ${j(B, "이/가")} 두 손으로 막습니다.`, hit ? { hit: true, tech: name, area: "머리", dmg: D, p, L, big: sum > 6 } : { tech: name, p, L, miss: true }, s + .3 + (n - 1) * .46);
}
/* ── 박치기 ── 거친 선수일수록 자주 꺼낸다. 때린 이마도 조금 상하고 가끔 찢어진다 */
const buttLike = a => clamp(.35 + (a.s["공격성"] - 8) * .13, .12, 2);
function buttSelf(G, F, i, dmg, s) { const a = F.S[i]; a.head += dmg * .1; if (dmg > 3 && rnd(G) < .05) bleed(F, i, dmg * 1.5, s + .1, 1); }
/* 붙어서 무엇으로 때릴까 */
function shortPick(G, a, wd) {
  if (a.only && a.only.t === "박치기" && rnd(G) < a.only.p) return "박치기";
  const W = [["니킥", 2], ["팔꿈치", 1], ["짧은 어퍼컷", 2], ["박치기", .6 * buttLike(a)]].map(([t, w]) => [t, w * [0, 1, 3, 9][a.use[t] ?? 1] * (wd ? woundFit(a, t, wd) : 1)]); let u = rnd(G) * W.reduce((s, w) => s + w[1], 0);
  for (const [t, w] of W) { u -= w; if (w && u <= 0) return t; } return "짧은 어퍼컷";
}
/* ── 바닥에서 박치기 ── 위에서는 눌러 놓고 이마로 찍고, 깔린 쪽은 목을 끌어당겨 받고, 등을 잡힌 쪽은 뒤통수로 받는다.
   top, bot 한 번 움직일 때마다 고를 확률, p 기본 적중률 [위, 아래, 등을 잡힘], m 세기, open 아래에서 제대로 받은 뒤 빠져나오기 쉬워지는 % */
const GBUTT = { top: .05, bot: .085, p: [44, 36, 32], m: [.9, .72, .66], open: 12 };
const gbuttGo = (G, a, k) => a.only && a.only.t === "박치기" ? rnd(G) < a.only.p : rnd(G) < Math.min(.45, GBUTT[k] * [0, 1, 2.6, 5][a.use["박치기"] ?? 1] * buttLike(a) * (a.sp && SUBS[a.sp[0]] ? .4 : 1));
function groundButt(G, F, i, s, hot) {
  const g = F.g, up = i === g.top, a = F.S[i], b = F.S[1 - i], A = nm(a), B = nm(b), t = "박치기", T = TECH[t], k = up ? 0 : g.pos === 3 ? 2 : 1, on = g.sit ? 4 : g.pos, clip = up ? "gButt" : "gButtU", sk = Math.round((a.s["클린치 타격"] + a.s["힘"]) / 2), dn = up ? "하위 방어" : "상위 압박", df = Math.round((b.s[dn] + b.s["머리 움직임"]) / 2), n = up && rnd(G) < .35 ? 2 : 1, L = [["기본 적중률", GBUTT.p[k] + (up ? g.pos * 3 : 0)], [`클린치 타격과 힘 ${sk} - 상대 ${dn}${up ? "와" : "과"} 머리 움직임 ${df}`, (sk - df) * 1.7]];
  if (hot) L.push(["상대가 쓰러진 직후", 12]); { const us = a.use[t] || 1, fm = a.fam ? Math.round(a.fam(t)) : 60, v = us > 1 ? (us === 3 ? 10 : 7) * (fm - 20) / 80 : 0; if (Math.abs(v) >= 1) L.push([`캠프에서 연습한 기술 (익힘 ${fm}%)`, v]); } if (b.seen[t]) L.push(["같은 기술을 여러 번 봐서 읽힘", -Math.min(14, b.seen[t] * 2)]);
  { const v = gdHit(b, s) * .7; if (v >= 1) L.push([`상대 가드가 떨어짐 (내구도 ${Math.round(gdOf(b))})`, v]); } if (a.sta < 80) L.push(["내 체력이 떨어짐", -(80 - a.sta) * .16]); if (a.only) onlyHit(L, a, t, {}); gasL(L, b, GAS.pound); bxL(L, a, b, "hit", "dodge");
  const p = clamp(L.reduce((s, l) => s + l[1], 0), 8, 88), base = { tech: t, area: "머리", p, L, gm: GBUTT.m[k] }; let hit = 0, top = 0, sum = 0, last = s; g.next = s + .35 + n * .85; g.idle = Math.max(0, g.idle - 1);
  for (let q = 0; q < n; q++) {
    const at = s + .36 + q * .85, ok = rnd(G) * 100 < p; last = at; a.thrown++; a.sta -= .26 * a.eff * comboCost(q); tally(a, t, ok); b.seen[t] = (b.seen[t] || 0) + 1;
    if (!ok) { act(F, at - .36, i, clip, { pair: 1, miss: 1, on: on + "M" }); continue; }
    const z = rnd(G) + (sk - 10) * .008, qu = z > 1 ? 5 : z > .9 ? 4 : z > .52 ? 3 : z > .2 ? 2 : 1, kg = 1 + ((a.wt ?? a.f.base) - (b.wt ?? b.f.base)) * .012 * (up ? 1 : .5), dmg = T.d * GBUTT.m[k] * QUAL[qu] * (.55 + sk * .045) * (.85 + rnd(G) * .3) * kg * (.72 + a.sta / 360) * (1 - gasOf(a) * GAS.dmg) * scarDmg(a, "머리") / (.62 + b.s["맷집"] * .038) * (1 + gdLow(b) * GD.pow) * bxDmg(F, a, b, "punch", 1);
    hit++; sum += dmg; top = Math.max(top, dmg); b.head += dmg * .46; a.dealt += dmg; bxHit(a, b, dmg); a.land++; a.grL++; a.pts += .6 + dmg; b.sta -= dmg * .06; surge(F, i, dmg); act(F, at - .36, i, clip, { pair: 1, at, part: "머리", f: clamp(dmg / 5, .35, 1.2), on });
    if (dmg > 2.6 && rnd(G) < .24 * scarCut(a) * woundCut(a, b)) bleed(F, 1 - i, dmg * 2.7, at); buttSelf(G, F, i, dmg * (k === 2 ? .5 : 1), at); swell(F, 1 - i, armOf(a, t), dmg, at);
    /* 깔린 쪽이 제대로 받으면 위 선수가 움찔해서 빠져나올 틈이 난다 */ if (!up && qu > 2) g.open = at + 4;
    const st = up ? clamp((b.head - 50) * .18 + (dmg - 5) * 1.25 + (hot ? 4 : 0) - b.s["투지"] * .3, 0, 45) * moKO(a) * refOf(F).st * (1 + b.chin / 100) : 0;
    if (up && rnd(G) * 100 < st) { F.s = Math.min(RS - .1, at + .5); act(F, F.s, i, "rise", {}); finish(F, i, "TKO", t); return say(F, i, "poundko", pick(G, [`${A}의 박치기가 얼굴에 그대로 꽂힙니다! ${j(B, "이/가")} 막지 못합니다! 심판이 말립니다!`, `위에서 찍은 박치기! ${B}, 더는 막지 못합니다! 심판이 뛰어듭니다!`]), { ...base, hit: true, dmg: Math.round(dmg * 10) / 10, big: true }, F.s); }
  }
  if (up) { g.work += sum; if (g.work >= WORK) worked(F, s + .3, i); } if (!hit) gdWear(G, F, 1 - i, i, 2.4, .6, last);
  const D = Math.round(top * 10) / 10, H = [[`위에서 ${A}의 박치기!`, `${j(A, "이/가")} 눌러 놓고 이마로 찍습니다! 박치기 적중!`], [`깔린 ${j(A, "이/가")} 목을 끌어당겨 박치기!`, `아래에서 ${A}의 박치기! ${j(B, "이/가")} 움찔합니다.`], [`등을 잡힌 ${j(A, "이/가")} 뒤통수로 들이받습니다!`]][k], M = [[`${A}의 박치기, ${j(B, "이/가")} 고개를 돌려 피합니다.`], [`깔린 ${j(A, "이/가")} 머리로 받으려 하지만 ${j(B, "이/가")} 고개를 듭니다.`], [`등을 잡힌 ${j(A, "이/가")} 머리를 젖히지만 ${j(B, "이/가")} 고개를 숨깁니다.`]][k];
  say(F, i, "elbow", hit > 1 ? `위에서 ${A}의 박치기 ${hit}번 적중!` : pick(G, hit ? H : M), hit ? { ...base, hit: true, dmg: D, big: top > 6 } : { ...base, miss: true }, last);
}
/* ── 쓰러진 상대의 머리를 차거나 밟기 ── 쓰러뜨린 직후에, 또는 가드 위에서 일어나서. 맞으면 크지만 빗나가면 상대가 일어난다.
   w 고르는 무게, ko 쓰러질 확률 배수, hit 맞힌 뒤 옆을 잡을 때까지 초, out 빗나간 뒤 둘 다 일어설 때까지 초, end 끝낸 동작 초. up 무릎 꿇은 자세에서 일어나는 초, g 바닥에서 한 번 움직일 때마다 고를 확률 */
const DK = { "사커킥": { w: .42, ko: 1, hit: 1.05, out: 1.45, end: 2 }, "뛰어 밟기": { w: .24, ko: 1.1, hit: 1.05, out: 1.5, end: 2 }, up: .55, g: .05 };
const downW = (a, t) => [0, 1, 3, 8][a.use[t] ?? 1] * DK[t].w * (a.base.fav["발"] || 1) * Math.exp((skillOf(a, t) - 10) * .07 + (a.s["공격성"] - 10) * .05 + ((a.tac[5] ?? 50) - 50) * .008) * (1 - legBad(a) * .8);
function downPick(G, F, i, kd) { const a = F.S[i], W = DOWN_T.map(t => [t, downW(a, t)]), n = W.reduce((s, w) => s + w[1], 0); let u = rnd(G) * (kd ? 1 + n : Math.max(n, 1 / DK.g)); for (const [t, w] of W) { u -= w; if (w && u <= 0) return t; } return ""; }
function downKick(G, F, i, t, s, kd) {
  const g = F.g, a = F.S[i], b = F.S[1 - i], A = nm(a), B = nm(b), T = TECH[t], k = DK[t], at = s + (kd ? 0 : DK.up) + T.h, clip = T.c + (kd ? "" : "U"), slow = kd ? .3 : .4, sk = Math.round(skillOf(a, t)), df = Math.round(b.s["하위 방어"] * .5 + b.s["머리 움직임"] * .5), us = a.use[t] || 1, L = [["기본 적중률", T.p], [`킥 정확도와 ${sideOf(a.f, t)}발 ${sk} - 상대 하위 방어와 머리 움직임 ${df}`, (sk - df) * 1.8]];
  if (kd) L.push(["상대가 쓰러진 직후", 12]); if (us > 1) { const fm = a.fam ? Math.round(a.fam(t)) : 60, v = (us === 3 ? 10 : 7) * (fm - 20) / 80; if (Math.abs(v) >= 1) L.push([`캠프에서 연습한 기술 (익힘 ${fm}%)`, v]); }
  if (b.seen[t]) L.push(["같은 기술을 여러 번 봐서 읽힘", -Math.min(14, b.seen[t] * 4)]); { const v = gdHit(b, s) * .7; if (v >= 1) L.push([`상대 가드가 떨어짐 (내구도 ${Math.round(gdOf(b))})`, v]); } if (a.sta < 80) L.push(["내 체력이 떨어짐", -(80 - a.sta) * .16]); gasL(L, b, GAS.pound); hitBad(L, a, b, T, 1);
  bxL(L, a, b, "hit", "dodge"); const p = clamp(L.reduce((s, l) => s + l[1], 0), 8, 88), ok = rnd(G) * 100 < p, base = { tech: t, area: "머리", p, L }; a.thrown++; tally(a, t, ok); b.seen[t] = (b.seen[t] || 0) + 1; a.sta -= .6 * a.eff; g.idle = 0; g.sit = 0; g.pos = 0;
  if (!ok) { act(F, s, i, clip, { pair: 1, miss: 1, on: "M", slow }); g.out = 1; g.next = at + k.out; b.pts += 2; return say(F, i, "high", t === "사커킥" ? pick(G, [`${A}의 사커킥! ${j(B, "이/가")} 몸을 굴려 피하고 일어납니다.`, `${j(A, "이/가")} 머리를 노리고 찼지만 빗나갑니다! ${j(B, "이/가")} 그 틈에 일어납니다.`]) : pick(G, [`${j(A, "이/가")} 뛰어올라 밟지만 바닥입니다! ${j(B, "이/가")} 굴러 나와 일어납니다.`, `${A}의 뛰어 밟기! ${j(B, "이/가")} 머리를 빼고 일어납니다.`]), { ...base, miss: true }, at); }
  const z = rnd(G) + (a.s["킥력"] - 10) * .008, q = z > 1 ? 5 : z > .88 ? 4 : z > .5 ? 3 : z > .18 ? 2 : 1, kg = 1 + ((a.wt ?? a.f.base) - (b.wt ?? b.f.base)) * .012, dmg = T.d * QUAL[q] * (.55 + a.s["킥력"] * .045) * (.85 + rnd(G) * .3) * kg * (.72 + a.sta / 360) * (1 - gasOf(a) * GAS.dmg) * powBad(a, 1) * (boneAt(a, "정강이") ? BRK_POW : 1) * scarDmg(a, "머리") / (.62 + b.s["맷집"] * .038) * (1 + gdLow(b) * GD.pow) * bxDmg(F, a, b, "kick", 1), D = Math.round(dmg * 10) / 10, f = clamp(dmg / 6, .55, 1.4);
  b.head += dmg * .5; a.dealt += dmg; bxHit(a, b, dmg); a.land++; a.grL++; a.pts += 2 + dmg * 1.35; b.sta -= dmg * .08; surge(F, i, dmg * 1.35); if (rnd(G) < .16 * scarCut(a) * woundCut(a, b)) bleed(F, 1 - i, dmg * 2.2, at); swell(F, 1 - i, armOf(a, t), dmg, at);
  const kp = clamp((dmg - 3.4) * KO_MUL * (1 + b.head / 60) * (1 + (11 - b.s["맷집"]) * .05) * k.ko * (kd ? 2 : 1.2) * (1 + gasOf(b) * GAS.ko) * moKO(a) * refOf(F).st * (1 + b.chin / 100) * bxKo(a, b) - b.s["투지"] * .3, 0, 88);
  if ((rnd(G) * 100 < kp || b.head >= 110) && !bxStand(F, 1 - i, at)) { act(F, s, i, clip, { pair: 1, ko: 1, on: "K", at, part: "머리", f: Math.max(1, f), slow }); surge(F, i, 30, 1); F.s = Math.min(RS - .1, at); act(F, at + (T.c === "gStomp" ? 1.5 : 1.36), i, "rise", {}); finish(F, i, "KO", t); return say(F, i, "ko", t === "사커킥" ? pick(G, [`쓰러진 ${B}의 머리에 ${A}의 사커킥! 심판이 뛰어들어 말립니다!`, `사커킥 적중! ${B}, 정신을 잃었습니다! 경기 끝!`]) : pick(G, [`${j(A, "이/가")} 뛰어올라 얼굴을 밟습니다! 심판이 뛰어들어 말립니다!`, `뛰어 밟기 적중! ${B}, 정신을 잃었습니다! 경기 끝!`]), { ...base, hit: true, dmg: D, ko: kp, big: true }, F.s); }
  act(F, s, i, clip, { pair: 1, at, part: "머리", f, slow }); act(F, at + k.hit - .05, i, "gSide", { pair: 1, slow: .4 }); g.pos = 1; g.next = at + k.hit + .1; if (q > 2) g.hot = Math.max(g.hot || 0, at + k.hit + 2.4); worked(F, g.next, i);
  say(F, i, "high", q > 2 ? t === "사커킥" ? pick(G, [`${A}의 사커킥이 얼굴에 꽂힙니다! ${B}, 정신을 놓지 않으려 버팁니다.`, `쓰러진 ${B}에게 사커킥! 머리가 크게 흔들립니다.`]) : pick(G, [`${j(A, "이/가")} 뛰어올라 얼굴을 밟습니다! ${B}, 간신히 버팁니다.`, `뛰어 밟기 적중! ${B}의 머리가 바닥에 부딪힙니다.`]) : `${A}의 ${t}, ${B}의 팔에 걸려 절반만 들어갑니다.`, { ...base, hit: true, dmg: D, big: q > 2 }, at);
}
/* 차거나 밟다가 빗나갔다: 동작이 끝나면 둘 다 서 있다 */
function downOut(G, F) { const s = F.s; if (s < F.g.next) return; F.g = null; mid(F, 1.15); F.S.forEach(z => { z.busy = s + .25; z.cd = .8 + rnd(G); }); }
/* 화면 없이 끝까지 (AI 경기와 자동 시험) */
function autoFight(G, a, b, o) {
  const R = newFight(G, a, b, o);
  while (!R.over) { simRound(G, R); if (!R.over) { const d = R.S.map((s, i) => R.cards[0].reduce((q, c) => q + c[i] - c[1 - i], 0)); R.S.forEach((s, i) => s.tac = autoTactic(R.S, i, d[i])); doctor(G, R); } }
  return R;
}
/* 출혈: 찢어지면 계속 흐르고, 피가 눈에 들어가면 잘 안 보인다 */
function bleed(F, v, amt, s, own) {
  /* 피부가 약하면 크게 찢어지고, 질기면 안 찢어지기도 한다 */ const b = F.S[v], was = b.cut, sk = b.s["피부"]; if (was < 1 && sk > 10 && Math.sin(b.f.id * 7 + s * 13) > 1 - (sk - 10) * .1) return; b.cut += amt * (1 - BX(b, "heal") / 100) * clamp(1.7 - sk * .07, .35, 1.5) * (1 + (scarCut(F.S[1 - v]) - 1) * .5); const old = F.S[1 - v].aimS, again = !!old && old.part === "눈가" && was < 1; if (was < 1) b.eye = again && old.side ? old.side + "쪽" : (b.f.id + F.round) % 2 ? "왼쪽" : "오른쪽"; const k = [1, 22, 40].findIndex(c => was < c && b.cut >= c); if (k < 0) return;
  const B = nm(b); if (own && !k) return say(F, v, "cut", `박치기한 ${B}의 이마도 찢어졌습니다! 피가 흐릅니다.`, { cut: v }, s - .02); say(F, 1 - v, "cut", [again ? `${B}, 예전에 다친 ${b.eye} 눈 위가 다시 찢어졌습니다! 피가 흐릅니다.` : `${B}의 ${b.eye} 눈썹이 찢어졌습니다. 피가 흐릅니다.`, `${B}의 상처가 벌어집니다! 얼굴이 피로 물듭니다.`, `${B}, 출혈이 심합니다! 심판이 상처를 살핍니다.`][k], { big: k > 0, cut: v }, s - .02);
}
/* 눈, 턱, 코를 크게 다치면 심판이 바로 떼어 놓고 닥터가 케이지로 들어온다 */
function docFace(G, F) {
  const i = F.S.findIndex(s => s.docF && F.s > s.docF.s + .5); if (i < 0) return false; const b = F.S[i], x = b.docF, last = x.part === "눈" && x.g > 1; if (F.s > RS - 8 && !last) return false;
  const B = nm(b), p = DOC_SEE[x.part][x.g], out = rnd(G) * 100 < p, was = F.g || F.cl, w = was ? .9 : 0, name = x.part === "치아" ? "입" : x.side + x.part; b.docF = null; if (F.g) act(F, F.s, F.g.top, "up", { pair: 1 }); F.g = F.cl = null; F.path = null; F.q = []; if (was) mid(F, 1.15); F.hold = F.s + w + 6.4;
  say(F, 1 - i, "doc", `심판이 ${was ? "두 선수를 떼어 놓고" : "경기를 멈추고"} 링 닥터를 부릅니다. 닥터가 케이지로 들어와 ${B}의 ${j(name, "을/를")} 살핍니다.`, { big: true, doc: i, docF: name, p, tech: "닥터 스톱", stopP: p });
  F.acts.push({ s: F.s + w, who: i, c: "docStand" }, { s: F.s + w, who: 1 - i, c: "docWait" }); say(F, 1 - i, "step", `닥터가 ${DOC_SAY[x.part][x.g]}`, {}, F.s + w + 2.3);
  if (out) { F.s += w + 5; finish(F, 1 - i, "TKO", "닥터 스톱"); act(F, F.s + .3, 1 - i, "cheer"); say(F, 1 - i, "docko", last ? `링 닥터가 두 팔을 크게 흔듭니다. ${B}의 눈 때문에 더 싸울 수 없습니다! 닥터 스톱!` : `링 닥터가 고개를 젓습니다. ${B}, ${name} 부상으로 더 싸울 수 없습니다! 닥터 스톱!`, { big: true, end: true }, F.s); return true; }
  say(F, 1 - i, "doc", `닥터가 고개를 끄덕이고 물러납니다. ${B}, 계속 싸웁니다!`, { docOk: i }, F.s + w + 5); F.S.forEach(s => { s.busy = F.hold; s.cd = .8 + rnd(G); }); return true;
}
/* 경기 중 닥터 체크: 피가 많이 나면 심판이 멈추고 링 닥터를 부름 */
const docP = s => clamp((s.cut - 34) * .8 + (s.f.tm.includes("속전속결") ? 0 : -2), 0, 75) * (s.cutman ? .6 : 1);
function callDoctor(G, F) {
  const i = F.S.findIndex(s => s.cut > 40 && s.cut > (s.docAt || 0) + 12); if (i < 0 || F.s > RS - 8 || F.s < 4 || F.S.some(s => F.s < s.busy || F.s < s.rock)) return false;
  const b = F.S[i], B = nm(b), p = docP(b), out = rnd(G) * 100 < p; b.docAt = b.cut; F.hold = F.s + 5.5; say(F, 1 - i, "doc", `심판이 경기를 멈추고 링 닥터를 부릅니다. ${B}의 상처를 봅니다.`, { big: true, doc: i, p, tech: "닥터 스톱", stopP: p });
  F.acts.push({ s: F.s, who: i, c: "docStand" }, { s: F.s, who: 1 - i, c: "docWait" });
  if (out) { F.s += 4.6; finish(F, 1 - i, "TKO", "닥터 스톱"); act(F, F.s + .3, 1 - i, "cheer"); say(F, 1 - i, "docko", `링 닥터가 고개를 젓습니다. ${B}, 더 싸울 수 없습니다! 닥터 스톱!`, { big: true, end: true }, F.s); return true; }
  say(F, 1 - i, "doc", `닥터가 고개를 끄덕입니다. ${B}, 계속 싸웁니다!`, { docOk: i }, F.s + 4.6); F.S.forEach(s => { s.busy = F.hold; s.cd = .8 + rnd(G); }); return true;
}
function apart(F) { const m = [(F.p[0][0] + F.p[1][0]) / 2 * .9, (F.p[0][1] + F.p[1][1]) / 2 * .9], g = gapF(F) || 1, u = [(F.p[1][0] - F.p[0][0]) / g, (F.p[1][1] - F.p[0][1]) / g]; [-1, 1].forEach((k, i) => { for (const n of [0, 1]) { const to = clamp(m[n] + u[n] * k * 1.15, -3.6, 3.6); F.p[i][n] += (to - F.p[i][n]) * .16; F.v[i][n] = 0; } }); }
/* 라운드 사이: 코너가 피를 멎게 하고, 그래도 심하면 링 닥터가 멈춤 */
function doctor(G, R) { if (R.over) return; R.S.forEach((s, i) => { if (s.docF && !R.over) { const p = DOC_SEE[s.docF.part][s.docF.g]; s.docF = null; if (rnd(G) * 100 < p) return finish(R, 1 - i, "TKO", "닥터 스톱"); } cornerDo(s); s.docAt = Math.min(s.docAt || 0, s.cut); if (!R.over && s.cut > 46 && rnd(G) * 100 < docP(s) * .6) { finish(R, 1 - i, "TKO", "닥터 스톱"); finishInfo(R, 300); } }); }
