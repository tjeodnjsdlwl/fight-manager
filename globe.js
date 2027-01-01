/* 세계 무대: 세계 단체와 벨트, 해외 원정, 시차. 화면 없이도 돈다 */
/* 도시와 몸시계 차이(시간). 하루의 반을 넘으면 반대쪽으로 센다 */
const CITY = [["서울", 0], ["도쿄", 0], ["시드니", 1], ["방콕", 2], ["아부다비", 5], ["라스베이거스", 7], ["파리", 8], ["런던", 9], ["뉴욕", 10], ["상파울루", 12]];
const worldOf = (G, w) => G.fs.filter(f => f.org === 2 && !f.retired && (w === undefined || wcOf(f) === w)).sort((a, b) => isChamp(G, b) - isChamp(G, a) || b.elo - a.elo);
const rosterOf = (G, w, org) => org === 2 ? worldOf(G, w) : national(G, w);
const beltOf = (G, org) => org === 2 ? G.wch || (G.wch = WC.map(() => 0)) : G.champs;
/* 벨트를 내려놓으면 다음 순위가 받는다 */
function vacate(G, f) { if (!isChamp(G, f)) return; const w = wcOf(f), n = rosterOf(G, w, f.org).find(x => x.id !== f.id); beltOf(G, f.org)[w] = n ? n.id : 0; }
const caresFor = (G, w) => mine(G).some(f => wcOf(f) === w);
/* 세계 선수: 실력 63에서 76쯤. 체육관은 외국이라 이적 시장에 안 나온다 */
function worldMan(G, w, i, young) { const c = pick(G, CITY.slice(1)), f = seedRecord(G, makeFighter(G, { sum: 455 + i * 5 + ri(G, -7, 7), org: 2, elo: 1420 + i * 18 + ri(G, -8, 8), age: young ? ri(G, 21, 25) : ri(G, 24, 33), pot: young ? ri(G, 13, 20) : undefined, foreign: 1, town: c[0], wc: w }), young ? 12 : 26, young ? 6 : 13); f.gym = 0; f.pop = 45 + i * 2; return f; }
const WORLD_N = 16;
/* 새 게임과 예전 저장에 세계 선수와 남은 체급을 채운다 */
function globeFix(G) {
  while (G.champs.length < WC.length) G.champs.push(0); beltOf(G, 2);
  for (let w = 3; w < WC.length; w++) if (!G.fs.some(f => wcOf(f) === w && !f.mine && f.org < 2)) {
    for (let i = 0; i < 20; i++) G.fs.push(seedRecord(G, makeFighter(G, { ...local(G), wc: w }), 4));
    for (let i = 0; i < 18; i++) G.fs.push(seedRecord(G, makeFighter(G, { sum: 374 + i * 5.4 + ri(G, -8, 8), org: 1, elo: 1120 + i * 17 + ri(G, -8, 8), age: ri(G, 23, 34), foreign: .3, wc: w }), 14));
  }
  for (let w = 0; w < WC.length; w++) {
    if (!worldOf(G, w).length) for (let i = 0; i < WORLD_N; i++) G.fs.push(worldMan(G, w, i));
    for (const org of [1, 2]) { const c = champIn(G, w, org); if (!c || c.retired || wcOf(c) !== w || c.org !== org) { const n = rosterOf(G, w, org)[0]; if (n) { beltOf(G, org)[w] = n.id; n.pop = Math.max(n.pop, org === 2 ? 85 : 60); } } }
  }
}
/* 세계 단체에서 부른다: 국내 챔피언이거나 3위 안에서 2연승 이상 */
const worldReady = (G, f) => f.org === 1 && !busy(G, f.id) && f.w - f.l >= 5 && (isChamp(G, f) || rankOf(G, f) <= 3 && f.streak >= 2) && G.week >= (f.wNo || 0);
function worldGo(G, f, yes) {
  if (!yes) { f.wNo = G.week + 26; f.trust = clamp(f.trust - 3, 0, 100); return "반년 뒤에 다시 연락이 와요. 신뢰 -3"; }
  vacate(G, f); f.org = 2; f.elo = Math.max(1420, Math.min(f.elo, 1560)); f.morale = clamp(f.morale + 12, 0, 100); G.offers = G.offers.filter(o => o.a !== f.id); f.deals = dealsOf(f); makeOffers(G);
  news(G, `${j(f.name, "이/가")} ${ORG[2]}에 진출했습니다. 이제 상대는 온 세계예요.`, "승격", f.id); return "세계 무대로 갑니다! 사기 +12";
}
/* 원정: 언제 떠날지에 따라 시차가 풀린다. [이름, 비용, 남는 시차 비율] */
const TRIP = [["경기 주에 떠나기로", 200, .25], ["2주 전에 떠나기로", 600, .12], ["3주 전에 떠나 현지 캠프를 차리기로", 1200, 0]];
const lagOf = (far, c) => Math.round(CITY[far][1] * TRIP[c][2]);
/* 원정이 경기에 주는 영향. 우리 쪽과 상대 쪽 */
function farFx(o, me, foe) {
  const m = {}, add = (k, v) => { if (v) m[k] = (m[k] || 0) + v; }; if (o.far === undefined) return m; const c = CITY[o.far][0];
  if (me.mine) { const l = lagOf(o.far, o.trip || 0); ["순발력", "체력", "집중력"].forEach(k => add(k, -l)); if (foe.town === c) add("침착함", -1); if (!o.far) add("투지", 2); }
  else { if (me.town === c) add("투지", 2); if (!o.far) { add("순발력", -1); add("체력", -1); } } return m;
}
function tripDo(G, b, c) { const f = F(G, b.a); b.trip = c; b.paid = 1; G.money -= TRIP[c][1]; if (c === 2) { f.retreat = Math.max(1, Math.min(3, b.week - G.week - 1)); f.away = b.far; b.camped = 1; } news(G, `${f.name}, ${CITY[b.far][0]} 원정 준비. ${TRIP[c][0]} 했습니다.`, "원정", f.id); }
/* 한 주가 지날 때 */
function globeWeek(G) {
  mine(G).forEach(f => { if (worldReady(G, f) && !G.ask.some(a => a.k === "world" && a.f === f.id)) G.ask.push({ k: "world", f: f.id }); });
  G.books.forEach(b => { if (b.far > 0 && !b.paid && !b.tripQ && b.week - G.week <= 4) { b.tripQ = 1; G.ask.push({ k: "trip", f: b.a, b: b.id }); } });
}
/* 해마다 세계 단체의 빈자리를 채우고, 국내에서 가장 센 선수가 올라간다 */
function globeYear(G) {
  for (let w = 0; w < WC.length; w++) {
    const up = national(G, w).filter(f => !f.mine && !isChamp(G, f) && !busy(G, f.id))[0], lo = worldOf(G, w).filter(f => !f.mine && !isChamp(G, f) && !busy(G, f.id)).pop();
    if (up && lo && power(up) > power(lo) - .4) { up.org = 2; up.elo = Math.max(up.elo, 1440); lo.org = 1; lo.elo = Math.min(lo.elo, 1340); }
    for (let n = worldOf(G, w).length; n < WORLD_N; n++) G.fs.push(worldMan(G, w, ri(G, 0, 9), 1));
  }
}
