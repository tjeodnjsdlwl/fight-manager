/* 강화 카드 화면: 세 장 펼치기, 쌓은 카드, 우승 뒤 하나 남기기 */
const TC_I = {
  fist: "M8 20V11a2.5 2.5 0 0 1 5 0V9a2.5 2.5 0 0 1 5 0v1a2.5 2.5 0 0 1 5 0v2a2.3 2.3 0 0 1 4.500 0V21c0 5-3.500 8-9 8S8 26 8 20ZM8 18h9a3 3 0 0 1 0 6h-4", eye: "M3 17Q17 3 31 17Q17 31 3 17ZM17 11.500a5.500 5.500 0 1 0 0 11a5.500 5.500 0 0 0 0-11ZM17 15.500v3", bolt: "M19 3L7 19h9l-2 12L27 14h-9Z",
  grab: "M17 5a4 4 0 1 0 0 8a4 4 0 0 0 0-8ZM5 29q0-11 12-11t12 11M5 22l7 5M29 22l-7 5", guard: "M17 4L29 8v9q0 9-12 14Q5 26 5 17V8ZM11 17l4.500 4.500L24 13", heart: "M17 29Q4 20 4 12a6.500 6.500 0 0 1 13-2a6.500 6.500 0 0 1 13 2q0 8-13 17ZM8 16h5l2-4l4 8l2-4h5", coin: "M17 4a13 13 0 1 0 0 26a13 13 0 0 0 0-26ZM10 12l3.500 10L17 13l3.500 9L24 12M9 16.500h16",
  arm: "M5 27q-1-8 3-12l2-8q4-3 7 0l-1 4l-3 1l1 4q3-3 7-2q8 1 8 8q0 6-6 6ZM17 18q-3 0-4 3", star: "M17 3l4.300 9l9.700 1.300l-7.200 6.800l1.900 9.900L17 25.200L8.300 30l1.900-9.900L3 13.300l9.700-1.300Z", tumb: "M17 3a6 6 0 0 1 5 9.500a9.500 9.500 0 1 1-10 0A6 6 0 0 1 17 3ZM15 8h.1M19 8h.1M14 20q3 3 6 0", drop: "M17 3Q27 16 27 21a10 10 0 0 1-20 0Q7 16 17 3ZM12 21a5 5 0 0 0 5 5", thorn: "M17 3l3 7l7-3l-3 7l7 3l-7 3l3 7l-7-3l-3 7l-3-7l-7 3l3-7l-7-3l7-3l-3-7l7 3ZM17 14a3 3 0 1 0 0 6a3 3 0 0 0 0-6Z",
  snow: "M17 3v28M5 10l24 14M29 10L5 24M13 5l4 4l4-4M13 29l4-4l4 4", axe: "M9 31L22 8M15 7q5-5 13-2q3 8-2 13ZM6 28l6 3", bone: "M11 23L23 11a4 4 0 1 1 5-4a4 4 0 1 1-2 6L14 25a4 4 0 1 1-5 3a4 4 0 1 1 2-5Z", one: "M17 4a13 13 0 1 0 0 26a13 13 0 0 0 0-26ZM13 13l5-3v14M13 24h9", bag: "M12 9Q8 4 11 4h12q3 0-1 5M12 9h10q8 7 8 14q0 7-7 7H11q-7 0-7-7q0-7 8-14ZM13 18l8 6M21 18l-8 6",
  dice: "M6 6h22v22H6ZM12 12h.1M22 12h.1M17 17h.1M12 22h.1M22 22h.1", twin: "M17 3v28M13 8L4 27h9ZM21 8l9 19h-9Z", anvil: "M4 11h26q-1 7-9 8v4l4 5H10l4-5v-4q-7-1-10-8ZM13 5h9"
};
const tcIcon = k => `<svg viewBox="0 0 34 34" aria-hidden="true"><path d="${TC_I[TC[k][1]]}" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
const tcTxt = (k, v) => TC[k][2].replace("#", v), tcBad = (k, v) => TC[k][5][0].replace("#", v);
/* 효과의 숫자만: +15%, -8%, +3, 2번 */
const TC_N = /[+-]?#(%|번|장)?/, tcNum = (k, v) => TC[k][2].match(TC_N)[0].replace("#", v);
let tcs = -1; /* 고른 카드 */
/* 종류마다 묶어서 [카드, 장수, 가장 높은 등급, 합] */
const tcGroup = L => { const M = {}, S = tcSum(L); L.forEach(([k, r]) => { const m = M[k] = M[k] || [k, 0, 0, S[k]]; m[1]++; m[2] = Math.max(m[2], r); }); return Object.values(M).map(m => [...m, TC[m[0]][5] ? S[TC[m[0]][5][2] || "open"] : 0]); };
const tcChips = (L, none = "아직 없어요") => L.length ? `<ul class="tcl">${tcGroup(L).map(([k, n, r, v, bad]) => `<li class="t${r}">${tcIcon(k)}<span><b>${TC[k][0]}${n > 1 ? ` ${n}장<i>${tcLv(n)}</i>` : ""}</b><small>${tcTxt(k, v)}${bad ? `, ${tcBad(k, bad)}` : ""}</small></span></li>`).join("")}${tcSets(L).map(x => `<li class="set"><span><b>조합: ${x[0]}</b><small>${x[3]}</small></span></li>`).join("")}</ul>` : `<p class="sub" style="margin:4px 0 14px">${none}</p>`;
/* 128강부터 결승까지 어디쯤인지 */
const tnSteps = (t, lost) => `<ol class="rn" aria-label="토너먼트에서 지금 ${TN_R[Math.min(TN_LAST, t.st) - 1] || "신청 중"}">${TN_R.map((n, i) => { const m = t.r && t.r[i] && t.my ? t.r[i].find(m => m.a === t.my || m.b === t.my) : null, d = m && m.w !== undefined ? (m.w === 1) === (m.b === t.my) ? "w" : "l" : m ? "now" : ""; return `<li class="${d}"><i></i><span>${n.replace("강", "")}</span></li>`; }).join("")}</ol>`;
const tcOdds = r => `<p class="tco">나올 확률 ${TC_T.map((n, i) => `<span class="t${i}">${n} ${TC_P[r][i]}%</span>`).join("")}</p>`;
/* 이 카드를 뽑으면: 몇 장째인지, 완성되는 조합, 짝이 되는 카드 */
const tcTag = (L, [k]) => { const n = tcOnce(k) ? 0 : L.filter(x => x[0] === k).length, S = n || tcOnce(k) ? [] : TC_SET.filter(x => x[1] === k || x[2] === k), d = S.find(x => L.some(y => y[0] === (x[1] === k ? x[2] : x[1]))); return n ? [tcLv(n + 1) + "!", ""] : d ? ["조합 완성!", d[0]] : ["", S[0] ? `짝: ${TC[S[0][1] === k ? S[0][2] : S[0][1]][0]}` : ""]; };
const tcCard = (L, [k, r], i) => { const [up, say] = tcTag(L, [k]), T = TC[k][2], m = T.match(TC_N)[0]; return `<button class="tc t${r}" style="--i:${i}" data-act="tcsel" data-v="${i}" aria-pressed="${tcs === i}"><em>${TC_T[r]}</em>${up ? `<u>${up}</u>` : ""}${tcIcon(k)}<b>${TC[k][0]}</b><span>${T.replace(m, `<strong${T.endsWith(m) ? "" : ' class="in"'}>${m.replace("#", TC[k][3][r])}</strong>`)}</span>${TC[k][5] ? `<small>${tcBad(k, TC[k][5][1][r])}</small>` : ""}${say ? `<i>${say}</i>` : ""}</button>`; };
/* 고른 카드를 쓰면 무엇이 얼마에서 얼마로 바뀌는지 */
const tcAfter = (a, t) => {
  if (tcs < 0) return "카드를 누르면 얼마나 세지는지 나와요."; const c = a.L[tcs], [k, r] = c, L = tcOf(t, a.f), N = tcUse(L, c), A = tcGroup(L), B = tcGroup(N);
  if (k === "loot") return `이기면 <b>진 상대의 카드</b>를 한 장 빼앗아요. 앞으로 <b>${(t.lt || 0) + TC[k][3][r]}번</b>.`; if (k === "dice") return `이번 경기는 체력 <b>${TC[k][3][r]}</b>으로 시작하고, 이기면 다음 세 장이 <b>모두 유니크</b>예요.`;
  const D = B.map(y => { const x = A.find(x => x[0] === y[0]); return !x ? `${TC[y[0]][0]} <b>${tcNum(y[0], y[3])}</b>` : x[3] !== y[3] ? `${TC[y[0]][0]} ${tcNum(x[0], x[3])} → <b>${tcNum(y[0], y[3])}</b>${y[1] > x[1] ? ` (${tcLv(y[1])})` : ""}` : ""; }).filter(Boolean), S = tcSets(N).filter(x => !tcSets(L).includes(x)).map(x => `조합 「${x[0]}」 완성: <b>${x[3]}</b>`);
  return [...D, ...S].join("<br>") || "이미 끝까지 올라서 더 세지지 않아요.";
};
/* 조합표: 가진 카드에 표시 */
const tcBook = L => { const has = k => L.some(x => x[0] === k) ? ' class="on"' : ""; return `<details class="tcbk"><summary>조합표 ${TC_SET.length}가지, 완성 ${tcSets(L).length}개</summary><p>같은 카드는 2장이면 강화(합의 1.25배), 3장이면 각성(1.6배)이 돼요.</p><ul>${TC_SET.map(x => `<li${has(x[1]) && has(x[2]) ? ' class="ok"' : ""}><b>${x[0]}</b><span><i${has(x[1])}>${TC[x[1]][0]}</i> + <i${has(x[2])}>${TC[x[2]][0]}</i></span><small>${x[3]}</small></li>`).join("")}</ul></details>`; };
ASKS.tnc = (a, f) => {
  const t = tnById(G, a.t); if (!t || !f || !f.mine || t.me !== f.id) return false; tcs = -1; const L = tcOf(t, f.id), m = tnMine(t), o = m && F(G, m.a === f.id ? m.b : m.a);
  modal(`<div class="tch"><h2>${a.r ? `${TN_R[a.r - 1]} 통과!` : "첫 강화 카드"}</h2><p>${a.r ? `${TN_R[a.r]}에 들고 갈 카드를 한 장 고르세요.` : "이길 때마다 한 장씩 쌓여요. 한 장 고르고 시작하세요."}</p>${tnSteps(t)}</div>${a.got ? `<div class="tcg t${a.got[1]}">${tcIcon(a.got[0])}<span><b>약탈 성공: ${TC[a.got[0]][0]}</b><small>${a.got[2] ? "진 상대의 카드를 빼앗았어요" : "상대가 빈손이라 한 장 주웠어요"}. ${tcTxt(a.got[0], TC[a.got[0]][3][a.got[1]])}</small></span></div>` : ""}<div class="tcs">${a.L.map((c, i) => tcCard(L, c, i)).join("")}</div>${a.top ? `<p class="tco">도박 성공! 세 장 모두 유니크예요.</p>` : tcOdds(a.r)}<p class="tca" id="tca">${tcAfter(a, t)}</p><h3>${nameB(f, null, "의")} 카드 ${L.length}장${t.lt ? `, 약탈 ${t.lt}번 남음` : ""}</h3>${tcChips(L)}${tcBook(L)}${o ? `<h3>다음 상대 ${nameB(o)}</h3><p style="margin-bottom:6px">오버롤 ${ovS(o)}, ${rec(o)}</p>${tcChips(tcOf(t, o.id), "강화 카드가 없어요")}` : ""}<div class="act"><button class="go" id="tcgo" data-act="tcgo" disabled>이 카드로 정하기</button><button data-act="tcroll" ${t.rr ? "disabled" : ""}>${t.rr ? "다시 뽑기를 썼어요" : "다시 뽑기 (대회에 한 번)"}</button></div>`, 1); return true;
};
ACT.tcsel = v => { const a = G.ask[0], t = tnById(G, a.t); tcs = +v; document.querySelectorAll(".tcs .tc").forEach((b, i) => b.setAttribute("aria-pressed", i === tcs)); $("#tca").innerHTML = tcAfter(a, t); $("#tcgo").disabled = false; };
ACT.tcgo = () => { const a = G.ask[0]; if (tcs < 0 || !tcPick(G, a, tcs)) return; G.ask.shift(); const k = a.L[tcs][0]; toast(k === "twin" ? "거울이 가장 좋은 카드를 한 장 더 만들었어요" : k === "temper" ? "낮은 카드의 등급이 올랐어요" : `「${TC[k][0]}」 카드를 ${tcOnce(k) ? "썼어요" : "얻었어요"}`); tcs = -1; done(); };
ACT.tcroll = () => { const a = G.ask[0]; if (tcRoll(G, a)) { save(); ASKS.tnc(a, F(G, a.f)); } };
/* 우승하면 카드 하나가 능력치로 남는다 */
ASKS.tnkeep = (a, f) => {
  const t = tnById(G, a.t), L = t && f ? tcGroup(tcOf(t, f.id)).filter(([k]) => f.at[TC[k][4]] < 20) : []; if (!L.length) return false;
  modal(`<h2>몸에 남길 카드를 고르세요</h2><p>강화 카드는 대회와 함께 사라져요. 우승한 선수는 그 가운데 하나를 능력치로 영영 가져가요.</p><div class="pick">${L.map(([k, , r]) => `<button class="tck t${r}" data-act="tnkeep" data-v="${k}">${tcIcon(k)}<span><b>${TC[k][0]}</b><small>${TC[k][4]}</small></span><span><b>${attr(f, TC[k][4])} → ${Math.min(20, attr(f, TC[k][4]) + 1)}</b></span></button>`).join("")}</div>`); return true;
};
ACT.tnkeep = v => { const a = G.ask.shift(); toast(`${tcKeep(G, a, v)}이 1 올랐어요`.replace(/^(.*)이 1/, (_, n) => `${j(n, "이/가")} 1`)); done(); };
/* 경기 앞과 작전판에서 양쪽 카드 견주기 */
const tcBoth = b => { const t = b && b.tn && tnById(G, b.tn); if (!t) return ""; const A = tcOf(t, b.a), O = tcOf(t, b.b); return A.length || O.length ? `<div class="tcb"><div><h3>우리 강화 카드</h3>${tcChips(A, "없어요")}</div><div><h3>상대 강화 카드</h3>${tcChips(O, "없어요")}</div></div>` : ""; };
