/* 인기 화면: 후원 계약과 SNS */
const logo = (i, w = "") => { const b = BRAND[i]; return `<span class="logo2 ${w}" style="background:${b[3]};color:${b[4]}">${b[0]}</span>`; };
const popHead = f => `<section class="fol"><div>${face(f)}<div><p class="sub">${nameB(f)} 팔로워</p><p class="big">${folStr(folOf(f))}명</p></div></div>${kv("후원금 중 체육관 몫", `월 ${won(sponMonth(G, f))}`)}${resting(f) && dealsOf(f).length ? `<p class="dn">크게 다쳐 쉬는 동안에는 후원금과 계약 기간이 멈춰요.</p>` : ""}</section>`;
VIEW.spon = () => {
  const f = me(); if (!f) return none; const D = dealsOf(f), O = G.spon.filter(o => o.f === f.id), top = tierOf(G, f);
  return `${who()}${popHead(f)}
  ${O.length ? `<section><h2>후원 제안</h2>${O.map(o => { const old = D.find(d => d.s === o.s), dup = D.some(d => d !== old && BRAND[d.b][1] === BRAND[o.b][1]); return `<div class="deal"><div class="dh">${logo(o.b)}<div><b>월 ${won(o.pay)}</b><p class="sub">${TIER[o.t].n}, ${SLOTS[o.s]}${o.again ? ", 재계약" : ""}</p></div></div>${kv("조건", condStr(o.c))}${kv("체육관 몫", `월 ${won(o.pay * f.share / 100)}, ${TERM}주`)}${old ? kv(`${BRAND[old.b][0]} 계약을 끝내는 위약금`, won(penalty(f, old)), "dn") : ""}<div class="two"><button data-act="sponno" data-v="${G.spon.indexOf(o)}">거절</button><button class="go" data-act="sponok" data-v="${G.spon.indexOf(o)}" ${dup ? "disabled" : ""}>${dup ? `${BRAND[o.b][1]} 후원이 이미 있음` : "받기"}</button></div></div>`; }).join("")}</section>` : ""}
  <section><h2>후원 자리 3개</h2>${SLOTS.map((s, i) => { const d = D.find(d => d.s === i); return `<div class="deal"><div class="dh">${d ? logo(d.b) : `<span class="logo2 none">빈자리</span>`}<div><b>${s}</b><p class="sub">${d ? `월 ${won(d.pay)}, ${d.left}주 남음` : "제안을 기다리는 중"}</p></div></div>${d ? kv("조건", condStr(d.c) + (isGoal(d.c) ? condDone(d) ? " (달성)" : ` (지금 ${d.got}번)` : ""), isGoal(d.c) && condDone(d) ? "up" : "") + kv("어기면 위약금", won(penalty(f, d))) : ""}</div>`; }).join("")}<p class="sub" style="padding-top:10px">후원사는 등장할 때 보여요. 같은 업종은 한 곳만 받을 수 있어요.</p></section>
  <section><h2>후원 등급</h2>${TIER.map((t, i) => `<div class="kv"><span><b style="color:var(--ink)">${t.n}</b><br>${t.need}</span><b class="${i <= top ? "up" : ""}">월 ${won(t.pay)}${i === top ? "<br>지금 여기" : ""}</b></div>`).join("")}</section>`;
};
/* 효과 줄: 좋아지기만 하면 초록, 나빠지기만 하면 빨강, 섞이면 검정 */
const fxLine = t => t ? `<p class="pfx ${/-\d|벌금/.test(t) ? (/\+\d/.test(t) ? "" : "dn") : /\+\d/.test(t) ? "up" : ""}">${nameIn(t)}</p>` : "";
const xPost = (p, bare) => `<div class="post">${face(p.au)}<div><p><b>${nameB(F(G, p.au.id), p.au.name)}</b> <small>${esc(roleOf(G, p.au.id))}${bare ? "" : `, ${dateStr(p.w)}`}</small></p><p class="say">${postIn(p, p.t)}</p>${p.re ? `<p class="re"><b>${nameB(F(G, p.to), (F(G, p.to) || { name: G.gym }).name)}</b> ${postIn(p, p.re)}</p>` : ""}<small>좋아요 ${folStr(p.like)}</small>${fxLine(p.fx)}</div></div>`;
const iPost = p => `<div class="ipost"><div class="ih">${face(p.au)}<p><b>${nameB(F(G, p.au.id), p.au.name)}</b><small>${dateStr(p.w)}</small></p></div><canvas data-shot="${p.id}" aria-label="${esc(p.shot.a.name)} 대 ${esc(p.shot.b.name)} 경기 사진"></canvas><div class="ib"><small>좋아요 ${folStr(p.like)}</small><p>${postIn(p, p.t)}</p>${fxLine(p.fx)}</div></div>`;
/* 선수가 SNS에서 어떻게 굴지 숫자로 */
const voiceRow = f => { const w = toneOdds(f, "", null).slice(0, 3).map(v => Math.round(v * 100)), T = ["감사", "상대 높임", "도발"]; return `<div class="vo">${face(f)}<div><p><b>${nameB(f)}</b> <span class="tag">${VOICE[voiceOf(f)]}</span>${messTag(f)}</p><p class="sub">${VOICE_D[voiceOf(f)][0]}</p><div class="vb" aria-hidden="true">${w.map((n, i) => `<i class="v${i}" style="width:${n}%"></i>`).join("")}</div><p class="vt">${w.map((n, i) => `<span class="v${i}">${T[i]} <b>${n}%</b></span>`).join("")}</p>${kv("이름을 부르는 글에 받아칠 확률", quiet(f) ? "0%, 휴대폰이 없어요" : biteP(f) + "%")}${kv("1년 안에 사고 칠 확률", messYear(G, f) + "%", messYear(G, f) >= 50 ? "dn" : "")}</div></div>`; };
VIEW.sns = () => {
  const I = G.sns.filter(p => p.k === "사진" && p.t), X = G.sns.filter(p => p.k === "글");
  return `${mine(G).length ? `<section><h2>우리 선수 말투</h2><p class="sub">선수가 직접 올려요. 말투는 특성과 성격에서 나와요.</p>${mine(G).map(voiceRow).join("")}</section>` : ""}<div class="cols snsc"><section><h2>한 줄 글</h2>${X.length ? X.map(p => xPost(p)).join("") : `<p>아직 조용해요. 경기가 다가오면 유명 선수들이 한마디씩 해요.</p>`}</section><section><h2>사진 글</h2>${I.length ? I.map(iPost).join("") : `<p>첫 경기를 치르면 사진이 올라와요.</p>`}</section></div>`;
};
/* 사진 글의 그림: 그 경기의 마지막 장면을 한 번만 그림 */
function shots() {
  document.querySelectorAll("canvas[data-shot]").forEach(c => { const p = G.sns.find(p => p.id === +c.dataset.shot), full = a => ({ cm: 176, reach: 178, chest: 101, ...F(G, a.id), look: a.look, st: a.st }); if (!p) return; const s = new Stage(c, full(p.shot.a), full(p.shot.b)), S = p.shot, go = t => { for (let i = 0; i < t * 50; i++) s.step(.02); }, w = S.who; s.place([[-.5, 0], [.5, 0]], 0); s.place([[-.5, 0], [.5, 0]], 0); if (S.how === "서브미션") { s.play(SUBS[S.by] || "sRnc", w, { tap: 1 }); go(2.3); } else if (S.how === "판정") { s.play("cross", w); go(.22); } else { s.play(["over", "hook", "cross"][p.id % 3], w); go(.3); s.play("koB", 1 - w); go(.3); } s.frame(); s.draw(); });
}
addEventListener("resize", () => { clearTimeout(shots.t); shots.t = setTimeout(shots, 200); });
Object.assign(ACT, {
  sponok(v) { const o = G.spon[+v], r = sponTake(G, o); if (r.ok) toast(`${BRAND[o.b][0]} 후원을 받았어요${r.pen ? `. 위약금 ${won(r.pen)}` : ""}`); done(); },
  sponno(v) { G.spon.splice(+v, 1); done(); }
});
