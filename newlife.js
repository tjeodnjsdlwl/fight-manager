/* 문을 닫은 뒤 같은 세계에서 새 체육관을 연다. 선수와 랭킹과 기록은 그대로 흐르고, 감독이 배운 것도 남는다. 화면 없이도 돈다 */
const LIFE_KEEP = ["v", "seed", "nid", "week", "fs", "champs", "wch", "gyms", "log", "news", "sns", "oldies", "pastv", "kob", "faceV"], LIFE_FAME = .3;
/* 지금 체육관을 한 줄로 */
function lifeNote(G) {
  const M = mine(G), best = [...M.map(f => ({ n: f.name, e: f.elo, b: f.best || rankStr(G, f) })), ...G.hall.map(h => ({ n: h.n, e: (F(G, h.f) || {}).elo || 0, b: h.best }))].sort((a, b) => b.e - a.e)[0], T = G.hurtT || {};
  return { gym: G.gym, a: G.w0 || 1, z: G.week, w: G.total.w, l: G.total.l, d: G.total.d, aw: G.total.awards, tr: (G.trophy || []).length, over: G.over ? 1 : 0, top: best ? [best.n, best.b] : null, men: M.map(f => f.id), hu: T.n || 0, ret: T.ret || 0 };
}
/* 돌려주는 것은 첫 선수를 고르기 전의 새 게임. 원래 G 는 건드리지 않는다 */
function carryOn(G0) {
  const O = structuredClone(G0), note = lifeNote(O), N = { ...newBase(O.seed), past: [...(O.past || []), note].slice(-10), w0: O.week, fame: Math.round(O.fame * LIFE_FAME) };
  LIFE_KEEP.forEach(k => { if (O[k] !== undefined) N[k] = O[k]; }); if (O.boss) N.boss = { ...O.boss, study: 0 };
  const men = N.fs.filter(f => f.mine && !f.retired); N.fs.forEach(f => { if (!f.mine) return; f.mine = false; f.ex = O.gym; if (f.retired) return; f.know = 80; f.rival = true; f.deals = []; f.camp = false; f.retreat = 0; f.secret = null; delete f.vow; delete f.abroad; f.inj.forEach(i => { if (i.care < 0) i.care = 0; }); joinGym(N, f); });
  worldFix(N); news(N, `${O.gym}, 문을 닫았습니다.${men.length ? ` ${j(men.map(f => f.name).join(", "), "은/는")} 다른 체육관으로 갔습니다.` : ""}`, "체육관"); newCands(N); return N;
}
