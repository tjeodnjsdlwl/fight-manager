/* 감독 성장과 해외 유학의 화면 */
const bossBar = B => bar(B.lv >= BOSS_MAX ? 100 : B.xp / bossNeed(B.lv) * 100, "gr");
const bossView = () => {
  const B = bossFix(G).boss, top = B.lv >= BOSS_MAX, need = bossNeed(B.lv), L = Object.keys(BOSS).filter(k => B.sk[k]);
  return `<section class="bossv"><div class="hd"><h2>감독 ${B.lv}단계</h2><span class="sub">${top ? "끝까지 올랐어요" : `경험 ${Math.floor(B.xp)} / ${need}`}</span></div>${top ? "" : bossBar(B)}<p class="sub" style="padding:8px 0 4px">${top ? "" : `공부만 해도 ${Math.max(1, Math.ceil((need - B.xp) / STUDY[B.study][2]))}주 뒤 ${B.lv + 1}단계예요. 경기를 치르면 더 빨라요.`}</p>${B.pick ? `<button class="go" data-act="bossopen" style="margin-bottom:12px">배울 것 고르기 (${B.pick}개 남음)</button>` : ""}
  <div class="cols"><div><h3>배운 것</h3>${L.map(k => `<div class="trait"><b>${BOSS[k].n}${B.sk[k] > 1 ? " 두 번" : ""}</b><span class="sub">${BOSS[k].t}</span></div>`).join("") || `<p class="sub" style="padding-top:6px">단계가 오를 때마다 셋 중 하나를 배워요.</p>`}</div>
  ${top ? "<div></div>" : `<div><h3>한 주 공부</h3><div class="pick std">${STUDY.map((s, i) => `<button data-act="study" data-v="${i}" aria-pressed="${B.study === i}" ${s[1] > G.money ? "disabled" : ""}><span><b>${s[0]}</b><small>${s[1] ? `주 ${won(s[1])}` : "무료"}</small></span><span>경험 +${s[2]}</span></button>`).join("")}</div></div>`}</div></section>`;
};
ACT.study = v => { G.boss.study = +v; done(); };
/* 단계가 오르면 뜨는 창 */
ASKS.boss = () => {
  const B = G.boss; if (!B || !B.pick) return false; const n = B.lv - B.pick + 1, L = bossPick(G);
  modal(`<h2>감독 ${n}단계가 됐어요</h2><p class="sub">셋 중 하나만 배워요${B.pick > 1 ? `. 고를 것이 ${B.pick}번 남았어요` : ""}</p>${B.old ? `<p class="coach" style="margin:12px 0 0">지금까지 치른 경기를 모두 감독 경험으로 쳤어요.</p>` : ""}<div class="pick">${L.map(k => `<button data-act="bosslearn" data-v="${k}"><span><b>${BOSS[k].n}</b><small>${bossLv(G, k) ? "한 번 더 배워요. " : ""}${BOSS[k].t}</small></span></button>`).join("")}</div><div class="act"><button data-act="bosslater">나중에 고르기</button></div>`); return true;
};
const bossShift = () => { if (G.ask[0] && G.ask[0].k === "boss") G.ask.shift(); };
ACT.bossopen = () => ASKS.boss();
ACT.bosslearn = k => { bossShift(); if (bossLearn(G, k)) toast(`「${BOSS[k].n}」 배웠어요`); if (!G.boss.pick) delete G.boss.old; bossAsk(G); done(); };
ACT.bosslater = () => { bossShift(); G.boss.later = G.boss.pick; done(); toast("체육관 화면에서 언제든 고를 수 있어요"); };
/* 경기 뒤 */
const bossRes = () => { const x = R.bossXp, B = G.boss; return x ? `<section style="margin-top:18px"><h2>감독 경험 +${x.v}</h2>${x.L.map(([n, v]) => kv(n, `+${v}`)).join("")}${kv(`감독 ${B.lv}단계`, B.lv >= BOSS_MAX ? "끝까지 올랐어요" : `${Math.floor(B.xp)} / ${bossNeed(B.lv)}`, x.up ? "up" : "")}${bossBar(B)}${x.up ? `<p class="sub" style="padding-top:8px">단계가 올랐어요. 체육관으로 돌아가면 하나를 배워요.</p>` : ""}</section>` : ""; };
/* 결과 화면에 붙는 세 가지 */
const plusRes = rp => `<div class="plus">${shoutRep(rp)}${kbRep(rp)}${bossRes()}</div>`;

