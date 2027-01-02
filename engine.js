/* 체육관 · 선수 · 한 주 계산. 화면과 무관하게 돌아가서 자동 시험에 그대로 쓴다. 돈 단위는 만원 */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* 저장해도 이어지는 난수 */
function rnd(G) { G.seed = (G.seed + 0x6D2B79F5) | 0; let t = Math.imul(G.seed ^ G.seed >>> 15, 1 | G.seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const ri = (G, a, b) => a + Math.floor(rnd(G) * (b - a + 1));
const pick = (G, a) => a[Math.floor(rnd(G) * a.length)];
const gauss = G => (rnd(G) + rnd(G) + rnd(G) + rnd(G) - 2) * 1.0;
const hash = s => { let h = 7; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
/* 조사: 받침이 있으면 앞, 없으면 뒤. j("태산","이/가") */
function j(w, p) { const [a, b] = p.split("/"), c = w.charCodeAt(w.length - 1) - 0xAC00; if (c < 0 || c > 11171) return w + b; const f = c % 28; return w + (a === "으로" ? (f && f !== 8 ? a : b) : f ? a : b); }
const won = v => { const n = Math.round(v), a = Math.abs(n), s = n < 0 ? "-" : ""; return a >= 10000 ? `${s}${Math.floor(a / 10000)}억${a % 10000 ? " " + (a % 10000).toLocaleString("ko") + "만" : ""}원` : a ? `${s}${a.toLocaleString("ko")}만원` : "0원"; };

const sumAt = f => ATTRS.reduce((a, k) => a + f.at[k], 0);
/* 총합의 한계. 모두 잘하는 선수는 없다 */
const maxAt = f => 416 + f.hid["잠재력"] * 9;
/* 능력치마다 타고난 한계. 유형의 강점은 18 안팎까지, 약점은 10~13에서 멈춘다. 처음 한 번 정해 저장 */
const capOf = f => { const b = STYLES[f.style] || STYLES["올라운더"]; return f.cap || (f.cap = ATTRS.map((k, i) => Math.min(f.gr === "다재다능" ? 16 : 20, Math.max(Math.ceil(f.at[k]), f.gr === "다재다능" ? 13 : 1, Math.round(b.v[i] + 1.4 + hash(f.id + "cap" + k) * 6 + (f.hid["잠재력"] - 10) * .15))))); };
const room = (f, k) => capOf(f)[ATTRS.indexOf(k)] - f.at[k];

/* 다친 곳 때문에 줄어드는 능력치. "손" "발"은 다친 쪽으로 바꿈 */
const sideFx = (fx, side) => Object.fromEntries(Object.entries(fx).map(([k, v]) => [k === "손" || k === "발" ? side + k : k, v]));
/* 모든 능력치에 같은 수를 더하는 것 */ const allAt = n => allAt[n] ||= Object.fromEntries(ATTRS.map(k => [k, n]));
/* 능력치에 붙는 + 와 - 를 까닭마다 하나씩: fn(까닭, {능력치: 수}, 딸린 값). 더한 값(modsOf)과 누르면 나오는 설명(ui.js 의 modWhy)이 같은 곳에서 나온다 */
function eachMod(f, fn) {
  const at = t => f.tm.indexOf(t); f.tm.forEach((t, i) => { const m = (TRAITS[t] || {}).mod; if (m) fn("기질", m, i); });
  if (f.dream > 0) fn("꿈", allAt(2)); if (at("이심전심") >= 0 && f.mine) fn("함께", { "작전 수행": Math.min(5, Math.floor((f.wks || 0) / 52)) }, at("이심전심")); if (at("동분서주") >= 0 && f.idle > 10) fn("쉼", { "집중력": -3 }, at("동분서주")); if (at("형설지공") >= 0 && f.pop > 50) fn("유명", { "훈련 태도": -3 }, at("형설지공"));
  f.inj.forEach(i => fn("부상", i.fx, i)); if (f.press) fn("관심", { "침착함": -1 }); /* 관심이 쏠린 부담 */ if (f.dope > 0) fn("약", DOPE_FX); if (f.bow) fn("복귀", allAt(-BOW_LOW));
}
function modsOf(f) { const m = {}; eachMod(f, (w, o) => { for (const k in o) m[k] = (m[k] || 0) + o[k]; }); return m; }
const attr = (f, k, m = modsOf(f)) => clamp(Math.floor(f.at[k]) + (m[k] || 0), 1, 20);

/* 실력 한 숫자: 서서 싸우기와 누워 싸우기 중 센 쪽에 무게 */
function power(f) {
  const m = modsOf(f), v = a => a.reduce((s, k) => s + attr(f, k, m), 0) / a.length;
  const s = v(GROUPS["타격"]), g = v(GROUPS["그래플링"]), b = v(GROUPS["신체"]), n = v(GROUPS["정신"]), d = v(GROUPS["방어"]);
  return Math.max(s, g) * .38 + Math.min(s, g) * .19 + d * .12 + b * .2 + n * .11 + (f.sp ? (f.sp[1] - 12) * .08 : 0);
}

/* town 이 해외 도시면 그 도시 이름으로, 아니면 우리나라 이름으로 */
function randomName(G, town) {
  const used = new Set((G.fs || []).map(f => f.name)), N = NAMES[town], one = () => { const a = pick(G, N ? N[0] : FIRST), b = pick(G, N ? N[1] : LAST); return N ? N[2] ? b + " " + a : a + " " + b : b + a; };
  for (let i = 0; i < 60; i++) { const n = one(); if (!used.has(n)) return n; } return one();
}
const farTown = G => pick(G, Object.keys(NAMES));
function makeFighter(G, o = {}) {
  const style = o.style || pick(G, Object.keys(STYLES)), at = {}, single = style.startsWith("외골수");
  ATTRS.forEach((k, i) => at[k] = STYLES[style].v[i]);
  const spread = o.spread ?? 14;
  for (let i = 0; i < spread; i++) { const a = pick(G, ATTRS), b = pick(G, ATTRS); if (at[a] < 17 && at[b] > 4) { at[a]++; at[b]--; } }
  const left = rnd(G) < .27; /* 왼손잡이 · 사우스포 */
  if (left) { [at["왼손"], at["오른손"]] = [at["오른손"], at["왼손"]]; [at["왼발"], at["오른발"]] = [at["오른발"], at["왼발"]]; }
  let add = Math.round((o.sum || 351) - 351);
  for (let g = 0; add && g < 4000; g++) { const k = pick(G, ATTRS); if (add > 0 && at[k] < 17 + (rnd(G) < .1 ? 2 : 0)) { at[k]++; add--; } else if (add < 0 && at[k] > 3) { at[k]--; add++; } }
  const hid = {}; HIDDEN.forEach(k => hid[k] = ri(G, 4, 16)); if (o.pot) hid["잠재력"] = o.pot;
  const gr = o.gr || pick(G, Object.keys(GROWTH)); if (gr === "초지일관") hid["꾸준함"] = Math.min(20, hid["꾸준함"] + 5);
  const T = Object.keys(TRAITS), tm = [pick(G, T)]; if (rnd(G) < .45) { const t = pick(G, T); if (t !== tm[0]) tm.push(t); }
  const W = WC[o.wc ?? 1], cm = Math.round(174 + W.cm + gauss(G) * 9), reach = Math.round(cm + 2 + gauss(G) * 9), chest = Math.round(101 + gauss(G) * 10);
  const abroad = rnd(G) < (o.foreign ?? .12), kg0 = W.big ? 99 + rnd(G) * 17 : W.kg + 3.7 + rnd(G) * 5;
  const town = o.town || (abroad ? farTown(G) : pick(G, TOWN));
  const f = {
    id: G.nid++, name: o.name || randomName(G, town), town, age: o.age ?? ri(G, 20, 33), style, st: left ? "사우스포" : "오소독스",
    at, hid, gr, tm, sp: null, cm, reach, chest, kg: +kg0.toFixed(1), base: 0, wc: o.wc ?? 1,
    look: { skin: abroad ? ri(G, 0, 3) : ri(G, 0, 1), hair: abroad ? ri(G, 0, 3) : pick(G, [0, 0, 1, 1, 1, 2, 3]), beard: rnd(G) < .3 }, w: 0, l: 0, d: 0, ko: 0, sub: 0, streak: 0, elo: o.elo || 1000, org: o.org || 0, pop: 0,
    fat: 15, morale: 65, trust: 50, inj: [], old: [], kd: 0, weak: {}, south: ri(G, 0, 3), hist: [], know: o.know ?? 12, mine: false, retired: false, last: -9
  };
  f.base = f.kg; if (gr === "외길인생") { const k = GROUPS["타격"].concat(GROUPS["그래플링"]).sort((a, b) => at[b] - at[a])[0]; at[k] = Math.min(20, at[k] + 2); }
  if (single) f.sp = [o.sp || pick(G, Object.keys(SPECIALTY).filter(k => (SPECIALTY[k][0] === "타격") === (style === "외골수 타격가"))), clamp(18 + Math.round(((o.sum || 351) - 351) / 90), 15, 20)];
  return f;
}
/* 출신 종목. 예전 저장에는 없어서 능력치를 보고 한 번 정한다 */
const baseOf = f => {
  if (f.disc && BASE[f.disc]) return f.disc; if (!f.at) return "종합격투기"; const A = f.at, n = (f.id || 0) % 3, sp = f.sp && f.sp[0], s = f.style || "";
  if (sp && SPECIALTY[sp][0] === "타격") f.disc = { "하이킥": "태권도", "카프킥": n ? "무에타이" : "킥복싱", "보디킥": "무에타이", "플라잉 니": "무에타이", "백스핀 엘보": n ? "무에타이" : "태권도" }[sp] || "복싱";
  else if (sp) f.disc = sp === "싱글렉" ? "레슬링" : "주짓수";
  else if (s.includes("그래플러")) f.disc = A["테이크다운"] + A["상위 압박"] >= A["서브미션"] * 2 ? "레슬링" : "주짓수";
  else if (s.includes("타격가")) { const k = A["킥 정확도"] + A["킥력"] - A["펀치 정확도"] - A["펀치력"]; f.disc = k > 3 ? ["무에타이", "태권도", "무에타이"][n] : k > -2 ? "킥복싱" : n === 2 ? "킥복싱" : "복싱"; }
  else f.disc = "종합격투기"; return f.disc;
};
/* 체형 → 관절 그림의 비율 */
/* 체지방률(%). 직접 정한 값이 없으면 선수마다 정해진 값. 헤비급은 더 많다 */
const fatOf = f => f.bf ?? Math.round((WC[f.wc ?? 1].big ? 14 : 9) + ((f.id || 0) * .6180339 % 1) * (WC[f.wc ?? 1].big ? 14 : 8));
const kgOf = f => f.base || f.kg || WC[f.wc ?? 1].kg + 6;
/* 근육 지수: 뼈와 근육 무게를 키로 나눈 값 (키 180cm 로 맞춤). 보통 선수 22.5, 25 가 넘으면 아주 큰 근육 */
const leanOf = f => { const h = f.cm / 100; return kgOf(f) * (1 - fatOf(f) / 100) / h / h + 6.1 * (1.8 - h); };
const shapeOf = f => { const [, m, a] = bodyMo(f); return a > .8 ? (m > .4 ? "크고 두꺼운 체형" : "살집 있는 체형") : m > .9 ? "근육질" : m > .3 ? "탄탄한 체형" : m < -.5 ? "마른 체형" : "보통 체형"; };
/* 주먹 둘레(cm). 키가 클수록 크고 타고난 차이가 있다. 직접 정한 값이 없으면 선수마다 정해진 값이라 예전 저장에도 있다 */
const fistAvg = wc => 29.6 + (WC[wc ?? 1].cm - 2) * .13;
const fistOf = f => f.fist ?? Math.round(29.6 + (f.cm - 176) * .13 + (u => Math.log(u / (1 - u)) * .62)(clamp((f.id || 0) * .7548777 % 1, .02, .98)));
/* 같은 체급 평균보다 1cm 크면 펀치 데미지가 2.5% 세다 */
const fistFx = f => 1 + (fistOf(f) - fistAvg(f.wc)) * .025, fistPc = f => Math.round((fistFx(f) - 1) * 100);
const bodyMo = f => { const q = (v, s, a, b) => +(Math.round(clamp(v, a, b) / s) * s).toFixed(2); return [q(f.cm / 176, .02, .84, 1.2), q((leanOf(f) - 22.5) / 3, .1, -1.3, 1.7), q((fatOf(f) - 12) / 9, .1, -.7, 1.8), q((f.chest - 101) / 10, .2, -1.2, 1.4), q(1 + (fistOf(f) - 29.6) / 29.6 * 1.2, .02, .84, 1.24)]; };
const bodyOf = (f, mo = bodyMo(f)) => ({ mo, leg: 1 + (f.cm - 175) / 175 * 1.2, tor: 1 + (f.cm - 175) / 175 * .7, arm: 1 + (f.reach - 177) / 177, sho: 1 + (f.chest - 101) / 101 * .8 + mo[1] * .05 + mo[2] * .025 + (mo[0] - 1) * .5, g: 1 + (f.chest - 101) / 101 * .7 - (f.cm - 175) / 175 * .8, rib: 1 + (f.chest - 101) / 101 * 1.4 });

const F = (G, id) => G.fs.find(f => f.id === id);
const mine = G => G.fs.filter(f => f.mine && !f.retired);
const news = (G, t, k = "소식", id) => { G.news.unshift({ w: G.week, t, k, id, m: G.nid }); if (G.news.length > 60) G.news.length = 60; };
const dateOf = w => ({ y: Math.floor((w - 1) / 52) + 1, w: (w - 1) % 52 + 1 });
const dateStr = w => { const d = dateOf(w); return `${d.y}년차 ${d.w}주`; };

/* ── 기본 선수 자료 ── 새 게임의 세상은 roster.js 의 선수들로 채운다. 전적, 연승, 진 방법은 적힌 경기에서 센다 */
function rosterIn(G) {
  const R = ROSTER, M = new Map(), nums = s => s.split(" ").map(Number);
  R.f.forEach(([id, name, age, town, wc, org, gym, style, st, disc, cm, reach, fist, chest, base, elo, pop, gr, tm, sp, look, hid, at]) => {
    const S = sp ? sp.split("+") : null, [skin, hair, beard] = look.split("/").map(Number), H = nums(hid), A = nums(at);
    const f = { id, name, town, age, style, st, at: Object.fromEntries(ATTRS.map((k, i) => [k, A[i]])), hid: Object.fromEntries(HIDDEN.map((k, i) => [k, H[i]])), gr, tm: tm.split("+"), sp: S && [S[0], +S[1]], cm, reach, chest, fist, disc, kg: base, base, wc: WC.findIndex(w => w.n === wc), look: { skin, hair, beard: !!beard }, w: 0, l: 0, d: 0, ko: 0, sub: 0, streak: 0, elo, org, gym, pop, fat: 15, morale: 65, trust: 50, inj: [], old: [], kd: 0, weak: {}, south: 0, hist: [], know: 12, mine: false, retired: false, last: -99 };
    M.set(id, { f, L: [] }); G.fs.push(f);
  });
  R.h.forEach(([w, a, b, how, by, rd, t, title]) => [[a, b, "승"], [b, a, "패"]].forEach(([i, o, r]) => {
    const m = M.get(i), x = M.get(o); if (!m) return; const f = m.f, dr = how === "무"; m.L.push({ id: x ? o : 0, n: x ? x.f.name : R.old[-o - 1], r: dr ? "무" : r, how: dr ? "판정" : how, by, rd, t, w, title: !!title });
    if (dr) { f.d++; f.streak = 0; } else if (r === "승") { f.w++; f.streak = Math.max(0, f.streak) + 1; if (how === "KO" || how === "TKO") f.ko++; if (how === "서브미션") f.sub++; } else { f.l++; f.streak = Math.min(0, f.streak) - 1; if (how === "KO") f.kd++; }
    if (title && !dr && r === "승") { const k = f.org === 2 ? "wbelts" : "belts"; f[k] = [...new Set([...(f[k] || []), f.wc])]; } if (x ? x.f.st === "사우스포" : hash(o + "st") < .22) f.south++; f.last = w;
  }));
  M.forEach(({ f, L }) => { L.forEach(h => pastHow(f, h.r, h.how)); f.hist = L.slice(-3); if (L.length > 3) pastPut(f, L.slice(0, -3)); });
  G.nid = R.f.length + 1; G.pastv = 1; G.champs = [...R.belt[0]]; G.wch = [...R.belt[1]];
}
const newBase = seed => ({ v: 1, seed: seed | 0, nid: 1, week: 1, gym: "", money: 600, fame: 0, lv: 0, fs: [], news: [], ask: [], offers: [], books: [], champ: 0, loan: 0, loaned: false, over: false, hall: [], total: { w: 0, l: 0, d: 0, awards: 0 }, income: [], cand: [], spon: [], sns: [] });
function newGame(seed) {
  const G = newBase(seed);
  if (typeof ROSTER !== "undefined") rosterIn(G);
  else for (let i = 0; i < 26; i++) G.fs.push(seedRecord(G, makeFighter(G, { ...local(G) }), 4));
  if (typeof ROSTER === "undefined") for (let i = 0; i < 24; i++) { const s = 372 + i * 4.2 + ri(G, -8, 8); G.fs.push(seedRecord(G, makeFighter(G, { sum: s, org: 1, elo: 1120 + i * 13 + ri(G, -8, 8), age: ri(G, 23, 34), foreign: .3 }), 14)); }
  worldFix(G); return newCands(G);
}
function newCands(G) {
  const cw = ri(G, 0, WC.length - 1); /* 후보 셋은 같은 체급이라 나중에 서로 만날 수 있다 */
  /* 후보 3명: 유형이 모두 다르고 한 명은 외골수 */
  const kinds = [pick(G, ["외골수 타격가", "외골수 그래플러"]), ...["그래플러", "타격가", "올라운더"].sort(() => rnd(G) - .5).slice(0, 2)].sort(() => rnd(G) - .5);
  G.cand = kinds.map(style => makeFighter(G, { style, sum: 351, spread: 8, age: ri(G, 19, 24), pot: ri(G, 11, 17), foreign: 0, know: 100, wc: cw }));
  return G;
}
function seedRecord(G, f, max, min = 1) { const n = ri(G, min, max), q = clamp((f.elo - 900) / 450, .3, .85); for (let i = 0; i < n; i++) if (rnd(G) < q) { f.w++; const r = rnd(G); if (r < .35) f.ko++; else if (r < .55) f.sub++; } else f.l++; return f; }

/* 랭킹 */
const national = (G, w) => G.fs.filter(f => f.org === 1 && !f.retired && (w === undefined || wcOf(f) === w)).sort((a, b) => isChamp(G, b) - isChamp(G, a) || b.elo - a.elo);
const rankOf = (G, f) => { if (!f.org) return 99; if (isChamp(G, f)) return 0; const c = champIn(G, wcOf(f), f.org); let n = c && !c.retired ? 0 : 1; G.fs.forEach(x => { if (x.org === f.org && !x.retired && wcOf(x) === wcOf(f) && x.id !== f.id && (x.elo > f.elo || c && x.id === c.id)) n++; }); return n; };
const rankStr = (G, f) => { const r = rankOf(G, f); return r === 0 ? (f.org === 2 ? "세계 챔피언" : "챔피언") : r <= 15 ? (f.org === 2 ? "세계 " : "") + r + "위" : ORG[f.org]; };

function start(G, idx, gymName, custom) {
  const f = custom || G.cand[idx]; G.gym = gymName || "우리 체육관"; const miss = G.cand.filter((c, i) => i !== idx).map(c => c.name);
  G.cand.forEach((c, i) => { if (custom || i !== idx) { if (custom) setWc(c, wcOf(custom)); c.gym = 0; joinGym(G, c); c.know = 45; c.rival = true; c.elo = 1010; G.fs.push(c); } });
  sign(G, f, 30, 3); G.fs.push(f); G.cand = [];
  news(G, `${j(f.name, "이/가")} ${G.gym}의 첫 선수가 되었습니다.`, "계약", f.id);
  if (!custom) { news(G, `못 받은 ${miss.join(", ")} 선수는 다른 체육관으로 갔습니다. 언젠가 만날 수 있어요.`, "라이벌"); }
  makeOffers(G);
}
function sign(G, f, share, fights) {
  if (!f.mine) { f.found = nowStar(f); f.joined = G.week; f.wks = 0; } f.gym = 0; f.mine = true; f.know = 100; f.joined = f.joined || G.week; f.share = share; f.left = fights;
  f.plan = f.plan || coachPlan(G, f); f.force = f.force ?? 1; f.camp = false; if (f.auto === undefined) f.auto = true; replan(G, f);
}
/* 코치 추천 계획표: 유형의 강점과 구멍을 섞음 */
function coachPlan(G, f) {
  const b = G.books.find(x => x.a === f.id), left = b ? b.week - G.week : 99;
  if (left <= 1) return lastWeek(f, left);
  const st = f.style.includes("그래플러") ? "주짓수" : "타격", hole = f.style.includes("그래플러") ? "타격" : "레슬링";
  const main = f.sp ? "특기" : st, need = cutDays(f, left) > 0;
  const p = [main, G.week % 2 ? "수비" : hole, "휴식", st, "체력", "휴식"]; if (need) p[4] = "감량"; if (left < 6) p[2] = "영상 분석"; if (f.fat > 60) p[1] = "휴식"; if (b && drillList(f).length) { p[3] = DRILL; if (left > 2 && p[1] !== "휴식") p[1] = DRILL; } return p;
}
/* 훈련으로 클 수 있는 능력치 */
const CAN_GROW = [...new Set(Object.values(TRAIN).flatMap(t => t.up))];
const REST_AT = [[], [3], [2, 5], [1, 3, 5], [1, 2, 4, 5]];
/* ── 훈련이 몸에 쌓이는 정도 ── 훈련마다 많이 쓰는 근육과 부딪치는 곳 0~1. 화면의 빛과 부상 셈이 같은 표를 쓴다 */
const USED = {
  "타격": { "어깨": 1, "손": 1, "위팔 뒤": .9, "옆구리": .7, "가슴": .7, "아래팔": .6, "배": .4, "엉덩이": .4, "종아리": .4, "앞허벅지": .3 },
  "킥": { "정강이": 1, "앞허벅지": .9, "엉덩이": .9, "뒤허벅지": .7, "옆구리": .7, "종아리": .6, "배": .5 },
  "수비": { "어깨": .6, "앞허벅지": .6, "종아리": .6, "옆구리": .5, "목": .4, "배": .4, "아래팔": .4 },
  "레슬링": { "등": .9, "앞허벅지": .9, "엉덩이": .8, "목": .7, "어깨": .7, "옆구리": .7, "위팔 앞": .7, "배": .6, "뒤허벅지": .5, "아래팔": .5, "손": .5 },
  "주짓수": { "위팔 앞": .8, "아래팔": .8, "등": .7, "배": .7, "목": .6, "뒤허벅지": .6, "어깨": .5, "옆구리": .5, "엉덩이": .5, "손": .4, "앞허벅지": .4 },
  "체력": { "앞허벅지": .8, "엉덩이": .7, "종아리": .7, "배": .6, "뒤허벅지": .6, "등": .5, "어깨": .4, "옆구리": .4 },
  "스파링": { "어깨": .6, "옆구리": .6, "정강이": .6, "손": .6, "위팔 뒤": .5, "앞허벅지": .5, "종아리": .5, "배": .4 },
  "작전 연습": { "어깨": .4, "앞허벅지": .4, "종아리": .4, "옆구리": .3, "손": .3 },
  "감량": { "종아리": .7, "앞허벅지": .5, "엉덩이": .4, "뒤허벅지": .4, "배": .3 }
};
/* 다칠 수 있는 곳 → 그곳에 무리가 가는지 보는 부위 */
const ZONE = { "어깨": "어깨", "손": "손", "갈비": "옆구리", "무릎": "앞허벅지", "정강이": "정강이", "종아리": "종아리" }, ZK = Object.keys(ZONE), RED = 2;
const SP_AS = { "싱글렉": "레슬링", "카프킥": "킥", "하이킥": "킥", "보디킥": "킥", "플라잉 니": "킥" };
const usedOf = (f, d) => USED[d === "특기" ? f.sp ? SP_AS[f.sp[0]] || (SPECIALTY[f.sp[0]][0] === "그래플링" ? "주짓수" : "타격") : "" : d] || {};
/* 하루가 지나면 훈련한 날 70%, 쉰 날 35% 가 남고 그 위에 오늘 쓴 만큼 쌓인다. 날마다의 쌓임 [{ 어깨: 1.7, … }] */
const loadOf = (f, plan) => { let L = Object.fromEntries(ZK.map(z => [z, 0])); return plan.map(d => { const u = usedOf(f, d), k = TRAIN[d].f > 5 ? .7 : .35; return L = Object.fromEntries(ZK.map(z => [z, L[z] * k + (u[ZONE[z]] || 0)])); }); };
/* 무리한 만큼 그날 그곳을 다칠 확률이 커지는 배수. 빨강(RED)이면 1.9배부터 */
const overMul = v => 1 + Math.max(0, v - 1.4) * 1.5;
/* 한 주에 빨강이 되는 곳 */
const redOf = (f, plan) => { const L = loadOf(f, plan); return ZK.filter(z => L.some((l, i) => l[z] >= RED && usedOf(f, plan[i])[ZONE[z]])); };
const overOf = (f, plan) => loadOf(f, plan).reduce((s, l, i) => { const u = usedOf(f, plan[i]); return s + ZK.reduce((a, z) => a + (u[ZONE[z]] ? (l[z] >= RED ? 100 : 0) + (overMul(l[z]) - 1) * u[ZONE[z]] : 0), 0); }, 0);
/* 빨강이 있으면 순서를 바꿔 보고, 그래도 남으면 하루씩 다른 훈련으로 바꾼다. 쉬는 날은 그대로 둔다 */
function easePlan(f, plan) {
  if (!redOf(f, plan).length) return plan;
  const at = plan.map((d, i) => TRAIN[d].f > 5 ? i : -1).filter(i => i >= 0), W = f.want || {}, worth = d => upOf(f, d).reduce((s, k) => s + (W[k] || 0), 0);
  const order = p => { let best = p, b = overOf(f, p); const left = {}; at.forEach(i => left[p[i]] = (left[p[i]] || 0) + 1); const q = p.slice(), go = n => { if (n === at.length) { const v = overOf(f, q); if (v < b) { b = v; best = q.slice(); } return; } for (const d in left) if (left[d]) { left[d]--; q[at[n]] = d; go(n + 1); left[d]++; } }; go(0); return [best, b]; };
  let [p, b] = order(plan); for (let n = 0; b >= 100 && n < 4; n++) { let top = null; for (const i of at) { if (p[i] === "감량" || p[i] === DRILL) continue; for (const d of ["수비", "주짓수", "레슬링", "킥", "타격", "체력", "영상 분석"]) { if (d === p[i]) continue; const q = p.slice(); q[i] = d; const v = overOf(f, q), s = -v + worth(d) - worth(p[i]) * .5 + (d === "영상 분석" ? 3 : 0); if (v < b && (!top || s > top[0])) top = [s, q]; } } if (!top) break; at.splice(0, 9, ...top[1].map((d, i) => TRAIN[d].f > 5 ? i : -1).filter(i => i >= 0)); [p, b] = order(top[1]); }
  return p;
}
/* 찍어 둔 + 를 보고 한 주 일정을 짠다. 강도가 쉬는 날 수를 정한다 */
function autoPlan(G, f) {
  const b = G.books.find(x => x.a === f.id), left = b ? b.week - G.week : 99;
  if (f.inj.length) { const p = ["휴식", "영상 분석", "휴식", "영상 분석", "휴식", "휴식"]; if (b) [1, 3, 4, 0].slice(0, cutDays(f, left)).forEach(i => p[i] = "감량"); return p; } /* 경기가 잡혀 있으면 감량만 살살 한다 */ if (left <= 1) return lastWeek(f, left);
  const P = POWER[f.force], W = f.want || {}, rest = Math.min(4, P[4] + (f.fat > P[5] ? 1 : 0) + (left === 2 && f.fat > 30 ? 1 : 0)), n = 6 - rest, days = [], got = {};
  for (let i = cutDays(f, left); i > 0 && days.length < n; i--) days.push("감량");
  if (b && drillList(f).length) for (let i = 0; i < (f.prac ?? 2) && days.length < n; i++) days.push(DRILL);
  const marks = Object.keys(W).filter(k => W[k] > 0), base = coachPlan(G, f).filter(d => !["휴식", "감량", DRILL, "영상 분석"].includes(d));
  /* 찍어 두고 못 한 능력치는 기다린 만큼 먼저 */
  const wait = k => 1 + Math.min(6, G.week - ((f.lt || {})[k] ?? G.week - 2)) * .5;
  while (days.length < n) {
    if (!marks.length) { days.push([...base, "스파링", base[0]][days.length % (base.length + 2)]); continue; }
    let top = null, best = -1; for (const d in TRAIN) {
      if (!TRAIN[d].up.length && d !== "특기" || d === "특기" && !f.sp || d === DRILL) continue;
      const up = upOf(f, d), all = up.reduce((s, k) => s + MARK[W[k] || 0], 0); let v = d === "특기" ? [0, 1.4, 2.6, 4.5][W["특기"] || 0] / (1 + (got["특기"] || 0) * 1.2) * .5 : 0;
      up.forEach(k => { const m = [0, 1.4, 2.6, 4.5][W[k] || 0] * (room(f, k) < 1 ? .05 : 1) * wait(k); v += m / (1 + (got[k] || 0) * 4) * MARK[W[k] || 0] / all * (d === "특기" ? .5 : 1); });
      if (v > best) { best = v; top = d; }
    }
    days.push(top); const up = upOf(f, top), all = up.reduce((s, k) => s + MARK[W[k] || 0], 0); up.forEach(k => got[k] = (got[k] || 0) + MARK[W[k] || 0] / all); if (top === "특기") got["특기"] = (got["특기"] || 0) + 1;
  }
  /* 같은 훈련이 이틀 붙지 않게 번갈아 놓고 쉬는 날을 끼운다 */
  const c = {}; days.forEach(d => c[d] = (c[d] || 0) + 1); const out = []; let last = null;
  for (let i = 0; i < 6; i++) { if (REST_AT[rest].includes(i)) { out.push("휴식"); last = null; continue; } const k = Object.keys(c).filter(d => c[d] > 0).sort((x, y) => (x === last) - (y === last) || c[y] - c[x])[0]; out.push(k); c[k]--; last = k; }
  return easePlan(f, out);
}
/* KO로 진 뒤 9주는 스파링 대신 영상을 본다 */
const replan = (G, f) => { if (f.abroad) { f.plan = [...SCHOOL[f.abroad.s].plan]; return; } if (f.auto) f.plan = autoPlan(G, f).map(d => d === "스파링" && koBan(G, f) ? "영상 분석" : d); };
const upOf = (f, d) => d === "특기" ? (f.sp && SPECIALTY[f.sp[0]][0] === "그래플링" ? TRAIN["주짓수"].up : TRAIN["킥"].up) : TRAIN[d].up;
/* 하루 훈련하다 다칠 확률 (무리한 곳이 없을 때) */
const dayRisk = (f, P, BC) => .0014 * P[2] * BC.risk * (1 + Math.max(0, f.fat - 45) / 22) * (.5 + f.hid["부상 위험"] / 20) * hurtMul(f);
/* 그날 곳마다 다칠 확률. 많이 쓴 곳, 쌓인 곳, 예전에 다쳐 약해진 곳일수록 크다 */
function zoneRisk(f, d, load, base) { const u = usedOf(f, d), all = ZK.reduce((s, z) => s + (u[ZONE[z]] || 0), 0), o = {}; if (all) ZK.forEach(z => { const x = u[ZONE[z]]; if (x) o[z] = base * (x / all * overMul(load[z]) + (f.weak[z] || 0) / 100); }); return o; }
/* 무리 때문에 그곳을 다칠 확률이 몇 배가 됐나. days 를 주면 그날들만, 아니면 한 주 전체 */
function overBy(f, plan, z, days) { const L = loadOf(f, plan), N = Object.fromEntries(ZK.map(k => [k, 0])); let a = 0, b = 0; (days || plan.map((_, i) => i)).forEach(i => { if (TRAIN[plan[i]].f <= 5) return; a += zoneRisk(f, plan[i], L[i], 1)[z] || 0; b += zoneRisk(f, plan[i], N, 1)[z] || 0; }); return b ? a / b : 1; }
/* 쌓인 경험치가 능력치가 되는 날 */
const growIn = G => GROW_EVERY - G.week % GROW_EVERY;
function growUp(G, f) {
  const X = f.xp || {}, L = []; for (const k in X) {
    if (k === "특기") { if (f.sp) { const a = Math.floor(f.sp[1]); f.sp[1] = Math.min(20, f.sp[1] + X[k]); if (Math.floor(f.sp[1]) > a) L.push([f.sp[0], a, a + 1]); } continue; }
    const a = Math.floor(f.at[k]); f.at[k] = Math.min(20, f.at[k] + X[k]); const b = Math.floor(f.at[k]); if (b > a) L.push([k, a, b]);
  }
  f.xp = {}; f.ups = L; f.upW = G.week; if (f.mine && L.length) news(G, `${f.name}, 한 달 훈련으로 ${L.map(x => `${x[0]} ${x[2]}`).join(", ")}`, "성장", f.id);
}
const hurtMul = f => f.tm.reduce((s, t) => s * ((TRAITS[t] || {}).hurt || 1), 1);
const safeCut = f => 1.5 + attr(f, "감량 능력") * .2; /* 마지막 주에 물로 뺄 수 있는 kg */

function growRate(G, f) {
  const a = f.age, m = a <= 22 ? 1.45 : a <= 25 ? 1.2 : a <= 28 ? .9 : a <= 31 ? .6 : .3;
  let g = m; if (f.gr === "대기만성") g = a <= 26 ? m * .7 : Math.max(m, .8) * 1.7; if (f.gr === "용두사미") g = m * (a <= 24 ? 1.6 : .5); if (f.gr === "칠전팔기" && f.streak < 0) g *= 2; if (f.gr === "일취월장" && a <= 22) g *= 2; if (f.gr === "권토중래" && f.back > 0) g *= 2.5; if (f.gr === "우공이산") g = Math.max(m, 1) * .7; if (f.gr === "외길인생") g *= .8;
  f.tm.forEach(t => g *= (TRAITS[t] || {}).grow || 1); if (f.mine) { if (mine(G).some(x => x !== f && x.tm.includes("살신성인"))) g *= 1.2; if (f.tm.includes("작심삼일")) { const n = G.week - (f.planW || 0); g *= n < 1 ? 2 : n > 3 ? .7 : 1; } }
  return g * moodGrow(f) * clamp((maxAt(f) - sumAt(f)) / 130, 0, 1.3) * (.6 + attr(f, "훈련 태도") * .04) * (.8 + f.hid["프로 의식"] * .02) * (f.tm.includes("형설지공") ? GYM[2].up : GYM[G.lv].up);
}
function train(G, f) {
  const BC = bodyCoach(G), BU = 1 + bossLv(G, "teach") * .06, BH = bossLv(G, "heal"), got = {}, P = POWER[f.force], hurt = f.inj.length > 0, rate = growRate(G, f), W = f.want || {}, X = f.xp = f.xp || {}, zr = {}, LD = loadOf(f, f.plan.map(d => d === "스파링" && koBan(G, f) ? "영상 분석" : d)), booked = busy(G, f.id); let danger = 0;
  f.plan.forEach((d, day) => {
    if (d === "스파링" && koBan(G, f)) d = "영상 분석"; const T = TRAIN[d]; if (hurt && d !== "휴식" && d !== "영상 분석" && !(d === "감량" && booked)) return; /* 다친 주에는 쉬거나 영상만 봄. 경기가 잡혀 있으면 감량은 함 */
    f.fat = clamp(f.fat + (T.f > 0 ? T.f * (1 - BH * .06) * BC.tire * P[2] * (1.25 - attr(f, "회복력") * .025) : T.f), 0, 100);
    const tired = f.fat > 85 ? .6 : f.fat > 70 ? .85 : f.fat > 50 ? .94 : 1;
    const tm = BU * (1 + (teachMul(G, d) - 1) * (f.gr === "청출어람" ? 2 : 1)) * (d === "스파링" && f.tm.includes("고군분투") ? .5 : 1); if (d === DRILL) practice(G, f);
    if (d === "특기" && f.sp && f.sp[1] < 20) X["특기"] = (X["특기"] || 0) + .035 * campUp(f) * rate * P[1] * tired * (W["특기"] ? 1 + W["특기"] * .15 : 1);
    /* 찍어 둔 능력치에 더 많이 배분한다 */
    const up = upOf(f, d), all = up.reduce((q, k) => q + MARK[W[k] || 0], 0);
    up.forEach(k => { const v = f.at[k] + (X[k] || 0), g = .2 * MARK[W[k] || 0] / all * tm * campUp(f) * colorUp(G, k) * pupUp(G, k) * rate * P[1] * tired * (v > 16 ? .4 : v > 13 ? .7 : 1.15) * clamp((room(f, k) - (X[k] || 0)) / 2, 0, 1) * (d === "특기" ? .5 : 1); X[k] = (X[k] || 0) + g; got[k] = (got[k] || 0) + g; if (W[k]) (f.lt = f.lt || {})[k] = G.week; });
    if (d === "감량") f.kg = +(Math.max(limitOf(f) - .3, f.kg - .38 * P[1])).toFixed(2);
    if (T.f > 5) { const o = zoneRisk(f, d, LD[day], dayRisk(f, P, BC) * (1 - BH * .2)); for (const z in o) { danger += o[z]; zr[z] = (zr[z] || 0) + o[z]; } }
  });
  /* 14를 넘긴 능력치는 안 쓰면 조금씩 무뎌진다 */
  ATTRS.forEach(k => { if (!got[k] && f.at[k] > 14 && !["침착함", "집중력", "투지", "공격성", "큰 경기", "피부"].includes(k)) f.at[k] -= .012; });
  if (hurt) f.fat = clamp(f.fat - 24, 0, 100); else f.fat = clamp(f.fat - 8 - f.fat * .35, 0, 100); /* 지칠수록 주말에 많이 풀린다 */
  if (!f.plan.includes("감량")) f.kg = +(f.kg + (f.base - f.kg) * .16).toFixed(2);
  f.gain = got; f.risk = danger; f.zr = zr; /* 곳마다 다칠 확률 */
  if (!hurt && rnd(G) < danger) {
    const r = rnd(G); let q = rnd(G) * danger; let part = Object.keys(zr).find(z => (q -= zr[z]) <= 0) || Object.keys(zr)[0]; /* 스파링하다 얼굴을, 뛰다가 발목을 다치기도 한다 */ const odd = rnd(G); if (f.plan.includes("스파링") && odd < .2) part = pick(G, ["코", "치아", "귀", "목"]); else if (odd > .9) part = "발목";
    const inj = makeInjury(G, f, part, r < .7 ? 0 : r < .95 ? 1 : 2, "훈련 중 다침"), book = G.books.find(b => b.a === f.id);
    if (book && f.trust < 60 && rnd(G) < .5) { f.secret = inj; G.ask.push({ k: "secret", f: f.id }); }
    else { f.inj.push(inj); G.ask.push({ k: "care", f: f.id, i: f.inj.length - 1 }); news(G, `${f.name}, 훈련 중 ${inj.name}. ${inj.weeks}주 진단입니다.`, "부상", f.id); }
  }
}
function makeInjury(G, f, part, g, why, side) {
  const e = INJURY[part].g[g]; side = side || (rnd(G) < .5 ? "왼" : "오른");
  return { part, g, name: e[0], side: ["어깨", "팔꿈치", "손", "정강이", "무릎", "종아리", "눈", "귀", "발목"].includes(part) ? side : "", weeks: e[1], fx: sideFx(e[2], side), re: e[3], af: e[4], afx: sideFx(e[5], side), op: !!e[6], why: why || INJURY[part].why, w: G.week, care: -1 };
}
/* 나아도 영영 돌아오지 않는 것: 빠진 이, 먼 눈 */
const lostOf = i => (INJURY[i.part] && INJURY[i.part].g[i.g ?? 0] || [])[7] || "";
/* 감독의 결정: 0 끝까지 쉬기, 1 빨리 복귀, 2 수술 */
const careInfo = (i, c, h = 0) => ({ weeks: Math.max(1, Math.round(INJURY[i.part].g[i.g][1] * CARE[c][1] * (1 - h))), re: Math.min(90, Math.round(i.re * CARE[c][2])), af: lostOf(i) ? 100 : Math.min(90, Math.round(i.af * CARE[c][3])), cost: CARE[c][4] });
function setCare(G, f, i, c) { const inj = f.inj[i], q = careInfo(inj, c, roomHeal(G)); if (!inj || inj.care >= 0) return; inj.care = c; inj.weeks = inj.tot = q.weeks; inj.re = q.re; inj.af = q.af; G.money -= q.cost; fitOffers(G, f); }
/* 다 나을 때까지의 전체 주 수와 나은 정도 0~1. 예전 저장에는 전체 주 수가 없어서 셈한다 */
const totOf = i => i.tot || Math.max(1, Math.round(INJURY[i.part].g[i.g][1] * CARE[Math.max(0, i.care)][1])), healOf = i => i.care < 0 ? 0 : clamp(1 - i.weeks / totOf(i), 0, 1);
/* ── 낫기 전에 나가기 ── 경기 날 4주까지 남은 부상만. 머리, 눈, 목 부상과 KO 회복 기간은 의사가 막는다 */
const docNo = i => i.part === "머리" || i.part === "두개골" || i.part === "후두부" || ["눈", "목"].includes(i.part) && i.g > 0;
const EARLY = 4, leftOn = (G, i, week) => i.weeks - (week - G.week);
const earlyNo = (G, f, week) => f.koW != null && week < f.koW + KO_BAN ? "KO" : f.inj.some(i => docNo(i) && leftOn(G, i, week) > 0) ? "머리" : f.inj.some(i => leftOn(G, i, week) > EARLY) ? "아직" : "";
/* 남은 주가 많을수록, 다시 다치기 쉬운 부상일수록 경기에서 같은 곳을 또 다친다 % */
const againP = (i, left) => left < 1 ? 0 : clamp(Math.round(15 + i.re * .6 + left * 10), 10, 90);
/* 선수가 받아들일 확률 %. 신뢰가 낮으면 거절한다 */
const earlyYes = f => clamp(Math.round((f.trust - 20) * 2.5 + (attr(f, "투지") - 10) * 3), 0, 100);
function earlyBook(G, o, left) {
  const f = F(G, o.a), week = G.week + Math.max(2, Math.max(0, ...f.inj.map(i => i.weeks)) - left); if (earlyNo(G, f, week)) return false;
  if (rnd(G) * 100 >= earlyYes(f)) { o.no = 1; f.trust = clamp(f.trust - 3, 0, 100); return false; } o.week = week; if (o.org === 2) { o.week = evUp(week); o.far = evCity(o.week); } accept(G, o); return true;
}
const sameAt = (f, x) => f.inj.findIndex(i => i.weeks > 0 && i.part === x.part && i.side === x.side);
/* 경기에서 몸에 남은 자국: { 이름: [몇 번, 마지막 주, 상대] } */
const markOn = (G, f, k, name) => { const m = f.mk = f.mk || {}, v = m[k] || [0]; m[k] = [v[0] + 1, G.week, name]; };
function heal(G, f) {
  f.inj = f.inj.filter(i => {
    if (f.mine && i.care < 0 && i.w === G.week) return true; /* 이번 주에 다쳐 아직 치료를 안 정한 부상은 줄이지 않는다 */
    if (--i.weeks > 0) return true;
    if (f.gr === "전화위복" && INJURY[i.part].g[i.g][1] >= 12) { ["침착함", "투지", "집중력"].forEach(k => f.at[k] = Math.min(20, f.at[k] + 2)); if (f.mine) news(G, `${f.name}, 긴 재활이 마음을 단단하게 만들었습니다. 침착함, 투지, 집중력 +2`, "성장", f.id); }
    f.weak[i.part] = i.re; f.old.push({ n: i.name, side: i.side, w: i.w, end: G.week, part: i.part, g: i.g, ...(i.by ? { by: i.by } : {}), ...(i.eye ? { eye: i.eye } : {}) }); if (f.old.length > 24) f.old.shift();
    if (rnd(G) * 100 < (lostOf(i) ? 100 : i.af) && (lostOf(i) || Object.keys(i.afx).length)) { for (const k in i.afx) f.at[k] = Math.max(1, f.at[k] + i.afx[k]); f.old[f.old.length - 1].left = i.afx; if (f.mine) news(G, `${f.name}의 ${j(i.name, "은/는")} 나았지만 ${lostOf(i) ? `되돌릴 수 없습니다. ${lostOf(i)}` : "후유증이 남았습니다"}${Object.keys(i.afx).length ? `. ${fxStr(i.afx)}` : ""}`, "부상", f.id); }
    else if (f.mine) news(G, `${j(f.name, "이/가")} ${i.name}에서 돌아왔습니다. 다시 다칠 확률 ${i.re}%`, "부상", f.id);
    return false;
  });
  for (const k in f.weak) { f.weak[k] -= .6; if (f.weak[k] <= 0) delete f.weak[k]; }
}
/* 평생 남는 것 한 줄: 돌아오지 않는 것 + 깎인 능력치 */
const leftStr = (i, fx = i.left || i.afx) => [lostOf(i), Object.keys(fx || {}).length ? fxStr(fx) : ""].filter(Boolean).join(". ") || "없음";
const fxStr = o => Object.entries(o).map(([k, v]) => `${k} ${v > 0 ? "+" : ""}${v}`).join(", ") || "없음";

/* 대전료: 출전료와 승리 수당 */
function purseOf(G, f, o, title) {
  const r = Math.min(rankOf(G, f), rankOf(G, o)); let s = f.org === 0 ? 90 : f.org === 2 ? r > 15 ? 1200 : 1400 + (16 - r) * 200 : r > 15 ? 320 : 380 + (16 - r) * 28; if (title) s = Math.max(s, f.org === 2 ? 10000 : 1100);
  return Math.round(s * (1 + f.pop / 200) * (f.tm.includes("인산인해") ? 1.25 : 1) * (title && f.mine ? 1 + reignPay(defN(G, f)) : 1) / 10) * 10;
}
/* 동네 선수: 실력이 좋을수록 점수도 높게 */
function local(G) { const v = ri(G, 0, 45); return { sum: 325 + v, org: 0, elo: Math.round(950 + v * 2.4 + ri(G, -12, 12)) }; }
/* 제안을 받아 둔 채 다쳤을 때: 경기 날을 다 나은 뒤로 미루고, 너무 오래 걸리면 제안이 사라진다. 낫기 전에 나가려면 앞당기기로만 */
function fitOffers(G, f) { const n = Math.max(0, ...f.inj.map(i => i.weeks)); if (n) G.offers = G.offers.filter(o => { if (o.a !== f.id || o.week - G.week >= n) return true; if (n > 8 || o.tag === "2주 전 대타") return false; o.week = G.week + n; if (o.org === 2) { o.week = evUp(o.week); o.far = evCity(o.week); } return true; }); }
const busy = (G, id) => G.books.some(b => b.a === id || b.b === id) || cardHeld(G, id);
function makeOffers(G) {
  G.offers = G.offers.filter(o => { const b = F(G, o.b); return b && !b.retired && !b.mine && o.until >= G.week && !busy(G, o.a) && !busy(G, o.b); });
  mine(G).forEach(f => {
    fitOffers(G, f);
    if (busy(G, f.id) || f.left < 1 || f.bow || f.abroad || banned(G, f) || G.offers.some(o => o.a === f.id)) return;
    const wait = Math.max(0, ...f.inj.map(i => i.weeks)); if (wait > 8) return;
    const org = f.org, champ = champIn(G, wcOf(f), org || 1), rk = rankOf(G, f), isC = isChamp(G, f);
    const pool = G.fs.filter(o => !o.mine && !o.retired && o.org === org && wcOf(o) === wcOf(f) && !o.inj.length && !busy(G, o.id) && G.week - o.last > 2 && koBan(G, o) < 4 && !isChamp(G, o) && !f.hist.slice(-2).some(h => h.id === o.id)).sort((a, b) => Math.abs(a.elo - f.elo) - Math.abs(b.elo - f.elo));
    const near = isC ? pool.sort((a, b) => b.elo - a.elo).slice(0, Math.max(2, 4 - Math.floor(defN(G, f) / 2))) : pool.slice(0, 9), out = [];
    const add = (o, wk, x = {}) => { if (o && !out.some(q => q.b === o.id)) { const p = Math.round(purseOf(G, f, o, x.title) * (x.mul || 1) / 10) * 10, wk1 = G.week + Math.max(wk + wait, koBan(G, f)), week = org === 2 ? evUp(wk1) : wk1; out.push({ a: f.id, b: o.id, week, show: p, win: p, until: G.week + 1, org, ...(org === 2 ? { far: evCity(week) } : {}), ...x }); } };
    const shot = hasShot(f); if (!isC && org && (shot || rk <= 4 && f.streak > 0) && champ && !champ.mine && !busy(G, champ.id)) add(champ, ri(G, 7, 9), { title: true, ...(shot ? { tag: "토너먼트 우승 도전권" } : {}) });
    /* 딱지는 진짜 실력 차로 붙인다. 실력 1 = 오버롤 7.5점 */
    const me = power(f), gap = new Map((isC ? near : near.concat(pool.slice(0, 18).filter(o => Math.abs(o.elo - f.elo) < 130))).map(o => [o, power(o) - me])), all = [...gap.keys()].sort((a, b) => gap.get(a) - gap.get(b)), up = all.filter(o => gap.get(o) >= .4 && gap.get(o) <= 2), dn = all.filter(o => gap.get(o) <= -.2 && gap.get(o) >= -1.8);
    const mid = o => Math.abs(gap.get(o)) < .4 ? { tag: "비슷한 상대", mul: 1.1 } : gap.get(o) > 0 ? { tag: "강한 상대", mul: 1.25 } : { tag: "해볼 만한 상대" };
    const hi = up.length ? pick(G, up) : all[all.length - 1], lo = dn.length ? pick(G, dn) : all.find(o => o !== hi);
    if (hi) add(hi, ri(G, 5, 8), { title: isC, ...mid(hi) }); if (lo) add(lo, ri(G, 4, 7), { title: isC, ...mid(lo) });
    const dare = G.fs.find(o => o.dare === f.id && !o.mine && !o.retired && o.org === org && wcOf(o) === wcOf(f) && !busy(G, o.id)); if (dare) add(dare, ri(G, 5, 8), { tag: "라이벌", mul: 1.3, title: isC });
    const hg = [...G.gyms].sort((a, b) => b.heat - a.heat)[0], hv = hg && hg.heat >= 30 && pool.filter(o => o.gym === hg.id && Math.abs(o.elo - f.elo) < 160)[0]; if (hv && rnd(G) < .5) add(hv, ri(G, 5, 8), { tag: "체육관 대결", mul: 1.25, title: isC });
    const riv = pool.find(o => o.rival || f.hist.some(h => h.id === o.id && h.r === "패")); if (riv && rnd(G) < .35) add(riv, ri(G, 5, 8), { tag: "라이벌", mul: 1.3, title: isC });
    else if (!wait && !koBan(G, f) && rnd(G) < .28 && !(org === 2 && G.week % 2)) add(pick(G, near), 2, { tag: "2주 전 대타", mul: 1.8, title: isC });
    const sg = tnSigned(G, f); G.offers.push(...(sg ? out.filter(o => o.week < sg.w[0] - TN_DRAW) : out)); /* 토너먼트를 신청했으면 추첨 전에 끝나는 경기만 */
  });
}
function accept(G, o) {
  const f = F(G, o.a), b = F(G, o.b); G.offers = G.offers.filter(x => x.a !== o.a && x.b !== o.b);
  if (b.dare === f.id) b.dare = 0; G.books.push({ ...o, id: G.nid++ }); f.camp = true; b.know = Math.max(b.know, 20); { const q = G.books[G.books.length - 1]; q.rep = { p: 0, n: [] }; scoutUp(G, q, b.know >= 60 ? 50 : 15); }
  news(G, `${dateStr(o.week)}, ${f.name} 대 ${o.title ? b.name + " 타이틀전이" : j(b.name, "이/가")} 잡혔습니다.`, "경기", f.id);
}
/* 영입 협상. 선수가 받아들이는 체육관 몫 % 상한 */
const askShare = (G, f) => Math.round(clamp(38 + bossLv(G, "deal") * 3 - (f.mine ? rankPull(G, f) : (power(f) - 9.5) * 4) + G.fame * .08 + G.lv * 3 + (f.mine ? (f.trust - 50) * .16 : 0) + (f.hid["충성심"] - 10) * .5 + f.tm.reduce((s, t) => s + ((TRAITS[t] || {}).ask || 0), 0) - (!f.mine && (f.gym || G.eye.some(e => e.f === f.id)) ? 3 : 0), 8, 48));
const rankPull = (G, f) => { const r = rankOf(G, f); return r === 0 ? 18 : r <= 5 ? 12 : r <= 15 ? 7 : Math.min(5, f.w); };
function negotiate(G, f, share, talk) {
  /* 부른 값을 내면 바로 계약한다. 너무 높게 부르면 선수도 값을 더 깎는다 */
  const max = Math.max(5, askShare(G, f) - (talk.off || 0)); if (share <= max) return { ok: true };
  talk.tries++; if (talk.tries >= 3) return { ok: false, end: true };
  const cut = share - max > 12 ? 3 : share - max > 5 ? 1 : 0; talk.off = (talk.off || 0) + cut; return { ok: false, cut, hint: Math.max(5, max - cut) };
}

/* AI 끼리의 대회 */
/* 한 번 싸우면 석 달에서 여섯 달을 쉬고, 준비된 선수부터 비슷한 상대와 붙인다. 얼마 전에 만난 상대는 되도록 피한다 */
const restOf = f => 13 + hash(f.id + "r" + f.last) * 14;
function aiPairs(G, org, n, skip = [], wc = 1, real = false) {
  const p = G.fs.filter(f => !f.mine && !f.retired && f.org === org && wcOf(f) === wc && !f.inj.length && !busy(G, f.id) && G.week - f.last > 8 && !koBan(G, f) && !skip.includes(f.id) && !isChamp(G, f)).sort((a, b) => b.elo - a.elo), out = [];
  for (let i = 0; i < n && p.length > 1; i++) { const R = p.filter(f => G.week - f.last > restOf(f)), a = R.length ? pick(G, R) : real ? pick(G, p) : null; if (!a) break; p.splice(p.indexOf(a), 1); let bi = 0, bd = 1e9; p.forEach((x, k) => { const d = Math.abs(x.elo - a.elo) + rnd(G) * 70 + (R.includes(x) ? 0 : 45) + (a.hist.slice(-4).some(h => h.id === x.id) ? 260 : 0); if (d < bd) { bd = d; bi = k; } }); const b = p.splice(bi, 1)[0]; out.push([a, b]); }
  return out;
}
function aiCard(G, org, n, skip = [], wc = 1, real = false) {
  return aiPairs(G, org, n, skip, wc, real).map(([a, b]) => { const R = (real ? autoFight : quickFight)(G, a, b, {}); record(G, a, b, R, {}); return { a, b, R }; });
}
/* ── 지난 경기 ── f.hist 는 최근 경기(우리 선수 40, 다른 선수 9). 거기서 밀려난 경기는 f.past 에 짧은 글자로 31 경기까지 남는다.
   한 경기 = 주,상대 번호,상대 이름,결과와 방법과 타이틀전,기술,라운드 × 1000 + 초[,숫자]. 경기 사이는 ; */
const PAST_R = ["패", "승", "무", "무효"], PAST_H = ["", "판정", "KO", "TKO", "서브미션", "실격"], PAST_MAX = 31;
const pastPack = h => { const c = s => String(s || "").replace(/[,;]/g, " "); return [h.w, h.id || 0, c(h.n), PAST_R.indexOf(h.r) + Math.max(0, PAST_H.indexOf(h.how)) * 4 + (h.title ? 24 : 0), c(h.by), (h.rd || 0) * 1000 + (h.t || 0), ...(h.s ? [h.s.join(".")] : [])].join(","); };
const pastOpen = x => { const [w, id, n, k, by, e, s] = x.split(","); return { w: +w, id: +id, n, r: PAST_R[k % 4], how: PAST_H[(k >> 2) % 6], title: k > 23, by, rd: Math.floor(e / 1000), t: e % 1000, ...(s ? { s: s.split(".").map(Number) } : {}) }; };
const pastPut = (f, L) => { f.past = [...(f.past ? f.past.split(";") : []), ...L.map(pastPack)].sort((a, b) => parseInt(a) - parseInt(b)).slice(-PAST_MAX).join(";"); };
/* 남아 있는 모든 경기, 오래된 것부터 */
const fightsOf = f => [...(f.past ? f.past.split(";").map(pastOpen) : []), ...f.hist].sort((a, b) => a.w - b.w);
/* 경기마다 더 남기는 것. t 는 끝난 초, s 는 끝까지 계산한 경기의 숫자: 맞힌 타격, 시도, 넘어뜨림, 시도, 다운시킴, 누른 시간. 앞 여섯이 나, 뒤 여섯이 상대 */
const pastNums = (R, i) => { const a = R.S[i], b = R.S[1 - i], six = (x, y) => [x.land, x.thrown, x.td, x.tdTry, y.kd, x.ctrl].map(v => Math.round(v || 0)); return { ...(R.how === "판정" ? {} : { t: clamp(Math.round(R.time), 1, 300) }), ...(a.land === undefined ? {} : { s: [...six(a, b), ...six(b, a)] }) }; };
/* 진 방법을 센다. f.lm = [KO와 TKO, 서브미션, 판정, 실격, 상대 실격으로 이김] */
const pastHow = (f, r, how) => { const i = r === "패" ? { KO: 0, TKO: 0, "서브미션": 1, "판정": 2, "실격": 3 }[how] : r === "승" && how === "실격" ? 4 : undefined; if (i === undefined) return; f.lm = f.lm || [0, 0, 0, 0, 0]; f.lm[i]++; };
/* 게임을 시작할 때 만들어 둔 자료로 지난 경기를 미리 채운다. L 은 { w, n, r, how, by, rd, t, title, s } 의 배열.
   w 는 주(시작 전이면 0 이하), n 은 상대 이름(id 로 줘도 된다), r 은 승 패 무 무효, how 는 판정 KO TKO 서브미션 실격. 나머지는 없어도 된다. 연승 연패(f.streak)가 비어 있으면 마지막 경기들로 채우고, 전적 숫자(f.w, f.l, f.d, f.ko, f.sub)는 건드리지 않는다 */
function pastLoad(G, f, L) {
  const R = L.filter(h => PAST_R.includes(h.r)).map(h => { const S = h.id ? [F(G, h.id)] : G.fs.filter(x => x !== f && x.name === h.n), o = S.length === 1 && S[0]; return { ...h, id: o ? o.id : 0, n: h.n || (o ? o.name : "") }; });
  R.forEach(h => pastHow(f, h.r, h.how)); pastPut(f, R); const A = fightsOf(f).reverse(), r = A.length && A[0].r, n = A.findIndex(h => h.r !== r); if (!f.streak && (r === "승" || r === "패")) f.streak = (n < 0 ? A.length : n) * (r === "승" ? 1 : -1);
}
/* 예전 저장은 한 번만 채운다. 상대의 기록과 지난 1년 경기 기록에 남은 것만 옮겨 적고, 없는 경기는 지어내지 않는다 */
function pastFix(G) {
  if (G.pastv) return; G.pastv = 1; const who = new Map(G.fs.map(f => [f.id, f])), has = new Map(G.fs.map(f => [f.id, new Set(f.hist.map(h => h.w + ":" + h.id))])), add = new Map();
  const put = (f, h) => { if (!f) return; const S = has.get(f.id), k = h.w + ":" + h.id; if (S.has(k)) return; S.add(k); add.set(f, [...(add.get(f) || []), h]); };
  G.fs.forEach(x => x.hist.forEach(h => put(who.get(h.id), { ...h, id: x.id, n: x.name, r: h.r === "승" ? "패" : h.r === "패" ? "승" : h.r })));
  (G.log || []).forEach(l => { const h = { w: l.w, how: l.how, by: l.by, rd: l.rd, title: !!l.t }; put(who.get(l.a), { ...h, id: l.b, n: l.m, r: "승" }); put(who.get(l.b), { ...h, id: l.a, n: l.n, r: "패" }); });
  add.forEach((L, f) => pastPut(f, L));
  G.fs.forEach(f => { if (!f.lm) fightsOf(f).forEach(h => pastHow(f, h.r, h.how)); });
}
function record(G, a, b, R, o) {
  const s = R.win === 0 ? 1 : R.win === 1 ? 0 : .5, e = 1 / (1 + 10 ** ((b.elo - a.elo) / 400)), k = (R.how === "판정" ? 42 : 54) * (a.mine || b.mine ? 1.2 : 1.5); /* 다른 선수들은 한 해 세 번쯤만 싸우는 만큼 한 경기가 크게 */
  const ch = o.title ? [a, b].find(f => isChamp(G, f)) : null, rg = ch ? reignOf(G, ch) : null;
  a.elo += k * (s - e); b.elo -= k * (s - e);
  [[a, b, 0], [b, a, 1]].forEach(([f, x, i]) => {
    const r = R.win < 0 ? "무" : R.win === i ? "승" : "패"; f.last = G.week;
    if (r === "승") { f.w++; f.streak = Math.max(0, f.streak) + 1; if (R.how === "KO" || R.how === "TKO") f.ko++; if (R.how === "서브미션") f.sub++; f.pop = clamp(f.pop + (R.how === "판정" ? 2 : 5) * (f.org ? 1.3 : .8) * (.6 + f.hid["스타성"] * .04) * (f.tm.includes("호사다마") ? 2 : 1) * (f.gr2 || !f.tm.includes("환골탈태") ? 1 : .6) + (o.title ? 12 : 0), 0, 100); }
    else if (r === "패") { f.l++; f.streak = Math.min(0, f.streak) - 1; f.pop = clamp(f.pop - 3, 0, 100); } else { f.d++; f.streak = 0; }
    f.hist.push({ id: x.id, n: x.name, r, how: R.how, by: R.by, rd: R.round, w: G.week, title: !!o.title, ...pastNums(R, i) }); if (f.hist.length > (f.mine ? 40 : 9)) pastPut(f, [f.hist.shift()]); pastHow(f, r, R.how);
    if (x.st === "사우스포") f.south++; f.kd += R.S[i].kd;
  });
  const lose = R.win === 0 ? b : R.win === 1 ? a : null; if (lose && headKO(R)) lose.koW = G.week; { const w = lose === b ? a : b; if (lose && w.tm.includes("환골탈태") && !w.gr2 && lose.org && (isChamp(G, lose) || rankOf(G, lose) <= 5)) { w.gr2 = 1; w.hid["스타성"] = Math.min(20, w.hid["스타성"] + 8); if (w.mine) news(G, `${w.name}, 하룻밤 사이 스타가 됐습니다. 스타성 +8`, "성장", w.id); } }
  logFight(G, a, b, R, o);
  if (o.title && R.win >= 0) { const w = R.win === 0 ? a : b; if (!isChamp(G, w)) { beltOf(G, w.org)[wcOf(w)] = w.id; const bk = w.org === 2 ? "wbelts" : "belts"; w[bk] = [...new Set([...(w[bk] || []), wcOf(w)])]; w.elo = Math.max(w.elo, lose.elo + 15); if (caresFor(G, wcOf(w))) news(G, `${wcName(w)} 새 ${w.org === 2 ? "세계 " : ""}챔피언이 탄생했습니다. ${w.name}!${w[bk].length > 1 ? ` ${w[bk].length}체급을 정복했습니다!` : ""}`, "벨트", w.id); } }
  if (ch) reignNote(G, ch, rg, a, b, R); if (o.title) { delete a.tshot; delete b.tshot; }
  if (lose && !lose.mine && !["판정", "실격"].includes(R.how) && rnd(G) < .4) lose.inj = [makeInjury(G, lose, R.how === "서브미션" ? "어깨" : "머리", rnd(G) < .8 ? 0 : 1)]; if (!a.mine && !b.mine) napeWorld(G, a, b, R);
}
/* 다친 AI 는 쉬기만 하면 나음 */
function worldWeek(G) {
  G.fs.forEach(f => { if (!f.mine && f.inj.length) heal(G, f); });
  evRun(G); for (let w = 0; w < WC.length; w++) { const org = (G.week + w) % 2; if (G.books.some(b => b.week === G.week && b.org === org && wcOf(F(G, b.a)) === w)) continue; const c = aiCard(G, org, 3, [], w); if (org === 1 && c.length) { const h = c.find(x => x.R.how !== "판정"); if (h && rnd(G) < (caresFor(G, w) ? .8 : .05)) { const [x, l] = h.R.win === 0 ? [h.a, h.b] : [h.b, h.a]; news(G, `${WC[w].n}: ${j(x.name, "이/가")} ${j(l.name, "을/를")} ${h.R.round}라운드 ${j(h.R.how, "으로/로")} 꺾었습니다.`, "단신", x.id); } }
  { const org = 1, ch = champIn(G, w, org); /* 세계 타이틀전은 번호 붙은 대회에서 (tourney.js) */
  if ((G.week + w * 5 + org * 9) % 21 === 0 && ch && !ch.mine && !ch.retired && !ch.inj.length && !busy(G, ch.id)) { const P = rosterOf(G, w, org).filter(f => f.id !== ch.id && !f.mine && !f.inj.length && !busy(G, f.id)), c = P.find(hasShot) || P.find(f => !ch.hist.slice(-2).some(h => h.id === f.id)); if (c) { const R = quickFight(G, ch, c, { title: true }); record(G, ch, c, R, { title: true }); if (isChamp(G, ch) && caresFor(G, w)) news(G, `${ch.name}, ${wcName(ch)} ${org === 2 ? "세계 " : ""}타이틀 방어 성공. 상대는 ${c.name}`, "벨트", ch.id); } } }
  /* 단체 승격: 동네에서 잘하면 국내로 */
  if (G.week % 4 === 0) { const a = G.fs.filter(f => !f.mine && !f.retired && f.org === 0 && wcOf(f) === w && !busy(G, f.id)).sort((x, y) => y.elo - x.elo)[0], b = national(G, w).filter(f => !f.mine && !isChamp(G, f) && !busy(G, f.id)).pop(); if (a && b && a.elo > b.elo - 60) { a.org = 1; a.elo = Math.max(a.elo, 1110); b.org = 0; b.elo = Math.min(b.elo, 1080); if (!a.gym) joinGym(G, a); } } }
  mine(G).forEach(f => { if (f.org === 0 && !busy(G, f.id) && (f.w - f.l >= 3 && f.elo > 1060) && !G.ask.some(a => a.k === "promo" && a.f === f.id)) G.ask.push({ k: "promo", f: f.id }); });
}
function yearEnd(G) {
  yearAward(G);
  G.fs.forEach(f => {
    if (f.retired) return; f.age++;
    const peak = 32 + (f.gr === "초지일관" ? 2 : f.gr === "대기만성" ? 2 : f.gr === "노당익장" ? 5 : 0);
    if (f.age > peak) ["순발력", "발놀림", "맷집", "회복력", "체력"].forEach(k => f.at[k] = Math.max(3, f.at[k] - .35 * (f.age - peak) * (.6 + rnd(G) * .8)));
    if (!f.mine) { const up = clamp((31 - f.age) * 3.2, 0, 26) * clamp((maxAt(f) - sumAt(f)) / 100, 0, 1.2) * (f.gym ? 1.05 : .9) * (f.gr === "일취월장" && f.age <= 22 ? 1.6 : f.gr === "대기만성" ? (f.age > 26 ? 1.5 : .8) : f.gr === "용두사미" ? (f.age < 25 ? 1.3 : .6) : 1); for (let i = 0; i < up; i++) { const k = pick(G, ATTRS); if (room(f, k) >= 1) f.at[k]++; } if (f.age >= 35 && rnd(G) < .3 + (f.age - 35) * .12 && !busy(G, f.id)) f.retired = true; }
    else if (f.age >= 35 && !busy(G, f.id) && !f.bow && rnd(G) < (f.age - 34) * .13) G.ask.push({ k: "retire", f: f.id });
  });
  let made = 0; for (let w = 0; w < WC.length; w++) {
  G.fs.forEach(f => { if (!f.mine && !f.retired && f.org === 0 && f.age >= 30 && wcOf(f) === w && !busy(G, f.id) && rnd(G) < .4) f.retired = true; });
  for (const org of [1, 2]) { const ch = champIn(G, w, org); if (!ch || ch.retired) { const n = rosterOf(G, w, org).find(f => !isChamp(G, f)); if (!n) continue; beltOf(G, org)[w] = n.id; if (caresFor(G, w)) news(G, `${WC[w].n} ${org === 2 ? "세계 " : ""}챔피언이 은퇴해 랭킹 1위 ${j(n.name, "이/가")} 벨트를 받았습니다.`, "벨트", n.id); } }
  const gone = G.fs.filter(f => !f.retired && f.org < 2 && wcOf(f) === w).length, add = Math.max(4, (w === 1 ? 52 : w > 2 ? 38 : 46) - gone, 11 - prospects(G, w).length); made += add;
  for (let i = 0; i < add; i++) G.fs.push(makeFighter(G, { sum: 325 + ri(G, 0, 40), age: ri(G, 18, 22), pot: rnd(G) < .15 ? ri(G, 16, 20) : ri(G, 6, 15), elo: 960 + ri(G, 0, 70), foreign: .2, wc: w }));
  while (national(G, w).length < (w > 2 ? 17 : 20)) { const a = G.fs.filter(f => !f.mine && !f.retired && f.org === 0 && wcOf(f) === w && !busy(G, f.id)).sort((x, y) => y.elo - x.elo)[0]; if (!a) break; a.org = 1; a.elo = Math.max(1110, a.elo); } }
  globeYear(G); worldFix(G); kidsYear(G); goalYear(G);
  /* 은퇴한 AI 는 기록에서 이름만 쓰므로 지움 */
  oldiesYear(G); const keep = new Set([...G.news.map(n => n.id), ...G.hall.map(h => h.f), ...G.oldies, ...(G.hurt || []).filter(h => h.ret || !h.end).map(h => h.f)]); G.fs = G.fs.filter(f => !f.retired || f.mine || keep.has(f.id));  G.offers = G.offers.filter(o => { const b = F(G, o.b); return b && !b.retired; });
  news(G, `새해입니다. 신인 ${made}명이 데뷔했습니다. 영입 화면에서 볼 수 있어요.`, "소식");
}
function retire(G, f) { G.spon = G.spon.filter(o => o.f !== f.id); f.deals = []; const bst = f.best || rankStr(G, f); vacate(G, f); f.retired = true; f.mine = false; f.end = G.week; G.hall.push({ f: f.id, n: f.name, w: f.w, l: f.l, d: f.d, ko: f.ko, sub: f.sub, best: bst, age: f.age, y: dateOf(G.week).y }); vacate(G, f); G.offers = G.offers.filter(o => o.a !== f.id); G.ask.push({ k: "bye", f: f.id }); }
function leave(G, f) { G.spon = G.spon.filter(o => o.f !== f.id); f.deals = []; f.mine = false; f.know = 80; f.rival = true; joinGym(G, f); G.offers = G.offers.filter(o => o.a !== f.id); news(G, `${j(f.name, "이/가")} 체육관을 떠났습니다. 이제 상대로 만날 수 있어요.`, "계약", f.id); }

/* 한 주 들어오고 나가는 돈 */
const weekly = G => ({ ...(roomSum(G) ? { "방 운영비": -roomSum(G) * ROOM_PAY } : {}), "관원 회비": Math.round(34 + G.fame * .75 + G.lv * 20 + (G.hallP || 0) * HALL_FEE), ...(G.kids ? { "유소년반": -kidCost(G) } : {}), ...(sponWeek(G) ? { "후원금": sponWeek(G) } : {}), "월세와 운영비": -GYM[G.lv].rent, ...(staffPay(G) ? { "코치 월급": -staffPay(G) } : {}), "선수 지원비": -mine(G).reduce((a, f) => a + (f.org === 2 ? 40 + Math.round(f.pop / 3) : f.org ? 12 + Math.round(f.pop / 5) : 2), 0), ...(G.boss && G.boss.study ? { "감독 공부": -STUDY[G.boss.study][1] } : {}), ...(G.loan > 0 ? { "빚 갚기": -Math.min(25, G.loan) } : {}) });
const todayFight = G => G.books.find(b => b.week === G.week);
/* 한 주 보내기. 결정할 일이나 경기가 있으면 화면이 먼저 막는다 */
function nextWeek(G) {
  if (G.over || todayFight(G) || G.ask.length) return false;
  staffFix(G); worldFix(G); mine(G).forEach(f => { replan(G, f); train(G, f); if (G.week % GROW_EVERY === 0) growUp(G, f); traitWeek(G, f); campWeek(G, f); heal(G, f); f.morale = clamp(f.morale + (62 + pupHeart(G) - f.morale) * .06, 0, 100); if (G.week - f.joined > 8 && f.trust < 90) f.trust += .12; });
  const m = weekly(G); let s = 0; for (const k in m) s += m[k]; if (G.loan > 0) G.loan = Math.max(0, G.loan - 25); G.money += s; G.income.push(Math.round(G.money)); if (G.income.length > 52) G.income.shift();
  G.week++; if (dateOf(G.week).w === 1) yearEnd(G); worldWeek(G); tnWeek(G); evWeek(G); if (G.week - G.mktW >= 8) freshStaff(G);
  mine(G).forEach(f => { const r = rankOf(G, f) - (f.org === 2 ? 100 : 0); if (f.bestN === undefined || r < f.bestN) { f.bestN = r; f.best = rankStr(G, f); } if (f.left < 1 && !busy(G, f.id) && !G.ask.some(a => a.k === "deal" && a.f === f.id)) G.ask.push({ k: "deal", f: f.id }); });
  if (G.loaned) shutWeek(G); else if (G.money < 0 && !G.ask.some(a => a.k === "broke")) G.ask.push({ k: "broke" });
  makeOffers(G); buzzWeek(G); gymWeek(G); daysWeek(G); globeWeek(G); talksWeek(G); kidsWeek(G); extraWeek(G); goalWeek(G); bossWeek(G); foeWeek(G); jobWeek(G); streetWeek(G); return true;
}
function takeLoan(G) { G.loaned = true; G.loan = 1200; G.money += 1000; }

/* 내 선수 경기 뒤 정산 */
function settle(G, b, R) {
  const f = F(G, b.a), o = F(G, b.b), won_ = R.win === 0, before = rankOf(G, f), rows = [], inj = [], odds = winP(f, o);
  const card = b.org === 2 ? evCard(G) : aiCard(G, b.org, 4, [f.id, o.id], wcOf(f), true), ev = evMine(G, b, f, o, R), hot = gymOf(G, o), pre = proPre(G, f, o, b); record(G, f, o, R, b); goalFight(G, b, R); f.retreat = 0; G.books = G.books.filter(x => x !== b); const rem = remEnd(G, b, R, f, o);
  const pay = Math.round((b.show + (won_ ? b.win : 0)) * (1 + BX(R.S[0], "purse") / 100)), cut = Math.round(pay * f.share / 100); rows.push([`대전료 ${won(pay)} 중 체육관 몫 ${f.share}%`, cut]); if (b.miss) { const p = -Math.round(b.show * .2 * f.share / 100); rows.push(["계체 실패 벌금", p]); }
  /* 대회 밤 상 3개 */
  const all = [{ a: f, b: o, R }, ...card], aw = [], bonus = [100, 500, 2000][b.org], W = x => x.R.win === 0 ? x.a : x.b;
  const kos = all.filter(x => x.R.how === "KO" || x.R.how === "TKO").sort((x, y) => y.R.wow - x.R.wow)[0], sub = all.filter(x => x.R.how === "서브미션").sort((x, y) => y.R.wow - x.R.wow)[0], best = [...all].sort((x, y) => y.R.war - x.R.war)[0];
  if (kos) aw.push(["오늘의 KO", [W(kos)]]); if (sub) aw.push(["오늘의 서브미션", [W(sub)]]); aw.push(["오늘의 명승부", [best.a, best.b]]);
  aw.forEach(([n, who]) => { if (who.includes(f)) { const c = Math.round(bonus * f.share / 100); rows.push([`${n} 보너스 ${won(bonus)} 중 ${f.share}%`, c]); f.pop = clamp(f.pop + 5, 0, 100); G.total.awards++; } });
  if (b.far > 0 && !b.paid) rows.push([`${CITY[b.far][0]} 원정 비용`, -TRIP[0][1]]);
  extraFight(G, b, R, rows); rows.forEach(r => G.money += r[1]);
  G.total[won_ ? "w" : R.win < 0 ? "d" : "l"]++; if (!b.tn) f.left--; f.camp = false; f.fat = clamp(f.fat + (b.tn && won_ ? TN_FAT : 35), 0, 100); f.kg = +(f.kg + (b.tn && won_ ? .4 : 2.5)).toFixed(1);
  f.morale = clamp(f.morale + (won_ ? 14 : R.win < 0 ? 0 : bossLv(G, "heart") ? -8.4 : -14), 0, 100); f.trust = clamp(f.trust + (won_ ? 6 : -2) + (R.towel ? 5 : 0), 0, 100); G.fame = clamp(G.fame + (won_ ? [1.2, 2.2, 3.5][b.org] * (b.tn && b.k < TN_BIG ? .35 : 1) + (b.title ? 8 * b.org : 0) : -.5), 0, 100);
  /* 부상 진단 */
  if (won_ && b.tag === "체육관 대결") { G.fame = clamp(G.fame + 1.5, 0, 100); rows.push(["체육관 대결 승리", 40]); G.money += 40; }
  if (b.brag && R.win === 1) f.morale = clamp(f.morale - 8, 0, 100); callEnd(G, b, R, f); koKeep(G, f, o, R); const nick = nickFight(G, b, R, f);
  if (R.win >= 0 && (b.title || won_ && !["판정", "실격"].includes(R.how) && rnd(G) < .5 || f.streak <= -2)) G.ask.push({ k: "after", f: f.id, r: won_ ? "승" : "패", g: hot ? hot.id : 0 });
  gradeNotes(G, R); kbAfter(f, R, b.org); bossFight(G, b, R, odds); if (f.drill) f.drill.guard = [];
  /* 낫기 전에 나간 경기: 같은 곳을 또 다치면 처음부터 다시 쉰다 */
  const again = []; f.inj.forEach((i, n) => { if (i.weeks < 1 || rnd(G) * 100 >= againP(i, i.weeks)) return; const x = makeInjury(G, f, i.part, i.g, "다 낫기 전에 경기에 나가 또 다침", i.side); x.re = Math.min(90, x.re + 15); x.af = Math.min(90, x.af + 15); x.by = o.name; if (i.eye) x.eye = i.eye; f.inj[n] = x; again.push(x); f.trust = clamp(f.trust - 5, 0, 100); G.ask.push({ k: "care", f: f.id, i: n }); });
  const s = R.S[0], hit = (part, p, sev, why, side, g) => { p += (f.weak[part] || 0) / 100; if (again.some(i => i.part === part)) return; if (inj.length < 3 && !inj.some(i => i.part === part) && rnd(G) < p) { const r = rnd(G) + sev, x = makeInjury(G, f, part, g ?? (r < .8 ? 0 : r < 1.35 ? 1 : 2), why, side); /* 덜 나은 바로 그곳은 위의 확률로만 또 다친다. 경기 중에 뼈가 나간 것만 예외 */ if (g == null && sameAt(f, x) >= 0) return; inj.push(x); } };
  const risk = (.6 + f.hid["부상 위험"] * .04) * hurtMul(f) * (1 - BX(R.S[0], "heal") / 100) * (b.tn && won_ ? TN_HURT : 1), koed = !won_ && (R.how === "KO" || R.how === "TKO");
  if (s.npG > 1) f.dis = { w: G.week, by: o.name }; if (s.npG >= 0) hit("후두부", 9, 0, NAPE_WHY, "", s.npG); s.bone.forEach(x => hit(x.part, 9, 0, BONE_WHY[x.part], x.side, x.g)); const foe = foeHurt(G, f, o, R); moreHurt(G, f, s, R.S[1], R, koed, risk, (part, g, why, side) => hit(part, 9, 0, why, side, g));
  if ((s.head > 30 || koed) && !inj.some(i => i.part === "두개골")) hit("머리", (koed ? .75 : (s.head - 30) / 160) * risk, koed ? .35 + refOf(R).hurt : 0); if (s.cut > 25) hit("눈가", s.cut / 90 * risk, s.cut / 160);
  if (s.leg > 30) hit("종아리", s.leg / 130 * risk, s.leg / 250, "", f.st === "사우스포" ? "오른" : "왼"); if (s.body > 30) hit("갈비", s.body / 170 * risk, s.body / 300);
  if (R.how === "서브미션" && !won_) hit(JOINT[R.by] || "어깨", JOINT[R.by] ? .4 : .1, 0);
  if (!s.brk && s.hands > 70) hit("손", .12 * risk, .1); if (s.checked > 2) hit("정강이", .06 * s.checked * risk, .1);
  const eye = s.eye === "왼쪽" ? "왼" : s.eye ? "오른" : ""; if (s.cut >= 1 && eye) markOn(G, f, eye + " 눈썹", o.name); if (s.leg > 35) markOn(G, f, (f.st === "사우스포" ? "오른" : "왼") + " 다리", o.name);
  inj.forEach(i => { i.by = o.name; if (i.part === "눈가" && eye) i.eye = eye; const n = sameAt(f, i); if (n >= 0) { /* 같은 곳이 두 줄이 되지 않게 */ f.inj[n] = i; G.ask.push({ k: "care", f: f.id, i: n }); } else { f.inj.push(i); G.ask.push({ k: "care", f: f.id, i: f.inj.length - 1 }); } });
  /* 머리 충격은 기록으로 남아 다운 5번마다 맷집이 깎임 */
  const k5 = Math.floor(f.kd / 5); if (k5 > (f.k5 || 0)) { f.at["맷집"] = Math.max(1, f.at["맷집"] - (k5 - (f.k5 || 0))); f.k5 = k5; news(G, `${f.name}, 통산 다운 ${f.kd}번. 맷집이 1 줄었습니다.${k5 >= 2 ? " 의사가 은퇴를 권합니다." : ""}`, "부상", f.id); }
  const grow = ["경기 운영", "침착함", "큰 경기"]; grow.forEach(k => f.at[k] = Math.min(20, f.at[k] + .22 * Math.min(1.2, growRate(G, f)))); o.know = Math.max(o.know, 85); if (o.cow === f.id) delete o.cow;
  if (R.win === 1 && f.hist.filter(h => h.id === o.id).length > 1) o.rival = true;
  const after = rankOf(G, f); news(G, `${f.name}, ${o.name}에게 ${R.win < 0 ? "무승부" : won_ ? `${R.round}라운드 ${R.how} 승` : `${R.round}라운드 ${R.how} 패`}${b.title && won_ ? ". 챔피언!" : ""}`, "경기", f.id);
  b.up = oddsOf(odds, R.win).k; const bz = buzzFight(G, f, o, b, R, aw), ox = oddsFx(G, f, odds, R), rp = fightReport(G, f, o, R, b); rows.push(...bz.rows); f.reps = [rp, ...(f.reps || [])].slice(0, 5); const tn = tnFight(G, b, R), nape = napeAfter(G, f, o, R); makeOffers(G); bz.to = f.fol; return { rows, nape, aw, foe, inj: again.concat(inj), before, after, card, bz, rp, ox, pre, nick, rem, tn, ev };
}

/* 스카우트: 아는 만큼 좁아지는 범위 */
function range(f, k) { const v = attr(f, k); if (f.know >= 95) return [v, v]; const w = Math.ceil((100 - f.know) / 100 * 11), lo = Math.round(v - w * hash(f.id + k)); return [clamp(lo, 1, 20), clamp(lo + w, 1, 20)]; }
const potStar = f => f.open ? clamp(Math.round(f.hid["잠재력"] / 4), 1, 5) : clamp(Math.round((f.hid["잠재력"] + (hash("p" + f.id) - .5) * 7 * (f.mine ? .6 : 1.2)) / 4), 1, 5);
/* 오버롤: 능력치 전체와 특기를 합친 점수. 20점에서 100점 */
const ovr = f => clamp(Math.round(45 + (power(f) - 10) * 7.5), 20, 100);
/* 잘 모르는 선수는 폭으로 보인다 */
const ovrRange = f => { const o = ovr(f), w = f.mine || f.know >= 95 ? 0 : Math.ceil((100 - f.know) * .15), a = clamp(o - Math.round(hash(f.id + "ovr") * w), 20, 100); return [a, clamp(a + w, 20, 100)]; };
const nowStar = f => clamp(Math.round((power(f) - 7) / 1.25), 1, 5);
function watch(G, f) { if (G.money < 30 || f.know >= 90) return false; G.money -= 30; f.know = Math.min(90, f.know + 40); const b = G.books.find(b => b.b === f.id); if (b) scoutUp(G, b, 35); return true; }
/* 같이 지내야 드러나는 특성 */
const seen = (G, f, i) => f.open && f.mine ? true : f.mine || f.know >= 90 ? (i === "g" ? f.mine && G.week - f.joined >= 26 : i === 0 ? true : f.mine && G.week - f.joined >= 12) : false;
const prospects = (G, w) => G.fs.filter(f => !f.mine && !f.retired && f.org === 0 && !f.gym && f.age <= 27 && (w === undefined || wcOf(f) === w) && !busy(G, f.id)).sort((a, b) => potStar(b) - potStar(a) || a.age - b.age).slice(0, 14).map(f => { if (bossLv(G, "eyes")) f.know = Math.max(f.know, 52); return f; });
