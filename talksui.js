/* 면담 화면과 선수의 마음 */
const plus = v => (v > 0 ? "+" : "") + v;
const vowTag = f => f.vow ? ` <span class="tag y">${VOW[f.vow.k]} 약속 ${Math.max(0, f.vow.by - G.week)}주</span>` : "";
function moodView(f) {
  const m = moodFx(f), g = Math.round((moodGrow(f) - 1) * 100), bad = f.morale < 53, L = Object.entries(m).filter(([, v]) => v).map(([k, v]) => `${k} ${plus(v)}`).join(", ");
  return `<section><h2>마음</h2>${kv("사기", Math.round(f.morale), bad ? "dn" : f.morale >= 70 ? "up" : "")}${kv("경기에서", L || "변화 없음", L ? bad ? "dn" : "up" : "")}${kv("훈련 효과", g ? plus(g) + "%" : "보통", g < 0 ? "dn" : g > 0 ? "up" : "")}${kv("감독과의 신뢰", Math.round(f.trust))}${f.vow ? kv("약속", `${VOW[f.vow.k]}${f.vow.o ? `, ${nameB(F(G, f.vow.o))}` : ""}, ${Math.max(0, f.vow.by - G.week)}주 안에`) : ""}</section>`;
}
ASKS.visit = (a, f) => {
  const V = VISIT[a.m]; if (!V || !f || !f.mine || a.o && !F(G, a.o)) return false;
  modal(`<div class="row" style="gap:14px;align-items:center">${face(f)}<div class="grow"><h2 style="margin:0">${nameB(f)} 선수가 찾아왔어요</h2><p class="sub">사기 ${Math.round(f.morale)}, 신뢰 ${Math.round(f.trust)}, 피로 ${Math.round(f.fat)}</p></div></div><p class="coach" style="margin:12px 0 0">${esc(f.name)}: ${nameIn(V.t(G, f, a), [a.o])}</p>${opts("visit", V.o(G, f, a))}`); return true;
};
ACT.visit = v => { const a = G.ask.shift(); toast(visitDo(G, a, +v)); done(); };
