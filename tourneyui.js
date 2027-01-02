/* 토너먼트와 번호 붙은 대회 화면: 경기 탭 안의 「대회」, 신청서, 대진표, 결과 */
let evo = null, evw = null; /* 보고 있는 단체, 보고 있는 지난 대회 */
const wkIn = w => w > G.week ? `${w - G.week}주 뒤` : w === G.week ? "이번 주" : dateStr(w);
const tnF = (t, id) => id > 0 && F(G, id) || { id: 0, name: tnNm(G, t, id) };
const howS = m => m.out ? "부전승" : m.tie ? "연장 채점" : m.how === "판정" ? "판정" : `${m.rd}R ${m.by || m.how}`;
/* 좁은 칸에서는 긴 이름을 성만 */
const tnShort = (n, r) => n.length > (r ? 7 : 9) && n.includes(" ") ? n.split(" ").pop() : n;
const tnBtn = (f, n) => f.id ? `<button class="lk" data-act="fcard" data-v="${f.id}" aria-label="${esc(f.name)}">${esc(n)}</button>` : esc(n);
/* 8강부터의 대진표. 왼쪽에서 오른쪽으로 8강, 4강, 결승 */
function tnTree(t) {
  const N = TN_R.slice(TN_BIG), side = (m, k, r) => { const id = m && m[k], f = id && tnF(t, id), w = m && m.w !== undefined ? (m.w === 1) === (k === "b") ? "w" : "l" : ""; return `<p class="${w}${f && f.mine ? " me" : ""}">${f ? `${r ? "" : f.look ? face(f) : `<svg class="face" viewBox="0 0 44 44" aria-hidden="true"><path d="M0 0H44V44H0Z" fill="#45454f"/><path d="M22 9a8 9 0 1 0 0 18a8 9 0 0 0 0-18ZM6 44q0-13 16-13t16 13Z" fill="#7d7d89"/></svg>`}<span>${tnBtn(f, tnShort(f.name, r))}</span>` : `<span class="no">${N[r - 1]} 승자</span>`}</p>`; };
  const end = t.st === TN_DONE ? t.r[TN_LAST - 1][0] : null, win = end && tnF(t, end.w ? end.b : end.a);
  return `<div class="bt"><div class="bth">${N.map((n, i) => `<div><b>${n}</b><small>${wkIn(t.w[TN_BIG + i])}</small></div>`).join("")}</div><div class="btb">${[4, 2, 1].map((n, r) => `<div class="c${r}">${Array.from({ length: n }, (_, i) => { const m = t.r[TN_BIG + r] && t.r[TN_BIG + r][i]; return `<div class="bm"><div>${side(m, "a", r)}${side(m, "b", r)}<small>${m && m.w !== undefined ? howS(m) : "&nbsp;"}</small></div></div>`; }).join("")}</div>`).join("")}</div>${win ? `<div class="btw">${cupPic("#ffcf33")}<p><small>우승</small><b>${nameB(win, win.name)}</b></p></div>` : ""}</div>`;
}
/* 우리 선수가 올라온 길 */
function tnPath(t) {
  if (!t.my) return ""; const L = t.r.map((r, i) => [r && r.find(m => m.a === t.my || m.b === t.my), i]).filter(x => x[0]); if (!L.length) return "";
  return `<ol class="tpl">${L.map(([m, i]) => { const me = m.a === t.my ? 0 : 1, o = tnF(t, me ? m.a : m.b), d = m.w === undefined ? "" : m.w === me ? "w" : "l"; return `<li class="${d}"><em>${TN_R[i]}</em><span>${tnBtn(o, o.name)}</span><b>${d ? `${d === "w" ? "승" : "패"}, ${howS(m)}` : wkIn(t.w[i])}</b></li>`; }).reverse().join("")}</ol>`;
}
/* 라운드마다 모든 경기. 16경기가 넘으면 우리 쪽부터 접어서 */
let tnv = -1, tnAll = false;
function tnRounds(t) {
  const R = t.r.map((r, i) => r ? i : -1).filter(i => i >= 0), k = R.includes(tnv) ? tnv : R[R.length - 1], L = t.r[k], at = Math.max(0, L.findIndex(m => m.a === t.my || m.b === t.my)), from = Math.floor(at / 8) * 8, S = tnAll || L.length <= 8 ? L : L.slice(from, from + 8);
  const nm = (id, w) => { const f = tnF(t, id); return `<span class="${w}${f.mine ? " me" : ""}">${tnBtn(f, f.name)}</span>`; };
  return `<h3 style="margin-top:18px">라운드별 경기</h3><div class="seg evs" role="group" aria-label="라운드 고르기">${R.map(i => `<button data-act="tnv" data-v="${i}" aria-pressed="${i === k}">${TN_R[i]}</button>`).join("")}</div><ol class="evl2" style="margin-top:8px">${S.map(m => `<li>${nm(m.a, m.w === undefined ? "" : m.w ? "l" : "w")}<em>${m.w === undefined ? "대" : howS(m)}</em>${nm(m.b, m.w === undefined ? "" : m.w ? "w" : "l")}</li>`).join("")}</ol>${L.length > 8 ? `<button data-act="tnall">${tnAll ? "접기" : `${L.length}경기 모두 보기`}</button>` : ""}`;
}
const tnTerms = t => `${kv("대진 추첨", wkIn(t.w[0] - TN_DRAW))}${kv("128강", wkIn(t.w[0]))}${kv("결승", wkIn(t.w[TN_LAST - 1]))}${kv("라운드 사이", `${TN_GAP[t.o]}주`)}${kv("우승 상금", won(TN_PRIZE[t.o]))}${kv("준우승 상금", won(TN_PRIZE[t.o] * TN_2ND))}${kv("우승하면", t.o ? "타이틀 도전권, 능력치 +1" : "국내 단체 진출, 능력치 +1")}`;
/* 신청을 권하는 창 */
ASKS.tn = a => {
  const t = tnById(G, a.t), L = t && t.st === 0 && !t.me ? tnCan(G, t) : []; if (!L.length) return false; const P = tnPool(G, t.o, t.c).slice(0, 15), avg = Math.round(P.reduce((s, f) => s + ovr(f), 0) / Math.max(1, P.length));
  modal(`<h2>${tnName(t)}에 나갈까요?</h2><p>128명이 나와서 한 번 지면 끝나요. 일곱 번 이기면 우승이에요. 이길 때마다 강화 카드를 한 장 골라 쌓아요.</p><div style="margin-top:12px">${tnTerms(t)}${kv("강한 선수 15명 평균 오버롤", avg)}</div><p class="sub" style="margin-top:10px">신청하면 추첨 전에 끝나는 경기만 들어와요. 크게 다쳐서 못 나가면 거기서 끝나요.</p><div class="pick">${L.slice(0, 4).map(f => `<button data-act="tnyes" data-v="${f.id}"><span><b>${esc(f.name)} 내보내기</b><small>${rec(f)}, ${rankStr(G, f)}</small></span><span><b>${ovS(f)}</b><small>오버롤</small></span></button>`).join("")}<button data-act="tnskip"><span><b>이번에는 쉰다</b><small>추첨 전까지는 대회 화면에서 다시 신청할 수 있어요</small></span></button></div>`); return true;
};
ACT.tnyes = v => { const a = G.ask.shift(), t = tnById(G, a.t); if (t && tnSign(G, t, F(G, +v))) toast("토너먼트에 신청했어요"); done(); };
ACT.tnskip = () => { G.ask.shift(); done(); };
ACT.tnsign = (v, e) => { const t = tnById(G, e.dataset.t); if (t && tnSign(G, t, F(G, +v))) toast("토너먼트에 신청했어요"); done(); };
ACT.tnoff = v => { const t = tnById(G, v); if (t && t.st === 0) { t.me = 0; makeOffers(G); toast("신청을 취소했어요"); } done(); };
/* 대진이 나왔을 때, 다음 칸으로 올라갔을 때 */
ASKS.tnb = (a, f) => {
  const t = tnById(G, a.t), b = f && G.books.find(b => b.tn === a.t && b.a === f.id); if (!t || !b) return false; const o = F(G, b.b), k = t.st - 1;
  modal(`<h2>${k ? `${TN_R[k]}에 올라갔어요` : "대진표가 나왔어요"}</h2><p class="sub">${tnName(t)}</p>${tnSteps(t)}${k >= TN_BIG ? tnTree(t) : k ? tnPath(t) : ""}${kv(`${TN_R[k]} 상대`, `${nameB(o)} 오버롤 ${ovS(o)}`)}${kv("경기 날", wkIn(b.week))}${kv("출전료", `${won(b.show)}, 이기면 +${won(b.win)}`)}<div class="act"><button class="go" data-act="okask">${b.week - G.week > 2 ? "캠프 시작" : "준비 시작"}</button></div>`, 1); return true;
};
ASKS.tnend = (a, f) => {
  const t = tnById(G, a.t); if (!t || !f) return false; const P = a.p ?? TN_PRIZE[t.o] * (a.win ? 1 : TN_2ND);
  modal(`<div class="tnwin ${a.win ? "" : "s"}">${cupPic(a.win ? "#ffcf33" : "#b9b9c3")}${face(f, 1)}<div><p class="big">${a.win ? "토너먼트 우승" : "준우승"}</p><p>${nameB(f, null, ",")} ${tnName(t)}</p></div></div>${tnTree(t)}${kv(`상금 ${won(P)} 중 체육관 몫 ${f.share}%`, `+${won(a.c)}`, "up")}${kv("인기", `+${Math.round(a.win ? TN_WIN[t.o].pop : TN_WIN[t.o].pop / 3)}`, "up")}${a.win ? kv("명성", `+${TN_WIN[t.o].fame}`, "up") + kv("다음", t.o ? "타이틀 도전 제안이 와요" : "국내 단체에서 연락이 와요") : ""}<div class="act"><button class="go" data-act="okask">좋아요</button></div>`, 1); return true;
};
/* 경기 결과 화면에 한 줄 */
const tnRes = S => { const x = S.tn, t = x && tnById(G, x.t); if (!x || !t) return ""; return `<div class="tnres ${x.win ? "w" : ""}"><b>${x.win ? x.r === TN_LAST - 1 ? "토너먼트 우승!" : `${TN_R[x.r + 1]} 진출!` : `토너먼트 ${TN_R[x.r]}에서 멈췄어요`}</b><p>${x.tie ? `무승부라 심판 세 명이 연장 채점으로 ${x.win ? "우리" : "상대"} 손을 들었어요. ` : ""}${x.win && x.r < TN_LAST - 1 ? (b => b ? `다음 상대는 ${nameB(F(G, b.b))}, ${wkIn(b.week)}` : "")(G.books.find(b => b.tn === t.id)) : tnName(t)}</p>${x.win && x.r < TN_LAST - 1 ? `<p class="sub">체육관으로 돌아가면 강화 카드를 한 장 골라요.</p>` : ""}</div>`; };
const evRes = S => S.ev ? kv(`${evName(S.ev.w)} ${EV_SLOT[S.ev.s]}`, S.ev.pop ? `인기 +${S.ev.pop}` : "인기 보너스 없음", S.ev.pop ? "up" : "") : "";
/* 잡힌 경기와 제안에 붙는 대회 이름 */
const bookLine = b => { const t = b.tn && tnById(G, b.tn), s = b.org === 2 ? evSlotOf(G, b) : -1; return `${t ? `<p class="tnl">${tnName(t)} ${TN_R[b.k] || ""}</p>${tcBoth(b)}` : ""}${b.org === 2 ? `<p class="sub evl">${evName(b.week)}${s < 0 ? "" : `, ${EV_SLOT[s]}`}</p>` : ""}`; };

