/* 강화 카드 화면: 세 장 펼치기, 쌓은 카드, 우승 뒤 하나 남기기 */
const TC_I = {
  fist: "M8 20V11a2.5 2.5 0 0 1 5 0V9a2.5 2.5 0 0 1 5 0v1a2.5 2.5 0 0 1 5 0v2a2.3 2.3 0 0 1 4.500 0V21c0 5-3.500 8-9 8S8 26 8 20ZM8 18h9a3 3 0 0 1 0 6h-4", eye: "M3 17Q17 3 31 17Q17 31 3 17ZM17 11.500a5.500 5.500 0 1 0 0 11a5.500 5.500 0 0 0 0-11ZM17 15.500v3", bolt: "M19 3L7 19h9l-2 12L27 14h-9Z",
  grab: "M17 5a4 4 0 1 0 0 8a4 4 0 0 0 0-8ZM5 29q0-11 12-11t12 11M5 22l7 5M29 22l-7 5", guard: "M17 4L29 8v9q0 9-12 14Q5 26 5 17V8ZM11 17l4.500 4.500L24 13", heart: "M17 29Q4 20 4 12a6.500 6.500 0 0 1 13-2a6.500 6.500 0 0 1 13 2q0 8-13 17ZM8 16h5l2-4l4 8l2-4h5", coin: "M17 4a13 13 0 1 0 0 26a13 13 0 0 0 0-26ZM10 12l3.500 10L17 13l3.500 9L24 12M9 16.500h16"
};
const tcIcon = k => `<svg viewBox="0 0 34 34" aria-hidden="true"><path d="${TC_I[TC[k][1]]}" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
const tcTxt = (k, v) => TC[k][2].replace("#", v), tcBad = (k, v) => TC[k][5][0].replace("#", v);
let tcs = -1; /* 고른 카드 */
/* 종류마다 묶어서 [카드, 장수, 가장 높은 등급, 합] */
const tcGroup = L => { const M = {}, S = tcSum(L); L.forEach(([k, r]) => { const m = M[k] = M[k] || [k, 0, 0, S[k]]; m[1]++; m[2] = Math.max(m[2], r); }); return Object.values(M).map(m => [...m, TC[m[0]][5] ? S.open : 0]); };
const tcChips = (L, none = "아직 없어요") => L.length ? `<ul class="tcl">${tcGroup(L).map(([k, n, r, v, bad]) => `<li class="t${r}">${tcIcon(k)}<span><b>${TC[k][0]}${n > 1 ? ` ${n}장` : ""}</b><small>${tcTxt(k, v)}${bad ? `, ${tcBad(k, bad)}` : ""}</small></span></li>`).join("")}</ul>` : `<p class="sub" style="margin:4px 0 14px">${none}</p>`;
/* 128강부터 결승까지 어디쯤인지 */
const tnSteps = (t, lost) => `<ol class="rn" aria-label="토너먼트에서 지금 ${TN_R[Math.min(TN_LAST, t.st) - 1] || "신청 중"}">${TN_R.map((n, i) => { const m = t.r && t.r[i] && t.my ? t.r[i].find(m => m.a === t.my || m.b === t.my) : null, d = m && m.w !== undefined ? (m.w === 1) === (m.b === t.my) ? "w" : "l" : m ? "now" : ""; return `<li class="${d}"><i></i><span>${n.replace("강", "")}</span></li>`; }).join("")}</ol>`;
const tcOdds = r => `<p class="tco">나올 확률 ${TC_T.map((n, i) => `<span class="t${i}">${n} ${TC_P[r][i]}%</span>`).join("")}</p>`;
const tcCard = ([k, r], i) => `<button class="tc t${r}" style="--i:${i}" data-act="tcsel" data-v="${i}" aria-pressed="${tcs === i}"><em>${TC_T[r]}</em>${tcIcon(k)}<b>${TC[k][0]}</b><span>${tcTxt(k, TC[k][3][r]).replace(/([+-]\d+%)/, "<strong>$1</strong>")}</span>${TC[k][5] ? `<small>${tcBad(k, TC[k][5][1][r])}</small>` : ""}</button>`;
const tcAfter = (a, t) => { if (tcs < 0) return "카드를 누르면 얼마나 세지는지 나와요."; const [k] = a.L[tcs], was = tcSum(tcOf(t, a.f))[k] || 0, now = tcSum([...tcOf(t, a.f), a.L[tcs]])[k]; return was ? `지금 ${tcTxt(k, was)}에서 <b>${tcTxt(k, now).match(/[+-]\d+%/)[0]}</b>로 올라가요.` : `<b>${tcTxt(k, now)}</b>, 대회가 끝날 때까지 이어져요.`; };
ASKS.tnc = (a, f) => {
  const t = tnById(G, a.t); if (!t || !f || !f.mine || t.me !== f.id) return false; tcs = -1; const L = tcOf(t, f.id), m = tnMine(t), o = m && F(G, m.a === f.id ? m.b : m.a);
  modal(`<div class="tch"><h2>${a.r ? `${TN_R[a.r - 1]} 통과!` : "첫 강화 카드"}</h2><p>${a.r ? `${TN_R[a.r]}에 들고 갈 카드를 한 장 고르세요.` : "이길 때마다 한 장씩 쌓여요. 한 장 고르고 시작하세요."}</p>${tnSteps(t)}</div><div class="tcs">${a.L.map(tcCard).join("")}</div>${tcOdds(a.r)}<p class="tca" id="tca">${tcAfter(a, t)}</p><h3>${nameB(f, null, "의")} 카드 ${L.length}장</h3>${tcChips(L)}${o ? `<h3>다음 상대 ${nameB(o)}</h3><p style="margin-bottom:6px">오버롤 ${ovS(o)}, ${rec(o)}</p>${tcChips(tcOf(t, o.id), "강화 카드가 없어요")}` : ""}<div class="act"><button class="go" id="tcgo" data-act="tcgo" disabled>이 카드로 정하기</button><button data-act="tcroll" ${t.rr ? "disabled" : ""}>${t.rr ? "다시 뽑기를 썼어요" : "다시 뽑기 (대회에 한 번)"}</button></div>`, 1); return true;
};
ACT.tcsel = v => { const a = G.ask[0], t = tnById(G, a.t); tcs = +v; document.querySelectorAll(".tcs .tc").forEach((b, i) => b.setAttribute("aria-pressed", i === tcs)); $("#tca").innerHTML = tcAfter(a, t); $("#tcgo").disabled = false; };
ACT.tcgo = () => { const a = G.ask[0]; if (tcs < 0 || !tcPick(G, a, tcs)) return; G.ask.shift(); toast(`「${TC[a.L[tcs][0]][0]}」 카드를 얻었어요`); tcs = -1; done(); };
ACT.tcroll = () => { const a = G.ask[0]; if (tcRoll(G, a)) { save(); ASKS.tnc(a, F(G, a.f)); } };
/* 우승하면 카드 하나가 능력치로 남는다 */
ASKS.tnkeep = (a, f) => {
  const t = tnById(G, a.t), L = t && f ? tcGroup(tcOf(t, f.id)).filter(([k]) => f.at[TC[k][4]] < 20) : []; if (!L.length) return false;
  modal(`<h2>몸에 남길 카드를 고르세요</h2><p>강화 카드는 대회와 함께 사라져요. 우승한 선수는 그 가운데 하나를 능력치로 영영 가져가요.</p><div class="pick">${L.map(([k, , r]) => `<button class="tck t${r}" data-act="tnkeep" data-v="${k}">${tcIcon(k)}<span><b>${TC[k][0]}</b><small>${TC[k][4]}</small></span><span><b>${attr(f, TC[k][4])} → ${Math.min(20, attr(f, TC[k][4]) + 1)}</b></span></button>`).join("")}</div>`); return true;
};
ACT.tnkeep = v => { const a = G.ask.shift(); toast(`${tcKeep(G, a, v)}이 1 올랐어요`.replace(/^(.*)이 1/, (_, n) => `${j(n, "이/가")} 1`)); done(); };
/* 경기 앞과 작전판에서 양쪽 카드 견주기 */
const tcBoth = b => { const t = b && b.tn && tnById(G, b.tn); if (!t) return ""; const A = tcOf(t, b.a), O = tcOf(t, b.b); return A.length || O.length ? `<div class="tcb"><div><h3>우리 강화 카드</h3>${tcChips(A, "없어요")}</div><div><h3>상대 강화 카드</h3>${tcChips(O, "없어요")}</div></div>` : ""; };