/* ── 해외 유학 ── */
const tripPoster = l => { const n = Math.min(...l.map(f => f.abroad.w)); return `<div class="poster empty"><div><p class="big">${l.length > 1 ? "모두" : nameB(l[0])} 유학 중이에요</p><p class="sub">${n}주 뒤에 돌아오면 다시 경기 제안이 와요.</p></div></div>`; };
const tripTag = f => f.abroad ? `<span class="tag b">유학 ${f.abroad.w}주 남음</span>` : "";
const capN = (f, k) => capOf(f)[ATTRS.indexOf(k)];
const tripView = f => {
  const a = f.abroad, T = tripsOf(f), no = a ? "" : abroadNo(G, f), low = Math.min(...SCHOOL.map((s, i) => abroadCost(f, i)));
  if (a) return `<section class="mt"><div class="hd"><h2>해외 유학 중</h2><b>${a.w}주 남음</b></div><p>${SCHOOL[a.s].n}에서 배우고 있어요.</p>${kv(`돌아오면 ${a.k} 한계`, `${capN(f, a.k)} → ${capN(f, a.k) + 1}`, "up")}<p class="sub" style="margin-top:8px">그동안은 그곳 일정대로 훈련하고, 경기 제안은 오지 않아요.</p></section>`;
  return `<section class="mt"><div class="hd"><h2>해외 유학</h2><b>${won(low)}부터</b></div><p class="sub">${ABROAD_WK}주 동안 외국 체육관에 보내면 능력치 하나의 한계가 1 올라요. 그동안 경기는 없어요.${T.length ? ` 다녀온 곳: ${T.map(t => `${SCHOOL[t.s].n}(${t.k})`).join(", ")}` : ""}</p>${no ? `<p style="margin-top:8px"><b>${no}</b></p>` : `<button class="go" data-act="abroad" data-v="${f.id}">보낼 곳 고르기</button>`}</section>`;
};
ACT.abroad = v => { const f = F(G, +v); modal(`<h2>${ABROAD_WK}주 동안 해외로 보내요</h2><p class="sub">${esc(f.name)}, 능력치 하나의 한계 +1. 가진 돈 ${won(G.money)}</p>${SCHOOL.map((s, i) => { const c = abroadCost(f, i), poor = c > G.money; return `<div class="sch"><p><b>${s.n}</b><b class="${poor ? "dn" : ""}">${won(c)}</b></p><div>${s.up.map(k => { const x = abroadFull(f, k); return `<button data-act="abroadq" data-v="${i}" data-k="${k}" data-f="${f.id}" ${poor || x ? "disabled" : ""}><b>${k}</b><small>${x || `한계 <em>${capN(f, k)} → ${capN(f, k) + 1}</em>`}</small></button>`; }).join("")}</div>${poor ? `<small class="dn">돈이 ${won(c - G.money)} 모자라요</small>` : ""}</div>`; }).join("")}<div class="act"><button data-act="close">그만두기</button></div>`); };
ACT.abroadq = (v, e) => { const f = F(G, +e.dataset.f), k = e.dataset.k, s = SCHOOL[+v], n = capN(f, k); modal(`<h2>${j(s.n, "으로/로")} 보낼까요?</h2>${kv("선수", nameB(f))}${kv("배우는 것", `${k} 한계 ${n} → ${n + 1}`, "up")}${kv("지금 능력치", `${k} ${attr(f, k)}`)}${kv("비용", won(abroadCost(f, +v)))}${kv("돌아오는 때", dateStr(G.week + ABROAD_WK))}<p class="sub" style="margin-top:10px">그동안 경기 제안이 오지 않고, 작전 연습을 쉬어서 익힘이 조금 줄어요. 다음 유학은 1.5배 비싸져요.</p><div class="act"><button class="go" data-act="abroadgo" data-v="${v}" data-k="${k}" data-f="${f.id}">보내기</button><button data-act="abroad" data-v="${f.id}">다시 고르기</button></div>`); };
ACT.abroadgo = (v, e) => { const f = F(G, +e.dataset.f), ok = abroadGo(G, f, +v, e.dataset.k); close(); done(); toast(ok ? `${j(f.name, "이/가")} 유학을 떠났어요` : "지금은 보낼 수 없어요"); };
