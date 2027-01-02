/* 체급, 라이벌 체육관, 이적, 기자회견, 상. 화면 없이도 돈다 */
const wcOf = f => f.wc ?? 1, limitOf = f => WC[wcOf(f)].kg, wcName = f => WC[wcOf(f)].n;
const champIn = (G, w, org = 1) => F(G, beltOf(G, org)[w]), isChamp = (G, f) => f.org > 0 && beltOf(G, f.org)[wcOf(f)] === f.id;
const setWc = (f, w) => { const d = WC[w].kg - limitOf(f); f.wc = w; f.kg = +(f.kg + d).toFixed(1); f.base = +(f.base + d).toFixed(1); if (WC[w].big) f.kg = f.base = Math.min(f.base, 114); };
const gymOf = (G, f) => f.mine ? { n: G.gym, id: 0, mine: 1 } : (G.gyms || []).find(g => g.id === f.gym) || null;
const gymName2 = (G, f) => { const g = gymOf(G, f); return g ? g.n : "무소속"; };
/* 성향에 맞는 체육관으로 */
function joinGym(G, f) {
  const k = f.style.includes("그래플러") ? (baseOf(f) === "레슬링" ? "레슬링" : "주짓수") : f.style.includes("타격가") ? "타격" : "균형", W = G.gyms.map(g => [g, (g.st === k ? 4 : 1) * (.5 + g.fame / 100)]);
  let q = rnd(G) * W.reduce((s, w) => s + w[1], 0); for (const [g, w] of W) { q -= w; if (q <= 0) { f.gym = g.id; return g; } } f.gym = W[0][0].id; return W[0][0];
}
/* 새 게임과 예전 저장 모두 여기서 빠진 것을 채운다 */
function worldFix(G) {
  if (!G.champs) { G.champs = [0, G.champ || 0, 0]; G.fs.forEach(f => { f.wc = f.wc ?? 1; if (!f.mine && f.hist.length > 14) f.hist = f.hist.slice(-14); }); }
  if (!G.gyms) G.gyms = GYMS.map((g, i) => ({ id: i + 1, n: g[0], st: g[1], boss: g[2], q: g[3], fame: g[4], heat: 0, w: 0, l: 0, t: 0 }));
  if (!G.yr) G.yr = { w: 0, l: 0, t: 0 }; G.eye = G.eye || []; G.log = G.log || []; G.trophy = G.trophy || [];
  for (const w of [0, 2]) if (!G.fs.some(f => wcOf(f) === w && !f.mine)) {
    for (let i = 0; i < 22; i++) G.fs.push(seedRecord(G, makeFighter(G, { ...local(G), wc: w }), 4));
    for (let i = 0; i < 22; i++) G.fs.push(seedRecord(G, makeFighter(G, { sum: 374 + i * 4.5 + ri(G, -8, 8), org: 1, elo: 1120 + i * 14 + ri(G, -8, 8), age: ri(G, 23, 34), foreign: .3, wc: w }), 14));
  }
  globeFix(G);
  /* 새로 생긴 능력치를 예전 선수에게 채운다 */
  G.fs.concat(G.cand || []).forEach(f => {
    const V = (STYLES[f.style] || STYLES["올라운더"]).v, has = ATTRS.filter(k => f.at[k] !== undefined); if (has.length === ATTRS.length) return;
    const up = has.reduce((s, k) => s + f.at[k] - V[ATTRS.indexOf(k)], 0) / has.length; /* 유형 평균보다 얼마나 나은 선수인지 */
    ATTR_NEW.forEach(k => { if (f.at[k] !== undefined) return; const i = ATTRS.indexOf(k); f.at[k] = clamp(Math.round(V[i] + (k === "피부" ? 0 : up) + (hash(f.id + k) - .5) * 5), 4, 17); if (f.cap) f.cap[i] = Math.min(20, Math.ceil(f.at[k] + 1 + hash(f.id + "cap" + k) * 5)); });
  });
  G.fs.forEach(f => { if (f.gym === undefined) { f.gym = 0; if (!f.mine && hash(f.id + "gym") < (f.org ? .92 : .22)) joinGym(G, f); } }); pastFix(G);
  return G;
}

