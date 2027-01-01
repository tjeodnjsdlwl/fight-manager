/* 세계 무대 화면: 진출 제안, 원정 준비 */
const cityOf = b => b.far === undefined ? "" : CITY[b.far][0];
/* 우리 선수에게 생기는 일만 적는다 */
const farLine = b => b.far === undefined ? "" : !b.far ? "홈 경기, 우리 선수 투지 +2" : `${cityOf(b)} 원정, 시차 ${CITY[b.far][1]}시간`;
const farTag = b => b.far === undefined ? "" : `<span class="tag ${b.far ? "b" : "g"}">${b.far ? cityOf(b) + " 원정" : "서울 홈"}</span>`;
ASKS.world = (a, f) => {
  if (!f || !f.mine || f.org !== 1 || busy(G, f.id)) return false; const w = wcOf(f), L = worldOf(G, w), avg = Math.round(L.slice(0, 16).reduce((s, x) => s + ovr(x), 0) / Math.min(16, L.length));
  modal(`<div class="row" style="gap:14px;align-items:center">${face(f)}<div class="grow"><h2 style="margin:0">${ORG[2]}에서 불렀어요</h2><p class="sub">${nameB(f, null, ",")} ${ORG[1]} ${rankStr(G, f)}</p></div></div><p style="margin-top:12px">세계에서 가장 큰 단체예요. 경기는 온 세계 도시에서 열리고, 비행기로 넘어가면 시차가 생겨요.</p>${kv("우리 선수 오버롤", ovr(f))}${kv(`세계 ${WC[w].n} 평균 오버롤`, avg, avg > ovr(f) + 4 ? "dn" : "up")}${kv("세계 챔피언", `${nameB(champIn(G, w, 2), null, ",")} 오버롤 ${ovS(champIn(G, w, 2))}`)}${kv("출전료", "1,200만원부터")}${kv("타이틀전 출전료", "1억원부터")}${opts("world", [["세계로 보낸다", isChamp(G, f) ? "국내 벨트는 내려놓고 떠나요" : "국내 랭킹은 비워 두고 떠나요", "사기 +12, 다시 국내로 돌아오지 못해요"], ["국내에서 더 키운다", "반년 뒤에 다시 연락이 와요", "신뢰 -3"]])}`); return true;
};
ACT.world = v => { const a = G.ask.shift(); toast(worldGo(G, F(G, a.f), v === "0")); done(); };
ASKS.trip = (a, f) => {
  const b = G.books.find(b => b.id === a.b); if (!b || !f || !f.mine || b.paid || b.week - G.week < 1) return false; const d = b.week - G.week, c = CITY[b.far], L = [["경기 주에 떠난다", 0], ["2주 전에 떠난다", 2], ["3주 전에 떠나 현지 캠프를 차린다", 3]];
  modal(`<h2>${c[0]} 원정, 언제 떠날까요?</h2><p class="sub">${nameB(f)} 대 ${nameB(F(G, b.b), null, ",")} ${d}주 뒤</p>${kv("서울과 시차", c[1] + "시간")}${kv("가진 돈", won(G.money))}${kv("시차가 깎는 능력", "순발력, 체력, 집중력")}<div class="pick">${L.map(([t, need], i) => { const no = need > d - 1 || i && TRIP[i][1] > G.money || i === 2 && (f.inj.length || f.retreat > 0), l = lagOf(b.far, i); return `<button data-act="trip" data-v="${i}" ${no ? "disabled" : ""}><span><b>${t}</b><small>${no ? need > d - 1 ? "남은 날이 모자라요" : TRIP[i][1] > G.money ? "돈이 모자라요" : "지금은 몸 상태 때문에 갈 수 없어요" : i === 2 ? `도착해서 훈련해요. 훈련 효과 +${Math.round((RETREAT.up - 1) * 100)}%, 그동안 글을 안 올려요` : i ? "몸이 반쯤 적응해요" : "내리자마자 싸워요"}</small><em>${won(TRIP[i][1])}, ${l ? `세 능력치 -${l}` : "시차 없음"}</em></span></button>`; }).join("")}</div>`); return true;
};
ACT.trip = v => { const a = G.ask.shift(), b = G.books.find(b => b.id === a.b); if (b) { tripDo(G, b, +v); toast(`${cityOf(b)} 원정을 준비해요`); } done(); };
