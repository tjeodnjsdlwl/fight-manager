/* 코너의 외침과 미리 정하는 작전의 화면 */
const chev = `<svg class="chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2l7 6-7 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const plusN = v => (v > 0 ? "+" : "") + v;
/* 효과 한 칸: [이름, 값, 좋은 쪽, 단위] */
const shoutFx = ([n, v, g, u]) => `<span>${n} <b class="${v * g > 0 ? "up" : v * g < 0 ? "dn" : ""}">${u === "%" ? v + "%" : plusN(v) + (u ?? "%")}</b></span>`;
const shoutMin = t => `${Math.round(t * CLK / 6) / 10}분`; /* 경기 시계로 몇 분 */
/* 까닭은 외친 뒤에만 보여 준다. 먹혔으면 도움이 된 까닭, 아니면 발목을 잡은 까닭부터 */
function shoutWhy(r, n = 3) { const L = r.L.filter(l => r.lv ? l[1] * r.lv > 0 : 1).sort((a, b) => (r.lv ? 0 : a[1] - b[1]) || Math.abs(b[1]) - Math.abs(a[1])).slice(0, n); return L.length ? (!r.lv && L[0][1] > 0 ? "힘을 실어 줄 까닭이 모자랐어요. " : "") + L.map(l => `<span class="nw">${esc(l[0])}(${plusN(l[1])})</span>`).join(", ") : "지금은 그럴 까닭이 없었어요"; }
const shoutHead = o => o.src === "plan" ? `${o.w}, ${callName(o)}` : `${callName(o)}!`;
const shoutMiss = o => o.src === "plan" ? "때를 놓쳤어요" : "못 들었어요", shoutLost = o => o.src === "plan" ? "정해 둔 때를 알아채지 못했어요" : "관중 소리에 묻혔어요";
/* 경기 중에 뜨는 반응 카드. 중계 글 맨 위에 잠깐 머문다. 빨리 넘겨도 읽을 수 있게 실제 초로 센다 */
const REACT_T = 8;
const shoutCard = o => { const r = o.r; return `<div class="react" data-lv="${r ? r.lv : 0}"><p class="rn"><b>${r ? r.n : shoutMiss(o)}</b><small>${esc(o.src === "plan" ? `작전: ${callName(o)}` : `감독: ${callName(o)}!`)}${r && r.t ? ` (${shoutMin(r.t)})` : ""}</small></p>${r && r.fx.length ? `<p class="rf">${r.fx.slice(0, 3).map(shoutFx).join("")}</p>` : ""}<p class="rw">${r ? `${r.lv > 0 ? "잘 먹힌 까닭" : r.lv ? "흔들린 까닭" : "안 먹힌 까닭"}: ${shoutWhy(r)}` : shoutLost(o)}</p></div>`; };
const shoutNow = () => P.react && performance.now() < P.react.to ? shoutCard(P.react.o) : "";
/* 그림 위의 말풍선 */
let bubT = 0; const shoutPop = t => { const p = $("#pic"); if (!p || opt.view > 1) return; const b = p.querySelector(".bub"); if (b) b.remove(); p.insertAdjacentHTML("beforeend", `<div class="bub">${esc(t)}</div>`); clearTimeout(bubT); bubT = setTimeout(() => { const b = $("#pic .bub"); if (b) b.remove(); }, 2600); };
function shoutShow(o) { P.react = { o, to: performance.now() + REACT_T * 1000 }; if (o.src === "plan") shoutPop(`작전: ${callName(o)}`); clearTimeout(shoutShow.t); shoutShow.t = setTimeout(() => { if (P && $("#log")) logView(); }, REACT_T * 1000 + 60); }

/* 외치기 단추. 이미 계산한 라운드를 지금 순간부터 다시 만든다 */
const orderView = () => { const n = orderMax(G) - (R.orders || []).length; return `<p>외침 <b>${n}번</b><small>들림 ${orderP(R.S[0], G)}%</small></p><div>${ORDER.map((o, i) => `<button data-act="order" data-v="${i}" ${n > 0 ? "" : "disabled"}>${o.n}<small class="hide">${o.d}</small></button>`).join("")}</div>`; };
ACT.order = v => {
  if (!P || P.stop || R.orders.length >= orderMax(G)) return; const s = P.time + .8; if (s > (R.over ? R.s : RS) - 1.5) return toast("지금은 늦었어요"); const ok = Math.random() * 100 < orderP(R.S[0], G), last = R.orders[R.orders.length - 1]; if (last && s < last.s + 2) return toast("조금 있다가 다시 외쳐 주세요");
  R.orders.push({ s, k: +v, ok }); const old = P.rp, E = redoRound(G, R, P.sv).slice().sort((x, y) => x.s - y.s); setRound(E); const n = new Replay(Object.assign(Object.create(old.g), { reset() { }, place() { } }), R.acts, R.track); calmJoin(old.tr, n.tr, P.time); for (const k of ["a", "tr", "hit", "dash", "room", "ex"]) old[k] = n[k]; old.ei = [0, 0]; old.turn(n); $("#ord").innerHTML = orderView(); shoutPop(`감독: ${ORDER[+v].n}!`);
};

/* 끝난 뒤의 표: 외침과 작전이 먹혔는지, 그동안 주고받은 충격, 까닭 */
const shoutRow = c => { const o = c.o, r = o.r, g = r && r.got; return `<div class="srow" data-lv="${r ? r.lv : 0}"><p><b>${esc(shoutHead(o))}</b><span>${r ? r.n : shoutMiss(o)}</span></p><small>${c.rd}라운드 ${clk(c.t)}. ${r ? shoutWhy(r, 4) : shoutLost(o)}</small>${r && r.lv && g ? `<small>${shoutMin(r.t)} 동안 준 충격 <b class="${g[0] > g[1] ? "up" : ""}">${g[0]}</b>, 받은 충격 <b class="${g[1] > g[0] ? "dn" : ""}">${g[1]}</b></small>` : ""}</div>`; };
const shoutRows = L => L.map(shoutRow).join("");
const shoutRound = () => { const L = (R.calls || []).filter(c => c.rd === R.round); return L.length ? `<div class="srs"><p class="fl">방금 라운드의 외침과 작전</p>${shoutRows(L)}</div>` : ""; };
const shoutRep = rp => (rp.calls || []).length ? `<section style="margin-top:18px"><h2>외침과 작전</h2>${shoutRows(rp.calls)}</section>` : "";

/* ── 미리 정하는 작전 ── */
const LINE_FIRST = [[6, 0, "0"], [0, 40, "3"], [7, 0, "2"], [2, 40, "카프킥"], [9, 3, "0"]];
const lineWhen = l => { let g = "", h = ""; WHEN.forEach((w, c) => { if (w.g !== g) { h += `${g ? "</optgroup>" : ""}<optgroup label="${w.g}">`; g = w.g; } h += w.n.map(n => `<option value="${c}:${n}" ${l.c === c && l.n === n ? "selected" : ""}>${w.t(n)}</option>`).join(""); }); return h + "</optgroup>"; };
const lineWhat = (f, l) => { const op = (v, t) => `<option value="${v}" ${l.a === v ? "selected" : ""}>${esc(t)}</option>`, S = f.sets || []; return `<optgroup label="외치기">${ORDER.map((o, i) => op(String(i), o.n)).join("")}</optgroup>${S.length ? `<optgroup label="내 콤비네이션만">${S.map((c, i) => op("c" + i, `「${c.n}」만`)).join("")}</optgroup>` : ""}<optgroup label="한 기술만">${PICKS.slice(0, 3).flatMap(p => p[1]).concat("태클", "클린치").map(t => op(t, t + "만")).join("")}</optgroup>`; };
/* 줄 아래 한마디: 외침이면 하는 일, 기술이면 익힘 */
const lineNote = (f, l) => { const d = lineDo(f, l.a); return !d ? "지워진 콤비네이션이에요" : d.k !== undefined ? ORDER[d.k].d : `익힘 ${Math.round(d.c !== undefined ? f.sets[d.c].fam : famOf(f, d.t))}%${d.c === undefined && (f.use || {})[d.t] === 0 ? ", 안 쓰기로 한 기술이에요" : ""}`; };
const lineRow = (f, l, i) => `<div class="lr"><select data-chg="linec" data-i="${i}" data-f="${f.id}" aria-label="${i + 1}번 줄, 이러면">${lineWhen(l)}</select>${chev}<select class="to" data-chg="linea" data-i="${i}" data-f="${f.id}" aria-label="${i + 1}번 줄, 이렇게">${lineWhat(f, l)}</select><button data-act="linex" data-v="${i}" data-f="${f.id}" aria-label="${i + 1}번 줄 지우기">지우기</button><small>${lineNote(f, l)}</small></div>`;
const lineIn = f => { const L = f.lines || [], n = lineMax(G); return `<div class="hd"><h2>미리 정하는 작전</h2><span class="sub">${L.length} / ${n}줄</span></div><p class="sub">때가 되면 외치지 않아도 선수가 알아서 해요. 한 줄은 라운드마다 한 번만 나와요.</p>${L.slice(0, n).map((l, i) => lineRow(f, l, i)).join("")}${L.length < n ? `<button data-act="lineadd" data-v="${f.id}">${L.length ? "줄 더하기" : "첫 줄 정하기"}</button>` : ""}${L.length ? `<p class="sub">때를 알아챌 확률 ${lineP({ s: { "작전 수행": attr(f, "작전 수행") } })}% (작전 수행 ${attr(f, "작전 수행")}). 두 줄이 겹치면 위에 적은 줄이 먼저예요. 직접 외치면 외침이 먼저예요.</p>` : ""}`; };
const lineView = f => `<section class="lines">${lineIn(f)}</section>`;
const lineDraw = f => { save(); document.querySelectorAll(".lines").forEach(e => e.innerHTML = lineIn(f)); };
const lineOf = e => { const f = F(G, +e.dataset.f); return [f, f.lines[+e.dataset.i]]; }, lineFocus = (k, i) => { const e = document.querySelector(`.lines [data-chg=${k}][data-i="${i}"]`); if (e) e.focus({ preventScroll: true }); };
CHG.linec = (v, e) => { const [f, l] = lineOf(e), [c, n] = v.split(":"); l.c = +c; l.n = +n; lineDraw(f); lineFocus("linec", e.dataset.i); };
CHG.linea = (v, e) => { const [f, l] = lineOf(e); l.a = v; lineDraw(f); lineFocus("linea", e.dataset.i); };
ACT.lineadd = v => { const f = F(G, +v), L = f.lines = f.lines || [], d = LINE_FIRST.find(x => !L.some(l => l.c === x[0])) || LINE_FIRST[0]; if (L.length >= lineMax(G)) return; L.push({ c: d[0], n: d[1], a: d[2] }); lineDraw(f); lineFocus("linec", L.length - 1); };
ACT.linex = (v, e) => { const f = F(G, +e.dataset.f); f.lines.splice(+v, 1); lineDraw(f); };