/* 몸값 (만원) */
function valueOf(G, f) {
  const p = power(f), r = rankOf(G, f), v = Math.max(60, Math.max(0, p - 8.3) ** 2 * 115) * (f.age <= 24 ? 1.35 : f.age >= 31 ? .5 : 1) * (r <= 5 ? 1.7 : r <= 15 ? 1.25 : f.org ? 1 : .6);
  return Math.round(v / 10) * 10;
}
const feeOf = (G, f) => { const g = gymOf(G, f); return !g || g.mine ? 0 : Math.round(valueOf(G, f) * (1.15 + g.fame * .004) * (g.heat >= 40 ? 1.5 : 1) * (1 - bossLv(G, "deal") * .1) / 10) * 10; };
/* 이적 시장에 나온 선수: 챔피언과 경기가 잡힌 선수는 빠진다 */
const market = (G, w) => G.fs.filter(f => !f.mine && !f.retired && f.gym > 0 && wcOf(f) === w && f.age <= 33 && !isChamp(G, f) && !busy(G, f.id) && f.org < 2 && (f.org === 1 ? rankOf(G, f) > 5 || G.fame >= 45 : 1)).sort((a, b) => b.elo - a.elo).slice(0, 16);
const giveTo = (G, f, g) => { leave(G, f); f.gym = g.id; };
/* 라이벌 체육관이 우리 선수를 탐낸다 */
function poachWeek(G) {
  if (G.week - (G.poachW || 0) < 10 || G.ask.some(a => a.k === "poach")) return;
  const f = mine(G).find(f => !busy(G, f.id) && !f.tm.includes("일편단심") && G.week - f.joined > 16 && (f.org > 0 || f.pop > 15) && rnd(G) < .014 * clamp(1 + (60 - f.trust) / 40, .3, 2.5) * (f.left <= 1 ? 1.8 : 1)); if (!f) return;
  const g = pick(G, [...G.gyms].sort((a, b) => b.fame + b.heat - a.fame - a.heat).slice(0, 4)); G.poachW = G.week; G.ask.push({ k: "poach", f: f.id, g: g.id, fee: Math.round(valueOf(G, f) * (1 + g.fame * .004) / 10) * 10 });
}
const keepP = (G, f) => Math.round(clamp(10 + f.trust * .75 + f.hid["충성심"] * 1.6 + G.fame * .1, 10, 95));
/* 0 보낸다, 1 말로 붙잡는다, 2 몫을 내려 준다 */
function poachDo(G, a, c) {
  const f = F(G, a.f), g = G.gyms.find(g => g.id === a.g);
  if (c === 0) { G.money += a.fee; giveTo(G, f, g); g.heat = clamp(g.heat - 5, 0, 100); return `이적료 ${won(a.fee)}을 받았어요`; }
  if (c === 2) { f.share = Math.max(5, f.share - 8); f.left += 2; f.trust = clamp(f.trust + 6, 0, 100); g.heat = clamp(g.heat + 6, 0, 100); return `체육관 몫 ${f.share}%로 남기로 했어요`; }
  g.heat = clamp(g.heat + 10, 0, 100); if (rnd(G) * 100 < keepP(G, f)) { f.trust = clamp(f.trust + 3, 0, 100); return `${j(f.name, "이/가")} 남기로 했어요`; }
  const c2 = Math.round(a.fee * .5 / 10) * 10; G.money += c2; giveTo(G, f, g); return `${j(f.name, "이/가")} 떠났어요. 이적료는 절반만 받았어요`;
}
/* 신인을 두고 벌이는 경쟁 */
function eyeWeek(G) {
  G.eye = G.eye.filter(e => {
    const f = F(G, e.f); if (!f || f.mine || f.retired || f.gym) return false; if (e.until > G.week) return true;
    f.gym = e.g; const g = G.gyms.find(g => g.id === e.g); if (potStar(f) >= 4) news(G, `${g.n}, 신인 ${j(f.name, "을/를")} 데려갔습니다.`, "이적", f.id); return false;
  });
  if (G.eye.length < 4 && rnd(G) < .15) { const f = pick(G, prospects(G).slice(0, 14).filter(f => !G.eye.some(e => e.f === f.id) && !f.rival)); if (f) G.eye.push({ f: f.id, g: pick(G, G.gyms).id, until: G.week + ri(G, 3, 5) }); }
}
/* 체급 옮기기. 올리면 상대가 크고, 내리면 감량이 힘들다 */
const wcMove = (G, f, w) => { const gap = Math.abs(WC[w].kg - limitOf(f)), up = WC[w].kg > limitOf(f), base = +(up ? f.base + Math.max(2.8, gap * .4) : Math.max(f.base - Math.max(3, gap * .4), WC[w].kg + 4)).toFixed(1); return { up, base, cut: Math.max(0, base - WC[w].kg), can: Math.abs(WCO.indexOf(w) - WCO.indexOf(wcOf(f))) === 1 && !busy(G, f.id) && WC[w] }; };
function moveClass(G, f, w) {
  const m = wcMove(G, f, w); if (!m.can) return false; if (isChamp(G, f)) { vacate(G, f); news(G, `${f.name}, ${wcName(f)} 벨트를 내려놓았습니다.`, "벨트", f.id); }
  const old = wcName(f); f.wc = w; f.base = m.base; f.elo = f.elo - (m.up ? 45 : 15); f.moved = G.week; G.offers = G.offers.filter(o => o.a !== f.id); news(G, `${f.name}, ${old}에서 ${j(wcName(f), "으로/로")} 체급을 옮깁니다.`, "체급", f.id); makeOffers(G); return true;
}

