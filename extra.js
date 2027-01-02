/* 작은 재미 여섯: 전담 지혈사, 반칙의 유혹, 약물 검사, 전설의 복귀, 다큐 촬영, 티셔츠. 화면 없이도 돈다 */
const CUTMAN = 80, FOUL_DQ = 5, FOUL_LEAK = 15, DOPE_W = 26, BAN_W = 104, DOCU_W = 8;
const DOPE_FX = { "체력": 2, "회복력": 2, "펀치력": 2 };
/* 경기 한 번에 검사받을 확률 % */
const testP = org => [8, 25, 45][org || 0];
const banned = (G, f) => f.ban > G.week;
/* ── 전설의 복귀 ── */
const bowPay = 3, BOW_LOW = 2;
/* 우리 제자, 그리고 지난해 은퇴한 다른 체육관의 강자 */
const ended = (G, f) => G.week - (f.end || 0), okBow = (G, f) => f && f.retired && !f.mine && !f.bowed && f.w >= 5 && f.age + ended(G, f) / 52 <= 45 && ended(G, f) >= 8 && ended(G, f) <= 208;
const legends = G => [...G.hall.filter(h => h.f && !h.bow).map(h => F(G, h.f)), ...(G.oldies || []).map(i => F(G, i))].filter(f => okBow(G, f));
const oldiesYear = G => { const L = G.fs.filter(f => f.retired && !f.mine && !f.end && f.org > 0 && f.w >= 12); L.forEach(f => f.end = G.week); G.oldies = [...(G.oldies || []), ...L.sort((a, b) => b.w - a.w).slice(0, 2).map(f => f.id)].slice(-5); };
const bowPow = f => power(f) - (f.bow ? 0 : BOW_LOW) + .3;
const bowFoe = (G, f) => G.fs.filter(o => !o.mine && !o.retired && o.org <= f.org && o.org >= f.org - 1 && wcOf(o) === wcOf(f) && !busy(G, o.id) && !o.inj.length && !isChamp(G, o)).sort((a, b) => Math.abs(power(a) - bowPow(f)) - Math.abs(power(b) - bowPow(f)))[0];
function bowGo(G, f) {
  const o = bowFoe(G, f); if (!o) return false; f.age += Math.floor((G.week - f.end) / 52); f.retired = false; if (!f.share) { sign(G, f, 10, 3); f.trust = 60; } f.mine = true; f.bow = f.bowed = 1; f.left = 3; f.inj = []; f.fat = 20; f.morale = 80; f.kg = f.base; f.camp = false; f.deals = f.deals || [];
  const p = Math.round(purseOf(G, f, o, false) * bowPay / 10) * 10; accept(G, { a: f.id, b: o.id, week: f.org === 2 ? evUp(G.week + 7) : G.week + 7, show: p, win: p, until: G.week + 1, org: f.org, tag: "전설의 복귀", ...(f.org === 2 ? { far: 0 } : {}) }); replan(G, f); return true;
}
/* 마지막 경기가 끝난 주에 다시 은퇴한다 */
function bowEnd(G, f) {
  const h = f.hist[f.hist.length - 1], old = G.hall.findIndex(x => x.f === f.id), best = old >= 0 ? G.hall[old].best : f.best; if (old >= 0) G.hall.splice(old, 1); f.bow = 0; f.best = best; retire(G, f); const n = G.hall[G.hall.length - 1]; n.bow = h && h.r === "승" ? 2 : 1;
  const w = h && h.r === "승"; G.fame = clamp(G.fame + (w ? 5 : 2), 0, 100); news(G, w ? `전설이 이기고 떠납니다. ${f.name}, 글러브를 매트에 내려놓았습니다. 명성 +5` : `${f.name}, 관중이 모두 일어서서 박수를 보냈습니다. 명성 +2`, "은퇴", f.id);
}
/* ── 티셔츠 ── */
const TEES = [[300, 300], [1000, 800], [3000, 2000]], TEE_PRICE = 2, TEE_W = 26; /* 장 수, 찍는 값 */
const teeRate = G => Math.round(mine(G).reduce((s, f) => s + f.pop * (f.streak > 1 ? 1.2 : f.streak < 0 ? .7 : 1) * (isChamp(G, f) ? 1.4 : 1), 0) * .42 + G.fame * .03);
const teeGuess = (G, i) => Math.min(TEES[i][0], teeRate(G) * TEE_W) * TEE_PRICE - TEES[i][1];
const teeOn = G => G.tee && G.tee.w < TEE_W;
function teeMake(G, id, i) { if (teeOn(G) || G.money < TEES[i][1]) return false; G.money -= TEES[i][1]; G.tee = { f: id, all: TEES[i][0], cost: TEES[i][1], n: TEES[i][0], sold: 0, w: 0, last: 0 }; news(G, `${F(G, id).name} 티셔츠 ${TEES[i][0].toLocaleString("ko")}장을 찍었습니다.`, "소식", id); return true; }
const teeGain = T => T.sold * TEE_PRICE - T.cost;
function teeWeek(G) {
  const T = G.tee; if (!T || !teeOn(G)) return; const f = F(G, T.f), was = T.n, s = Math.min(T.n, Math.max(0, Math.round(teeRate(G) * (f && f.mine ? 1 : .5) * (.7 + rnd(G) * .6)))); T.n -= s; T.sold += s; T.last = s; T.w++; G.money += s * TEE_PRICE;
  if (was && !T.n) news(G, `티셔츠 ${T.all.toLocaleString("ko")}장이 다 팔렸습니다! 손익 +${won(teeGain(T))}`, "소식"); else if (T.w >= TEE_W && T.n) news(G, `유행이 지나 티셔츠 ${T.n.toLocaleString("ko")}장이 창고에 남았습니다. 손익 ${won(teeGain(T))}`, "소식");
}
/* ── 경기 뒤: 검사, 반칙 소문, 지혈사 값 ── */
function extraFight(G, b, R, rows) {
  const f = F(G, b.a); if (b.cutman) rows.push(["전담 지혈사", -CUTMAN]); f.leak = 0;
  if (R.foul === 1 && R.how !== "실격" && rnd(G) * 100 < FOUL_LEAK) { G.fame = clamp(G.fame - 6, 0, 100); news(G, `느린 화면에 반칙이 잡혔습니다. ${f.name} 측이 고개를 숙였습니다. 명성 -6`, "사고", f.id); }
  if (R.how === "실격" && R.win === 1 && R.by !== NAPE_T) { G.fame = clamp(G.fame - 5, 0, 100); f.trust = clamp(f.trust - 5, 0, 100); }
  if (rnd(G) * 100 >= testP(b.org)) return;
  if (!(f.dope > 0)) { f.trust = clamp(f.trust + 5, 0, 100); news(G, `${f.name}, 약물 검사를 깨끗하게 통과했습니다. 신뢰 +5`, "검사", f.id); return; }
  f.ban = G.week + BAN_W; f.dope = 0; f.deals = []; G.spon = G.spon.filter(o => o.f !== f.id); f.trust = clamp(f.trust - 10, 0, 100); f.morale = clamp(f.morale - 30, 0, 100); f.pop = Math.round(f.pop * .5); G.fame = clamp(G.fame - 15, 0, 100); if (isChamp(G, f)) vacate(G, f); G.offers = G.offers.filter(o => o.a !== f.id);
  news(G, `${f.name}, 약물 검사에서 걸렸습니다. 2년 출전 정지. 명성 -15, 후원이 모두 끊겼습니다.`, "검사", f.id); G.ask.push({ k: "caught", f: f.id });
}
/* ── 한 주에 한 번: 찾아오는 일 ── */
function extraWeek(G) {
  [...mine(G)].forEach(f => {
    if (f.dope > 0) f.dope--; if (f.bow && !busy(G, f.id)) { bowEnd(G, f); return; }
    if (f.docu > 0 && !--f.docu) { const v = Math.max(4, Math.round(f.pop * (f.docuK === 2 ? .2 : .4))); f.pop = clamp(f.pop + v, 0, 100); news(G, `${f.name} 다큐가 방송을 탔습니다. 인기 +${v}`, "방송", f.id); }
  });
  teeWeek(G); if (G.ask.length) return; const M = mine(G).filter(f => !f.bow), S = G.seen = G.seen || {}, gap = k => G.week - (S[k] ?? -20), go = (k, f, x) => { S[k] = G.week; G.ask.push({ k, f: f.id, ...x }); };
  const star = [...M].sort((a, b) => b.pop - a.pop)[0], L = legends(G);
  if (L.length && gap("legend") > 40 && rnd(G) < .035) { const f = pick(G, L); if (bowFoe(G, f)) return go("legend", f); }
  if (star && (star.pop >= 22 || isChamp(G, star)) && !(star.docu > 0) && !banned(G, star) && gap("docu") > 60 && rnd(G) < .05) return go("docu", star);
  const T = M.filter(f => !(f.dope > 0) && !banned(G, f)); if (T.length && G.week > 12 && gap("supp") > 45 && rnd(G) < .035) return go("supp", pick(G, T));
}
function suppDo(G, f, c) {
  const up = (k, v) => f[k] = clamp(f[k] + v, 0, 100); let r;
  if (c === 0) { up("trust", 3); G.fame = clamp(G.fame + 1, 0, 100); r = "쓰레기통에 버렸습니다. 신뢰 +3, 명성 +1"; }
  else if (c === 1) { G.money -= 60; if (rnd(G) < .7) { up("trust", 5); r = "금지 성분이 나왔습니다. 큰일 날 뻔했어요. 신뢰 +5"; } else { f.at["회복력"] = Math.min(20, f.at["회복력"] + .8); f.at["체력"] = Math.min(20, f.at["체력"] + .4); r = "깨끗한 약이었습니다. 회복력 +0.8, 체력 +0.4"; } }
  else { f.dope = DOPE_W; r = `먹기 시작했습니다. ${DOPE_W}주 동안 체력, 회복력, 펀치력 +2`; }
  if (c < 2) news(G, `${f.name}, 수상한 영양제. ${r}`, "소식", f.id); return r;
}
function docuDo(G, f, c) { if (c === 1) { f.at["집중력"] = Math.min(20, f.at["집중력"] + .5); return "카메라를 돌려보냈습니다. 집중력 +0.5"; } f.docu = DOCU_W; f.docuK = c; f.leak = c === 2 ? 3 : 10; if (c === 2) G.money -= 200; news(G, `${f.name}의 하루를 담는 다큐 촬영이 시작됐습니다. ${DOCU_W}주 뒤 방송됩니다.`, "방송", f.id); return "촬영 팀이 새벽부터 따라다닙니다"; }
function legendDo(G, f, c) {
  const h = G.hall.find(x => x.f === f.id); if (c === 0) return bowGo(G, f) ? "마지막 경기를 잡았습니다. 7주 뒤예요" : "맞는 상대를 찾지 못했습니다"; f.bowed = 1; if (h) h.bow = 1;
  if (c === 1) { mine(G).forEach(x => x.at["침착함"] = Math.min(20, x.at["침착함"] + .5)); return "후배들 스파링을 맡겼습니다. 우리 선수 모두 침착함 +0.5"; } G.fame = clamp(G.fame + 2, 0, 100); return "해설 자리에 앉았습니다. 우리 체육관 이야기를 자주 해요. 명성 +2";
}
/* ── 반칙의 유혹: 지고 있을 때 라운드 사이에 한 번 ── */
function foulTempt(G, R) { if (R.foul !== undefined || !R.round || R.over) return false; if (R.edge >= 0 || R.round >= R.max) return false; R.foul = rnd(G) < .4 ? 0 : -1; return R.foul === 0; }
function foulDo(G, R, yes) {
  const f = R.S[0].f; if (!yes) { R.foul = 2; f.trust = clamp(f.trust + 2, 0, 100); return "깨끗하게 싸웁니다. 신뢰 +2"; } R.foul = 1;
  if (rnd(G) * 100 < FOUL_DQ) { finish(R, 1, "실격", "눈 찌르기"); finishInfo(R, 300); return "심판이 봤습니다. 실격입니다"; }
  const s = R.S[1].s; ["펀치 정확도", "킥 정확도", "가드", "카운터"].forEach(k => s[k] = Math.max(1, s[k] - 3)); return "상대가 눈을 자꾸 비빕니다. 정확도, 가드, 카운터 -3";
}
