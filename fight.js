/* 경기 날 화면: 계체 → 경기 → 라운드 사이 작전판 → 결과 */
let B = null, R = null, P = null; /* 잡힌 경기, 계산 중인 경기, 재생 상태 */
const VW = ["옆에서 보기", "2D 케이지", "글 중계"], SPD = [1, 2, 4], HL = ["전체 경기", "주요 장면"], FAST = 8;
const opt = { view: 0, spd: 0, hl: 0 };
try { Object.assign(opt, JSON.parse(localStorage.getItem(KEY + "-opt") || "{}")); } catch (e) { }
const fightEl = h => { layer.innerHTML = `<div class="fight" role="dialog" aria-modal="true" aria-label="경기"><div class="fw">${h}</div></div>`; };
const me0 = () => F(G, B.a), op0 = () => F(G, B.b);
function startFight(b) {
  $("#toast").textContent = "";
  B = b; R = null; P = null; const f = me0(), o = op0(), need = f.kg - limitOf(f), safe = safeCut(f), over = Math.max(0, need - safe), pen = Math.ceil(over * 1.3), fail = Math.min(85, Math.round(over * 14));
  if (f.hidden) { f.inj.push({ ...f.hidden, weeks: Math.max(1, f.hidden.weeks) }); f.hidden = null; }
  fightEl(`<div class="poster" style="margin-bottom:0"><canvas data-stage="${f.id},${o.id}"></canvas>${oddsBar(f, o)}</div><div class="sheet w"><h2>${ORG[B.org]}, ${dateStr(B.week)}${B.title ? " 타이틀전" : ""}</h2>${bookLine(B)}${B.far !== undefined ? `<p>${farLine(B)}${B.far ? (l => l ? `. 순발력, 체력, 집중력 -${l}` : ". 몸은 다 적응했어요")(lagOf(B.far, B.trip || 0)) : ""}</p>` : ""}<p class="sub">${B.title ? "5분 5라운드" : "5분 3라운드"}, ${wcName(f)} ${limitOf(f)}kg</p>
  <div class="tb weigh"><div>${cmpTable(f, o)}</div><div><h3>계체</h3>${kv("지금 몸무게", f.kg.toFixed(1) + "kg")}${kv("더 빼야 할 양", need > 0 ? need.toFixed(1) + "kg" : "없음")}${kv("무리 없이 뺄 수 있는 양", safe.toFixed(1) + "kg")}${B.cutman ? kv("전담 지혈사", "와 있어요", "up") : ""}
  <div class="pick">${over <= 0 ? `<button class="go" data-act="weigh" data-v="0"><span><b>계체 통과하고 경기 시작</b></span></button>` : `<button class="go" data-act="weigh" data-v="1"><span><b>무리해서 뺀다</b><small>맷집과 체력 -${pen}, 실패 확률 ${fail}%</small></span></button>${B.title ? "" : `<button data-act="weigh" data-v="2"><span><b>이대로 올라간다</b><small>계체 실패. 출전료의 20%를 벌금으로 내요</small></span></button>`}`}<button data-act="giveup"><span><b>경기를 취소한다</b><small>명성 -3, 신뢰 -8</small></span></button></div></div></div></div>`); mount(); document.querySelector(".fight canvas") && drawStill();
}
const drawStill = () => { const c = document.querySelector(".fight canvas[data-stage]"); if (c && c._s) { c._s.draw(); requestAnimationFrame(() => c.isConnected && c._s.draw()); } };
ACT.giveup = () => { G.books = G.books.filter(x => x !== B); const f = me0(); f.camp = false; f.trust = clamp(f.trust - 8, 0, 100); G.fame = Math.max(0, G.fame - 3); news(G, `${f.name} 측이 경기를 취소했습니다.`, "경기", f.id); makeOffers(G); done(); };
ACT.weigh = v => {
  const f = me0(), over = Math.max(0, f.kg - limitOf(f) - safeCut(f)); let pen = 0; B.miss = false;
  if (v === "1") { pen = Math.ceil(over * 1.3); if (rnd(G) * 100 < Math.min(85, over * 14)) { B.miss = true; if (B.title) B.title = false; toast("계체에 실패했어요. 벌금을 내고 경기합니다"); } } else if (v === "2") B.miss = true;
  B.pen = pen; stareView();
};
/* 작전판 */
const coachSay = () => {
  const a = R.S[0], b = R.S[1], n = esc(nm(b)); if (!R.round) { const t = b.f.know >= 40 ? (b.sp ? `상대 특기는 ${b.sp[0]}예요. 특기만 막아도 반은 이겨요.` : b.s["테이크다운"] > a.s["테이크다운 방어"] ? "넘어지면 힘들어요. 태클을 경계하세요." : "서서 싸우면 해볼 만해요.") + (pressFit(a, b) >= .25 ? " 밀어붙이면 버거워할 상대예요." : pressFit(a, b) <= -.25 ? " 먼저 들어가면 받아쳐요. 수비적으로 가요." : "") : "상대 정보가 적어요. 1라운드는 지켜보는 게 좋아요."; return t; }
  const tn = R.told && R.told.find(n => !n.ok) || R.told && R.told[0]; if (tn && a.cut <= 28) return tn.ok ? `보고서가 맞았어요. ${noteText(tn)}. 계속 노려요.` : `보고서가 틀렸어요. 「${noteText(tn)}」는 아니에요. 작전을 바꿔요.`;
  if (a.brk) return `${a.brk}손이 부러졌어요. 그쪽 주먹은 힘이 ${rd(BRK_POW * 100)}%뿐이에요. 다른 손과 발로 풀어요.`; { const k = topEye(a); if (a.sw[k] >= SW1) return `우리 ${EYE[k]}이 부었어요. 그쪽 주먹이 잘 안 보여요. 얼음부터 대요.`; } if (b.brk && b.f.know >= 40) return `${n}, ${b.brk}손을 못 써요. 그쪽으로 돌면 안전해요.`;
  if (a.cut > 28) return "피가 많이 나서 체력도 빨리 빠져요. 더 맞으면 링 닥터가 멈출 수 있어요. 거리를 두거나 붙잡아 보세요."; if (b.cut > 24) return `${n}, 상처가 벌어져서 빨리 지칠 거예요. 머리를 노리면 닥터 스톱도 나와요.`; if (b.leg > 35) return `${n}, 앞다리를 절고 있어요. 다리를 더 노려요.`; if (a.leg > 35) return "우리 앞다리가 많이 상했어요. 킥을 막아야 해요."; if (b.head > 45) return `${n}, 충격이 쌓였어요. 머리를 노려 끝낼 수 있어요.`; if (a.sta < 45) return "많이 지쳤어요. 무리하면 마지막 라운드가 위험해요."; if (b.td > 1) return "계속 넘어지고 있어요. 태클을 경계해요."; if (R.edge < 0) return "제 채점으로는 지고 있어요. 더 나가야 해요."; if (b.sta < 45) return `${n}, 숨이 차요. 지금 밀어붙일 때예요.`; return "잘 풀리고 있어요. 하던 대로 해요.";
};
const guardName = () => ["없음", (op0().know >= 40 ? foot(op0()) + "발" : "킥") + " 막기", "태클 경계"];
/* 궁합이 + 면 공격적으로, - 면 수비적으로 갈 때 이득 */
const fitName = u => u >= 25 ? "공격적으로" : u <= -25 ? "수비적으로" : "반반";
const tacOut = () => { const a = R.S[0], b = R.S[1], kn = b.f.know >= 40 || R.round, x = tacticFx(a.tac, a.s["작전 수행"], kn && a, kn && b), u = Math.round(x.u * 100), L = [["태클 시도", (x.wr - 1) * 100, 0], ["공격 횟수", x.vol, 1], ["맞힐 확률", x.hit - (kn && woundAim(a, b) ? WND.seen : 0), 1], ["맞을 위험", x.risk, -1], ["체력 소모", x.sta, -1], ["KO 확률", x.ko, 1], ["테이크다운 허용", x.tda, -1]]; return kv("밀어붙이기 궁합", !kn ? "아직 몰라요" : `${u > 0 ? "+" : ""}${u}, ${fitName(u)}`, !kn ? "" : u >= 25 ? "up" : u <= -25 ? "dn" : "") + L.map(([n, v, g]) => kv(n, `${v > 0 ? "+" : ""}${Math.round(v)}%`, !g || Math.round(v) === 0 ? "" : v * g > 0 ? "up" : "dn")).join("") + (R.round ? "" : kv("선수 마음", ["침착함 +2", "체력 +3", "투지 +3, 침착함 -1"][a.tac[4]])) + `<p class="sub" style="padding-top:8px">작전 수행 ${a.s["작전 수행"]}: 효과가 ${Math.round(x.q * 100)}%로 들어가요.</p>${a.tac[2] === 3 ? `<p class="sub">${woundHint(a, b)}</p>` : ""}`; };
/* 「상처만」을 골랐을 때 지금 어디를 치는지 */
const woundHint = (a, b) => { const w = woundOf(b, a.wnd); return w ? `상처만: 지금은 상대의 ${j(w.n, "을/를")} 집중해서 쳐요.` : "상처만: 상대가 다치면 그곳만 쳐요. 그전에는 평소처럼 싸워요."; };
const doc = () => { const c = R.S[0].cut * cutKeep(R.S[0], (R.S[0].corner || []).includes(1)); return c > 46 ? Math.round(docP({ ...R.S[0], cut: c }) * .6) : 0; };
/* 레슬링 ↔ 타격 게이지 */
const mixName = v => v === 0 ? "레슬링만" : v < 35 ? "레슬링 위주" : v < 65 ? "반반" : v < 100 ? "타격 위주" : "타격만";
const mixCol = v => `--a:${Math.min(50, v)}%;--b:${Math.max(50, v)}%;--c:${v < 50 ? "#2459d6" : "#c8202c"}`;
const mixView = v => `<div class="mix"><p class="fl">싸움 방식 <b id="mixn">${mixName(v)}</b></p><div class="mx"><button data-act="mix" data-v="-10" aria-label="레슬링 쪽으로">레슬링<b id="mixa">${100 - v}</b></button><input type="range" min="0" max="100" step="10" value="${v}" id="mixr" data-chg="mix" aria-label="레슬링과 타격 비율" style="${mixCol(v)}"><button data-act="mix" data-v="10" aria-label="타격 쪽으로">타격<b id="mixb">${v}</b></button></div></div>`;
const setMix = v => { v = clamp(v, 0, 100); R.S[0].tac[5] = v; const r = $("#mixr"); r.value = v; r.style.cssText = mixCol(v); $("#mixa").textContent = 100 - v; $("#mixb").textContent = v; $("#mixn").textContent = mixName(v); $("#tacout").innerHTML = tacOut(); };
ACT.mix = v => setMix(R.S[0].tac[5] + +v);
document.addEventListener("input", e => { if (e.target.id === "mixr") setMix(+e.target.value); });
/* 기술 고르기: 누를 때마다 보통 → 자주 → 주력 → 안 씀. 선수에게 저장돼 다음 경기에도 이어진다 */
const pickBtn = t => {
  const a = R.S[0], v = a.use[t] ?? 1, c = a.stat[t];
  return `<button data-act="use" data-v="${t}" data-l="${v}" aria-label="${t}, ${USE[v]}. 누르면 바뀜"><b>${t}</b><i>${USE[v]}</i><small>${c ? `${c[0]}번 중 ${c[1]}번` : `익힘 ${Math.round(famOf(me0(), t))}%`}</small></button>`;
};
const planSay = () => {
  const a = R.S[0], L = shareOf(a.use, a.s["작전 수행"], a.fam).sort((x, y) => y[1] - x[1]), no = Object.keys(a.use).filter(t => a.use[t] === 0), nc = ["니킥", "팔꿈치", "짧은 어퍼컷"].filter(t => a.use[t] > 1), dk = DOWN_T.filter(t => a.use[t] > 1);
  return (L.length ? `공격 10번 중 ${L.map(([t, v]) => `${t} ${Math.max(1, Math.round(v * 10))}번`).join(", ")}쯤 노려요. 나머지는 선수가 골라요.` : "선수가 상황을 보고 골라요.") + (nc.length ? ` 붙으면 ${nc.join(", ")} 위주로 때려요.` : "") + (dk.length ? ` 상대가 쓰러지면 ${j(dk.join(", "), "을/를")} 노려요. 빗나가면 상대가 일어나요.` : "") + (no.length ? ` ${no.join(", ")}: 안 써요.` : "") + (L.some(l => TECH[l[0]] && TECH[l[0]].d > 7) ? " 큰 기술은 많이 쓸수록 상대가 읽어요." : "");
};
const picksView = () => `<div class="uses" id="uses"><div class="hd"><p class="fl">쓸 기술</p><button data-act="use0">모두 보통으로</button></div><p class="sub">누를 때마다 보통, 자주, 주력, 안 씀으로 바뀌어요.${Object.keys(R.S[0].stat).length ? " 작은 글씨는 이번 경기에서 쓴 횟수와 맞힌 횟수예요." : ""}</p>${PICKS.map(([g, l]) => `<p class="ug">${g}</p><div class="ul">${l.map(pickBtn).join("")}</div>`).join("")}<p class="us" id="usay" aria-live="polite">${planSay()}</p></div>`;
/* keep = 이번 경기에만 바꾼 기술의 원래 값. 선수에게는 원래 값을 저장한다 */
const useSet = () => { me0().use = { ...R.S[0].use, ...(R.S[0].keep || {}) }; save(); $("#usay").textContent = planSay(); };
ACT.use = (t, e) => { const u = R.S[0].use; u[t] = [1, 2, 3, 0][u[t] ?? 1]; if (R.S[0].keep) delete R.S[0].keep[t]; e.outerHTML = pickBtn(t); useSet(); cbSync(); const n = document.querySelector(`[data-act=use][data-v="${t}"]`); if (n) n.focus({ preventScroll: true }); };
ACT.use0 = () => { const u = R.S[0].use; delete R.S[0].keep; PICKS.forEach(([, l]) => l.forEach(t => u[t] = 1)); document.querySelectorAll("[data-act=use]").forEach(b => b.outerHTML = pickBtn(b.dataset.v)); useSet(); cbSync(); };
function tacView(first) {
  const a = R.S[0], b = R.S[1], st = (n, k) => `<tr><td>${a[k]}</td><td>${n}</td><td>${b[k]}</td></tr>`, sc = R.cards[0];
  fightEl(`${headView()}<div class="sheet w"><h2>${first ? "첫 작전" : `${R.round}라운드 끝`}</h2>${first ? "" : `<p class="sub">코치 채점 ${sc.reduce((s, c) => s + c[0], 0)} 대 ${sc.reduce((s, c) => s + c[1], 0)}. 진짜 점수는 판정 때 나와요.</p>`}
  ${first ? tcBoth(B) + waterLine() + crewView() : cornerBody() + shoutRound() + minuteView() + foulView()}${first && R.cow ? `<p class="up" style="margin-bottom:12px;font-weight:700">길거리에서 꺾인 상대라 기가 죽었어요. 사기 -${YC.cow[0]}, 기세 -${YC.cow[1]}</p>` : ""}${first && R.leaked ? `<p class="dn" style="margin-bottom:12px;font-weight:700">다큐를 보고 온 상대가 ${R.leaked} 막기를 연습했어요.</p>` : ""}<div class="tb">${cornerNotes()}${picksView()}<div>${mixView(a.tac[5] = a.tac[5] ?? 50)}${Object.entries(TACTIC).map(([k, o], i) => !first && i === 4 ? "" : `<div class="tl"><p class="fl">${k}</p>${seg("tac", i === 3 ? guardName() : o, a.tac[i], `data-g="${i}"`)}</div>`).join("")}${lateView()}</div><div class="out"><p class="coach">코치: ${coachSay()}</p><div id="tacout">${tacOut()}</div></div></div>
  ${first ? "" : `<table class="cmp" style="margin-top:18px"><tbody>${st("맞힌 타격", "land")}${st("시도한 타격", "thrown")}${st("넘어뜨림", "td")}${st("다운시킴", "kdBy")}</tbody></table>`}
  ${first ? lineView(me0()) + meleeLine() : ""}<div id="docsay">${docSay()}</div>
  <div class="act"><button class="go" data-act="round">${R.round + 1}라운드 시작</button>${first ? "" : `<button data-act="towel">수건을 던진다 (기권)</button>`}</div></div>`);
}
ACT.tac = (v, e) => { const g = +e.dataset.g; R.S[0].tac[g] = +v; if (g === 2) R.S[0].wnd = ""; e.parentNode.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", i === +v)); $("#tacout").innerHTML = tacOut(); cbSync(); };
ACT.towel = () => { finish(R, 1, "TKO", "기권"); R.towel = true; finishInfo(R, 300); result(); };
ACT.round = () => {
  const a = R.S[0], w = a.tac[4]; if (!R.round) { a.s["침착함"] = clamp(a.s["침착함"] + [2, 0, -1][w], 1, 22); if (w === 1) a.sta = clamp(a.sta + 3, 0, 100); if (w === 2) a.s["투지"] = clamp(a.s["투지"] + 3, 1, 22); }
  if (R.round) { doctor(G, R); if (R.over) { toast("링 닥터가 경기를 멈췄습니다"); return result(); } R.S[1].tac = autoTactic(R.S, 1, -R.edge); }
  const start = snapNow(); R.rec = true; R.orders = []; const sv = saveRound(G, R), E = simRound(G, R).slice().sort((x, y) => x.s - y.s); P = { sv, i: 0, feed: [], time: 0, start, log: [], open: -1 }; setRound(E);
  P.stage = feelLive(new Stage({}, R.S[0].f, R.S[1].f)); P.stage.drops = R.drops = R.drops || []; P.stage.guest = guests; P.rp = new Replay(P.stage, R.acts, R.track); look(start); P.stage.tired = [...P.tire]; liveView(); crowdOn(B.org ? .13 : .07); sndBell(1); step();
};
/* 계산한 라운드를 재생할 준비. 지시로 다시 계산했을 때도 쓴다 */
const setRound = E => { P.E = E; sndRound(); P.big = E.filter(e => e.big || e.ko || e.tap || e.end).map(e => e.s); P.len = R.over ? Math.max(R.s, E.length ? E[E.length - 1].s : 0) + 3.2 : RS + .8; R.S[0].kdBy = R.S[1].kd; R.S[1].kdBy = R.S[0].kd; P.live = R.yc ? [] : livePosts(G, R, P.E); meleeSet(); R.edge = R.cards[0].reduce((s, c) => s + c[0] - c[1], 0); };
/* 쌓인 충격과 지친 정도를 자세에 */
const look = s => { const g = P.stage; g.dmg = s.map(h => h.leg / 110); g.cut = s.map(h => (h.cut || 0) / 100); g.hurt = s.map(h => [h.head / 100, h.body / 100]); g.eye = R.S.map(s => s.eye); P.tire = s.map(tiredOf); };
const snapNow = () => R.S.map(s => ({ gd: Math.round(gdOf(s)), sta: Math.round(s.sta), head: Math.min(100, Math.round(s.head)), body: Math.min(100, Math.round(s.body)), leg: Math.min(100, Math.round(s.leg)), cut: Math.min(100, Math.round(s.cut)), brk: s.brk, bone: s.bone.map(x => ({ ...x })), sw: s.sw.map(Math.round), mo: Math.max(0, Math.round(s.mo || 0)) }));
/* 머리 · 이름 · 막대 */
const hpBars = (s, i) => [["체력", "sta", ""], ["가드", "gd", "gd"], ["머리", "head", "rd"], ["몸통", "body", "rd"], ["다리", "leg", "rd"], ["기세", "mo", "mo"]].map(([n, k, c]) => `<div><span>${n}</span>${`<div class="bar" style="display:block"><i id="hp${i}${k}" class="${c}" style="width:${s[k] || 0}%"></i></div>`}<b id="hn${i}${k}">${s[k] || 0}</b></div>`).join("");
const cutTag = (s, i) => `<span class="cut" id="ct${i}" ${s.cut ? "" : "hidden"}>출혈 <b>${s.cut}</b></span>`;
const headView = (s = snapNow(), clock, more = "") => `<div class="fh"><div><p class="big">${esc(nm(R.S[0]))}${cutTag(s[0], 0)}${hurtTag(s[0], 0)}</p><div class="hp">${hpBars(s[0], 0)}</div></div><div class="clw"><div class="clock"><span id="clk">${clock || (R.round ? "5:00" : "준비")}</span><small id="rdn">${R.yc ? YC_AT[R.yc.at].n : `${Math.max(1, R.round)}라운드`}</small></div>${more}</div><div><p class="big">${esc(nm(R.S[1]))}${cutTag(s[1], 1)}${hurtTag(s[1], 1)}</p><div class="hp">${hpBars(s[1], 1)}</div></div></div>`;
/* 보는 방법, 장면, 속도, 소리. 넓은 화면에서는 늘 펼쳐 두고, 휴대폰에서는 설정 단추를 누르면 아래에서 올라온다 */
const COG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7H13M19 7H20M4 17H5M11 17H20" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="16" cy="7" r="2.7" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="8" cy="17" r="2.7" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>`;
/* 관중 반응 글 앞에 붙는 게임 속 소셜미디어 표시 */
const SNSI = `<svg viewBox="0 0 24 24" role="img" aria-label="소셜미디어"><rect width="24" height="24" rx="6.5" fill="#6a4df5"/><path d="M12 4.8c-4.3 0-7.4 2.8-7.4 6.3 0 2 1 3.7 2.7 4.9l-.6 3.1 3.4-1.8c.6.1 1.2.2 1.9.2 4.3 0 7.4-2.8 7.4-6.4S16.3 4.8 12 4.800Z" fill="#fff"/><path d="M12 14.3c-2-1.3-3.200-2.400-3.200-3.800 0-1 .7-1.7 1.6-1.7.7 0 1.3.4 1.6 1 .3-.6.9-1 1.6-1 .9 0 1.6.7 1.6 1.7 0 1.400-1.200 2.500-3.200 3.800Z" fill="#ff4f7b"/></svg>`;
const feedShow = () => { const p = P.feed[0], e = $("#feed"); if (p && e) e.innerHTML = `<div class="lp">${SNSI}<p><b>${esc(p.au.name)}</b>${esc(p.t)}</p></div>`; };
const ctlRow = (n, h) => `<div class="cg"><span>${n}</span>${h}</div>`, ctlBtn = `<button class="ctlb" data-act="ctl" id="ctlo" aria-expanded="false" aria-controls="ctl">${COG}설정</button>`;
const ctlView = () => `<div class="ctl" id="ctl" role="group" aria-label="경기 보기 설정"><div class="ctlh"><b>경기 보기 설정</b><button data-act="ctl">닫기</button></div>${ctlRow("보기", seg("view", VW, opt.view))}${ctlRow("장면", seg("hl", HL, opt.hl))}${ctlRow("속도", `<div class="row">${seg("spd", SPD.map(s => s + "배속"), opt.spd)}<button data-act="toend">${R.yc ? "싸움" : "라운드"} 끝으로</button></div>`)}${ctlRow("소리", sndSeg())}<button class="cte" data-act="toend">${R.yc ? "싸움" : "라운드"} 끝으로</button></div><div class="ctlx" data-act="ctl"></div>`;
ACT.ctl = () => { const c = $("#ctl"), o = $("#ctlo"); if (!c) return; const on = c.classList.toggle("on"); o.setAttribute("aria-expanded", on); (on ? c.querySelector("[aria-pressed=true]") : o).focus({ preventScroll: true }); };
document.addEventListener("keydown", e => { if (e.key === "Escape" && !RV && $("#ctl.on")) { e.preventDefault(); ACT.ctl(); } });
function liveView() {
  fightEl(`<div class="live">${headView(P.start, "0:00", ctlBtn)}<p class="sub hide" style="color:#b9b9c3;margin-top:8px;font-size:14px">체력과 가드는 줄어들고, 머리와 몸통과 다리는 쌓인 충격이에요. 체력이 30 아래면 태클도 주먹도 잘 못 막아요. 다리를 다치면 태클과 킥이, 몸통을 다치면 체력이, 머리를 다치면 조준이 나빠져요.</p><div class="bd ${opt.view === 2 ? "txt" : ""}" id="bd"><div class="pic" id="pic"></div><div class="log" id="log" aria-live="polite"></div></div>
  ${R.yc ? "" : `<div id="ord" aria-label="경기 중 외치기">${orderView()}</div>`}
  ${ctlView()}</div>`);
  picView();
}
const OCT = Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 + i * Math.PI / 4; return `${(200 + Math.cos(a) * 139).toFixed(1)} ${(145 + Math.sin(a) * 139).toFixed(1)}`; }).join("L"), MPX = 30;
function picView() {
  const el = $("#pic"); P.stage.c = {};
  if (opt.view === 0) { el.innerHTML = `<canvas aria-label="옆에서 본 경기"></canvas><span class="ff" id="ff" hidden>빨리 넘기는 중</span>`; P.stage.c = el.firstChild; }
  else if (opt.view === 1) { const k = [["#c8202c", 0], ["#2459d6", 1]]; el.innerHTML = `<svg viewBox="50 0 300 290" role="img" aria-label="위에서 본 케이지"><path d="M${OCT}Z" fill="#d6d6dc" stroke="#fff" stroke-width="6"/><circle cx="200" cy="145" r="37" fill="none" stroke="#c8202c" stroke-opacity=".5" stroke-width="4"/>${k.map(([c, i]) => `<path id="tr${i}" fill="none" stroke="${c}" stroke-opacity=".35" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`).join("")}${k.map(([c, i]) => `<g id="tk${i}"><circle r="15" fill="${c}" stroke="#17171a" stroke-width="3"/><text y="5" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">${esc(R.S[i].f.name[0])}</text></g>`).join("")}<g id="tkh" opacity="0"><path d="M0 -20L5 -6L19 0L5 6L0 20L-5 6L-19 0L-5 -6Z" fill="#ffcf33" stroke="#17171a" stroke-width="2"/></g></svg><span class="ff" id="ff" hidden>빨리 넘기는 중</span>`; P.trail = [[], []]; }
  else el.innerHTML = "";
  const od = $("#feed"); if (od) od.remove(); (opt.view < 2 ? el : $("#bd")).insertAdjacentHTML("beforeend", `<div id="feed" aria-label="실시간 반응"></div>`); if (opt.view === 2) feedShow();
  if (opt.view < 2) el.insertAdjacentHTML("beforeend", `<div class="docb" id="docb" hidden></div>`);
}
ACT.view = v => { opt.view = +v; saveOpt(); $("#bd").className = "bd " + (opt.view === 2 ? "txt" : ""); picView(); marks("view", +v); }; ACT.spd = v => { opt.spd = +v; saveOpt(); marks("spd", +v); };
const saveOpt = () => { try { localStorage.setItem(KEY + "-opt", JSON.stringify(opt)); } catch (e) { } }, marks = (a, v) => document.querySelectorAll(`[data-act=${a}]`).forEach((b, i) => b.setAttribute("aria-pressed", i === v));
const clk = t0 => { const t = Math.floor(t0); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
ACT.calc = v => { P.open = P.open === +v ? -1 : +v; logView(); };
function logView() { const l = $("#log"); if (!l) return; l.innerHTML = shoutNow() + P.log.slice(-40).reverse().map((e, k) => { const n = P.log.length - 1 - k; return `<div class="${e.big ? "hot" : ""}"><time>${clk(e.t)}</time>${esc(e.txt)}${e.L ? ` <button data-act="calc" data-v="${n}" aria-expanded="${P.open === n}">${Math.round(e.p)}%</button>` : ""}${P.open === n && e.L ? `<div class="calc">${e.L.map((c, i) => `<p><span>${esc(c[0])}</span><b class="${i && c[1] > 0 ? "up" : i && c[1] < 0 ? "dn" : ""}">${i ? sgn(c[1]) : c[1] + "%"}</b></p>`).join("")}<p><span>${e.tech} 성공 확률</span><b>${Math.round(e.p)}%</b></p></div>` : ""}</div>`; }).join(""); }
function show(e, quiet) {
  P.log.push(e); if (e.ord) shoutShow(e.ord); const lp = P.live[P.i - 1]; if (lp) P.feed.unshift(...lp); applyHp(e.snap); look(e.snap); const db = $("#docb"); if (db) { if (e.doc != null) { db.hidden = false; db.innerHTML = `<b>링 닥터 확인 중</b>${esc(nm(R.S[e.doc]))}${e.docF ? `, ${e.docF}` : ""}, 경기를 멈출 확률 ${Math.round(e.stopP)}%`; } else if (e.docOk != null || e.mv === "docko") { db.innerHTML = e.mv === "docko" ? "<b>닥터 스톱</b>" : "<b>경기 계속</b>"; db.dataset.t = P.time + 1.2; } } if (e.hit && !e.miss) { P.flash = 1; P.fw = 1 - e.who; } if (quiet) return; sndEvent(e);
  if (lp && lp.length) feedShow(); logView();
}
const applyHp = s => s.forEach((v, i) => { const t = $(`#ct${i}`); if (t) { t.hidden = !v.cut; t.lastChild.textContent = v.cut; } hurtDraw(v, i); ["sta", "gd", "head", "body", "leg", "mo"].forEach(k => { const b = $(`#hp${i}${k}`); if (b) { b.style.width = v[k] + "%"; $(`#hn${i}${k}`).textContent = v[k]; } }); });
let ft = 0, raf = 0;
function step() { cancelAnimationFrame(raf); ft = performance.now(); const tick = t => { if (!P || !$("#log")) return; const real = Math.min(.05, (t - ft) / 1000), dt = real * SPD[opt.spd]; ft = t; run(dt); raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); }
/* 시간이 계속 흐른다. 큰 장면 앞뒤가 아니면 「주요 장면」에서는 빨리 넘김 */
const bigNear = t => P.big.some(s => t > s - 3.5 && t < s + 2.5);
function run(dt) {
  if (P.stop) return; const s = P.stage, fast = opt.hl === 1 && !bigNear(P.time), feel = s.pace(!fast && SPD[opt.spd] <= 2); const slow = snapRun(s, P.time); let left = (feel ? s.feelDt(dt) : dt * (fast ? FAST : 1)) * (SPD[opt.spd] <= 2 ? slow : 1);
  while (left > 0) { const h = Math.min(.034, left); left -= h; P.time += h; P.rp.step(h); s.tired = s.tired.map((v, i) => v + (P.tire[i] - v) * h); if (left > 0) s.frame(); if (fast && bigNear(P.time)) break; }
  sndRun(!feel); if (opt.view === 0) s.draw(dt); else s.frame();
  if (opt.view === 1) { P.flash = Math.max(0, (P.flash || 0) - dt * 2.5); s.P.forEach((p, i) => { const q = [200 + p[0] * MPX, 145 + p[1] * MPX], T = P.trail[i]; $("#tk" + i).setAttribute("transform", `translate(${q})`); if (!T.length || Math.hypot(q[0] - T[T.length - 1][0], q[1] - T[T.length - 1][1]) > 3) { T.push(q); if (T.length > 26) T.shift(); $("#tr" + i).setAttribute("d", "M" + T.map(v => v.map(n => n.toFixed(1)).join(" ")).join("L")); } if (i === P.fw) $("#tkh").setAttribute("transform", `translate(${q})`); }); $("#tkh").setAttribute("opacity", P.flash); }
  const db = $("#docb"); if (db && db.dataset.t && P.time > +db.dataset.t) { db.hidden = true; delete db.dataset.t; }
  const ff = $("#ff"); if (ff) ff.hidden = !fast; const c = clk(clamp(Math.floor(P.time * CLK), 0, R.over ? R.yc ? R.time : Math.min(300, R.time) : 300)); if (c !== P.clk) $("#clk").textContent = P.clk = c;
  while (P.i < P.E.length && P.E[P.i].s <= P.time) { const e = P.E[P.i++]; show(e, P.i < P.E.length && P.E[P.i].s <= P.time); }
  if (P.time >= P.len) endRound();
}
ACT.hl = v => { opt.hl = +v; saveOpt(); marks("hl", +v); };
ACT.toend = () => { while (P.i < P.E.length) { const e = P.E[P.i++]; P.log.push(e); } endRound(); };
function endRound() { P.stop = true; cancelAnimationFrame(raf); if (!R.over || R.how === "판정") sndBell(3); crowdUp(R.over ? 1 : .4, R.over ? 5 : 2); if (!R.over) { const L = checkNotes(G, R); if (L.length) R.told = L; } clipRound(() => R.yc ? ycResult() : R.over ? result() : tacView(false)); }
/* 결과 */
const topUse = () => { const L = Object.entries(R.S[0].stat).sort((a, b) => b[1][0] - a[1][0]).slice(0, 6); return L.length ? `<h3 style="margin-top:18px">많이 쓴 기술</h3>${L.map(([t, c]) => kv(t + (me0().sp && me0().sp[0] === t ? " (특기)" : ""), `${c[0]}번 중 ${c[1]}번 ${t === "태클" ? "성공" : "맞힘"}`)).join("")}` : ""; };
function result() {
  const f = me0(), o = op0(), b = B, ml = meleeEnd(G, b, R, f, o), S = settle(G, b, R), w = R.win === 0, S0 = R.S; if (ml) G.ask.push(ml); G.ask.sort((x, y) => (x.k === "care" ? 0 : 1) - (y.k === "care" ? 0 : 1)); save();
  const how = R.how === "판정" ? `${R.round}라운드 판정, ${R.by}` : `${R.round}라운드 ${clk(Math.min(300, R.time))}, ${R.by} ${R.by === R.how ? "" : R.how}`, row = (n, a, c) => `<tr><td>${a}</td><td>${n}</td><td>${c}</td></tr>`;
  fightEl(`<div class="res ${w ? "win" : ""}"><p class="big">${R.win < 0 ? "무승부" : w ? `${nameB(f)} 승리` : `${nameB(o)} 승리`}</p><p>${how}</p>${b.title && w ? `<p class="big" style="font-size:19px;color:var(--gold);margin-top:8px">${ORG[b.org]} ${wcName(f)} 챔피언</p>` : ""}</div>
  <div class="sheet w">${tnRes(S)}${ml ? `<div class="tnres"><b>경기 뒤 난투!</b><p>양쪽 코너가 뒤엉켜 협회가 조사에 들어갔어요. 체육관에 돌아가면 어떻게 수습할지 정해 주세요.</p></div>` : ""}${callRow(b)}${nickRow(S.nick)}${proView(S.pre)}${napeRes(S.nape, f, o)}${clipRow()}${remRes(S) || scarRes() ? `<div style="margin-bottom:24px">${remRes(S)}${scarRes()}</div>` : ""}${foeRes(S)}${repShort(S.rp, f)}${plusRes(S.rp)}<div class="tb"><div><h3>경기 기록</h3><table class="cmp"><tbody>${row("선수", nameB(f), nameB(o))}${row("맞힌 타격", `${S0[0].land} / ${S0[0].thrown}`, `${S0[1].land} / ${S0[1].thrown}`)}${row("넘어뜨림", `${S0[0].td} / ${S0[0].tdTry}`, `${S0[1].td} / ${S0[1].tdTry}`)}${row("위에서 누른 시간", clk(S0[0].ctrl), clk(S0[1].ctrl))}${S0[0].fen || S0[1].fen ? row("케이지에 붙여 둔 시간", clk(S0[0].fen || 0), clk(S0[1].fen || 0)) : ""}${row("정강이로 막은 킥", S0[1].checked, S0[0].checked)}${row("다운시킴", S0[1].kd, S0[0].kd)}${S0[0].npN || S0[1].npN ? row("후두부 가격 반칙", S0[0].npN || 0, S0[1].npN || 0) : ""}${row("준 충격", Math.round(S0[0].dealt), Math.round(S0[1].dealt))}</tbody></table>${topUse()}${gradeView()}
  ${R.how === "판정" ? `<h3 style="margin-top:18px">심판 채점</h3>${R.cards.map(cardRow).join("")}` : ""}</div>
  <div><h3>정산</h3>${S.rows.map(r => kv(r[0], (r[1] > 0 ? "+" : "") + won(r[1]), r[1] < 0 ? "dn" : "up")).join("")}${kv("랭킹", S.before === S.after ? rankStr(G, f) : `${S.before > 15 ? "순위 밖" : S.before === 0 ? "챔피언" : S.before + "위"} → ${rankStr(G, f)}`)}${evRes(S)}${kv("남은 계약", f.left + "경기")}
  <h3 style="margin-top:18px">오늘 밤의 상</h3>${S.aw.map(([n, l]) => kv(n, l.map(x => nameB(x)).join(", "), l.includes(f) ? "up" : "")).join("")}<h3 style="margin-top:18px">몸 상태</h3>${S.inj.length ? S.inj.map(i => kv(`${i.side}${i.side ? " " : ""}${i.name}`, injWk(i), "dn")).join("") : `<p>크게 다친 곳이 없어요.</p>`}</div></div>
  <h3 style="margin-top:18px">바깥 반응</h3>${oddsRow(S)}${kv("팔로워", `${folStr(S.bz.from)} → ${folStr(S.bz.to)}`, S.bz.to >= S.bz.from ? "up" : "dn")}${S.bz.notes.map(n => kv(`${n[0]} 후원`, n[1], n[2] > 0 ? "up" : "dn")).join("")}${G.sns.filter(p => p.w === G.week && p.k === "사진" && p.au.id === f.id).slice(0, 1).concat(G.sns.filter(p => p.k === "글" && p.w === G.week).slice(0, 3)).map(p => xPost(p, 1)).join("")}
  <h3 style="margin-top:18px">같은 날 다른 경기</h3>${S.card.map(c => kv(`${nameB(c.a)} 대 ${nameB(c.b)}`, c.R.win < 0 ? "무승부" : `${nameB(c.R.win ? c.b : c.a, null, ",")} ${c.R.how === "판정" ? "판정" : `${c.R.round}R ${c.R.by}`}`)).join("")}
  <div class="act"><button class="go" data-act="home">${S.inj.length ? "병원으로" : "체육관으로"}</button></div></div>`); layer.firstChild.scrollTop = 0; P = null; blMount();
}
ACT.snd = v => { opt.snd = +v; saveOpt(); marks("snd", +v); if (!+v) { musicOff(.1); crowdOff(.2); if (SND.out) SND.out.gain.value = 0; } else if (sndOn()) { SND.out.gain.value = SND_V[+v]; if (EN) { crowdOn(.1); if (!SND.mus) musicOn(EN.f); } else if (R) { if (!R.yc) crowdOn(.1); } else sndBell(1); } };
ACT.home = () => { crowdOff(1.5); B = R = null; goTab("home"); done(false); };

/* 시작 */
G = faceFix(newGame(Math.random() * 1e9)); render(); requestAnimationFrame(loop); /* 큰 칸에 더 나중 저장이 있으면 첫 화면에 「이어 하기」로 */ bigReady.then(() => { if (bigS && !G.gym) render(); });
