/* 선수 방출: 감독이 정하는 일. 값(위약금, 동료 사기, 끊기는 후원)을 먼저 보여 주고 정한다 */
const CUT = (() => {
  const LINE = [
    ["내보낸 걸 후회하게 해 주죠. 다음엔 맞은편에서 봅시다.", "처음부터 나를 못 믿었잖아요. 잘됐네요.", "다친 사람을 내보내요? 다 나으면 제일 먼저 찾아갈게요."],
    ["그동안 감사했습니다. 배운 것 잊지 않겠습니다.", "제가 부족했습니다. 건강하세요, 관장님.", "다친 몸이라 막막하지만, 그동안 감사했습니다."],
    ["어, 저 사물함 열쇠는 제가 가져갑니다. 기념품이에요.", "이럴 줄 알고 짐은 어제 싸 뒀어요.", "목발 짚고 나가는 그림은 좀 슬픈데요."],
    ["숫자로 보면 이해는 됩니다. 저도 제 길을 계산해 보죠.", "서로 안 맞았습니다. 시간 낭비는 여기까지 하죠.", "회복 기간까지 따져서 정하신 거겠죠. 알겠습니다."],
    ["챔피언이 될 사람을 놓치셨어요. 꼭 기억하세요!", "저 같은 선수 또 구할 수 있을 것 같아요?", "이 정도 부상은 아무것도 아닌데, 손해는 체육관이 보는 거예요!"]];
  const hurt = f => Math.max(0, ...f.inj.map(i => i.weeks));
  const fee = (G, f) => Math.round(f.left * purseOf(G, f, f, 0) * (1 - f.share / 100) * .3 / 10) * 10, care = f => Math.min(300, hurt(f) * 10);
  /* 남은 식구들 사기: 믿음이 깊던 선수, 오래 있던 선수, 다친 선수를 내보낼수록 크게 떨어진다 */
  const mood = (G, f) => f.tm.includes("안하무인") && !hurt(f) ? 3 : -Math.round(clamp(2 + Math.max(0, f.trust - 40) / 12 + (G.week - f.joined > 52 ? 2 : 0) + (hurt(f) ? 4 : 0), 2, 14));
  const block = (G, f) => busy(G, f.id) ? "경기가 잡혀 있어 지금은 내보낼 수 없어요" : G.money < fee(G, f) + care(f) ? `위약금 ${won(fee(G, f) + care(f))}이 모자라요` : "";
  function go(G, f) {
    if (!f.mine || block(G, f)) return null; const pay = fee(G, f) + care(f), m = mood(G, f), say = LINE[voiceOf(f)][hurt(f) ? 2 : f.trust < 45 ? 1 : 0];
    G.money -= pay; G.ask = G.ask.filter(a => a.f !== f.id); f.camp = false; f.cut = G.week; f.ex = G.gym; f.trust = Math.max(0, f.trust - 30); leave(G, f);
    G.news[0].t = `${j(f.name, "을/를")} 내보냈습니다. 위약금은 ${won(pay)}. 이제 상대로 만날 수 있어요.`; mine(G).forEach(x => x.morale = clamp(x.morale + m, 0, 100)); return { pay, m, say };
  }
  const view = f => { const no = block(G, f); return `<section><h2>계약</h2>${kv("체육관 몫", `${f.share}%`)}${kv("남은 경기", `${f.left}경기`)}${kv("함께한 기간", `${Math.max(0, G.week - f.joined)}주`)}<div class="row" style="margin-top:12px;align-items:center"><button data-act="cut" data-v="${f.id}" ${no ? "disabled" : ""}>선수 방출</button>${no ? `<span class="sub">${no}</span>` : ""}</div></section>`; };
  return { fee, care, mood, block, go, view, hurt };
})();
Object.assign(ACT, {
  cut(v) {
    const f = F(G, +v); if (!f || !f.mine || CUT.block(G, f)) return; const a = CUT.fee(G, f), c = CUT.care(f), m = CUT.mood(G, f), solo = mine(G).length < 2, D = dealsOf(f), rest = -(f.org === 2 ? 40 + Math.round(f.pop / 3) : f.org ? 12 + Math.round(f.pop / 5) : 2);
    modal(`<div class="row" style="align-items:center;gap:14px">${face(f)}<div class="grow"><h2>${j(esc(f.name), "을/를")} 내보낼까요?</h2><p class="sub">${typeOf(f)}, ${rec(f)}, 오버롤 ${ovS(f)}</p></div></div>
    ${kv("위약금", `${won(a)} (남은 ${f.left}경기)`, a ? "dn" : "")}${c ? kv("남은 치료비", `${won(c)} (${CUT.hurt(f)}주)`, "dn") : ""}${kv("내보낸 뒤 남는 돈", won(G.money - a - c))}${solo ? kv("남는 선수", "0명, 바로 새 선수를 찾아야 해요", "dn") : kv("남은 선수들 사기", `${m > 0 ? "+" : ""}${m}`, m > 0 ? "up" : "dn")}${D.length ? kv("끊기는 후원", `${D.length}곳`, "dn") : ""}${kv("매주 아끼는 지원비", won(-rest), "up")}${isChamp(G, f) ? kv("챔피언 벨트", "선수가 가지고 떠나요", "dn") : ""}
    <p class="sub" style="margin-top:10px">다른 체육관으로 가거나 소속 없이 남고, 나중에 상대로 만날 수 있어요. 되돌릴 수 없어요.</p><div class="act"><button data-act="cutok" data-v="${f.id}">방출하기</button><button class="go" data-act="close">그대로 둔다</button></div>`);
  },
  cutnew() { close(); goTab("scout"); render(); },
  cutok(v) {
    const f = F(G, +v), r = f && CUT.go(G, f); if (!r) return; close(); done(false);
    modal(`<div class="row" style="align-items:center;gap:14px">${face(f)}<div class="grow"><h2>${esc(f.name)}</h2><p>“${r.say}”</p></div></div>${kv("나간 돈", won(r.pay))}${mine(G).length ? kv("남은 선수들 사기", `${r.m > 0 ? "+" : ""}${r.m}`, r.m > 0 ? "up" : "dn") : ""}${kv("새 소속", f.gym && gymOf(G, f) ? esc(gymOf(G, f).n) : "소속 없음")}<div class="act">${mine(G).length ? "" : `<button class="go" data-act="cutnew">새 선수 찾기</button>`}<button ${mine(G).length ? `class="go"` : ""} data-act="close">${mine(G).length ? "알겠어요" : "나중에"}</button></div>`);
  }
});