/* AI 끼리의 경기를 빠르게 정한다. 보고 있는 체급만 진짜로 계산한다 */
function quickFight(G, a, b, o = {}) {
  const w = rnd(G) < 1 / (1 + Math.exp(-(power(a) - power(b) + (o.title ? .7 : 0)) * .62)) ? 0 : 1, W = w ? b : a, n = o.title ? 5 : 3, gr = W.style.includes("그래플러"), z = rnd(G), fin = z < .54, sub = fin && rnd(G) < (gr ? .6 : .12), rd = fin ? 1 + Math.floor(rnd(G) ** 1.2 * n) : n, t = fin ? ri(G, 20, 299) : 300;
  const how = !fin ? "판정" : sub ? "서브미션" : rnd(G) < .6 ? "KO" : "TKO", sp = W.sp && W.sp[0], by = !fin ? (rnd(G) < .72 ? "만장일치" : "스플릿") : sub ? (sp && SPECIALTY[sp][0] === "그래플링" && sp !== "싱글렉" ? sp : pick(G, ["뒤에서 목조르기", "암바", "길로틴", "어깨 조르기"])) : how === "TKO" && gr ? "파운딩" : sp && SPECIALTY[sp][0] === "타격" ? sp : pick(G, ["왼손 훅", "왼손 훅", "오른손 훅", "스트레이트", "스트레이트", "스트레이트", "오버핸드", "오버핸드", "오버핸드", "하이킥", "하이킥", "파운딩", "파운딩", "사커킥", "뛰어 밟기"]);
  const war = 70 + rnd(G) * 110, kd = how === "KO" ? 1 : 0; return { win: w, how, by, round: Math.min(rd, n), max: n, time: t, war, wow: fin ? (n - rd) * 300 + 300 - t + war + (["하이킥", "플라잉 니", "백스핀 엘보", ...DOWN_T].includes(by) ? 400 : 0) : 0, back: rnd(G) < .05, S: [{ kd: w ? kd : 0 }, { kd: w ? 0 : kd }] };
}
/* 경기마다 남기는 짧은 기록. 달과 해의 상을 여기서 뽑는다 */
function logFight(G, a, b, R, o) {
  const W = R.win === 1 ? b : a, L = R.win === 1 ? a : b, ga = gymOf(G, a), gb = gymOf(G, b);
  if (R.win >= 0) {
    [[W, "w"], [L, "l"]].forEach(([f, k]) => { const g = gymOf(G, f); if (g) (g.mine ? G.yr : g)[k]++; }); const g = gymOf(G, W); if (o.title && g) (g.mine ? G.yr : g).t++;
    if (g && !g.mine) g.fame = clamp(g.fame + (o.title ? 2 : .25), 15, 96); const gl = gymOf(G, L); if (gl && !gl.mine) gl.fame = clamp(gl.fame - .22, 15, 96);
    G.log.push({ w: G.week, a: W.id, n: W.name, b: L.id, m: L.name, g: W.mine ? 0 : W.gym || -1, how: R.how, by: R.by, rd: R.round, war: Math.round(R.war), wow: Math.round(R.wow || 0), t: o.title ? 1 : 0, o: a.org, c: wcOf(a), back: R.back ? 1 : 0, e: Math.round(L.elo), rk: W.first && G.week - W.first < 52 ? 1 : 0 });
    if (ga && gb && ga.mine !== gb.mine) { const r = ga.mine ? gb : ga; r.heat = clamp(r.heat + (W.mine ? 9 : 4), 0, 100); }
    /* 부진 뒤 재기 */
    L.low = Math.min(0, L.streak); if (W.streak >= 2 && (W.low || 0) <= -2) { W.cb = G.week; W.low = 0; }
  }
  [a, b].forEach(f => { f.first = f.first ?? (f.w + f.l + f.d <= 1 ? G.week : 0); }); G.log = G.log.filter(x => x.w > G.week - 53);
}
const ptsOf = x => (1 + (x.how !== "판정" ? .6 : 0) + x.t * 2) * [.7, 1.5, 2.6][x.o] * clamp(x.e / 1200, .7, 1.3);
function bestBy(L) { const P = {}; L.forEach(x => { const p = P[x.a] = P[x.a] || { id: x.a, n: x.n, g: x.g, p: 0, w: 0 }; p.p += ptsOf(x); p.w++; }); return Object.values(P).sort((a, b) => b.p - a.p); }
const cup = (G, n, who) => G.trophy.push({ y: dateOf(G.week).y, n, who });
/* 넉 주마다: 이달의 선수, 이달의 KO */
function monthAward(G) {
  const L = G.log.filter(x => x.w > G.week - 4 && x.o), A = bestBy(L)[0], K = L.filter(x => x.how === "KO" || x.how === "TKO").sort((a, b) => b.wow - a.wow)[0];
  [["이달의 선수", A && A.id, A && A.n], ["이달의 KO", K && K.a, K && K.n]].forEach(([n, id, name]) => { const f = id && F(G, id); if (!f) return; if (!f.mine) { if (n === "이달의 선수") news(G, `${n}: ${name}`, "상", id); return; } G.money += 60; f.pop = clamp(f.pop + 3, 0, 100); f.morale = clamp(f.morale + 5, 0, 100); cup(G, n, f.name); news(G, `${f.name}, ${n}! 상금 60만원`, "상", id); });
}
/* 한 해의 상 12개 */
function yearAward(G) {
  const y = dateOf(G.week - 1).y, L = G.log.filter(x => x.w > G.week - 53), N = L.filter(x => x.o), P = bestBy(N), out = [], inc = (f, k, v) => { if (!f) return; if (k in f.hid) f.hid[k] = Math.min(20, f.hid[k] + v); else f.at[k] = Math.min(20, f.at[k] + v); };
  const give = (n, id, name, fx, fn) => { const f = id && F(G, id), m = !!(f && f.mine) || id === -1; out.push({ n, who: name || "받은 사람 없음", mine: m, fx }); if (name && f && fn) fn(f); if (m) { G.trophy.push({ y, n, who: name }); G.fame = clamp(G.fame + 2, 0, 100); } };
  const top = P.find(p => p.w >= 3) || P[0], ro = bestBy(L.filter(x => x.rk)).find(p => p !== top), by = (A, k) => [...A].sort((a, b) => b[k] - a[k])[0], ko = by(N.filter(x => x.how === "KO" || x.how === "TKO"), "wow"), sb = by(N.filter(x => x.how === "서브미션"), "wow"), best = by(N, "war"), bk = by(N.filter(x => x.back), "war"), cash = f => { if (f.mine) G.money += 500; };
  give("올해의 선수", top && top.id, top && top.n, "스타성 +3", f => inc(f, "스타성", 3)); give("올해의 신인", ro && ro.id, ro && ro.n, "스타성 +2", f => inc(f, "스타성", 2));
  give("올해의 KO", ko && ko.a, ko && ko.n, "상금 500만원", cash); if (out[out.length - 1].mine) out[out.length - 1].clip = (kobOf(G, ko, "ko") || {}).clip; give("올해의 서브미션", sb && sb.a, sb && sb.n, "상금 500만원", cash); if (out[out.length - 1].mine) out[out.length - 1].clip = (kobOf(G, sb, "sub") || {}).clip;
  if (best) { const m = [best.a, best.b].map(i => F(G, i)).find(f => f && f.mine); give("올해의 경기", m ? m.id : best.a, `${best.n} 대 ${best.m}`, "두 선수 인기 +12", () => [best.a, best.b].forEach(i => { const f = F(G, i); if (f) f.pop = clamp(f.pop + 12, 0, 100); })); }
  const cb = G.fs.filter(f => !f.retired && f.cb > G.week - 53).sort((a, b) => b.elo - a.elo)[0]; give("올해의 재기", cb && cb.id, cb && cb.name, "투지 +1", f => inc(f, "투지", 1));
  give("올해의 역전", bk && bk.a, bk && bk.n, "큰 경기 +1", f => inc(f, "큰 경기", 1));
  const sp = mine(G).filter(f => (f.talkW || 0) > G.week - 53).sort((a, b) => b.pop - a.pop)[0], other = [...national(G), ...worldOf(G)].filter(f => !f.mine).sort((a, b) => b.hid["스타성"] + b.pop / 5 - a.hid["스타성"] - a.pop / 5)[0], sayer = sp && sp.pop >= 25 ? sp : other; give("올해의 한마디", sayer && sayer.id, sayer && sayer.name, "인기 +8", f => f.pop = clamp(f.pop + 8, 0, 100));
  const me = { ...G.yr, n: G.gym }, rt = g => g.w / Math.max(1, g.w + g.l), GR = [...G.gyms, me].filter(g => g.w + g.l >= (g === me ? 4 : 8)).sort((a, b) => rt(b) - rt(a)), bm = GR[0], sc = g => g.w * 3 - g.l + g.t * 10, bg = [...G.gyms, ...(mine(G).length >= 3 ? [me] : [])].sort((a, b) => sc(b) - sc(a))[0];
  give("올해의 감독", bm === me ? -1 : 0, bm && (bm === me ? "감독님" : bm.boss), "명성 +10"); if (bm === me) G.fame = clamp(G.fame + 10, 0, 100);
  give("올해의 체육관", bg === me ? -1 : 0, bg.n, "명성 +6"); if (bg === me) G.fame = clamp(G.fame + 6, 0, 100);
  const fd = mine(G).find(f => f.found && f.found <= 2 && P.some(p => p.id === f.id && p.w >= 3)); give("올해의 발굴", fd ? fd.id : 0, fd ? fd.name : pick(G, G.gyms).n, "명성 +4"); if (fd) G.fame = clamp(G.fame + 4, 0, 100);
  const ten = WC.flatMap((_, w) => [...national(G, w).slice(0, 10), ...worldOf(G, w).slice(0, 10)]).filter(f => f.mine); give("베스트 10", ten[0] ? ten[0].id : 0, ten.length ? ten.map(f => f.name).join(", ") : "우리 선수 없음", "후원 제안 +2"); ten.forEach(f => { sponOffer(G, f); sponOffer(G, f); });
  G.gyms.forEach(g => { g.w = g.l = g.t = 0; g.heat *= .7; }); G.yr = { w: 0, l: 0, t: 0 }; if (L.length > 20) G.ask.push({ k: "gala", y, L: out, our: out.some(x => x.clip) ? null : kobYear(G, y) });
}

