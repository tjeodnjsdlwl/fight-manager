/* 상대 부상 보고서: 경기 결과, 「상대 부상」 화면, 선수 기록 창에서 같이 쓴다 */
const foeStat = e => e.ret ? ["은퇴", "z"] : foeMark(e) ? ["평생 남는 손상", "r"] : foeLeft(G, e) > 0 ? [`${foeLeft(G, e)}주 남음`, "y"] : ["나아서 복귀", "g"];
const foeEnd = e => `${e.yc ? "야차룰 " : ""}${e.rd ? `${e.rd}라운드 ` : ""}${e.how === "판정" ? "판정" : e.tech && e.tech !== e.how ? `${e.tech} ${e.how}` : e.how} ${e.win === 0 ? "승" : e.win === 1 ? "패" : "무"}`;
const foeStay = e => Math.round((1 - e.L.reduce((s, i) => s * (1 - (Object.keys(i.afx).length ? i.af : 0) / 100), 1)) * 100);
/* 숫자 셋: 못 나오는 주, 평생 남는 손상, 은퇴. 결정이 나면 확률이 결과로 바뀐다 */
function foeNums(e) {
  const now = foeLeft(G, e), open = e.L.some(i => !i.done && i.af && Object.keys(i.afx).length), L = e.L.filter(i => i.left);
  const stay = L.length ? ["남음", "r"] : open && !e.ret ? [foeStay(e) + "%", foeStay(e) >= 20 ? "r" : ""] : ["없음", ""], quit = e.ret ? ["은퇴함", "r"] : e.p > 0 && !e.dec ? [e.p + "%", e.p >= 15 ? "r" : ""] : ["없음", ""];
  return `<div class="hu-n"><p class="${e.wk >= 12 ? "r" : ""}"><b>${foeDis(e) ? "평생" : e.wk + "주"}</b><small>${foeDis(e) ? "회복 불가" : e.ret ? "진단" : now ? now === e.wk ? "못 나오는 기간" : `진단, ${now}주 남음` : "쉬고 돌아옴"}</small></p><p class="${stay[1]}"><b>${stay[0]}</b><small>평생 남는 손상</small></p><p class="${quit[1]}"><b>${quit[0]}</b><small>${e.p > 0 && !e.dec && !e.ret ? `은퇴, ${dateOf(e.due).w}주에 결정` : "은퇴"}</small></p></div>`;
}
const foeItem = (e, i) => { const n = i.done || e.ret ? 0 : i.now ?? Math.max(1, e.w + i.tot - G.week), fx = lostOf(i) || Object.keys(i.afx).length; return `<li class="${i.left ? "r" : ""}"><div><p class="hu-t"><b>${injName(i)}</b><span class="tag ${i.left ? "r" : n ? "y" : e.ret && !i.done ? "z" : "g"}">${i.left ? "평생 남음" : n ? `${n}주` : e.ret && !i.done ? "은퇴" : "나음"}</span></p>${i.why ? `<p class="sub">${i.why}</p>` : ""}${n && n < i.tot ? bar((1 - n / i.tot) * 100, "gr") : ""}${i.left ? `<p class="dn"><b>${leftStr(i)}</b>${i.ov ? ` (오버롤 ${i.ov[0]} → ${i.ov[1]})` : ""}</p>` : n && fx && i.af ? `<p class="sub">${lostOf(i) ? `평생 그대로: ${leftStr(i, i.afx)}` : `${i.af}% 확률로 평생 ${fxStr(i.afx)}`}${i.twice ? ". 같은 곳을 또 다침" : ""}</p>` : ""}</div></li>`; };
const foeFig = e => e.L.length && F(G, e.f) ? `<div class="bl-two m">${["앞", "뒤"].map(t => `<div>${blCv("foe", e.f, e.id, t, `${t}에서 본 ${e.n}의 다친 곳`)}<small>${t}</small></div>`).join("")}</div>` : "";
const foeBody = e => `${foeNums(e)}<div class="hu-b">${foeFig(e)}${e.L.length || e.ban ? `<ol class="bl-marks">${e.L.map(i => foeItem(e, i)).join("")}</ol>` : ""}</div>${e.ban && e.w + e.ban > G.week ? `<p class="sub" style="padding-top:8px">머리를 맞고 쓰러져서 의사가 ${e.ban}주 동안 경기를 막았어요.</p>` : ""}${e.ret ? `<p class="hu-end"><b>${esc(e.n)}, ${e.age}세에 글러브를 벗었어요.</b>${e.rec ? ` ${e.rec[0]}승 ${e.rec[1]}패${e.rec[2] ? ` ${e.rec[2]}무` : ""}.` : ""} ${esc(j(e.bn, "과/와"))} 싸운 경기가 마지막이 됐어요.</p>` : ""}`;
const foeTot = T => `상대를 ${T.n}번 다치게 해서 모두 ${T.wk}주 쉬게 했어요. 평생 남는 손상 ${T.left}번, 은퇴 ${T.ret}명.`;
/* 경기 결과 */
const foeRes = S => { const e = S.foe; return `<section class="hu"><h2>상대 부상 보고서</h2>${e ? `<p class="hu-who">${nameB(F(G, e.f), e.n)} <span class="sub">${e.age}세, ${rec(F(G, e.f))}</span></p>${foeBody(e)}<p class="sub" style="padding-top:10px">우리 체육관이 지금까지 ${foeTot(G.hurtT)}</p>` : `<p>${nameB(op0())}, 크게 다친 곳이 없어요.</p>`}</section>`; };