/* ── 대회 화면 ── */
const evRow = (x, r) => { const A = F(G, x.a), B = F(G, x.b), nm = (f, n, w) => `<span class="${r ? w ? "w" : "l" : ""}${f && f.mine ? " me" : ""}">${f ? `<button class="lk" data-act="fcard" data-v="${f.id}">${esc(f.name)}</button>` : esc(n || "")}</span>`; return `<li>${nm(A, x.n, x.win === 0)}<em>${r ? x.win < 0 ? "무승부" : x.how === "판정" ? "판정" : `${x.rd}R ${x.how}` : "대"}</em>${nm(B, x.m, x.win === 1)}<small>${x.t ? "<b>타이틀전</b> " : x.tn ? `<b>토너먼트 ${x.tn}</b> ` : ""}${WC[x.c].n}</small></li>`; };
const evList = (L, r, skip) => { const S = evSort(L), P = [[0, 1], [1, EV_MAIN], [EV_MAIN, 99]]; return P.map(([a, b], i) => i >= (skip || 0) && S.slice(a, b).length ? `<h3>${EV_SLOT[i]}</h3><ol class="evl2">${S.slice(a, b).map(x => evRow(x, r)).join("")}</ol>` : "").join(""); };
function evNext() {
  const w = evUp(G.week + 1), N = G.ev.next && G.ev.next.w === w ? G.ev.next.L : [], M = G.books.filter(b => b.org === 2 && b.week === w).map(b => ({ a: b.a, b: b.b, c: wcOf(F(G, b.a)), t: b.title, tn: b.tn ? b.tag.replace("토너먼트 ", "") : "", p: evP(G, F(G, b.a), F(G, b.b), b) })), T = (G.tn || []).filter(t => t.o === 2 && tnOn(t) && t.st > TN_BIG && t.w[t.st - 1] === w).flatMap(t => t.r[t.st - 1].filter(m => m.w === undefined && m.a > 0 && m.b > 0 && F(G, m.a) && F(G, m.b) && m.a !== t.me && m.b !== t.me).map(m => ({ a: m.a, b: m.b, c: t.c, tn: TN_R[t.st - 1], p: evP(G, F(G, m.a), F(G, m.b), { tn: TN_R[t.st - 1] }) }))), L = evSort([...N, ...M, ...T]); if (!L.length) return `<p>다음 대진은 한 주를 보내면 나와요.</p>`;
  const a = F(G, L[0].a), b = F(G, L[0].b); return `<div class="evp"><div class="evh"><b>${evName(w)}</b><span>${wkIn(w)}, ${CITY[evTown(G, w)][0]}</span></div><div class="evm">${face(a, 1)}<div><small>${L[0].t ? `${WC[L[0].c].n} 타이틀전` : L[0].tn ? `토너먼트 ${L[0].tn}` : WC[L[0].c].n}</small><p class="big">${nameB(a)}</p><i>대</i><p class="big">${nameB(b)}</p></div>${face(b, 1)}</div></div>${evList(L, 0, 1)}`;
}
function evPast() {
  const P = G.ev.past.filter(e => e.L.length); if (!P.length) return `<p>아직 지난 대회가 없어요.</p>`; const e = P.find(e => e.w === evw) || P[0];
  return `<div class="seg evs" role="group" aria-label="지난 대회 고르기">${P.slice(0, 6).map(x => `<button data-act="evw" data-v="${x.w}" aria-pressed="${x === e}">${evNo(x.w)}</button>`).join("")}</div><p class="sub" style="margin:10px 0 4px">${evName(e.w)}, ${dateStr(e.w)}, ${CITY[evTown(G, e.w)][0]}</p>${evAward(e.L).map(([n, ids]) => kv(`${n} 상금 ${won(2000)}`, ids.map(i => nameB(F(G, i), (e.L.find(x => x.a === i) || {}).n || (e.L.find(x => x.b === i) || {}).m)).join(", "), ids.some(i => (F(G, i) || {}).mine) ? "up" : "")).join("")}${evList(e.L, 1)}`;
}
function tnBox(o, c) {
  const t = tnOf(G, o, c), s = tnStart(o, c, G.week), nm = `${ORG[o]} ${WC[c].n} 토너먼트`, hd = (x, y = "") => `<section><div class="hd"><h2>${nm}</h2><span class="sub">${x}</span></div>${y}</section>`;
  if (!t) return hd("쉬는 기간", `<p>다음 대회는 ${dateStr(s)}에 시작하고, 신청은 ${dateStr(Math.max(G.week + 1, s - TN_OPEN))}부터 받아요.</p><p class="sub" style="margin-top:6px">128명이 한 번 지면 끝나는 대회예요. 이길 때마다 강화 카드를 쌓아요. 우승 상금 ${won(TN_PRIZE[o])}${o ? ", 타이틀 도전권" : ", 국내 단체 진출"}</p>`);
  if (t.st === 0) { const me = t.me && F(G, t.me), M = mine(G).filter(f => f.org === o && wcOf(f) === c); return hd("신청 받는 중", `${me ? `<div class="tnres w"><b>${esc(me.name)}, 신청했어요</b><p>${wkIn(t.w[0] - TN_DRAW)}에 대진을 뽑아요.</p></div>` : ""}${tnTerms(t)}${me ? `<p style="margin-top:14px"><button data-act="tnoff" data-v="${t.id}">신청 취소</button></p>` : M.length ? `<div class="pick">${M.map(f => { const no = tnNo(G, t, f); return `<button class="${no ? "" : "go"}" data-act="tnsign" data-t="${t.id}" data-v="${f.id}" ${no ? "disabled" : ""}><span><b>${esc(f.name)} 내보내기</b><small>${no || `${rec(f)}, ${rankStr(G, f)}`}</small></span><span><b>${ovS(f)}</b><small>오버롤</small></span></button>`; }).join("")}</div>` : `<p class="sub" style="margin-top:12px">${ORG[o]} ${WC[c].n}에 우리 선수가 없어요.</p>`}`); }
  const C = t.my ? tcOf(t, t.my) : [], f = t.my && F(G, t.my); return hd(t.st === TN_DONE ? `다음 신청 ${dateStr(Math.max(G.week + 1, s - TN_OPEN))}` : `${TN_R[t.st - 1]} ${wkIn(t.w[t.st - 1])}`, `${t.my ? tnSteps(t) : ""}${t.gone ? `<p class="sub" style="margin-top:8px">우리 선수는 도중에 빠졌어요.</p>` : ""}${t.st > TN_BIG ? tnTree(t) : ""}${f ? `<h3 style="margin-top:18px">${nameB(f, null, tnOn(t) && t.me ? "이 올라온 길" : "의 기록")}</h3>${tnPath(t)}<h3 style="margin-top:18px">강화 카드 ${C.length}장</h3>${tcChips(C)}` : ""}${tnRounds(t)}`);
}
VIEW.event = () => {
  tnInit(G); const f = me(), o = evo ?? (f ? f.org : 0), sg = wcSeg(), W = G.tnw.filter(x => x.o === o && x.c === wcv);
  return `<div class="evseg">${seg("evo", ORG, o)}${sg}</div><div class="cols evc"><div>${tnBox(o, wcv)}${W.length ? `<section><h2>역대 우승자</h2>${W.slice(0, 8).map(x => kv(dateStr(x.w), nameB(F(G, x.id), x.n))).join("")}</section>` : ""}</div>
  <div><section><div class="hd"><h2>${ORG[2]}</h2><span class="sub">세계 단체, 2주마다 열려요</span></div>${evNext()}</section><section><h2>지난 대회</h2>${evPast()}</section></div></div>`;
};
ACT.tnv = v => { tnv = +v; tnAll = false; render(1); }; ACT.tnall = () => { tnAll = !tnAll; render(1); };
ACT.evo = v => { evo = +v; render(1); }; ACT.evw = v => { evw = +v; render(1); };

