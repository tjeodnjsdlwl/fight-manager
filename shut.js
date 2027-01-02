/* 문 닫기 예고. 문을 닫기 적어도 4주 전에는 꼭 알리고, 알린 적이 없으면 돈이 바닥나도 4주를 준다 */
const SHUT = { at: [12, 4, 1], min: 4, far: 16, boss: [12, 4, 1] };
/* 이대로 가면 몇 번째 주에 문을 닫나. 잡힌 경기 대전료는 넣고, 이겨야 받는 돈은 뺀다. 멀면 null */
function shutIn(G, far = SHUT.far) {
  if (G.over) return null;
  const W = weekly(G), pay = -(W["빚 갚기"] || 0); let base = pay, m = G.money, loan = G.loan || 0; for (const k in W) base += W[k];
  for (let k = 1; k <= far; k++) {
    m += shutPay(G, G.week + k - 1) + base - Math.min(25, loan); loan = Math.max(0, loan - 25);
    if (m < 0 && (!G.loaned || G.week + k - (G.shutW ?? G.week) >= SHUT.min)) return k;
  }
  return null;
}
const shutPay = (G, w) => G.books.filter(b => b.week === w).reduce((a, b) => { const f = F(G, b.a); return a + (f ? Math.round(b.show * f.share / 100) : 0); }, 0);
/* 앞으로 n주를 버티려면 모자라는 돈 */
function shutNeed(G, n = 12) { const W = weekly(G); let base = 0, m = G.money, low = 0; for (const k in W) base += W[k]; for (let k = 1; k <= n; k++) { m += shutPay(G, G.week + k - 1) + base; low = Math.min(low, m); } return Math.ceil(-low / 10) * 10; }
/* 매주: 문을 닫거나, 12주, 4주, 1주 전에 알린다. 경기는 보통 4~8주 뒤에 열려서 12주 전이어야 손쓸 수 있다 */
function shutWeek(G) {
  if (G.money < 0 && G.shutW != null && G.week - G.shutW >= SHUT.min) { G.over = true; news(G, "돈이 바닥났습니다. 체육관 문을 닫습니다.", "끝"); return; }
  const k = shutIn(G); if (k == null || k > 14) { G.shutW = null; G.shutL = 0; return; }
  const l = SHUT.at.filter(a => k <= a).length; if (!l) return;
  if (G.shutW == null) { G.shutW = G.week; G.shutL = 0; }
  if (l > (G.shutL || 0)) { G.shutL = l; if (!G.ask.some(a => a.k === "shut")) G.ask.push({ k: "shut" }); news(G, `이대로면 ${k}주 뒤 체육관 문을 닫습니다.`, "체육관"); }
}
/* 돈을 메울 길. 숫자는 모두 지금 값 */
function shutWays(G, left) {
  const L = [];
  mine(G).forEach(f => { const o = G.offers.filter(o => o.a === f.id && o.week - G.week < left).sort((a, b) => b.show - a.show)[0]; if (o) { const c = Math.round(o.show * f.share / 100); L.push({ t: `${f.name} 경기 잡기`, d: `${o.week - G.week}주 뒤 경기. 이기면 ${won(c + Math.round(o.win * f.share / 100))}`, v: `+${won(c)}`, go: "match" }); } });
  const s = G.spon.map(o => ({ o, f: F(G, o.f) })).filter(x => x.f).sort((a, b) => b.o.pay - a.o.pay)[0]; if (s) L.push({ t: `${s.f.name} 후원 받기`, d: `${s.o.b}의 제안`, v: `한 주 +${won(s.o.pay / 4)}`, go: "spon" });
  if (staffPay(G)) L.push({ t: "코치 월급 줄이기", d: `코치 ${G.staff.length}명. 모두 내보냈을 때`, v: `한 주 +${won(staffPay(G))}`, go: "staff" });
  const st = G.boss && G.boss.study ? STUDY[G.boss.study][1] : 0; if (st) L.push({ t: "감독 공부를 무료로 바꾸기", d: STUDY[G.boss.study][0], v: `한 주 +${won(st)}`, go: "gym" });
  return L;
}
