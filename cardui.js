/* 선수 이름을 누르면 열리는 기록 창. 보던 화면 위에 따로 떠서, 닫으면 보던 자리 그대로다 */

/* ── 누를 수 있는 이름 ── 기록에서 지워진 사람은 그냥 글자로 둔다. tail 은 이름에 붙는 조사나 쉼표 */
const nameB = (f, alt, tail = "") => { const n = esc(alt ?? (f ? f.name : "")), b = f && F(G, f.id) ? `<button class="nmb" data-act="fcard" data-v="${f.id}">${n}</button>` : n; return tail ? `<span class="nmw">${b}${tail}</span>` : b; };
/* 글 속의 이름을 찾는 표. 한 번 그리는 동안만 쓰고 버린다 */
const NAME_JOSA = "이가을를은는의에한과와랑도만로으전측님씨야아보처부까라네", nameChar = c => c !== undefined && /[가-힣A-Za-z0-9]/.test(c);
let nameMemo = null;
function nameBook() {
  if (nameMemo) return nameMemo; const M = new Map(), K = G.kids, gyms = [G.gym, ...(G.gyms || []).map(g => g.n)].filter(Boolean);
  G.fs.forEach(f => { const L = M.get(f.name); if (L) L.push(f); else M.set(f.name, [f]); });
  /* 코치, 유소년, 다른 체육관 감독, 체육관과 이름이 같으면 번호로 확인된 사람만 잇는다 */
  const same = new Set([...(G.staff || []), ...(G.mkt || []), ...(K ? [...K.L, ...K.next] : [])].map(c => c.name).concat((G.gyms || []).map(g => g.boss), gyms));
  const re = new RegExp([...new Set([...M.keys(), ...gyms])].filter(Boolean).sort((a, b) => b.length - a.length).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g");
  queueMicrotask(() => nameMemo = null); return nameMemo = { M, same, re };
}
/* 글 속의 선수 이름만 단추로 바꾼다. ids 는 이 글과 관계있는 선수 번호, max 는 글이 쓰인 때의 번호(그 뒤에 생긴 동명이인은 뺀다) */
function nameIn(t, ids = [], max = 1e9) {
  t = String(t ?? ""); const { M, same, re } = nameBook(); let out = "", at = 0, m; re.lastIndex = 0;
  while ((m = re.exec(t))) {
    const n = m[0], i = m.index, e = i + n.length; if (!M.has(n)) continue;
    if (nameChar(t[i - 1]) || nameChar(t[e]) && !NAME_JOSA.includes(t[e])) { re.lastIndex = i + 1; continue; }
    const L = M.get(n).filter(f => f.id < max), f = L.find(f => ids.includes(f.id)) || (L.length === 1 && n.length > 2 && !same.has(n) ? L[0] : null); if (!f) continue;
    const tail = /^[가-힣]{0,4}[.,!?"”’):]?/.exec(t.slice(e))[0]; out += esc(t.slice(at, i)) + nameB(f, n, esc(tail)); at = re.lastIndex = e + tail.length;
  }
  return out + esc(t.slice(at));
}
const postIn = (p, t) => nameIn(t, [p.au.id, p.to, ...(p.shot ? [p.shot.a.id, p.shot.b.id] : [])], p.id);

/* ── 기록 ── 이 창과 「몸과 기록」 화면이 같이 쓴다 */
/* 이기고 진 방법. 게임이 시작되기 전 패배는 방법이 남아 있지 않아 「모름」에 둔다 */
const recSum = f => {
  const m = f.lm || [0, 0, 0, 0, 0], W = [f.ko, f.sub, Math.max(0, f.w - f.ko - f.sub - m[4]), m[4]], no = Math.max(0, f.l - m[0] - m[1] - m[2] - m[3]), C = W[3] + m[3] ? [0, 1, 2, 3] : [0, 1, 2];
  const row = (n, c, A, x) => `<tr><th scope="row" class="${c}">${n}</th>${C.map(i => `<td>${A[i]}</td>`).join("")}${no ? `<td>${x}</td>` : ""}</tr>`;
  return `<table class="rt"><thead><tr><th></th>${C.map(i => `<th>${["KO/TKO", "서브미션", "판정", "실격"][i]}</th>`).join("")}${no ? "<th>모름</th>" : ""}</tr></thead><tbody>${row(`${f.w}승`, "up", W, 0)}${row(`${f.l}패`, "dn", m, no)}</tbody></table>${recForm(f)}`;
};
const recForm = f => {
  const A = fightsOf(f), L = A.filter(h => h.r !== "무효"), s = f.streak, nc = Math.max(f.nc || 0, A.length - L.length), T = L.filter(h => h.title), str = X => { const n = r => X.filter(h => h.r === r).length; return `${n("승")}승 ${n("패")}패${n("무") ? ` ${n("무")}무` : ""}`; };
  return `${f.d ? kv("무승부", `${f.d}번`) : ""}${nc ? kv("무효", `${nc}번`) : ""}${kv("최근 흐름", s ? `${Math.abs(s)}연${s > 0 ? "승" : "패"}` : "-", s > 0 ? "up" : s < 0 ? "dn" : "")}${L.length ? kv(`최근 ${Math.min(5, L.length)}경기`, str(L.slice(-5))) : ""}${T.length ? kv(L.length < f.w + f.l + f.d ? "기록에 남은 타이틀전" : "타이틀전", str(T)) : ""}`;
};
const recCut = L => L.map((x, i) => `<span class="nmw">${x}${i < L.length - 1 ? "," : ""}</span>`).join(" ");
const recHow = h => { const rd = h.rd ? `${h.rd}라운드` : "", L = (h.how === "판정" ? [`${rd} 판정`.trim(), h.by] : [h.t && rd ? `${rd} ${clk(h.t)}` : rd, h.by && h.by !== h.how ? `${h.by} ${h.how}`.trim() : h.how]).filter(Boolean); return L.length ? `<p class="sub">${recCut(L)}</p>` : ""; };
/* 게임이 시작되기 전 경기는 시작에서 거꾸로 센다 */
const recDate = w => w > 0 ? dateStr(w) : w > -51 ? `시작 ${1 - w}주 전` : `시작 ${Math.floor((1 - w) / 52)}년 전`;
const recLine = s => s ? `<p class="sub">${recCut([["타격", 0], ["넘어뜨림", 2], ["다운", 4]].filter(([, i]) => !i || s[i] + s[i + 6]).map(([n, i]) => `${n} ${s[i]} 대 ${s[i + 6]}`))}</p>` : "";
const recRow = h => { const o = F(G, h.id); return `<div class="fr"><span class="tag ${h.r === "승" ? "g" : h.r === "패" ? "r" : "z"}">${h.r}</span><p><b>${nameB(o, o ? o.name : h.n)}</b>${h.title ? ` <span class="tag y">타이틀전</span>` : ""}</p><small>${recDate(h.w)}</small><div>${recHow(h)}${recLine(h.s)}</div></div>`; };
const REC_N = 8;
const recList = (f, all) => {
  const L = fightsOf(f).reverse(), no = f.w + f.l + f.d - L.filter(h => h.r !== "무효").length;
  return `${(all ? L : L.slice(0, REC_N)).map(recRow).join("")}${L.length > REC_N ? `<p style="padding-top:12px"><button data-act="recall" data-v="${f.id}" aria-expanded="${!!all}">${all ? `최근 ${REC_N}경기만 보기` : `${L.length}경기 모두 보기`}</button></p>` : ""}${no > 0 ? `<p class="sub" style="padding-top:10px">${L.length ? "나머지" : "지난"} ${no}경기는 자세한 기록이 없어요.</p>` : L.length ? "" : `<p class="sub">아직 치른 경기가 없어요.</p>`}`;
};
/* 숫자가 남은 경기만 더한다 */
const recNums = f => {
  const L = fightsOf(f).filter(h => h.s), n = L.length; if (!n) return `<p class="sub">맞힌 타격 같은 숫자는 우리 선수와 싸웠거나 우리 선수가 나온 대회의 경기만 남아요.</p>`;
  const S = L[0].s.map((_, i) => L.reduce((a, h) => a + h.s[i], 0)), per = v => (v / n).toFixed(1), pc = (a, b) => b ? `${Math.round(a / b * 100)}%` : "-";
  return `<p class="sub">숫자가 남은 ${n}경기를 더했어요.</p>${kv("맞힌 타격", `한 경기 ${per(S[0])}번, ${pc(S[0], S[1])}`)}${kv("맞은 타격", `한 경기 ${per(S[6])}번, ${pc(S[6], S[7])}`)}${kv("넘어뜨림", `한 경기 ${per(S[2])}번, ${pc(S[2], S[3])}`)}${kv("상대 태클 막음", `${S[9]}번 중 ${S[9] - S[8]}번, ${pc(S[9] - S[8], S[9])}`)}${kv("다운시킴 / 다운당함", `${S[4]}번 / ${S[10]}번`)}${kv("위에서 누른 시간", `한 경기 ${clk(S[5] / n)}`)}`;
};
const recNow = f => {
  const r = rankOf(G, f), on = !f.retired && isChamp(G, f), B = [on ? `${wcName(f)} ${f.org === 2 ? "세계 " : ""}챔피언` : "", ...[[f.wbelts, 2, "세계 "], [f.belts, 1, ""]].flatMap(([L, o, t]) => (L || []).filter(w => !(on && f.org === o && w === wcOf(f))).map(w => `전 ${WC[w].n} ${t}챔피언`))].filter(Boolean);
  const lo = () => 1 + G.fs.filter(x => !x.org && !x.retired && wcOf(x) === wcOf(f) && x.elo > f.elo).length;
  return `${kv("랭킹", f.retired ? "은퇴" : on ? rankStr(G, f) : f.org ? `${f.org === 2 ? "세계 " : ""}${r}위` : `동네 대회 ${lo()}위`)}${f.best ? kv("가장 높았던 순위", f.best) : ""}${kv("벨트", B.join("<br>") || "없음", on ? "up" : "")}${on && defN(G, f) ? kv("벨트 방어", `${defN(G, f)}번`) : ""}${kv("단체", f.retired ? "은퇴" : ORG[f.org])}${kv("체육관", f.retired && G.hall.some(h => h.f === f.id) ? `${esc(G.gym)} 출신` : gymTag(f))}${kv("체급", `${wcName(f)} ${limitOf(f)}kg`)}${kv("나이", `${f.age}세`)}`;
};
/* 우리 선수의 「몸과 기록」 화면 */
let recOpen = 0;
const recPart = f => `<section><h2>전적</h2>${recSum(f)}</section><section><h2>경기 기록</h2>${recList(f, recOpen === f.id)}</section><section><h2>경기 숫자</h2>${recNums(f)}</section>`;

/* ── 창 ── */
let fcS = null; /* { el, L: [지나온 선수: id, 탭, 펼침, 스크롤, 누른 자리], key: 처음 누른 자리 } */
const fcNow = () => fcS.L[fcS.L.length - 1], fcBox = () => fcS.el.firstChild;
/* 누른 이름의 자리. 뒤 화면이 다시 그려져도 같은 이름을 찾아 돌려준다 */
const fcKey = e => { const r = e && e.closest && e.closest("#app,#layer,.fp"); if (!r) return null; const q = `${r.id ? "#" + r.id : ".fp"} [data-act="${e.dataset.act}"]${e.dataset.v === undefined ? "" : `[data-v="${e.dataset.v}"]`}`; return { e, q, n: [...document.querySelectorAll(q)].indexOf(e) }; };
const fcFocus = k => { const L = k ? document.querySelectorAll(k.q) : [], e = k && k.e.isConnected ? k.e : L[k && k.n] || L[0] || (fcS && fcBox()); if (e) e.focus({ preventScroll: true }); };
const fcHead = f => { const e = G.eye.find(e => e.f === f.id), on = !f.retired && isChamp(G, f); return `<div class="row fph">${face(f, 1)}<div class="grow"><h2>${nickTag(f)}${esc(f.name)}</h2><p><span class="tag ${on ? "y" : f.retired ? "z" : "b"}">${f.retired ? "은퇴" : rankStr(G, f)}</span> <b>${rec(f)}</b></p><p>${f.age}세, ${typeS(f)}. ${wcName(f)}, ${gymTag(f)}${e ? `. <span class="dn">${G.gyms.find(g => g.id === e.g).n}도 노리고 있어요</span>` : ""}</p><p>${ovB(f)}${f.retired ? "" : ` <span class="nmw">잠재력 ${stars(potStar(f))}</span>`}${f.mine ? "" : ` <span class="sub nmw">알려진 정도 ${Math.round(f.know)}%</span>`}${f.mine || f.retired || f.know >= 90 ? "" : ` <button class="lk nmw" data-act="watch" data-v="${f.id}" data-back="1" ${G.money < 30 ? "disabled" : ""}>경기 보러 가기 (30만원)</button>`}</p></div></div>`; };
const fcPart = [
  (f, c) => `<div class="fpr"><div><h3>전적</h3>${recSum(f)}</div><div><h3>경기 기록</h3>${recList(f, c.all)}</div><div><h3>지금</h3>${recNow(f)}${foeCard(f)}<h3>경기 숫자</h3>${recNums(f)}</div></div>`,
  f => `${f.know >= 95 || f.mine ? "" : `<p class="sub" style="margin-bottom:12px">범위로 보이는 숫자는 아직 정확히 모르는 능력치예요.</p>`}${f.know >= 95 && Object.values(modsOf(f)).some(v => v) ? `<p class="sub" style="margin-bottom:12px">초록과 빨강 숫자를 누르면 이유가 나와요.</p>` : ""}${attrs(f)}`,
  f => `<div class="cols"><div><h3>몸과 자세</h3>${bodyInfo(f)}</div><div><h3>특성</h3>${traits(f)}</div></div>`
];
/* 경기 결과나 물어보는 창 위에서는 그 창을 지우는 단추를 숨긴다 */
const fcActs = f => {
  const free = !layer.querySelector(".fight") && !G.ask.length, full = mine(G).length >= GYM[G.lv].slot, fee = feeOf(G, f), poor = fee > G.money;
  return `${fcS.L.length > 1 ? `<button data-act="fcback">뒤로</button>` : ""}${f.mine && free ? `<button data-act="fcgo" data-v="${f.id}">선수 화면으로</button>` : ""}${free && canSign(f) ? `<button class="go" data-act="fcsign" data-v="${f.id}" ${full || poor ? "disabled" : ""}>${full ? "선수 자리가 없음" : poor ? `이적료 ${won(fee)}, 돈이 모자라요` : fee ? `이적료 ${won(fee)} 내고 제안` : "계약 제안"}</button>` : ""}<button data-act="fcend">닫기</button>`;
};
/* move 는 다른 선수로 넘어갈 때. 아니면 보던 높이와 누르던 단추를 지킨다 */
function fcDraw(move) {
  if (!fcS) return; const c = fcNow(), f = F(G, c.id), k = fcKey(document.activeElement); if (!f) return fcClose(); if (!move && fcBox()) c.top = fcBox().scrollTop;
  fcS.el.setAttribute("aria-label", `${f.name} 선수 기록`); fcS.el.innerHTML = `<div class="sheet w" tabindex="-1">${fcHead(f)}${seg("fctab", ["기록", "능력치", "몸과 특성"], c.tab)}<div class="fpb">${fcPart[c.tab](f, c)}</div><div class="act">${fcActs(f)}</div></div>`; mount(); fcBox().scrollTop = c.top; if (!move) fcFocus(k);
}
function profile(f, e) {
  if (!f || !F(G, f.id)) return;
  if (fcS) { const c = fcNow(); if (c.id === f.id) return; c.top = fcBox().scrollTop; c.key = fcKey(e); }
  else { const el = document.createElement("div"); el.className = "modal fp"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.addEventListener("click", x => { if (x.target === el) fcClose(); }); document.body.append(el); fcS = { el, L: [], key: fcKey(e) }; }
  /* 영입 화면에서는 능력치부터 */
  fcS.L.push({ id: f.id, tab: !fcS.L.length && e && e.closest("#app") && page() === "scout" ? 1 : 0, all: false, top: 0 }); if (fcS.L.length > 40) fcS.L.shift(); fcDraw(1); fcBox().focus({ preventScroll: true });
}
function fcClose(quiet) { if (!fcS) return; const k = fcS.key; fcS.el.remove(); fcS = null; if (!quiet) fcFocus(k); }
Object.assign(ACT, {
  fcard(v, e) { profile(F(G, +v), e); }, fcend() { fcClose(); }, fcgo(v) { fcClose(1); ACT.open(v); }, fcsign(v) { fcClose(1); ACT.sign(v); },
  fcback() { if (fcS.L.length < 2) return fcClose(); fcS.L.pop(); fcDraw(1); fcFocus(fcNow().key); },
  fctab(v) { fcNow().tab = +v; fcDraw(); },
  recall(v, e) { if (e.closest(".fp")) { fcNow().all = !fcNow().all; return fcDraw(); } const k = fcKey(e); recOpen = recOpen === +v ? 0 : +v; render(1); fcFocus(k); }
});
document.addEventListener("keydown", e => {
  if (!fcS || RV || whyEl) return; if (e.key === "Escape") { e.preventDefault(); fcClose(); }
  if (e.key === "Tab") { const L = [...fcS.el.querySelectorAll("button:not(:disabled)")], i = L.indexOf(document.activeElement); e.preventDefault(); L[i < 0 ? e.shiftKey ? L.length - 1 : 0 : (i + (e.shiftKey ? L.length - 1 : 1)) % L.length].focus(); }
}, true);
