/* 캠프 화면과 코치 화면 */
const bookOf = f => G.books.find(b => b.a === f.id);
/* 보고서 한 줄. 캠프, 라운드 사이, 결과에서 같이 쓴다 */
const noteRow = (n, act = "") => `<div class="note ${n.rv ? n.ok ? "yes" : "no" : ""}"><p><b>${esc(noteText(n))}</b><span>${n.rv ? n.ok ? "맞았어요" : "틀렸어요" : `맞을 확률 ${n.sure}%`}</span></p><small>${esc(n.by)}</small>${act}</div>`;
const holeBtns = (f, n) => `<div class="nb">${HOLES[n.v].by.map(t => { const v = (f.use || {})[t] ?? (famOf(f, t) === 100 ? 3 : 1); return `<button data-act="cuse" data-v="${t}" data-l="${v}" aria-label="${t}, ${USE[v]}">${t} <i>${USE[v]}</i></button>`; }).join("")}</div>`;
const togg = (act, v, on, txt) => `<button data-act="${act}" data-v="${v}" aria-pressed="${on}" class="tg">${txt}</button>`;
function reportView(f, b) {
  const R = repOf(b), o = F(G, b.b), rate = scoutRate(G, f), next = NOTE_AT[R.n.length], a = coachOf(G, "분석관"), g = (f.drill || {}).guard || [], left = b.week - G.week;
  return `<section><div class="hd"><h2>상대 보고서</h2><span class="sub">${R.n.length} / ${NOTE_AT.length}줄</span></div><div class="row" style="align-items:center;margin-bottom:10px">${face(o)}<div class="grow"><strong><button class="lk" data-act="open" data-v="${o.id}">${esc(o.name)}</button></strong><p class="sub">오버롤 ${ovS(o)}. ${rec(o)}, ${rankStr(G, o)}. ${baseOf(o)}, ${o.st}</p></div></div>
  ${R.n.map(n => noteRow(n, n.k === "구멍" ? holeBtns(f, n) : n.k === "무기" ? `<div class="nb">${togg("guard", n.v, g.includes(n.v), `${n.v} 막기 연습 ${g.includes(n.v) ? "중" : "하기"}`)}</div>` : "")).join("")}
  ${next ? `<p class="sub" style="padding:10px 0">${left > 0 ? `다음 줄까지 ${Math.max(1, Math.ceil((next - R.p) / rate))}주쯤 걸려요. ` : ""}${a ? `분석관 ${esc(a.name)}, 눈 ${a.eye}.` : "분석관이 없어서 느리고 자주 틀려요."}</p>` : ""}
  <div class="row"><button data-act="watch" data-v="${o.id}" ${o.know >= 90 || G.money < 30 ? "disabled" : ""}>상대 경기 보러 가기 (30만원)</button><button data-act="cmp" data-v="${f.id},${o.id}">두 선수 비교</button>${a ? "" : `<button data-act="tab" data-v="staff">분석관 구하기</button>`}</div></section>`;
}
const drillBar = (n, v, to, x) => `<div class="dr"><p><b>${n}</b><span>${Math.round(v)}%${to > v + .5 ? ` <em class="up">→ ${Math.round(to)}%</em>` : ""}</span></p>${bar(v, v >= 70 ? "gr" : v < 35 ? "rd" : "")}${x ? `<small>${x}</small>` : ""}</div>`;
function drillView(f) {
  const L = drillList(f), n = practiceDays(f), q = structuredClone(f), c = planCoach(G), hurt = f.inj.length > 0; if (!hurt) for (let i = 0; i < n; i++) practice(G, q);
  const done = Object.entries(f.use || {}).filter(([t, v]) => v > 1 && famOf(f, t) >= 100), U = f.use || {};
  return `<section><div class="hd"><h2>작전 연습</h2><button data-act="advice">코치 추천대로</button></div><p class="sub" style="margin-bottom:10px">연습한 만큼 경기에서 자주, 정확하게 나와요. 많이 고르면 하나하나는 덜 익어요.</p>
  ${L.map(([k, t]) => k === "기술" ? drillBar(`${t} (${USE[U[t]]})`, famOf(f, t), famOf(q, t)) : k === "막기" ? drillBar(`상대 ${t} 막기`, guardOfT(f, t), guardOfT(q, t)) : k === "콤보" ? drillBar(`콤비네이션 「${esc(f.sets[t].n)}」`, f.sets[t].fam, q.sets[t].fam) : drillBar(`우리 빈틈 메우기: ${k = t}`, patchOf(f, t), patchOf(q, t))).join("") || `<p class="coach">아직 고른 작전이 없어요. 보고서에서 노릴 빈틈을 누르거나 코치 추천을 받아 보세요.</p>`}
  ${done.map(([t]) => drillBar(t, 100, 100, "이미 몸에 붙은 기술")).join("")}
  ${pracSeg(f)}
  <p class="sub" style="padding-top:8px">${hurt ? "다쳐서 지금은 연습할 수 없어요. " : ""}${c ? `${esc(c.name)} 코치가 가르쳐요 (작전 ${c.plan}). ` : "감독이 직접 가르쳐요. 작전에 밝은 코치가 있으면 더 빨라요. "}나머지 날은 훈련표대로 해요.</p></section>`;
}
const cuseBtn = (f, t) => { const v = (f.use || {})[t] ?? (famOf(f, t) === 100 ? 3 : 1); return `<button data-act="cuse" data-v="${t}" data-l="${v}" aria-label="${t}, ${USE[v]}. 누르면 바뀜"><b>${t}</b><i>${USE[v]}</i><small>익힘 ${Math.round(famOf(f, t))}%</small></button>`; };
let moreT = false;
VIEW.camp = () => {
  const L = mine(G).filter(f => bookOf(f)), f = L.includes(me()) ? me() : L[0]; if (!f) return `<section><h2>아직 캠프가 없어요</h2><p>경기를 잡으면 그날까지 상대를 분석하고 작전을 연습해요.</p><p style="margin-top:14px"><button class="go" data-act="tab" data-v="match">경기 제안 보기</button></p></section>`;
  cur = f.id; const b = bookOf(f), d = b.week - G.week, my = holesOf(f), p = (f.drill || {}).patch || [];
  return `${L.length > 1 ? `<div class="seg" role="group" aria-label="선수 고르기" style="margin-bottom:16px">${L.map(x => `<button data-act="who" data-v="${x.id}" aria-pressed="${x === f}">${esc(x.name)}</button>`).join("")}</div>` : ""}<p class="camph"><b>${d ? `${d}주 뒤` : "오늘"}</b> ${nameB(f)} 대 ${nameB(F(G, b.b))}</p>
  ${retreatView(f)}<div class="cols"><div>${reportView(f, b)}${scarView(f, b)}</div><div>${drillView(f)}${planBox(f)}
  <section><h2>우리 빈틈</h2><p class="sub" style="margin-bottom:8px">상대도 우리를 분석해요. 메우면 그 기술에 덜 맞아요.</p>${my.map(k => `<div class="note"><p><b>${HOLES[k].t}</b><span>메움 ${Math.round(patchOf(f, k))}%</span></p><small>${HOLES[k].by.join(", ")}에 약해요</small><div class="nb">${togg("patch", k, p.includes(k), `메우기 연습 ${p.includes(k) ? "중" : "하기"}`)}</div></div>`).join("")}</section>
  <section><button data-act="moret" aria-expanded="${moreT}">${moreT ? "기술 목록 접기" : "다른 기술도 고르기"}</button>${moreT ? `<div class="uses" style="border:0;margin-top:8px">${PICKS.map(([g, l]) => `<p class="ug">${g}</p><div class="ul">${l.map(t => cuseBtn(f, t)).join("")}</div>`).join("")}</div>` : ""}</section></div></div>`;
};
/* 코치 */
const roleFx = c => c.role === "분석관" ? `보고서 맞을 확률 ${sureOf(c.eye)}%, 한 주 진도 +${Math.round(c.eye * 1.1)}` : c.role === "체력 코치" ? `체력 훈련 +${Math.round(c.teach * 1.5)}%, 부상 위험 -${c.teach * 2}%` : `${ROLES[c.role].up.join(", ")} 훈련 +${Math.round(c.teach * 1.5)}%`;
const coachRow = (c, on) => { const old = !on && coachOf(G, c.role), full = !on && !old && G.staff.length >= STAFF_MAX[G.lv], n = k => `<b class="n ${cls(c[k])}">${c[k]}</b>`; return `<div class="co"><div class="grow"><p><span class="tag ${on ? "r" : ""}">${c.role}</span> <strong>${esc(c.name)}</strong> <span class="sub">${c.age}세</span></p><p class="cn"><span>지도 ${n("teach")}</span><span>눈 ${n("eye")}</span><span>작전 ${n("plan")}</span></p><p class="sub">${roleFx(c)}${c.pup ? `. 제자, ${pupFx(c)}` : ""}${on && c.hit && c.hit[1] ? `. 보고서 ${c.hit[1]}줄 중 ${c.hit[0]}줄 적중` : ""}</p></div><div class="cb"><b>주 ${won(c.pay)}</b>${on ? `<button data-act="fire" data-v="${c.id}">내보내기</button>` : `<button class="${full ? "" : "go"}" data-act="hire" data-v="${c.id}" ${full ? "disabled" : ""}>${full ? "자리 없음" : old ? "바꾸기" : "고용"}</button>`}</div></div>`; };
VIEW.staff = () => { staffFix(G); return `<section><div class="hd"><h2>우리 코치</h2><span class="sub">${G.staff.length} / ${STAFF_MAX[G.lv]}명, 월급 주 ${won(staffPay(G))}</span></div>${G.staff.map(c => coachRow(c, 1)).join("") || `<p>아직 코치가 없어요. 지금은 감독이 혼자 다 해요.</p>`}${G.lv < 2 ? `<p class="sub" style="padding-top:10px">체육관을 넓히면 코치를 ${STAFF_MAX[G.lv + 1]}명까지 둘 수 있어요.</p>` : ""}</section>${pupView()}
  <section><div class="hd"><h2>일자리를 찾는 코치</h2><span class="sub">${Math.max(1, 8 - (G.week - G.mktW))}주 뒤 바뀌어요</span></div><p class="sub" style="margin-bottom:6px"><b>지도</b>는 훈련 효과, <b>눈</b>은 보고서의 정확도, <b>작전</b>은 작전이 몸에 붙는 빠르기예요. 명성이 오르면 더 좋은 코치가 와요.</p>${G.mkt.map(c => coachRow(c)).join("")}</section>`; };
