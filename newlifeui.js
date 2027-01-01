/* 문 닫은 뒤 고르기: 같은 세계에서 이어 가기, 완전히 새로 시작하기 */
function lifePick() {
  const M = mine(G), B = G.boss, live = G.fs.filter(f => !f.retired).length;
  return `<div class="pick"><button data-act="carry"><span><b>같은 세계에서 새 체육관 열기</b><small>선수 ${live}명과 랭킹, 지난 기록이 그대로 이어져요.${M.length ? ` ${esc(j(M.slice(0, 3).map(f => f.name).join(", ") + (M.length > 3 ? ` 등 ${M.length}명` : ""), "은/는"))} 다른 체육관으로 가서 상대로 만날 수 있어요.` : ""}</small><em>600만원, 명성 ${Math.round(G.fame * LIFE_FAME)}으로 시작${B ? `, 감독 ${B.lv}단계는 그대로` : ""}</em></span></button><button data-act="reset"><span><b>완전히 새로 시작하기</b><small>세계도 선수도 감독도 1년차 1주부터 다시 시작해요. 지금까지의 기록은 지워져요.</small></span></button></div>`;
}
/* 첫 선수를 고르는 화면 위 */
const lifeHead = () => { const p = (G.past || [])[G.past ? G.past.length - 1 : 0]; if (!p) return ""; const ex = p.men.map(id => F(G, id)).filter(Boolean); return `<p class="coach" style="margin-bottom:18px"><b>${dateStr(G.week)}, 같은 세계에서 다시 시작해요.</b>${ex.length ? ` ${ex.map(f => `${esc(f.name)}(${esc(gymName2(G, f))})`).join(", ")} 선수를 이제 상대로 만날 수 있어요.` : ""}</p>`; };
const lifeRec = p => `${p.w}승 ${p.l}패${p.d ? ` ${p.d}무` : ""}`;
/* 체육관 화면: 예전에 했던 체육관들 */
const lifeList = () => G.past && G.past.length ? `<section><h2>예전 체육관</h2>${[...G.past].reverse().map(p => `<div class="hu-old"><p><b>${esc(p.gym)}</b><span>${lifeRec(p)}</span></p><small>${dateStr(p.a)}부터 ${dateStr(p.z)}까지${p.fired ? ", 관장의 바람을 못 이뤄 물러남" : p.over ? ", 돈이 바닥나 문을 닫음" : ""}${p.to ? `. ${esc(j(p.to, "으로/로"))} 옮김` : ""}${p.top ? `. 가장 잘한 선수 ${esc(p.top[0])}, 최고 ${p.top[1]}` : ""}${p.ret ? `. 은퇴시킨 상대 ${p.ret}명` : ""}</small></div>`).join("")}</section>` : "";
ACT.carry = () => { G = faceFix(carryOn(G)); pickC = 0; draft = null; gymName = ""; showNew = true; wcv = null; repN = 0; close(); render(); };
