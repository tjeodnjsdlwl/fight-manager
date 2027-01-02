/* 리매치 신청과 챔피언 방어 기록. 화면 없이도 돈다 */
const REM = [{ t: "그냥 신청한다", d: "보통 조건으로 물어봐요", p: 0, mul: 1 }, { t: "우리 대전료를 30% 양보한다", d: "그만큼 상대가 더 받아요", p: 24, mul: .7 }, { t: "상대 도시에서 붙는다", d: "우리 침착함과 집중력 -1, 상대 투지 +2", p: 32, mul: 1, away: 1 }];
const REM_WAIT = 6, REM_OLD = 104;
/* 지금 다시 붙자고 할 수 있는 상대: 마지막으로 만났을 때 진 사람 */
function remFoes(G, f) {
  if (busy(G, f.id) || f.left < 1 || f.bow || f.abroad || banned(G, f) || f.inj.some(i => i.weeks > 8)) return []; const met = new Set(), out = [];
  for (const h of fightsOf(f).reverse()) { if (!h.id || met.has(h.id)) continue; met.add(h.id); const o = F(G, h.id); if (h.r !== "패" || G.week - h.w > REM_OLD || h.w < 1 || !o || o.mine || o.retired || o.org !== f.org || wcOf(o) !== wcOf(f) || busy(G, o.id) || o.inj.some(i => i.weeks > 12)) continue; out.push({ o, h, no: remNo(G, f, o) }); if (out.length > 1) break; }
  return out;
}
const remLog = (f, o) => (f.rem || {})[o.id] || { w: -99, n: 0 };
const remNo = (G, f, o) => { const l = G.week - remLog(f, o).w; return l < REM_WAIT ? `거절당했어요. ${REM_WAIT - l}주 뒤에 다시 물어볼 수 있어요` : isChamp(G, o) && rankOf(G, f) > 5 ? "상대가 챔피언이에요. 랭킹 5위 안에 들면 신청할 수 있어요" : ""; };
/* 받아들일 확률 %. 우리가 셀수록, 인기가 있을수록, 아슬아슬하게 진 경기일수록 높다 */
const remP = (G, f, o, h, c) => clamp(Math.round(34 + clamp((f.elo - o.elo) * .05, -18, 18) + f.pop * .15 + (h.how === "판정" ? 10 : 0) + (o.dare === f.id ? 25 : 0) - (isChamp(G, o) ? 12 : 0) - remLog(f, o).n * 6 + REM[c].p), 3, 92);
function remAsk(G, f, id, c) {
  const x = remFoes(G, f).find(x => x.o.id === id); if (!x || x.no) return false; const o = x.o, C = REM[c], p = remP(G, f, o, x.h, c);
  if (rnd(G) * 100 >= p) { f.rem = { ...(f.rem || {}), [o.id]: { w: G.week, n: remLog(f, o).n + 1 } }; news(G, `${o.name}, ${f.name}의 리매치 신청을 거절했습니다.`, "경기", f.id); return false; }
  const title = isChamp(G, o) || isChamp(G, f), week = G.week + Math.max(ri(G, 5, 8) + Math.max(0, ...f.inj.map(i => i.weeks), ...o.inj.map(i => i.weeks)), koBan(G, f), koBan(G, o)), wk = f.org === 2 ? evUp(week) : week, pay = Math.round(purseOf(G, f, o, title) * C.mul / 10) * 10, home = CITY.findIndex(c => c[0] === o.town);
  if (f.rem) delete f.rem[o.id];
  accept(G, { a: f.id, b: o.id, week: wk, show: pay, win: pay, until: G.week, org: f.org, tag: "리매치", rem: 1, ...(title ? { title: true } : {}), ...(f.org === 2 ? { far: !C.away ? evCity(wk) : home > 0 ? home : ri(G, 1, CITY.length - 1) } : {}), ...(C.away ? { away: 1 } : {}) }); return true;
}
/* 갚으면 크게 오르고, 또 지면 더 크게 내려간다 */
function remEnd(G, b, R, f, o) {
  if (!b.rem || R.win < 0) return null; const w = R.win === 0, k = (x, v) => { const a = Math.round(f[x]); f[x] = clamp(f[x] + v, 0, 100); return Math.round(f[x]) - a; }, m = k("morale", w ? 12 : -10), p = k("pop", w ? 8 : -5), t = k("trust", w ? 4 : -3);
  news(G, w ? `${f.name}, ${o.name}에게 빚을 갚았습니다. 사기 +${m}, 인기 +${p}` : `${f.name}, ${o.name}에게 또 졌습니다. 사기 ${m}, 인기 ${p}`, "경기", f.id); return { w, m, p, t };
}

/* ── 챔피언 방어 ── f.reign = { org, wc, w0: 벨트를 찬 주, L: [물리친 도전자] } */
const REIGN_PAY = .15, REIGN_TOP = 6;
function reignOf(G, f) {
  if (!f || !isChamp(G, f)) return null; const r = f.reign; if (r && r.org === f.org && r.wc === wcOf(f)) return r;
  const T = []; for (const h of fightsOf(f).reverse()) { if (!h.title) continue; if (h.r === "패") break; T.unshift(h); } /* 예전 저장은 지난 타이틀전에서 찾는다 */
  return f.reign = { org: f.org, wc: wcOf(f), w0: T.length ? T[0].w : G.week, L: T.slice(1).map(h => ({ id: h.id, n: h.n, w: h.w, how: h.r === "무" ? "무승부" : h.how, by: h.by, rd: h.rd })) };
}
const defN = (G, f) => { const r = reignOf(G, f); return r ? r.L.length : 0; };
const reignPay = n => Math.min(REIGN_TOP, n) * REIGN_PAY;
/* 타이틀전이 끝나면 적는다. ch 는 경기 전의 챔피언, rg 는 그 기록 */
function reignNote(G, ch, rg, a, b, R) {
  const x = ch === a ? b : a, w = R.win < 0 ? ch : R.win === 0 ? a : b;
  if (w !== ch) { w.reign = { org: w.org, wc: wcOf(w), w0: G.week, L: [] }; return; }
  rg.L.push({ id: x.id, n: x.name, w: G.week, how: R.win < 0 ? "무승부" : R.how, by: R.by, rd: R.round }); if (!ch.mine) return;
  if (rg.L.length > defTop(G).n) G.defTop = { n: rg.L.length, id: ch.id, who: ch.name, w: G.week }; G.ask.push({ k: "reign", f: ch.id, n: rg.L.length });
}
const defTop = G => G.defTop || { n: 0 };
