/* 야차룰 화면: 도전장 창, 길거리 싸움 보기, 결과. 계산은 street.js, 그림은 streetbg.js */
const ycAsk = () => G.ask.find(a => a.k === "street");
const ycRow = (n, v, c = "") => `<p class="${c}"><b>${v}</b><small>${n}</small></p>`;
const ycSigned = v => `${v > 0 ? "+" : ""}${Math.round(v)}%`;
const ycCv = at => `<canvas class="ycv" data-at="${at}" role="img" aria-label="${YC_AT[at].n}"></canvas>`;
/* 장소 그림 한 장 */
function ycPaint() { const c = document.querySelector(".ycv"); if (!c) return; const r = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w) return; c.width = w * r; c.height = h * r; const S = h * r / 2.9; ycDraw(c.getContext("2d"), c.width, c.height, S, h * r * .84, +c.dataset.at); }
ASKS.street = (a, f) => {
  const o = F(G, a.o); if (!f || !f.mine || !o || o.retired) return false; const at = YC_AT[a.at];
  if (a.go) {
    modal(`<div class="yc">${ycCv(a.at)}${askHead(f, a.go === 2 ? "말렸는데 몰래 나갔어요" : `${at.n}으로 나갔어요`, `${nameB(f)} 대 ${nameB(o)}`)}<p style="margin-top:12px">${a.go === 2 ? `${j(esc(f.name), "이/가")} 체육관 뒷문으로 빠져나가 ${at.n}으로 갔어요. 신뢰 -4` : "글러브도 심판도 없어요. 쓰러지거나 항복할 때까지 싸워요."}</p><div class="act"><button class="go" data-act="ycsee">영상 보기</button><button data-act="ycskip">결과만 보기</button></div></div>`); ycPaint(); return true;
  }
  const W = ycWhy(f, o), hp = ycHurtP(f, W.p, a.at), sn = ycSneak(f), rg = ycRing(f, o, G), rp = Math.round(purseOf(G, f, o, false) * YC.mul / 10) * 10;
  modal(`<div class="yc">${ycCv(a.at)}${askHead(f, "길에서 붙자고 해요", `앙숙 ${nameB(o)}의 도전장`)}<p class="ycq">${esc(o.name)}: "${at.go}"</p>
  <div class="hu-n four">${ycRow("이길 확률", W.p + "%")}${ycRow("다칠 확률", hp + "%", "r")}${ycRow("협회에 들킬 확률", at.cam + "%")}${ycRow("판돈", won(a.pot))}</div>
  <details class="ycd"><summary>이길 확률 ${W.p}%가 나온 까닭</summary>${W.L.map((l, i) => kv(esc(l[0]), i ? ycSigned(l[1]) : l[1] + "%", i ? l[1] >= .5 ? "up" : l[1] <= -.5 ? "dn" : "" : "")).join("")}</details>
  <p class="sub">${at.t}. 이기면 인기 +${YC.pop}, 팔로워 +${Math.round(YC.fol * 100)}%. 들키면 벌금 ${won(YC.fine)}, 출전 정지 ${YC.ban}주, 후원이 끊길 확률 ${YC.spon}%. 전적에는 안 남아요.</p>
  <p class="sub" style="color:var(--bad)">말릴 심판이 없어 뒤통수를 맞을 수 있어요. 영구 장애로 선수 생활이 끝날 확률 ${NAPE.me}%.</p>
  ${opts("ycdo", [["보낸다", `이길 확률 ${W.p}%, 다칠 확률 ${hp}%`, "신뢰 +3"], ["말린다", `몰래 나갈 확률 ${sn}%`, `인기 -${YC.no[0]}, 사기 -${YC.no[1]}`], ["링에서 하자고 한다", `받아들일 확률 ${rg}%`, `받으면 대전료 ${won(rp)} (${YC.mul}배), 거절하면 인기 -2`]])}</div>`); ycPaint(); return true;
};
let ycWas = null;
function ycStart() {
  const a = ycAsk(); B = { a: a.f, b: a.o, org: 0, yc: 1 }; R = newFight(G, me0(), op0(), { yc: a.at }); const start = snapNow(); R = streetFight(G, a, 1); return start;
}
Object.assign(ACT, {
  ycdo(v) { const a = ycAsk(); if (!a || a.go) return; const r = streetDo(G, a, +v); if (r === "go") { save(); return ASKS.street(a, F(G, a.f)); } G.ask.splice(G.ask.indexOf(a), 1); toast(r); done(); },
  ycskip() { const s = ycStart(); P = null; clipKeep(R); ycResult(); },
  ycsee() {
    const start = ycStart(); if (opt.view === 1) { ycWas = 1; opt.view = 0; } P = { i: 0, feed: [], time: 0, start, log: [], open: -1 }; setRound(R.E.slice().sort((x, y) => x.s - y.s));
    P.stage = ycDress(feelLive(new Stage({}, R.S[0].f, R.S[1].f)), R.yc.at); P.stage.drops = R.drops = []; P.rp = new Replay(P.stage, R.acts, R.track); P.stage.ycr = P.rp; look(start); P.stage.tired = [...P.tire]; liveView(); layer.firstChild.classList.add("ycl"); step();
  }
});
function ycResult() {
  const a = ycAsk(), f = me0(), o = op0(); if (ycWas) { opt.view = ycWas; ycWas = null; } G.ask.splice(G.ask.indexOf(a), 1); const S = streetEnd(G, a, R), w = S.w, T = R.S; G.ask.sort((x, y) => (x.k === "care" ? 0 : 1) - (y.k === "care" ? 0 : 1)); save(); const row = (n, x, y) => `<tr><td>${x}</td><td>${n}</td><td>${y}</td></tr>`;
  fightEl(`<div class="res ${w ? "win" : ""}"><p class="big">${nameB(w ? f : o)} 승리</p><p>${S.at.n}, ${clk(R.time)} 만에 ${R.by === R.how ? R.how : `${R.by} ${R.how}`}</p></div>
  <div class="sheet w yc">${S.hit ? `<div class="tnres"><b>협회에 들켰어요</b><p>누가 찍은 영상이 협회에 들어갔어요. 벌금 ${won(YC.fine)}, 출전 정지 ${YC.ban}주, 명성 -${YC.fame}.${S.spon ? ` ${esc(S.spon)} 후원도 끊겼어요.` : ""}</p></div>` : `<div class="tnres"><b>안 들켰어요</b><p>들킬 확률 ${S.cam}%였는데 협회는 모르고 지나갔어요.</p></div>`}${S.trait ? `<div class="tnres w"><b>특성 「${YC_TRAIT}」을 얻었어요</b><p>길거리 싸움에서 ${YC.wins}번 이겼어요. ${TRAITS[YC_TRAIT].t}</p></div>` : ""}${napeRes(S.nape, f, o)}${clipRow()}
  <div class="tb"><div><h3>우리 선수 몸 상태</h3>${S.inj.length ? S.inj.map(i => kv(`${injName(i)}<small class="ycw">${esc(i.why || "")}</small>`, injWk(i), "dn")).join("") : `<p>크게 다친 곳이 없어요.</p>`}</div>
  <div><h3>싸움이 남긴 것</h3>${S.rows.map(r => kv(r[0], (r[1] > 0 ? "+" : "") + won(r[1]), r[1] < 0 ? "dn" : "up")).join("")}${kv("인기", `${S.pop > 0 ? "+" : ""}${S.pop}`, S.pop > 0 ? "up" : "dn")}${kv("팔로워", `${folStr(S.from)} → ${folStr(S.to)}`, "up")}${kv("사기", w ? "+12" : "-14", w ? "up" : "dn")}${kv("야차룰 전적", `${f.yc.w}승 ${f.yc.l}패`)}${S.cow ? kv("기를 꺾음", `링에서 만나면 상대 사기 -${YC.cow[0]}, 기세 -${YC.cow[1]}`, "up") : ""}</div></div>
  <h3 style="margin-top:18px">싸움 기록</h3><table class="cmp"><tbody>${row("선수", nameB(f), nameB(o))}${row("맞힌 타격", `${T[0].land} / ${T[0].thrown}`, `${T[1].land} / ${T[1].thrown}`)}${row("넘어뜨림", `${T[0].td} / ${T[0].tdTry}`, `${T[1].td} / ${T[1].tdTry}`)}${row("벽에 박음", R.yc.slam[0], R.yc.slam[1])}${row("반칙 기술", R.yc.foul[0] + (T[0].npN || 0), R.yc.foul[1] + (T[1].npN || 0))}${row("준 충격", Math.round(T[0].dealt), Math.round(T[1].dealt))}</tbody></table>
  <div style="margin-top:24px">${foeRes(S)}</div><div class="act"><button class="go" data-act="home">${S.inj.length ? "병원으로" : "체육관으로"}</button></div></div>`); layer.firstChild.scrollTop = 0; P = null; blMount();
}
addEventListener("resize", ycPaint);