/* ── 집중 훈련 세 자리 ── */
const wantName = (f, k) => k === "특기" && f.sp ? f.sp[0] : k;
const wantSlots = f => { const L = wantList(f), W = f.want || {}; return `<div class="w3" role="group" aria-label="집중 훈련 ${L.length} / ${WANT_MAX}">${Array.from({ length: WANT_MAX }, (_, i) => L[i] ? `<div><span>${wantName(f, L[i])}</span><i data-n="${W[L[i]]}">${"+".repeat(W[L[i]])}</i><button data-act="wantx" data-k="${L[i]}" aria-label="${wantName(f, L[i])} 빼기">빼기</button></div>` : `<div class="e">빈자리</div>`).join("")}</div>`; };
ACT.wantx = (v, e) => { const f = me(); delete (f.want || {})[e.dataset.k]; f.auto = true; f.planW = G.week; replan(G, f); done(); };
const wantFull = (f, k) => modal(`<h2>집중 훈련은 ${WANT_MAX}개까지예요</h2><p>${j(wantName(f, k), "을/를")} 넣으려면 하나를 빼 주세요.</p><div class="pick">${wantList(f).map(x => `<button data-act="wantsw" data-k="${k}" data-v="${x}"><span><b>${wantName(f, x)} 빼기</b><small>지금 ${"+".repeat(f.want[x])}</small></span><span><small>${k === "특기" ? Math.floor(f.sp[1]) : attr(f, k)}</small><b>${wantName(f, k)} 넣기</b></span></button>`).join("")}</div><div class="act"><button data-act="close">그대로 둔다</button></div>`);
ACT.wantsw = (v, e) => { const f = me(), W = f.want; delete W[v]; W[e.dataset.k] = 1; f.auto = true; f.planW = G.week; replan(G, f); toast(`${j(wantName(f, v), "을/를")} 빼고 ${j(wantName(f, e.dataset.k), "을/를")} 넣었어요`); done(); };
