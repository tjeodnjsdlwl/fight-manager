/* 자동 시험: node 시험.js [해 수] [판 수] [부분 1~5, 비우면 전부] — 엔진만 불러 여러 해를 돌리고 균형을 본다 */
const fs = require("fs"), vm = require("vm"), path = require("path"), C = vm.createContext({ console, Math });
vm.runInContext(["data.js", "roster.js", "engine.js", "world.js", "camp.js", "report.js", "sim.js", "buzz.js", "days.js", "globe.js", "talks.js", "kids.js", "extra.js", "scene.js","real.js","rules.js", "shout.js", "combo.js", "boss.js"].map(f => fs.readFileSync(path.join(__dirname, f), "utf8")).join("\n") + ";globalThis.__run=" + run.toString(), C);
function run(years, games, part) {
  const G = newGame(77);
  if (!part || part === 1) {
  /* 1. 비슷한 실력끼리 1000경기 */
  const how = {}, by = {}; let land = 0, thrown = 0, sta = 0, ev = 0, n = 0, rds = 0, tdk = 0, tdt = 0;
  for (let i = 0; i < 1000; i++) { const s = 340 + (i % 5) * 35, a = makeFighter(G, { sum: s }), b = makeFighter(G, { sum: s }), R = autoFight(G, a, b, {}); how[R.how] = (how[R.how] || 0) + 1; if (R.how !== "판정") by[R.by] = (by[R.by] || 0) + 1; R.S.forEach(x => { land += x.land; thrown += x.thrown; sta += x.sta; tdk += x.td; tdt += x.tdTry; n++; }); rds += R.round; }
  console.log("승부", JSON.stringify(how)); console.log("끝낸 기술", JSON.stringify(Object.fromEntries(Object.entries(by).sort((a, b) => b[1] - a[1])))); console.log("적중률", (land / thrown * 100).toFixed(0) + "%", "라운드당 시도", (thrown / rds / 2).toFixed(1), "태클 성공", (tdk / tdt * 100).toFixed(0) + "%", "평균 라운드", (rds / 1000).toFixed(2), "끝날 때 체력", (sta / n).toFixed(0));
  }
  if (!part || part === 2) {
  /* 2. 유형별 승률 (총합 같음) */
  const st = Object.keys(STYLES), W = {}; st.forEach(a => { let w = 0, c = 0; st.forEach(b => { if (a !== b) for (let i = 0; i < 160; i++) { const R = autoFight(G, makeFighter(G, { style: a, spread: 6 }), makeFighter(G, { style: b, spread: 6 }), {}); w += R.win === 0 ? 1 : R.win < 0 ? .5 : 0; c++; } }); W[a] = Math.round(w / c * 100) + "%"; }); console.log("유형 승률", JSON.stringify(W));
  console.log(""); }
  if (!part || part === 5) { const SP = {}; Object.keys(SPECIALTY).forEach(k => { let w = 0; for (let i = 0; i < 300; i++) { const R = autoFight(G, makeFighter(G, { style: "외골수 " + (SPECIALTY[k][0] === "타격" ? "타격가" : "그래플러"), sp: k, spread: 6 }), makeFighter(G, { style: pick(G, ["올라운더", "타격가", "그래플러"]), spread: 6 }), {}); w += R.win === 0; } SP[k] = Math.round(w / 3); }); console.log("특기 승률", JSON.stringify(SP));
  }
  if (!part || part === 3) {
  /* 3. 능력치 차이 */
  for (const d of [15, 30, 60, 100]) { let w = 0; for (let i = 0; i < 400; i++) w += autoFight(G, makeFighter(G, { sum: 370 + d }), makeFighter(G, { sum: 370 }), {}).win === 0; console.log("총합 +" + d, Math.round(w / 4) + "%"); }
  }
  if (part && part !== 4) return;
  /* 4. 봇 감독이 여러 해 운영 */
  const out = []; for (let g = 0; g < games; g++) {
    const G = newGame(1000 + g * 97), log = { y1: 0, champ: 0, inj: 0, fights: 0, bust: 0, loan: 0, fighters: 1, sp: [0, 0, 0], s1: 0, sAll: 0, fol: 0 }; start(G, g % 3, "시험"); const f0 = mine(G)[0], s0 = sumAt(f0);
    for (let guard = 0; guard < years * 52 * 6 && G.week <= years * 52 && !G.over; guard++) {
      while (G.ask.length) { const a = G.ask.shift(), f = a.f && F(G, a.f); if (a.k === "care") { log.inj++; setCare(G, f, a.i, 0); } if (a.k === "secret") { f.inj.push(f.secret); f.secret = null; } if (a.k === "deal") { sign(G, f, Math.min(35, askShare(G, f)), 4); } if (a.k === "promo") { f.org = 1; f.elo = Math.max(f.elo, 1110); } if (a.k === "broke") { takeLoan(G); log.loan++; } if (a.k === "retire") retire(G, f); if (a.k === "poach") { log.poach = (log.poach || 0) + 1; poachDo(G, a, G.week % 3); } if (a.k === "press") { const b = G.books.find(b => b.id === a.b); if (b) pressDo(G, b, G.week % 5); } if (a.k === "after") afterDo(G, a, G.week % 3); if (a.k === "gala") log.gala = (log.gala || 0) + a.L.filter(x => x.mine).length; }
      const b = todayFight(G); if (b) { const f = F(G, b.a), o = F(G, b.b), R = autoFight(G, f, o, { ...b }); settle(G, b, R); log.fights++; if (isChamp(G, f) && !log.champ) log.champ = G.week; continue; }
      mine(G).forEach(f => { f.plan = coachPlan(G, f); if (!busy(G, f.id)) { const o = G.offers.filter(o => o.a === f.id && !f.inj.length).sort((x, y) => (y.title ? 1 : 0) - (x.title ? 1 : 0) || F(G, x.b).elo - F(G, y.b).elo)[0]; if (o) accept(G, o); } });
      [...G.spon].sort((x, y) => y.pay - x.pay).forEach(o => { if (G.spon.includes(o) && sponTake(G, o).ok) { log.sp[o.t]++; } }); const sw = sponWeek(G) * (G.week <= 52 ? 1 : 0); log.s1 += sw; log.sAll += sponWeek(G); mine(G).forEach(f => log.fol = Math.max(log.fol, folOf(f)));
      if (G.lv < 2 && G.money > GYM[G.lv + 1].cost + 400) { G.money -= GYM[G.lv + 1].cost; G.lv++; }
      if (mine(G).length < GYM[G.lv].slot) { const p = prospects(G)[0]; if (p) { sign(G, p, Math.min(30, askShare(G, p)), 4); log.fighters++; } }
      nextWeek(G); if (G.week === 53) { log.y1 = Math.round(G.money); log.grow = Math.round(sumAt(f0) - s0); }
    }
    out.push(`${g} ${G.over ? "망함 " + dateStr(G.week) : "생존"} 돈 ${Math.round(G.money)} 1년뒤 ${log.y1} 첫선수 +${log.grow} 경기 ${log.fights} (${G.total.w}승 ${G.total.l}패) 후원 ${log.sp} 첫해후원 ${log.s1} 전체 ${log.sAll} 끊김 ${G.brk || 0} 팔로워 ${folStr(log.fol)} 부상 ${log.inj} 빚 ${log.loan} 벨트 ${log.champ ? dateStr(log.champ) : "-"} 선수 ${log.fighters} 뺏기 ${log.poach || 0} 연말상 ${log.gala || 0} 트로피 ${G.trophy.length} 체육관 ${G.lv + 1} 저장 ${Math.round(JSON.stringify(G).length / 1024)}KB 총 ${G.fs.length}명 1위총합 ${Math.round(sumAt(national(G, 1)[0]))}`);
  }
  console.log(out.join("\n"));
}
C.__run(+(process.argv[2] || 5), +(process.argv[3] || 8), +(process.argv[4] || 0));