/* ── 상대 부상 화면 ── */
let foeTab = 0; const FOE_TAB = [["전체", () => true], ["회복 중", e => !e.ret && foeLeft(G, e) > 0], ["평생 손상", foeMark], ["은퇴", e => !!e.ret]];
const foeRow = e => { const o = F(G, e.f), [t, c] = foeStat(e), now = foeLeft(G, e); return `<article class="hu-row">${o ? face(o) : ""}<div class="grow"><p class="hu-t"><b>${nameB(o, e.n)}</b><span class="tag ${c}">${t}</span></p><p class="sub">${dateStr(e.w)}, ${esc(e.bn)} ${foeEnd(e)}</p><p>${[...e.L.slice(0, 2).map(i => `${injName(i)} ${i.tot}주`), ...(e.ban ? [`KO 회복 ${e.ban}주`] : [])].join(", ")}${e.L.length > 2 ? ` 외 ${e.L.length - 2}곳` : ""}</p>${foeMark(e) ? `<p class="dn">${e.L.filter(i => i.left).map(i => leftStr(i)).join(", ")}, 평생 남음</p>` : ""}${now && !e.ret ? bar((1 - now / e.wk) * 100, "gr") : ""}<button class="lk" data-act="foerep" data-v="${e.id}">보고서 보기</button></div></article>`; };
VIEW.hurt = () => {
  const L = foeLog(G), T = G.hurtT, by = Object.entries(T.by).sort((a, b) => b[1].wk - a[1].wk).slice(0, 8), V = L.filter(FOE_TAB[foeTab][1]);
  return `<section class="hu"><h2>우리와 싸운 상대의 부상</h2><div class="hu-n four"><p><b>${T.n}번</b><small>상대 부상</small></p><p><b>${T.wk}주</b><small>쉬게 한 기간</small></p><p class="${T.left ? "r" : ""}"><b>${T.left}번</b><small>평생 남는 손상</small></p><p class="${T.ret ? "r" : ""}"><b>${T.ret}명</b><small>은퇴</small></p></div>
  ${L.length ? `${seg("foetab", FOE_TAB.map(([n, f]) => `${n} ${L.filter(f).length}`), foeTab)}${V.map(foeRow).join("") || `<p style="padding:14px 0">아직 없어요.</p>`}` : `<p>경기를 치르면 상대가 어디를 얼마나 다쳤고, 언제 돌아오는지 여기에 남아요.</p>`}</section>${by.length ? `<section><h2>선수별</h2>${by.map(([id, t]) => { const f = F(G, +id), e = L.find(e => e.by === +id); return kv(nameB(f, e ? e.bn : "예전 선수"), `${t.n}번, ${t.wk}주${t.left ? `, 평생 손상 ${t.left}번` : ""}${t.ret ? `, 은퇴 ${t.ret}명` : ""}`); }).join("")}</section>` : ""}`;
};
PAGES.match.push(["hurt", "상대 부상"]);
Object.assign(ACT, {
  foetab(v) { foeTab = +v; render(1); },
  foerep(v) { const e = foeLog(G).find(e => e.id === +v); if (e) modal(`<div class="hu"><h2>${nameB(F(G, e.f), e.n)} 부상 보고서</h2><p class="sub">${dateStr(e.w)}, ${esc(e.bn)} ${foeEnd(e)}</p>${foeBody(e)}</div><div class="act"><button data-act="close">닫기</button></div>`, 1); }
});
/* 선수 기록 창 */
function foeCard(f) {
  const left = {}; (f.old || []).forEach(o => { for (const k in o.left || {}) left[k] = (left[k] || 0) + o.left[k]; }); const T = (G.hurtT || { by: {} }).by[f.id], E = (G.hurt || []).filter(e => e.f === f.id).slice(0, 3);
  return `${f.ex ? kv("예전 소속", `${esc(f.ex)} (우리 제자)`) : ""}${f.cut ? kv("우리가 방출한 날", dateStr(f.cut)) : ""}${f.inj.length && !f.retired ? kv("지금 부상", f.inj.map(i => `${injName(i)}, ${i.weeks}주`).join("<br>"), "dn") : ""}${Object.keys(left).length ? kv("평생 남은 손상", fxStr(left), "dn") : ""}${T ? kv("상대에게 입힌 부상", `${T.n}번, ${T.wk}주${T.ret ? `, 은퇴 ${T.ret}명` : ""}`) : ""}${E.length ? `<h3>우리와 싸우다 다친 기록</h3>${E.map(e => kv(`${dateStr(e.w)} ${esc(e.bn)}전`, `${e.L.length ? injName(e.L[0]) : "KO 회복"}, ${e.wk}주<br>${foeStat(e)[0]}`)).join("")}` : ""}`;
}