/* 기자회견. 답마다 숫자가 정해져 있다 */
const PRESS = [
  { q: "상대가 더 강하다는 평가가 많습니다. 어떻게 보시나요?", if: (f, o) => o.elo > f.elo + 20 }, { q: "이번에는 쉬운 상대라는 말이 있습니다. 동의하시나요?", if: (f, o) => o.elo < f.elo - 20 },
  { q: "복수전입니다. 지난 패배에서 무엇이 달라졌나요?", if: (f, o) => f.hist.some(h => h.id === o.id && h.r === "패") }, { q: "두 체육관 사이가 좋지 않다는 소문이 있습니다.", if: (f, o, g) => g && g.heat >= 30 },
  { q: "벨트가 걸린 경기입니다. 잠은 잘 주무시나요?", if: (f, o, g, b) => b.title }, { q: "이번 경기, 어떤 그림을 그리고 계신가요?" }, { q: "상대 선수에게 한마디 하신다면?" }, { q: "팬들이 무엇을 기대하면 될까요?" }
];
const PSAY = [
  { n: "차분하게", t: "준비한 대로 하겠습니다. 말은 케이지에서 하죠.", fx: "침착함 +1" },
  { n: "상대를 존중", t: "좋은 선수입니다. 이겨야 진짜 인정받겠죠.", fx: "신뢰 +3, 체육관 사이 좋아짐" },
  { n: "자신 있게", t: "우리가 이깁니다. 준비는 끝났습니다.", fx: "사기 +10, 지면 사기 -8" },
  { n: "도발한다", t: "그 선수는 두 라운드도 못 버팁니다. 겁먹은 눈을 봤거든요.", fx: "인기 +6, 상대 침착함 -2, 공격성 +3" },
  { n: "라운드 예고", t: "2라운드 안에 끝냅니다. 시계를 보고 계세요.", fx: "맞히면 인기 2배, 틀리면 인기 -4" }
];
const spicyP = f => f.tm.includes("안하무인") ? 15 : 7;
function pressDo(G, b, c) {
  const f = F(G, b.a), o = F(G, b.b), g = gymOf(G, o); b.press = c + 1; const m = b.mind = { me: {}, op: {} }; let msg = "";
  if (c === 0) m.me["침착함"] = 1; if (c === 1) { f.trust = clamp(f.trust + 3, 0, 100); if (g) g.heat = clamp(g.heat - 8, 0, 100); } if (c === 2) { f.morale = clamp(f.morale + 10, 0, 100); b.brag = 1; }
  if (c === 3) { f.talkW = G.week; f.pop = clamp(f.pop + 6 * (f.tm.includes("안하무인") ? 1.8 : 1), 0, 100); if (g) g.heat = clamp(g.heat + 14, 0, 100); if (attr(o, "침착함") > 13 || o.tm.includes("마이동풍")) msg = `${j(o.name, "은/는")} 웃기만 했어요. 도발이 안 통했어요`; else { m.op["침착함"] = -2; m.op["공격성"] = 3; msg = `${j(o.name, "이/가")} 발끈했어요`; } if (rnd(G) * 100 < spicyP(f)) { G.money -= 60; msg += ". 말이 지나쳐 벌금 60만원을 냈어요"; } }
  if (c === 4) { f.talkW = G.week; b.call = 2; } if (f.tm.includes("마이동풍")) m.me = {}; return msg || `${PSAY[c].fx}`;
}
/* 경기 뒤 한마디 */
const AFTER = {
  "승": [["선수를 칭찬한다", "오늘은 이 친구의 밤입니다.", "신뢰 +5"], ["상대를 인정한다", "상대가 강해서 우리도 강해졌습니다.", "명성 +1, 체육관 사이 좋아짐"], ["다음 상대를 부른다", "랭킹 위쪽, 보고 있죠? 다음은 당신입니다.", "인기 +4, 윗순위 선수와 붙기 쉬워짐"]],
  "패": [["내 탓이라고 한다", "작전이 틀렸습니다. 제 책임입니다.", "신뢰 +8, 명성 -1"], ["다시 일어선다고 한다", "이 패배가 우리를 바꿀 겁니다.", "사기 +8"], ["선수를 꾸짖는다", "훈련한 걸 하나도 안 했습니다.", "신뢰 -6, 훈련 태도 +1"]]
};
function afterDo(G, a, c) {
  const f = F(G, a.f), g = G.gyms.find(g => g.id === a.g);
  if (a.r === "승") { if (c === 0) f.trust = clamp(f.trust + 5, 0, 100); if (c === 1) { G.fame = clamp(G.fame + 1, 0, 100); if (g) g.heat = clamp(g.heat - 10, 0, 100); } if (c === 2) { f.pop = clamp(f.pop + 4, 0, 100); f.talkW = G.week; const o = G.fs.filter(o => !o.mine && !o.retired && o.org === f.org && wcOf(o) === wcOf(f) && o.elo > f.elo && !isChamp(G, o) && !busy(G, o.id)).sort((x, y) => x.elo - y.elo)[2]; if (o) o.dare = f.id; } }
  else { if (c === 0) { f.trust = clamp(f.trust + 8, 0, 100); G.fame = Math.max(0, G.fame - 1); } if (c === 1) f.morale = clamp(f.morale + 8, 0, 100); if (c === 2) { f.trust = clamp(f.trust - 6, 0, 100); f.at["훈련 태도"] = Math.min(20, f.at["훈련 태도"] + 1); } }
}
/* 한 주가 지날 때 */
function gymWeek(G) {
  eyeWeek(G); poachWeek(G); G.gyms.forEach((g, i) => { g.heat = Math.max(0, g.heat - .25); g.fame += (GYMS[i][4] - g.fame) * .012; }); if (G.week % 4 === 0) monthAward(G);
  G.books.forEach(b => { const f = F(G, b.a); if (b.week - G.week === 1 && !b.press && (b.org || b.title || b.tag === "라이벌" || f.pop > 12) && !G.ask.some(a => a.k === "press")) { const o = F(G, b.b), g = gymOf(G, o), q = pressPick(G, f, o, g, b); G.ask.push({ k: "press", f: f.id, b: b.id, q }); } });
}
/* 특성 가운데 시간이 지나며 움직이는 것 */
function traitWeek(G, f) {
  f.wks = (f.wks || 0) + 1; f.idle = busy(G, f.id) ? 0 : (f.idle || 0) + 1; if (f.dream > 0) f.dream--; if (f.back > 0) f.back--;
  if (f.gr === "괄목상대" && !f.burst && f.wks > 12 && rnd(G) < .02) { f.burst = 1; const K = [...GROUPS["타격"], ...GROUPS["그래플링"]].sort((a, b) => f.at[b] - f.at[a]).slice(0, 3); K.forEach(k => { f.at[k] = Math.min(20, f.at[k] + 2); f.cap && (f.cap[ATTRS.indexOf(k)] = Math.max(f.cap[ATTRS.indexOf(k)], Math.ceil(f.at[k]))); }); news(G, `${f.name}, 어느 날 갑자기 눈을 떴습니다. ${K.join(", ")} +2`, "성장", f.id); }
  if (f.gr === "일장춘몽" && !f.burst && f.wks > 20 && rnd(G) < .03) { f.burst = 1; f.dream = 52; news(G, `${f.name}, 꿈같은 한 해가 시작됐습니다. 1년 동안 모든 능력치 +2`, "성장", f.id); }
  if (f.gr === "권토중래" && f.streak <= -3 && !(f.back > 0)) f.back = 52;
  if (f.tm.includes("호사다마") && G.week % 4 === 0 && rnd(G) < .1) messPick(G, f);
}
