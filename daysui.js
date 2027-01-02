/* 경기 앞뒤의 화면: 예상 승률, 눈싸움, 합숙, 체육관 색깔 */
/* 예상 승률 막대. 왼쪽이 우리 */
const oddsBar = (f, o) => { const p = winP(f, o); return `<div class="odds" role="img" aria-label="전문가 예상 승률 ${esc(f.name)} ${p}퍼센트, ${esc(o.name)} ${100 - p}퍼센트"><p><b>${p}%</b><span>전문가 예상</span><b>${100 - p}%</b></p><div><i style="width:${p}%"></i></div></div>`; };
const oddsTag = (f, o) => { const p = winP(f, o); return `<p>전문가 예상 승률 <b class="${p <= UPSET ? "dn" : p >= SURE ? "up" : ""}">${p}%</b>${p <= UPSET ? ` <span class="sub">이기면 팔로워 +60% 더</span>` : p >= SURE ? ` <span class="sub">지면 팔로워 -20%</span>` : ""}</p>`; };
const oddsRow = S => kv("전문가 예상 승률", `${S.ox.p}%${S.ox.t ? `<br>${S.ox.t}` : ""}`, S.ox.k > 0 ? "up" : S.ox.k < 0 ? "dn" : "");

/* 눈싸움 */
function stareView() {
  const f = me0(), o = op0(), s = B.stare, own = stareOwn(f);
  fightEl(`<div class="poster stare" style="margin-bottom:0"><canvas data-stage="${f.id},${o.id}" data-near="1" aria-label="${esc(f.name)}과 ${esc(o.name)}이 코앞에서 마주 선 모습"></canvas>${oddsBar(f, o)}</div><div class="sheet"><h2>계체 눈싸움</h2>
  ${s ? `<p class="big" style="font-size:19px;margin:8px 0 4px">${s.k > 0 ? "기선을 잡았어요" : s.k < 0 ? "기선을 빼앗겼어요" : "조용히 지나갔어요"}</p><p>${esc(s.t)}</p>${kv("이번 경기", s.fx, s.k > 0 ? "up" : s.k < 0 ? "dn" : "")}<div class="act"><button class="go" data-act="starego">다음 날로</button></div>`
  : `<p class="sub">두 선수가 마주 섰어요. 나설지는 선수 성격이 정해요. 감독은 언제 끼어들지만 골라요.</p>${kv("침착함", `${attr(f, "침착함")} 대 ${num(o, "침착함")}`)}${kv("SNS 말투", VOICE[voiceOf(f)])}${opts("stare", [["선수에게 맡긴다", `스스로 나설 확률 ${own}%`, `나서면 기선 잡을 확률 ${stareP(f, o, 1)}%, 안 나서면 집중력 +1`], ["앞으로 나가라고 한다", own < 30 ? "얌전한 선수라 어색해해요" : "반드시 나서요", `기선 잡을 확률 ${stareP(f, o, 0)}%. 잡으면 상대 침착함 -2, 뺏기면 우리 침착함 -2`], ["바로 데리고 나온다", "아무 일도 안 생겨요", "효과 없음"]])}`}</div>`); mount(); drawStill();
}
ACT.stare = v => { if (B.stare) return; stareDo(G, B, +v); save(); stareView(); };
ACT.starego = () => { if (B.water && B.water.done) return walkIn(); waterFor(G, B); save(); waterView(); };
const walkIn = () => { const f = me0(); R = newFight(G, f, op0(), { title: B.title, cutPenalty: B.pen || 0, rep: repOf(B), mind: B.mind, tag: B.tag, far: B.far, trip: B.trip, cutman: B.cutman, water: B.water, aim: B.aim, away: B.away, tn: B.tn }); R.edge = 0; entrance(f, B); };

