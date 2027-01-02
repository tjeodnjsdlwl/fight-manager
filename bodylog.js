/* 훈련 부위 · 회복 엑스레이 · 몸에 남는 기록 */
let blDay = -1; /* 훈련 화면에서 보는 날. -1 이면 한 주 전체 */
const sideStr = i => i.side || (i.eye ? i.eye + "쪽" : ""), injName = i => `${sideStr(i)}${sideStr(i) ? " " : ""}${i.name || i.n}`;
const blCv = (kind, id, a, b, label) => `<canvas data-bl="${kind}" data-id="${id}" data-a="${a}" data-b="${b}" role="img" aria-label="${esc(label)}"></canvas>`;
/* 빨간 표시와 헷갈리지 않게 짙은 색 바지를 입힌다 */
const blMan = f => ({ ...figLook(lookOf(f, 0)), shorts: "#2f3240", wrap: "#2f3240", body: bodyOf(f) });
const blWait = t => `<p class="bl-wait" role="status">${t}</p>`;

/* ── 훈련하면 쓰는 곳 ── */
const RED_AT = { "어깨": ["어깨"], "손": ["손", "아래팔"], "갈비": ["옆구리", "갈비"], "무릎": ["앞허벅지", "무릎"], "정강이": ["정강이"], "종아리": ["종아리"] };
const planNow = f => f.plan.map(d => d === "스파링" && koBan(G, f) ? "영상 분석" : d), dayName = (f, d) => d === "특기" ? f.sp[0] : d;
/* 그날(또는 한 주) 쓰는 근육과, 그때까지 무리가 쌓인 곳 */
function blUse(f, day) {
  const p = planNow(f), L = loadOf(f, p), use = {}, zone = {}, D = day < 0 ? p.map((_, i) => i) : [day];
  D.forEach(i => { const u = usedOf(f, p[i]); for (const k in u) use[k] = day < 0 ? Math.min(1, (use[k] || 0) + u[k] / 2.4) : u[k]; ZK.forEach(z => { if (u[ZONE[z]]) zone[z] = Math.max(zone[z] || 0, L[i][z]); }); });
  return { use, zone, red: ZK.filter(z => zone[z] >= RED), mid: ZK.filter(z => zone[z] >= 1.4 && zone[z] < RED) };
}
const times = (f, z) => `${(Math.round(overBy(f, planNow(f), z, blDay < 0 ? null : [blDay]) * 10) / 10).toFixed(1)}배`;
/* i 요일에 k 를 넣으면 무리가 오는 곳: 그날 바로 빨갛거나, 지금 계획에는 없던 무리가 새로 생기는 곳 */
function dayRed(f, i, k) { const p = planNow(f); p[i] = k === "스파링" && koBan(G, f) ? "영상 분석" : k; const u = usedOf(f, p[i]), L = loadOf(f, p)[i], now = redOf(f, planNow(f)); return redOf(f, p).filter(z => u[ZONE[z]] && (L[z] >= RED || !now.includes(z))); }
/* tag: 고르기 전에 무리가 오는 곳을 이름 옆에 적는다. 좁은 칸에는 이름만 */
const blOpts = (f, i, tag) => Object.keys(TRAIN).filter(k => k !== "특기" || f.sp).map(k => { const r = tag ? dayRed(f, i, k) : []; return `<option value="${k}" ${k === f.plan[i] ? "selected" : ""}>${dayName(f, k)}${r.length ? ` (${r.join(", ")} 무리)` : ""}</option>`; }).join("");
function loadView(f, zr = {}) {
  if (f.inj.length) return `<section><h2>다친 곳</h2>${f.inj.map((i, n) => xrayView(f, i, n)).join("")}</section>`;
  if (blDay > 5) blDay = -1; const { use, zone, red, mid } = blUse(f, blDay), d = blDay < 0 ? "" : planNow(f)[blDay], top = Object.keys(use).filter(k => use[k] >= .5).sort((a, b) => use[b] - use[a]).slice(0, 5), all = ZK.filter(z => zr[z]).sort((a, b) => zr[b] - zr[a]);
  const say = red.length ? `<p class="bl-say r"><b>${red.map(z => `${z} ${times(f, z)}`).join(", ")}</b>무리한 곳은 ${blDay < 0 ? "이번 주에" : "이날"} 이만큼 더 다치기 쉬워요. 사이에 쉬는 날이나 다른 훈련을 넣어 주세요.</p>`
    : mid.length ? `<p class="bl-say y"><b>${mid.map(z => `${z} ${times(f, z)}`).join(", ")}</b>조금 쌓였어요. 같은 곳을 하루 더 쓰면 무리가 와요.</p>` : `<p class="bl-say"><b>${d && !Object.keys(use).length ? "쉬는 날이에요" : "무리한 곳이 없어요"}</b>${d && !Object.keys(use).length ? "쌓인 피로가 풀려요." : "골고루 나눠 쓰고 있어요."}</p>`;
  return `<section class="bl"><div class="hd"><h2>${blDay < 0 ? "이번 주에" : DAYS[blDay] + "요일에"} 쓰는 곳</h2></div><div class="bl-row"><div><div class="bl-two">${["앞", "뒤"].map(t => `<div>${blCv("load", f.id, blDay, t, `${t}에서 본 몸. 쓰는 곳 ${top.join(", ") || "없음"}. 무리한 곳 ${red.join(", ") || "없음"}`)}<small>${t}</small></div>`).join("")}${blWait("근육 그림을 받는 중이에요")}</div>
  <p class="bl-key"><span class="o">쓰는 곳</span><span class="r">무리한 곳</span></p>
  </div><div><div class="bl-days" role="group" aria-label="보는 날">${["한 주", ...DAYS].map((n, i) => `<button data-act="blday" data-v="${i - 1}" aria-pressed="${blDay === i - 1}">${n}</button>`).join("")}</div>
  ${blDay < 0 ? "" : `<div class="bl-pick"><label for="blpick">${DAYS[blDay]}요일 훈련 바꾸기</label><select id="blpick" data-chg="day" data-i="${blDay}">${blOpts(f, blDay, 1)}</select></div>`}
  ${say}${top.length ? kv("많이 쓰는 곳", top.join(", ")) : ""}${blDay < 0 && all.length ? kv("이번 주 가장 다치기 쉬운 곳", `${all[0]} ${(zr[all[0]] * 100).toFixed(1)}%`) : ""}</div></div>${BV.credit}</section>`;
}
/* 요일 칸 아래 한 줄: 무리가 오는 요일과 곳 */
const redDays = f => { const p = planNow(f), L = loadOf(f, p); return p.map((d, i) => ZK.filter(z => L[i][z] >= RED && usedOf(f, d)[ZONE[z]])); };
function weekWarn(f) { if (f.inj.length) return ""; const D = redDays(f), n = D.map((r, i) => r.length ? DAYS[i] : "").filter(Boolean), z = [...new Set(D.flat())]; return n.length ? `<p class="bl-say r">빨간 테두리 요일(${n.join(", ")})에는 ${z.join(", ")}에 무리가 와요.</p>` : ""; }
ACT.blday = v => { blDay = +v; render(1); };
{ const old = CHG.day; CHG.day = (v, e) => { blDay = +e.dataset.i; old(v, e); }; }