const nextUse = (f, t) => { const u = f.use = { ...(f.use || {}) }; u[t] = [1, 2, 3, 0][u[t] ?? (famOf(f, t) === 100 ? 3 : 1)]; };
const flip = (f, k, v) => { const d = f.drill = { guard: [], patch: [], ...(f.drill || {}) }; d[k] = d[k].includes(v) ? d[k].filter(x => x !== v) : [...d[k], v]; };
/* 처음 고르면 연습하는 날도 이틀 잡아 준다 */
const autoDays = f => { if (drillList(f).length && !practiceDays(f) && !f.dset) setPractice(G, f, 2); };
Object.assign(ACT, {
  cuse(t) { const f = me(); nextUse(f, t); autoDays(f); done(); const e = document.querySelector(`[data-act=cuse][data-v="${t}"]`); e && e.focus({ preventScroll: true }); }, guard(t) { const f = me(); flip(f, "guard", t); autoDays(f); done(); }, patch(k) { const f = me(); flip(f, "patch", k); autoDays(f); done(); },
  pdays(v) { const f = me(); f.dset = 1; setPractice(G, f, +v); done(); }, advice() { const f = me(); campAdvice(G, f, bookOf(f)); done(); toast("코치가 보고서를 보고 캠프를 짰어요"); }, moret() { moreT = !moreT; render(1); },
  hire(v) { if (hire(G, +v)) toast("새 코치가 왔어요"); done(); }, fire(v) { const c = G.staff.find(c => c.id === +v); modal(`<h2>${esc(c.name)} 코치를 내보낼까요?</h2><p>월급 주 ${won(c.pay)}이 줄고, ${ROLES[c.role].d} 효과가 사라져요.</p><div class="act"><button class="go" data-act="fire2" data-v="${c.id}">내보내기</button><button data-act="close">그대로 두기</button></div>`); }, fire2(v) { fire(G, +v); done(); }
});
/* 라운드 사이와 결과 */
const cornerNotes = () => R.rep && R.rep.n.length ? `<div class="cnote"><p class="fl">상대 보고서</p>${R.rep.n.map(n => noteRow(n)).join("")}</div>` : "";
const gradeView = () => { const L = R.rep ? R.rep.n : []; return L.length ? `<h3 style="margin-top:18px">보고서 채점: ${L.length}줄 중 ${L.filter(n => n.ok).length}줄 맞음</h3>${L.map(n => noteRow(n)).join("")}` : ""; };
