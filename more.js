/* 분석 보고서, 라이벌 체육관, 이적, 기자회견, 시상식 화면 */
let repN = 0, wcv = null;
const wcSeg = () => { const f = me(); wcv = wcv ?? (f ? wcOf(f) : 1); return `<div class="seg" role="group">${WCO.map(i => `<button data-act="wcv" data-v="${i}" aria-pressed="${i === wcv}">${WC[i].n.replace("라이트헤비급", "라헤비급")}</button>`).join("")}</div>`; };
ACT.wcv = v => { wcv = +v; render(1); };
const gymTag = f => { const g = gymOf(G, f); return g ? esc(g.n) : f.org === 2 && CITY.some(c => c[0] === f.town) ? f.town : "무소속"; };

/* 분석 보고서 */
const resTag = r => `<span class="tag ${r === "승" ? "r" : ""}">${r}</span>`;
const roundBars = rp => { const mx = Math.max(12, ...rp.rounds.flatMap(r => r.d)); return `<div class="rds"><p class="rh"><span>우리가 준 충격</span><span>상대가 준 충격</span></p>${rp.rounds.map((r, i) => `<div><b class="${r.d[0] >= r.d[1] ? "w" : ""}">${r.d[0]}</b><div class="rb l"><i style="width:${r.d[0] / mx * 100}%"></i></div><span>${i + 1}R</span><div class="rb"><i style="width:${r.d[1] / mx * 100}%"></i></div><b class="${r.d[1] > r.d[0] ? "w" : ""}">${r.d[1]}</b></div>`).join("")}</div>`; };
const pts = (L, c) => L.length ? `<ul class="pts ${c}">${L.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : `<p class="sub">눈에 띄는 것이 없었어요.</p>`;
const turnView = rp => `<p class="turn"><b>승부처 ${rp.turn.r}라운드${rp.turn.t != null ? ` ${clk(rp.turn.t)}` : ""}</b>${nameIn(rp.turn.x, [rp.o, ...mine(G).map(f => f.id)])}</p>`;
const fixView = (rp, f) => rp.fix.length ? `<h3 style="margin-top:18px">다음 훈련에 넣을 것</h3>${rp.fix.map((x, i) => `<div class="fx"><p><b>${esc(x.k === "patch" ? `${x.v} 메우기` : x.d === "특기" && f.sp ? f.sp[0] : x.d)}</b><small>${esc(x.done || x.t)}</small></p><button data-act="fix" data-v="${i}" data-f="${f.id}" data-r="${f.reps.indexOf(rp)}" ${x.done ? "disabled" : ""}>${x.done ? "넣었어요" : "훈련에 넣기"}</button></div>`).join("")}` : "";
const repShort = (rp, f) => `<section class="rep" style="margin-bottom:20px"><h2>경기 분석</h2>${turnView(rp)}<div class="tb"><div>${roundBars(rp)}<div id="fixes">${fixView(rp, f)}</div></div><div><h3 class="gt">통한 것</h3>${pts(rp.good, "g")}<h3 style="margin-top:14px">막힌 것</h3>${pts(rp.bad, "b")}</div></div></section>`;
const whyView = (L, s) => { const mx = Math.max(3, ...L.map(x => Math.abs(x[1]))); return L.length ? L.map(([k, v]) => `<div class="wy"><span>${k}</span><div class="wb"><i class="${(v > 0) === (s > 0) ? "gr" : "rd"}" style="${v > 0 ? "left:50%" : "right:50%"};width:${Math.abs(v) / mx * 50}%"></i></div><b class="${(v > 0) === (s > 0) ? "up" : "dn"}">${v > 0 ? "+" : ""}${v}%</b></div>`).join("") : `<p class="sub">차이를 만든 까닭이 거의 없었어요.</p>`; };
VIEW.report = () => {
  const f = me(); if (!f) return none; const L = f.reps || []; if (!L.length) return `${who()}<section><h2>경기 분석</h2><p>경기를 한 번 치르면 이기고 진 까닭을 여기서 볼 수 있어요.</p></section>`;
  const rp = L[repN] || L[0], a = coachOf(G, "분석관");
  return `${who()}${L.length > 1 ? `<div class="reps">${L.map((r, i) => `<button data-act="repn" data-v="${i}" aria-pressed="${rp === r}">${r.r} ${esc(r.n)}</button>`).join("")}</div>` : ""}
  <section class="rep"><div class="hd"><h2>${nameB(F(G, rp.o), rp.n, "전")} 분석</h2><span class="sub">${dateStr(rp.w)}</span></div><p style="margin-bottom:12px">${resTag(rp.r)} ${rp.rd}라운드 ${rp.how === "판정" ? `판정, ${rp.by}` : rp.by}</p>${turnView(rp)}${roundBars(rp)}</section>
  ${shoutRep(rp)}${kbRep(rp)}<div class="cols"><div><section><h2>통한 것</h2>${pts(rp.good, "g")}</section><section><h2>막힌 것</h2>${pts(rp.bad, "b")}${fixView(rp, f)}</section></div>
  <div>${rp.plan.length ? `<section><h2>작전대로 됐나</h2>${rp.plan.map(p => kv(`${p.t} <small>(${USE[p.use]})</small>`, p.n ? `${p.n}번 중 ${p.hit}번, ${pct(p.hit, p.n)}%` : "못 썼어요")).join("")}</section>` : ""}
  <section><h2>우리 공격이 맞은 까닭</h2><p class="sub">한 번 공격할 때 적중률이 평균 얼마나 바뀌었는지예요.</p>${whyView(rp.ours, 1)}</section><section><h2>상대 공격이 맞은 까닭</h2>${whyView(rp.theirs, -1)}${rp.hurt.length ? `<h3 style="margin-top:16px">많이 맞은 기술</h3>${rp.hurt.map(([t, n, h]) => kv(t, `${n}번 중 ${h}번`)).join("")}` : ""}</section></div></div>
  <p class="sub">${a ? `분석관 ${esc(a.name)}, 눈 ${a.eye}. 눈이 좋을수록 까닭을 더 많이 찾아요.` : "분석관을 구하면 까닭을 더 많이 찾아 줘요."}</p>`;
};
ACT.repn = v => { repN = +v; render(1); };
ACT.fix = (v, e) => { const f = F(G, +e.dataset.f), rp = f.reps[+e.dataset.r], x = rp.fix[+v]; x.done = fixDo(G, f, x); toast(x.done); save(); const el = $("#fixes"); if (el) el.innerHTML = fixView(rp, f); else render(1); };

/* 라이벌 체육관 */
VIEW.rival = () => {
  const L = [...G.gyms].sort((a, b) => b.fame - a.fame), row = g => { const T = G.fs.filter(f => f.gym === g.id && !f.retired).sort((a, b) => b.elo - a.elo), c = T.filter(f => isChamp(G, f)); return `<div class="gy"><div class="hd2"><b>${g.n}</b><span class="tag ${g.heat >= 40 ? "r" : g.heat >= 20 ? "y" : "b"}">${g.heat >= 40 ? "앙숙" : g.heat >= 20 ? "신경전" : "조용함"}</span></div><p class="sub">${g.boss} 감독. ${g.st === "균형" ? "두루 잘함" : `${j(g.st, "이/가")} 강함`}. 코치진 ${g.q}, 명성 ${Math.round(g.fame)}</p><div class="kv"><span>사이 나쁨</span><div class="grow">${bar(g.heat, "rd")}</div><b>${Math.round(g.heat)}</b></div>${kv("올해", `${g.w}승 ${g.l}패${g.t ? `, 타이틀전 ${g.t}승` : ""}`)}${c.length ? kv("챔피언", c.map(f => nameB(f)).join(", ")) : ""}<div class="nb">${T.slice(0, 3).map(f => `<button data-act="open" data-v="${f.id}">${esc(f.name)}</button>`).join("")}</div></div>`; };
  return `<section><h2>라이벌 체육관</h2><p class="sub">맞붙거나 도발하면 사이가 나빠져요. 30을 넘으면 대전료가 큰 체육관 대결이 들어오고, 40부터는 그 체육관 선수의 이적료가 올라요. 코치진이 좋은 곳은 우리 선수가 많이 쓰는 기술을 연구해 와요.</p>${kv(`${esc(G.gym)} 올해`, `${G.yr.w}승 ${G.yr.l}패, 명성 ${Math.round(G.fame)}`)}<div class="gys">${L.map(row).join("")}</div></section>`;
};
/* 영입: 신인과 이적 시장 */
VIEW.scout = () => {
  const full = mine(G).length >= GYM[G.lv].slot, sg = wcSeg(), P = prospects(G, wcv).slice(0, 14), M = market(G, wcv), ey = f => G.eye.find(e => e.f === f.id);
  const row = (f, c, x) => `<tr><td><button class="lk" data-act="open" data-v="${f.id}">${esc(f.name)}</button>${x}</td><td>${f.age}</td><td><b>${ovS(f)}</b></td><td>${stars(potStar(f))}</td><td>${c}</td></tr>`;
  return `<section><div class="hd"><h2>신인</h2><span class="sub">선수 자리 ${mine(G).length} / ${GYM[G.lv].slot}</span></div>${sg}<p class="sub" style="margin:10px 0">${full ? "지금은 자리가 없어요. 체육관을 넓히면 자리가 늘어나요. " : ""}잠재력 별점은 코치의 추측이라 틀릴 수 있어요. 오버롤은 많이 알수록 폭이 좁아져요.</p>
  <table class="sc"><thead><tr><th>이름</th><th>나이</th><th>오버롤</th><th>잠재력</th><th>전적</th></tr></thead><tbody>${P.map(f => { const e = ey(f); return row(f, `${f.w}승 ${f.l}패`, `${f.rival ? ' <span class="tag r">라이벌</span>' : ""}${e ? `<small class="dn">${G.gyms.find(g => g.id === e.g).n}도 노려요. ${Math.max(1, e.until - G.week)}주 남음</small>` : ""}`); }).join("")}</tbody></table></section>
  <section><h2>이적 시장</h2><p class="sub" style="margin-bottom:8px">다른 체육관 선수를 이적료를 주고 데려와요. 5위 안 선수는 우리 명성이 45를 넘어야 와요.</p><table class="sc"><thead><tr><th>이름</th><th>나이</th><th>오버롤</th><th>잠재력</th><th>이적료</th></tr></thead><tbody>${M.map(f => row(f, `<span class="${feeOf(G, f) > G.money ? "dn" : ""}">${won(feeOf(G, f)).replace("원", "")}</span>`, `<small>${gymTag(f)}, ${rankStr(G, f)}</small>`)).join("")}</tbody></table></section>`;
};
/* 세계 랭킹은 국내 단체에 올라간 뒤부터 먼저 보여 준다 */
const worldOn = () => mine(G).some(f => f.org > 0) || G.fame >= 40;
VIEW.rank = () => {
  const sg = wcSeg(), T = (l, n) => `<table><thead><tr><th>순위</th><th>이름</th><th>오버롤</th><th>전적</th><th>최근</th></tr></thead><tbody>${l.map((f, i) => `<tr class="${f.mine ? "me" : ""}"><td>${n ? (isChamp(G, f) ? "챔피언" : i) : i + 1}</td><td><button class="lk" data-act="fcard" data-v="${f.id}">${esc(f.name)}</button><small>${gymTag(f)}</small></td><td><b>${ovS(f)}</b></td><td>${rec(f)}</td><td>${f.streak > 0 ? `<span class="up">${f.streak}연승</span>` : f.streak < 0 ? `<span class="dn">${-f.streak}연패</span>` : "-"}</td></tr>`).join("")}</tbody></table>`;
  return `${sg}<div class="cols sc" style="margin-top:18px;grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr))">${worldOn() ? `<section><h2>${ORG[2]} ${WC[wcv].n} (세계)</h2>${T(worldOf(G, wcv).slice(0, 16), 1)}</section>` : ""}<section><h2>${ORG[1]} ${WC[wcv].n}</h2>${T(national(G, wcv).slice(0, 16), 1)}</section><section><h2>${ORG[0]} (동네 대회)</h2>${T(G.fs.filter(f => f.org === 0 && !f.retired && wcOf(f) === wcv).sort((a, b) => b.elo - a.elo).slice(0, 16))}</section></div>`;
};
/* 체급 바꾸기 */
const wcView = f => `<section><h2>체급</h2>${kv("지금", `${wcName(f)} (${limitOf(f)}kg)`)}${kv("평소 몸무게", `${f.base.toFixed(1)}kg`)}<div class="nb">${[wcStep(wcOf(f), -1), wcStep(wcOf(f), 1)].filter(w => w !== undefined).map(w => `<button data-act="wcask" data-v="${w}" ${busy(G, f.id) ? "disabled" : ""}>${j(WC[w].n, "으로/로")} ${WC[w].kg > limitOf(f) ? "올리기" : "내리기"}</button>`).join("")}</div>${busy(G, f.id) ? `<p class="sub">경기가 끝나야 옮길 수 있어요.</p>` : ""}</section>`;
ACT.wcask = v => { const f = me(), w = +v, m = wcMove(G, f, w), avg = l => Math.round(l.reduce((s, x) => s + attr(x, "힘"), 0) / l.length * 10) / 10, R = rosterOf(G, w, f.org).slice(0, 15), c = champIn(G, w, f.org || 1); modal(`<h2>${j(WC[w].n, "으로/로")} 옮길까요?</h2><p>${m.up ? "살을 덜 빼도 되지만 상대가 더 크고 힘이 세요." : "힘에서 앞서지만 감량이 힘들어져요."}</p>${kv("평소 몸무게", `${f.base.toFixed(1)}kg → ${m.base}kg`)}${kv("경기마다 뺄 양", `${m.cut.toFixed(1)}kg`)}${kv("우리 선수 힘", attr(f, "힘"))}${kv("그 체급 15위 안 평균 힘", avg(R))}${c ? kv("챔피언", nameB(c)) : ""}${isChamp(G, f) ? `<p class="dn" style="margin-top:10px">지금 가진 벨트는 내려놓아야 해요.</p>` : ""}<div class="act"><button class="go" data-act="wcgo" data-v="${w}">옮긴다</button><button data-act="close">그만두기</button></div>`); };
ACT.wcgo = v => { const f = me(); if (moveClass(G, f, +v)) { wcv = +v; toast(`${j(WC[+v].n, "으로/로")} 옮겼어요`); } done(); };
/* 트로피 진열장 */
const cupPic = c => `<svg viewBox="0 0 40 44" aria-hidden="true"><path d="M10 4H30V16Q30 26 22 28V34H28V40H12V34H18V28Q10 26 10 16Z" fill="${c}"/><path d="M10 8H4Q4 19 12 20M30 8H36Q36 19 28 20" fill="none" stroke="${c}" stroke-width="3"/></svg>`;
const shelf = () => { const T = {}; G.trophy.forEach(t => { const k = t.n + t.who; (T[k] = T[k] || { ...t, c: 0 }).c++; T[k].y = t.y; }); const L = Object.values(T).sort((a, b) => b.n.startsWith("올해") - a.n.startsWith("올해") || b.y - a.y); return `<section><h2>트로피 진열장</h2>${L.length ? `<div class="cups">${L.slice(0, 12).map(t => `<div>${cupPic(t.n.startsWith("이달") ? "#8f959e" : "#c79200")}<b>${t.n}${t.c > 1 ? ` ${t.c}번` : ""}</b><small>${nameIn(t.who)}, ${t.y}년차</small></div>`).join("")}</div>${L.length > 12 ? `<p class="sub">그 밖에 ${L.length - 12}개가 더 있어요.</p>` : ""}` : `<p class="sub">아직 비어 있어요. 4주마다 이달의 상, 12월에 올해의 상 12개를 뽑아요.</p>`}</section>`; };

/* 결정할 일: 기자회견, 경기 뒤 한마디, 이적 요청, 시상식 */
const opts = (act, L) => `<div class="pick">${L.map(([a, b, c], i) => `<button data-act="${act}" data-v="${i}"><span><b>${a}</b><small>${b}</small><em>${c}</em></span></button>`).join("")}</div>`;
const ASKS = {
  press(a, f) { const b = G.books.find(b => b.id === a.b); if (!b || !f || !f.mine) return false; const o = F(G, b.b); modal(`<h2>경기 전 기자회견</h2><p class="sub">${nameB(f)} 대 ${nameB(o, null, ",")} 다음 주 경기</p><p class="coach" style="margin:12px 0 0">기자: ${PRESS[a.q].q}</p>${opts("press", PSAY.map((s, i) => [s.n, pressSay(b, i), i === 3 && f.tm.includes("안하무인") && seen(G, f, f.tm.indexOf("안하무인")) ? "인기 +11, 상대 침착함 -2, 공격성 +3, 벌금 확률 15%" : i === 3 ? `${s.fx}, 벌금 확률 7%` : s.fx]))}`); return true; },
  after(a, f) { if (!f || !f.mine) return false; modal(`<h2>경기 뒤 인터뷰</h2><p class="coach" style="margin:12px 0 0">기자: ${a.r === "승" ? `${nameB(f)} 선수의 승리, 축하드립니다. 한 말씀 해 주시죠.` : "아쉬운 결과입니다. 어떻게 받아들이시나요?"}</p>${opts("after", AFTER[a.r])}`); return true; },
  poach(a, f) { if (!f || !f.mine || busy(G, f.id)) return false; const g = G.gyms.find(g => g.id === a.g); modal(`<h2>${g.n}에서 ${nameB(f)} 선수를 원해요</h2><p class="coach" style="margin:12px 0 0">${g.boss} 감독: 우리 체육관이라면 더 높이 갈 수 있습니다. 이적료는 섭섭지 않게 드리죠.</p>${kv("제안한 이적료", won(a.fee))}${kv("감독과의 신뢰", Math.round(f.trust))}${kv("남은 계약", f.left + "경기")}${opts("poach", [["보내 준다", "이적료를 다 받아요", `+${won(a.fee)}`], ["말로 붙잡는다", "떠나면 이적료는 절반만 받아요", `남을 확률 ${keepP(G, f)}%`], ["몫을 내려 준다", "반드시 남아요", `체육관 몫 ${f.share}% → ${Math.max(5, f.share - 8)}%, 계약 +2경기`]])}`); return true; },
  gala(a) { const n = a.L.filter(x => x.mine).length; modal(`<h2>${a.y}년차 연말 시상식</h2><p>${n ? `우리 체육관이 ${n}개를 받았어요!` : "올해는 빈손이에요. 내년에는 꼭 받아요."}</p><div class="gala">${a.L.map((x, i) => `<div class="${x.mine ? "on" : ""}">${cupPic(x.mine ? "#c79200" : "#b9b9c3")}<p><b>${x.n}</b><span>${nameIn(x.who)}</span>${x.mine ? `<small>${x.fx}</small>` : ""}${x.clip ? `<button data-act="galaclip" data-v="${i}">그 장면 다시 보기</button>` : ""}</p></div>`).join("")}</div>${a.our ? `<h3 style="margin-top:18px">우리 체육관 올해의 장면</h3><div class="clips">${clipBtn(a.our, -1)}</div>` : ""}<div class="act"><button class="go" data-act="gala">체육관으로</button></div>`, 1); return true; }
};
ACT.press = v => { const a = G.ask.shift(), b = G.books.find(b => b.id === a.b); if (b) toast(pressDo(G, b, +v)); done(); };
ACT.after = v => { const a = G.ask.shift(); afterDo(G, a, +v); toast(AFTER[a.r][+v][2]); done(); };
ACT.poach = v => { const a = G.ask.shift(); toast(poachDo(G, a, +v)); done(); };
ACT.gala = () => { G.ask.shift(); done(); };
