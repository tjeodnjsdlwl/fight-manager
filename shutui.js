/* 문 닫기 예고 화면: 창, 홈 화면 빨간 줄, 예고 없이 닫힌 예전 저장 */
const shutWhen = k => k <= 1 ? "이번 주를 보내면" : `${k}주 뒤`;
const shutModal = k => {
  const W = Object.entries(weekly(G)).filter(x => x[1] < 0).sort((a, b) => a[1] - b[1]).slice(0, 4), L = shutWays(G, k), act = G.ask[0] && G.ask[0].k === "shut" ? "okask" : "close", p = G.books.filter(b => b.week - G.week < k).length;
  modal(`<h2>${shutWhen(k)} 체육관 문을 닫아요</h2><p>지금 ${won(G.money)}이 있고 한 주에 ${won(Math.abs(flow()))}씩 ${flow() < 0 ? "줄어요" : "늘어요"}. 도와주던 관장님 돈은 이미 빌려서 더 빌릴 수 없어요.</p>${kv("12주를 버티려면 더 필요한 돈", won(shutNeed(G)), "dn")}${p ? kv("잡힌 경기 대전료", "넣고 계산함") : ""}<h3 style="margin-top:18px">지금 할 수 있는 일</h3>${L.length ? `<div class="pick">${L.map(x => `<button data-act="shutgo" data-v="${x.go}"><span><b>${esc(x.t)}</b><small>${esc(x.d)}</small></span><span><b class="up">${x.v}</b></span></button>`).join("")}</div>` : `<p>${G.offers.length ? "와 있는 경기 제안은 문을 닫은 뒤에 열려서 늦어요. 한 주 보내면 더 이른 제안이 올 수 있어요." : "들어온 경기 제안이나 후원이 없어요. 한 주 보내면 새 제안이 올 수 있어요."}</p>`}<h3 style="margin-top:18px">매주 나가는 돈</h3>${W.map(x => kv(x[0], won(x[1]), "dn")).join("")}<div class="act"><button class="go" data-act="${act}">알겠어요</button></div>`);
};
ASKS.shut = () => { const k = shutIn(G); if (k == null || !G.loaned) return false; shutModal(k); return true; };
ASKS.shutb = () => { if (!G.wish) return false; const x = G.wish, n = x.by - G.week + 1; modal(`<h2>${shutWhen(n)} 감독 자리에서 물러나요</h2><p>관장의 바람을 그때까지 이루지 못하면 ${esc(G.gym)}을 떠나야 해요.</p>${kv("관장의 바람", WISH[x.k].t(x))}${kv("지금", WISH[x.k].now(G), "dn")}<div class="act"><button class="go" data-act="okask">알겠어요</button></div>`); return true; };
ACT.shutgo = v => { if (G.ask[0] && G.ask[0].k === "shut") G.ask.shift(); goTab(v); done(false); };
ACT.shut = () => { const k = shutIn(G); if (k != null) shutModal(k); };
/* 홈 맨 위 빨간 줄. 아직 안 빌렸으면 돈이 바닥나는 때만 알린다 */
const shutBar = () => { const k = shutIn(G), x = G.wish, n = x ? x.by - G.week + 1 : 99; return (k == null ? "" : G.loaned ? `<button class="shb" data-act="shut"><b>${shutWhen(k)} 문을 닫아요</b><small>한 주 ${won(flow())}. 눌러서 메울 길 보기</small></button>` : `<button class="shb y" data-act="tab" data-v="gym"><b>${shutWhen(k)} 돈이 바닥나요</b><small>한 주 ${won(flow())}. 눌러서 돈 흐름 보기</small></button>`) + (n <= 13 ? `<button class="shb" data-act="tab" data-v="gym"><b>${shutWhen(n)} 물러나야 해요</b><small>관장의 바람: ${WISH[x.k].t(x)}</small></button>` : ""); };
/* 예고가 생기기 전에 갑자기 닫힌 체육관은 한 번 4주를 더 준다 */
const shutMore = () => G.fired || G.shutW != null ? "" : `<div class="pick" style="margin-top:14px"><button data-act="shutback"><span><b>4주 더 버텨 보기</b><small>예고 없이 닫혔으니 ${SHUT.min}주를 더 드려요. 그 안에 돈을 0원 위로 올리면 계속할 수 있어요</small></span></button></div>`;
ACT.shutback = () => { G.over = false; G.jobs = null; G.shutW = G.week; G.shutL = 2; G.ask = G.ask.filter(a => a.k !== "job" && a.k !== "shut"); G.ask.push({ k: "shut" }); done(false); };