/* 합숙 */
const retreatView = f => { const r = retreatOf(G, f); return f.retreat > 0 ? `<section class="mt"><div class="hd"><h2>산속 합숙 중</h2><b>${f.retreat}주 남음</b></div><p class="sub">훈련과 작전 연습 효과 +30%. 휴대폰을 두고 와서 글도 안 올라오고 팔로워도 멈춰요.</p></section>` : r ? `<section class="mt"><div class="hd"><h2>산속 합숙</h2><b>${won(r.cost)}</b></div><p class="sub">${r.wk}주 동안 훈련과 작전 연습 효과 +30%. 그동안 글도 안 올라오고 팔로워도 멈춰요.</p><button class="go" data-act="retreat" data-v="0" ${G.money < r.cost ? "disabled" : ""}>${G.money < r.cost ? "돈이 모자라요" : "합숙 보내기"}</button></section>` : ""; };
ASKS.retreat = (a, f) => { const r = f && f.mine && retreatOf(G, f); if (!r || r.b.id !== a.b || G.money < r.cost) return false; modal(`<h2>산속 합숙을 보낼까요?</h2><p class="sub">${nameB(f, null, ",")} ${nameB(F(G, r.b.b), null, "전까지")} ${r.b.week - G.week}주</p><p class="coach" style="margin:12px 0 0">코치: 지금 산에 들어가면 딱 맞춰 내려옵니다.</p>${kv("전문가 예상 승률", `${winP(f, F(G, r.b.b))}%`)}${kv("지금 피로", Math.round(f.fat), f.fat > 60 ? "dn" : "")}${opts("retreatq", [[`${r.wk}주 합숙을 보낸다`, "글도 안 올라오고 팔로워도 멈춰요", `훈련 +30%, ${won(r.cost)}`], ["체육관에서 준비한다", "하던 대로 훈련해요", "비용 없음"]])}`); return true; };
ACT.retreatq = v => { const a = G.ask.shift(); if (v === "0" && retreatGo(G, F(G, a.f))) toast("산으로 떠났어요"); done(); };
ACT.retreat = () => { if (retreatGo(G, F(G, cur))) toast("산으로 떠났어요"); done(); };

/* 체육관 색깔 */
const colorView = () => { const w = colorWait(G), fee = colorFee(G), c = COLOR[G.color]; return `<section><div class="hd"><h2>체육관 색깔</h2><span class="sub">${c ? w ? `${w}주 뒤에 바꿀 수 있어요` : `바꾸는 값 ${won(fee)}` : "첫 간판은 무료"}</span></div><p class="sub">간판을 달면 주특기는 25% 빨리 크고, 반대쪽은 10% 느리게 커요.</p><div class="pick cols3">${COLOR.map((x, i) => `<button data-act="color" data-v="${i}" aria-pressed="${G.color === i}" style="--c:${x.c}" ${G.color === i || w || G.money < fee ? "disabled" : ""}><span><b>${x.n}</b><small>${x.d}</small><em>${G.color === i ? "지금 간판" : `성장 +25%: ${x.up.slice(0, 4).join(", ")} 등 ${x.up.length}가지`}</em></span></button>`).join("")}</div></section>`; };
ACT.color = v => { const x = COLOR[+v]; modal(`<h2>${x.n} 간판을 달까요?</h2>${kv("성장 +25%", x.up.join(", "), "up")}${kv("성장 -10%", x.dn.join(", "), "dn")}${kv("비용", colorFee(G) ? won(colorFee(G)) : "무료")}<p class="sub" style="margin-top:10px">달고 나면 ${COLOR_WAIT}주 동안 못 바꿔요.</p><div class="act"><button class="go" data-act="colorgo" data-v="${v}">간판 달기</button><button data-act="close">그만두기</button></div>`); };
ACT.colorgo = v => { if (setColor(G, +v)) toast(`${COLOR[+v].n}가 됐어요`); done(); };

/* 사고 수습 */
ASKS.mess = (a, f) => {
  const M = MESS[a.m]; if (!f || !f.mine || !M) return false;
  modal(`<div class="row" style="gap:14px;align-items:center">${face(f)}<div class="grow"><h2 style="margin:0">${M.n}</h2><p class="sub">${nameB(f, null, ",")} 올해 ${a.n}번째 사고</p></div></div><p style="margin-top:12px">${nameIn(a.t, [f.id])}</p><p class="coach" style="margin:12px 0 0">${esc(f.name)}: ${a.ex}</p>${kv("벌써 생긴 일", a.fx, "dn")}${kv("감독과의 신뢰", Math.round(f.trust))}${opts("mess", [["감싸 준다", "제가 잘못 가르쳤습니다. 감독이 대신 사과해요", `신뢰 +${hugT(a.n)}, 사기 +4, 명성 -2. 말투는 그대로`], ["따끔하게 혼낸다", `알아들을 확률 ${scoldP(f)}%. 못 알아들으면 신뢰 -10, 사기 -8`, `신뢰 -4, ${TAME}주 동안 도발 절반, 사고 확률 -60%`], ["휴대폰을 맡아 둔다", `${PHONE}주 동안 글을 못 올려요. 팔로워도 안 늘어요`, "신뢰 -3, SNS 사고 없음"]])}`); return true;
};
ACT.mess = v => { const a = G.ask.shift(); toast(messDo(G, a, +v)); done(); };
const messTag = f => quiet(f) ? ` <span class="tag b">휴대폰 맡김 ${f.phone}주</span>` : scold(f) ? ` <span class="tag y">자숙 ${f.tame}주</span>` : "";