/* ── 회복 엑스레이 ── 뼈가 부러진 부상만 금을 그린다. 힘줄과 근육은 찢어진 틈, 나머지는 부기 */
const XKIND = { "눈가": ["부기", "부기", "금"], "어깨": ["부기", "빠짐", "근육"], "손": ["부기", "금", "금"], "갈비": ["부기", "부기", "금"], "무릎": ["부기", "힘줄", "힘줄"], "팔꿈치": ["부기", "힘줄", "금"], "정강이": ["부기", "금", "금"], "종아리": ["근육", "틈", "근육"], "머리": ["머리", "머리", "머리"], "두개골": ["금", "금", "머리"], "눈": ["눈", "눈", "먼눈"], "코": ["부기", "금", "금"], "턱": ["부기", "부기", "금"], "치아": ["이", "이", "이"], "귀": ["부기", "귀", "귀"], "목": ["부기", "목", "금"], "내장": ["속", "속", "속"], "발목": ["부기", "힘줄", "금"], "후두부": ["부기", "머리", "목"] };
const XSAY = { "금": ["금이 또렷해요", "금이 붙고 있어요", "거의 다 붙었어요"], "틈": ["찢어진 틈이 벌어져 있어요", "틈이 메워지고 있어요", "거의 다 아물었어요"], "힘줄": ["찢어진 틈이 벌어져 있어요", "틈이 이어지고 있어요", "거의 다 이어졌어요"], "근육": ["근육이 많이 상했어요", "근육이 아물고 있어요", "거의 다 아물었어요"], "빠짐": ["빠졌던 자리가 많이 부었어요", "부기가 빠지고 있어요", "거의 다 가라앉았어요"], "부기": ["많이 부었어요", "부기가 빠지고 있어요", "거의 다 가라앉았어요"], "눈": ["앞이 잘 안 보여요", "조금씩 또렷해지고 있어요", "거의 다 보여요"], "먼눈": ["이쪽 눈은 아무것도 안 보여요", "상처는 아물지만 눈은 돌아오지 않아요", "한쪽 눈으로 사는 데 익숙해지고 있어요"], "이": ["잇몸이 많이 부었어요", "잇몸이 아물고 있어요", "거의 다 아물었어요"], "귀": ["귀가 먹먹해요", "조금씩 들려요", "거의 다 아물었어요"], "목": ["목을 못 돌려요", "조금씩 돌아가요", "거의 다 풀렸어요"], "속": ["숨만 쉬어도 아파요", "통증이 줄고 있어요", "거의 다 나았어요"], "머리": ["어지럼이 남아 있어요", "조금씩 맑아지고 있어요", "거의 다 맑아졌어요"] };
const SKIN_K = ["눈", "먼눈", "이", "귀", "목", "속", "머리"];
const xk = i => XKIND[i.part][i.g], xart = i => SKIN_K.includes(xk(i)) || ["눈가", "코", "턱", "귀", "목", "후두부"].includes(i.part) && xk(i) === "부기" ? "skin" : ({ "근육": "muscle", "머리": "skin" })[xk(i)] || "bone";
const xsay = i => XSAY[xk(i)][healOf(i) < .34 ? 0 : healOf(i) < .75 ? 1 : 2];
const fullW = i => INJURY[i.part].g[i.g][1];
/* 지금 나가면 어떻게 되나: 엔진의 셈을 그대로 말한다 */
function riskSay(f, i) {
  if (docNo(i)) return "머리나 눈, 목을 크게 다친 동안은 의사가 경기를 막아요. 앞당길 수 없어요.";
  const n = Math.min(i.weeks, EARLY), p = againP(i, n), t = `또 다치면 처음부터 다시 ${fullW(i)}주를 쉬어요.`;
  return i.weeks > EARLY ? `지금은 의사가 경기를 막아요. ${EARLY}주 남았을 때 나가면 또 다칠 확률 ${p}%예요. ${t}` : `지금 경기에 나가면 또 다칠 확률 ${p}%예요. ${t}`;
}
const xrayBox = (f, n, i) => `<div class="bl-x">${blCv("xray", f.id, n, "", `${injName(i)}. ${xsay(i)}`)}${blWait("엑스레이를 받는 중이에요")}</div>`;
const xrayView = (f, i, n) => { const h = Math.round(healOf(i) * 100), T = totOf(i); return `<div class="bl-inj">${xrayBox(f, n, i)}<div><p class="big">${injName(i)}</p><p>${xsay(i)}</p>${kv("나은 정도", h + "%")}${bar(h, "gr")}${kv("남은 기간", `${T}주 중 ${i.weeks}주`)}${kv("나을 때까지", fxStr(i.fx), "dn")}<p class="bl-say r">${riskSay(f, i)}</p></div>${xart(i) === "skin" ? "" : BV.credit}</div>`; };
/* 금: 나을수록 짧고 얇아지고, 그 둘레에 새 뼈가 부옇게 찬다 */
function mendCrack(c, S, q, off, w, h) {
  const st = S / (Math.hypot(...V.sub([...q(1, 0), 0], [...q(0, 0), 0])) || 1), n = 7, span = .3 + .7 * h, Z = [0, .0035, -.004, .003, -.0025, .0045, -.001].map((z, i) => { const u = i / (n - 1) * 2 - 1; return q(.5 + (z + u * .006) * st, off + w * u * span); }), [x, y] = q(.5, off), r = S * w * 1.7;
  const m = Math.min(1, (1 - h) * 1.8); if (m > .05) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,246,222,${.8 * m})`); g.addColorStop(.5, `rgba(255,240,210,${.42 * m})`); g.addColorStop(1, "rgba(255,240,210,0)"); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  if (h < .04) return; const run = (P, col, l) => { c.strokeStyle = col; c.lineWidth = Math.max(1, S * l); c.beginPath(); P.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke(); }; c.save(); c.lineCap = "round"; c.globalAlpha = .35 + .65 * h; run(Z, "rgba(255,52,40,.8)", .003 + .007 * h); run(Z, "#22070a", .0012 + .0034 * h);
  if (h > .6) for (const [i, a, b] of [[2, w * 1.1, .3], [4, -w, -.2]]) { const P = [Z[i], q(.5 + a * st, off + w * b), q(.5 + a * 1.9 * st, off + w * (b + .25))]; run(P, "rgba(255,52,40,.7)", .006); run(P, "#22070a", .0024); } c.restore();
}
/* 비출 자리: 관절 둘 사이의 자리, 보이는 너비 m, 오른쪽을 볼 때의 각도 */
const XCAM = { "눈가": [P => P.hed, .34, -1.05], "머리": [P => P.hed, .4, -1.05], "어깨": [(P, s) => V.add(P[s + "Sh"], [0, -.05, 0]), .5, -1.35], "손": [(P, s) => V.lerp(P[s + "Wr"], P[s + "Hd"], .5), .25, -1.5], "갈비": [(P, s, sp) => sp, .42, -1], "무릎": [(P, s) => P[s + "Kn"], .4, -1], "팔꿈치": [(P, s) => P[s + "El"], .4, -1.5], "정강이": [(P, s) => V.lerp(P[s + "Kn"], P[s + "An"], .5), .5, -1.1], "종아리": [(P, s) => V.lerp(P[s + "Kn"], P[s + "An"], .4), .5, 1.5], "목": [P => V.add(P.hed, [0, -.13, 0]), .46, -1.05], "내장": [(P, s, sp) => sp, .6, -1.3], "발목": [(P, s) => V.add(P[s + "An"], [0, .04, 0]), .4, -1] };
for (const k of ["두개골", "눈", "코", "턱", "치아", "귀", "후두부"]) XCAM[k] = XCAM["머리"];
function xrayDraw(cv, f, i) {
  const side = i.side || i.eye || ((f.id + i.w) % 2 ? "왼" : "오른"), s = side === "왼" ? "l" : "r", h = 1 - healOf(i), kind = xk(i), art = xart(i), [spot, span, y] = XCAM[i.part], turn = s === "r" ? y : i.part === "종아리" ? y : -Math.PI - y;
  const d = Math.min(devicePixelRatio || 1, 2), W = cv.width = Math.round(cv.clientWidth * d), H = cv.height = Math.round(cv.clientHeight * d), c = cv.getContext("2d"); if (!W || !H || figOn !== 1) return null; const look = blMan(f), P = BV.spin(BV.stand(look.body), turn), S = Math.min(W, H) / span; look.mo = look.body.mo;
  const key = side + " " + (MSPOT[i.part] || i.part), m = spot(P, s, BV.spot(P, look, key).p), pj = p => [W / 2 + (p[0] - m[0]) * S, H / 2 - (p[1] - m[1]) * S + (p[2] - m[2]) * .1 * S], red = Math.max(.12, .9 * h), own = i.part === "팔꿈치" || kind === "틈";
  const got = BV.draw(c, P, look, { S, pj, k: 2 }, { kind: art, hurt: own ? null : { [key]: red } }); if (got !== art) return { kind: got }; const J = n => P[s + n], q = (a, b, fr = [1, 0, 0]) => limbAt((p, r = 0) => [...pj(p), r * S], S, a, b, fr), mid = (a, b, t) => V.lerp(a, b, t), k = s === "r" ? 1 : -1; if (i.part === "팔꿈치") sore(c, pj(J("El")), S * .09, h);
  if (kind === "금") {
    if (i.part === "정강이") mendCrack(c, S, q(mid(J("Kn"), J("An"), .34), mid(J("Kn"), J("An"), .74)), -.006 * k, i.g > 1 ? .021 : .0165, h);
    if (i.part === "손") i.g > 1 ? mendCrack(c, S, q(mid(J("El"), J("Wr"), .8), J("Wr")), 0, .022, h) : mendCrack(c, S, q(J("Wr"), J("Hd")), -.004 * k, .015, h);
    if (i.part === "팔꿈치") mendCrack(c, S, q(mid(J("El"), J("Wr"), -.06), mid(J("El"), J("Wr"), .28)), 0, .02, h);
    if (i.part === "갈비") { const a = BV.spot(P, look, side + " 갈비").p; const o = V.add(a, [-.036 * k, .052, 0]); mendCrack(c, S, q(o, V.add(o, [.05 * k, -.022, 0]), [0, 1, 0]), 0, .009, h); }
    if (i.part === "눈가") { const a = BV.spot(P, look, side + " 머리").p; const o = V.add(a, [-.004 * k, .028, 0]); mendCrack(c, S, q(o, V.add(o, [0, -.03, 0])), 0, .0095, h); }
    const T = { "두개골": [[.02, .165], [.02, -.05], .01], "코": [[.085, .078], [.012, -.022], .0055], "턱": [[.05, .012], [.012, -.03], .007], "목": [[-.03, -.11], [.03, -.006], .008] }[i.part]; if (T) { const F = P.fw || [Math.cos(turn), 0, -Math.sin(turn)], at = ([x, y]) => V.add(P.hed, V.add(V.mul(F, x), [0, y, 0])), o = at(T[0]); mendCrack(c, S, q(o, V.add(o, V.add(V.mul(F, T[1][0]), [0, T[1][1], 0]))), 0, T[2], h); }
    if (i.part === "발목") mendCrack(c, S, q(mid(J("Kn"), J("An"), .8), J("An")), -.006 * k, .017, h);
  }
  if (kind === "힘줄" && h > .02) { if (i.part === "팔꿈치") { const a = q(J("Sh"), J("El")), b = q(J("El"), J("Wr")); anatCord(c, S, a(.9, -.018), b(.13, -.014), .0055, -.006, h); } else { const a = q(J("Hp"), J("Kn")), b = q(J("Kn"), J("An")); if (i.g > 1) anatCord(c, S, a(.945, -.016), b(.075, .018), .0062, .004, h); else anatDisc(c, S, b, h); } }
  if (kind === "틈") ANATBONE.calf.draw(c, P, look, { S, pj, k: 2 }, s, h);
  return { kind: got };
}

/* ── 낫기 전에 나갈지 ── */
const anyAgain = (f, week) => Math.round((1 - f.inj.reduce((s, i) => s * (1 - againP(i, leftOn(G, i, week)) / 100), 1)) * 100);
const worstI = f => f.inj.slice().sort((a, b) => b.weeks - a.weeks)[0];
const earlyWhy = { "KO": "KO 회복 기간에는 의사가 경기를 막아요.", "머리": "머리나 눈, 목을 크게 다친 동안은 의사가 경기를 막아요.", "아직": `경기 날 ${EARLY}주 넘게 남은 부상은 의사가 막아요.` };
const earlyInfo = (f, i) => `${kv("또 다치면", `처음부터 다시 ${fullW(i)}주, 신뢰 -5`, "dn")}${kv("안 나은 채 싸우면", f.inj.map(x => fxStr(x.fx)).join(", "), "dn")}${kv("선수가 받아들일 확률", `${earlyYes(f)}% (신뢰 ${Math.round(f.trust)})`)}`;
/* 제안마다 붙는 단추 */
const earlyBtn = (f, o) => { const w = f.inj.length ? worstI(f).weeks : 0; if (!w || w < 3 || o.no) return o.no ? `<small class="bl-no">선수가 낫고 싶대요</small>` : ""; return `<button data-act="early" data-v="${G.offers.indexOf(o)}">앞당기기</button>`; };
ACT.early = v => {
  const o = G.offers[+v], f = F(G, o.a), i = worstI(f), w = i.weeks, L = [1, 2, 3, 4].filter(n => w - n >= 2 && n <= EARLY);
  const rows = L.map(n => { const week = G.week + w - n, no = earlyNo(G, f, week); return `<button data-act="earlygo" data-v="${v}" data-n="${n}" ${no ? "disabled" : ""}><span><b>${w - n}주 뒤에 나가기</b><small>${no ? earlyWhy[no] : `다 나으려면 ${n}주 모자라요`}</small></span>${no ? "" : `<span><small>또 다칠 확률</small><b class="dn">${anyAgain(f, week)}%</b></span>`}</button>`; }).join("");
  modal(`<h2>낫기 전에 경기를 잡을까요?</h2><div class="bl-inj s">${xrayBox(f, f.inj.indexOf(i), i)}<div><p class="big">${injName(i)}</p><p>${xsay(i)}</p><p>${w}주 남았어요</p></div></div>${earlyInfo(f, i)}<div class="pick">${rows}</div>${xart(i) === "skin" ? "" : BV.credit}<div class="act"><button data-act="close">다 나을 때까지 기다리기</button></div>`);
};
ACT.earlygo = (v, e) => { const o = G.offers[+v], f = F(G, o.a), ok = earlyBook(G, o, +e.dataset.n); if (ok) { cur = f.id; goTab("camp"); posterAsk(); } toast(ok ? "경기를 앞당겨 잡았어요" : `${j(f.name, "이/가")} 다 낫고 싶다고 해요. 신뢰 -3`); done(false); };
/* 다친 채로 잡힌 경기: 그대로 나갈지 미룰지 */
const bookDrop = (f, b) => { G.books = G.books.filter(x => x !== b); f.camp = false; news(G, `${f.name}의 부상으로 ${F(G, b.b).name}전이 취소되었습니다.`, "부상", f.id); };
ASKS.early = (a, f) => {
  const b = G.books.find(b => b.id === a.b); if (!b || !f || !f.mine || !f.inj.length) return false; const i = worstI(f), n = leftOn(G, i, b.week); if (n < 1) return false; const no = earlyNo(G, f, b.week); if (no) { bookDrop(f, b); toast(earlyWhy[no]); return false; }
  modal(`<h2>${esc(F(G, b.b).name)}전, 그대로 나갈까요?</h2><div class="bl-inj s">${xrayBox(f, f.inj.indexOf(i), i)}<div><p class="big">${injName(i)}</p><p>경기까지 ${b.week - G.week}주인데 다 나으려면 ${i.weeks}주 걸려요.</p></div></div>${kv("경기에서 또 다칠 확률", anyAgain(f, b.week) + "%", "dn")}${earlyInfo(f, i)}<div class="pick"><button data-act="earlyask" data-v="0"><span><b>경기를 취소한다</b><small>다 낫고 다시 잡아요</small></span></button><button data-act="earlyask" data-v="1"><span><b>그대로 나가자고 한다</b><small>선수가 거절하면 경기가 취소되고 신뢰 -3</small></span></button></div>${xart(i) === "skin" ? "" : BV.credit}`); return true;
};
ACT.earlyask = v => { const a = G.ask.shift(), f = F(G, a.f), b = G.books.find(b => b.id === a.b); if (b) { if (+v && rnd(G) * 100 < earlyYes(f)) { b.early = 1; toast("다친 채로 나가기로 했어요"); } else { if (+v) f.trust = clamp(f.trust - 3, 0, 100); bookDrop(f, b); toast(+v ? `${j(f.name, "이/가")} 거절해서 경기가 취소됐어요` : "경기를 취소했어요"); } } done(); };

/* ── 몸에 남은 기록 ── 지난 부상, 찢어진 눈썹, 다운을 자리마다 모은다 */
const MSPOT = { "눈가": "머리", "후두부": "머리", "두개골": "머리", "눈": "머리", "코": "머리", "턱": "머리", "치아": "머리", "귀": "머리", "내장": "배", "발목": "정강이", "팔꿈치": "아래팔" };
function bodyMarks(f) {
  const M = {}, L0 = part => Object.values(M).find(m => m.part === part), get = (part, side) => M[part + side] = M[part + side] || { part, side, n: 0, sev: 0, L: {}, x: [], w: 0 };
  [...(f.old || []), ...f.inj].forEach(o => { if (!INJURY[o.part]) return; const m = get(o.part, o.side || o.eye || ""), g = o.g ?? Math.max(0, INJURY[o.part].g.findIndex(x => x[0] === o.n)), nm = o.n || o.name; m.n++; m.sev += 1 + g * 2 + (o.left ? 2 : 0); if (o.weeks > 0) { m.sev += 3; m.now = 1; m.x.unshift(`${nm} (아직 낫는 중)`); } else m.L[nm] = (m.L[nm] || 0) + 1; if (o.w >= m.w) { m.w = o.w; m.last = o; } if (o.left && lostOf(o)) m.x.push(lostOf(o)); if (o.left) for (const k in o.left) (m.lx ||= {})[k] = (m.lx[k] || 0) + o.left[k]; });
  for (const k in f.mk || {}) { const [n, w, by] = f.mk[k], [side, what] = k.split(" "), m = get(what === "눈썹" ? "눈가" : "종아리", side); m.sev += n * .8; m.cut = n; m.w = Math.max(m.w, w); m.by = by; m.x.unshift(what === "눈썹" ? `눈썹 찢어진 경기 ${n}번` : `다리를 절 만큼 맞은 경기 ${n}번`); }
  /* 무너진 곳은 끝낸 기술로 안다. 닥터 스톱과 기권은 자리가 없어서 세지 않는다 */ const at = { "머리": 0, "몸통": 0, "다리": 0 }; fightsOf(f).forEach(h => { if (h.r !== "패" || h.how !== "KO" && h.how !== "TKO") return; const k = h.by === "파운딩" ? "머리" : (TECH[h.by] || {}).a; if (k) at[k]++; });
  [["몸통", "갈비"], ["다리", "종아리"]].forEach(([k, part]) => { if (!at[k]) return; const m = L0(part) || get(part, ""); m.sev += at[k] * 2; m.x.push(`${k}에 맞아서 진 경기 ${at[k]}번`); }); const ko = at["머리"]; if (f.kd || ko) { const m = get("머리", ""); m.sev += ko * 2 + (f.kd || 0) * .6; if (ko) m.x.push(`머리를 맞고 KO나 TKO로 진 경기 ${ko}번`); if (f.kd) m.x.push(`다운 ${f.kd}번`); }
  const L = Object.values(M).sort((a, b) => b.sev - a.sev); for (const k in f.weak) { const m = L.filter(m => m.part === k && m.n).sort((a, b) => b.w - a.w)[0]; if (m) m.weak = Math.round(f.weak[k]); } return L.slice(0, 8);
}
const markPart = m => `${m.side}${m.side ? " " : ""}${m.part === "종아리" && !m.n ? "다리" : m.part === "눈가" && !m.n ? "눈썹" : m.part === "갈비" && !m.n ? "몸통" : m.part}`;
const markSay = m => [...Object.entries(m.L).map(([n, c]) => c > 1 ? `${n} ${c}번` : n), ...m.x, ...(m.lx ? ["후유증 " + fxStr(m.lx)] : [])].join(", ");
const markFigs = f => `<div class="bl-two m">${["앞", "뒤"].map(t => `<div>${blCv("marks", f.id, "", t, `${t}에서 본 몸에 남은 기록`)}<small>${t}</small></div>`).join("")}</div>`;
const markList = (f, L) => `<ol class="bl-marks">${L.map(m => `<li><div><b>${markPart(m)}</b><p>${esc(markSay(m))}</p>${m.w ? `<small>마지막 ${dateStr(m.w)}${(m.last && m.last.w === m.w ? m.last.by : m.by) ? `, ${esc(m.last && m.last.w === m.w ? m.last.by : m.by)}전` : ""}</small>` : ""}${m.weak ? `<small class="dn">아직 약해서 다시 다칠 확률 +${m.weak}%</small>` : ""}</div></li>`).join("")}</ol>`;
const markView = f => { const L = bodyMarks(f); return `<section class="bl bl-mk"><h2>몸에 남은 기록</h2>${L.length ? markFigs(f) + markList(f, L) : `<p>아직 다친 기록이 없어요.</p>`}</section>`; };
/* 은퇴할 때 읽는 몸의 이야기. 기록에 있는 것만 말한다 */
function bodyStory(f) {
  const L = bodyMarks(f), n = f.w + f.l + f.d, out = [`${n}경기를 뛰었어요.`], big = (f.old || []).filter(o => !(o.part === "후두부" && o.g > 1)).filter(o => INJURY[o.part] && (o.g ?? 0) > 0 || o.left).sort((a, b) => (b.g || 0) - (a.g || 0) || a.w - b.w).slice(0, 2).sort((a, b) => a.w - b.w);
  if (f.dis) out.push(`${dateStr(f.dis.w)}, ${f.dis.by ? `${f.dis.by}전에서 ` : ""}뒤통수를 맞아 척수를 다쳤어요.`); big.forEach(o => out.push(`${dateStr(o.w)}, ${o.by ? `${o.by}전에서 ` : ""}${j(injName(o), "을/를")} 겪고 ${Math.max(1, (o.end || o.w) - o.w)}주 만에 돌아왔어요.`));
  const cut = L.filter(m => m.part === "눈가" && m.cut).sort((a, b) => b.cut - a.cut)[0]; if (cut) out.push(`${cut.side} 눈썹은 ${cut.cut}경기에서 찢어졌어요.`); if (f.kd) out.push(`다운은 모두 ${f.kd}번 당했어요.`); const now = f.inj.filter(i => i.weeks > 0).map(i => injName(i)); if (now.length) out.push(`${j(now.join(", "), "이/가")} 다 낫기 전에 떠나요.`); else if (!L.length) out.push("크게 다친 기록 없이 떠나요."); return out;
}
ASKS.bye = (a, f) => {
  if (!f) return false; const h = G.hall.filter(h => h.f === f.id).pop(), L = bodyMarks(f);
  modal(`<h2>${esc(f.name)}, 글러브를 벗었어요</h2><p class="sub">${f.age}세, ${rec(f)}${h ? `. 최고 ${h.best}` : ""}</p>${L.length ? markFigs(f) : ""}<div class="bl-story"><h3>몸에 남은 이야기</h3>${bodyStory(f).map(t => `<p>${esc(t)}</p>`).join("")}</div>${L.length ? markList(f, L.slice(0, 4)) : ""}${h ? `<p class="sub" style="padding-top:12px">이제 코치 화면에서 이 제자를 코치로 데려올 수 있어요.</p>` : ""}<div class="act"><button class="go" data-act="okask">박수로 보내기</button></div>`); return true;
};

/* ── 그리기 ── */
function markDraw(cv, f, turn, L = bodyMarks(f)) {
  const hurt = {}; L.forEach(m => { if (m.weak) hurt[`${m.side}${m.side ? " " : ""}${MSPOT[m.part] || m.part}`] = .5; }); const v = BV.still(cv, blMan(f), { turn, hurt }); if (!v) return; const c = cv.getContext("2d"), d = cv.width / cv.clientWidth, r = 12 * d, put = [];
  L.forEach((m, n) => { const back = ["종아리", "팔꿈치", "후두부"].includes(m.part); if (back !== (turn === "뒤")) return; const a = v.at(`${m.side || (m.part === "갈비" ? "왼" : "오른")} ${MSPOT[m.part] || m.part}`); if (!a) return; let x = clamp(a.x, r * 1.2, cv.width - r * 1.2), y = a.y; const [hx, hy] = v.pj(v.P.hed); if (m.part === "머리") { x = hx; y = Math.max(r * 1.2, hy - .13 * v.S - r); } if (m.part === "눈가") { x = hx + (m.side === "오른" ? -1 : 1) * (.11 * v.S + r); y = hy; } while (put.some(p => Math.hypot(p[0] - x, p[1] - y) < r * 2.1)) y += r * .6; put.push([x, y]);
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = m.weak ? "#c8202c" : "#fff"; c.fill(); c.lineWidth = 2 * d; c.strokeStyle = m.weak ? "#fff" : "#17171a"; c.stroke(); c.fillStyle = m.weak ? "#fff" : "#17171a"; c.font = `800 ${14 * d}px Pretendard, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(n + 1, x, y + d * .5); });
}
function blDraw(cv) {
  const f = F(G, +cv.dataset.id); if (!f || !cv.isConnected || !cv.clientWidth) return ""; const k = cv.dataset.bl;
  if (k === "foe") { const e = foeLog(G).find(e => e.id === +cv.dataset.a); if (e) markDraw(cv, f, cv.dataset.b, e.L.map(i => ({ part: i.part, side: i.side || i.eye || "", weak: !i.done || i.left ? 1 : 0 }))); return "skin"; } if (k === "scar") { markDraw(cv, f, cv.dataset.b, scarsOf(G, f).map(m => ({ part: m.part, side: m.side, weak: m.k === cv.dataset.a ? 1 : 0 }))); return "skin"; } if (k === "marks") { markDraw(cv, f, cv.dataset.b); return "skin"; } if (k === "xray") { const i = f.inj[+cv.dataset.a]; if (!i) return ""; const v = xrayDraw(cv, f, i); return v ? v.kind : ""; }
  const { use, zone } = blUse(f, +cv.dataset.a), hurt = {}; for (const z in zone) if (zone[z] >= RED) RED_AT[z].forEach(m => hurt[m] = Math.min(1, .8 + (zone[z] - RED) * .3)); const v = BV.still(cv, blMan(f), { kind: "muscle", turn: cv.dataset.b, force: use, hurt }); return v ? v.kind : "";
}
const blNeed = cv => ["marks", "foe", "scar"].includes(cv.dataset.bl) ? "skin" : cv.dataset.bl === "load" ? "muscle" : (i => i ? xart(i) : "skin")((F(G, +cv.dataset.id) || { inj: [] }).inj[+cv.dataset.a]);
function blMount() {
  document.querySelectorAll("canvas[data-bl]").forEach(cv => { if (cv._bl) return; cv._bl = 1; const need = blNeed(cv), w = cv.closest(".bl-two,.bl-x").querySelector(".bl-wait"), go = () => { if (cv.isConnected) blDraw(cv); if (w) w.hidden = true; };
    if (BV.ok(need)) return go(); blDraw(cv); if (w && need === "skin") w.hidden = true; BV.load(need).then(ok => { go(); if (!ok && w) { w.hidden = false; w.textContent = "그림을 받지 못했어요. 아래 글로 확인해 주세요."; } }); });
}
let blT; addEventListener("resize", () => { clearTimeout(blT); blT = setTimeout(() => document.querySelectorAll("canvas[data-bl]").forEach(blDraw), 150); });
