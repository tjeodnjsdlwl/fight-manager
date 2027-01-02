/* 라운드 사이 몸 상태판: 두 선수 몸에 맞은 곳(빨강)과 지친 근육(어두움)을 보여 주고, 누르면 뜻과 맞는 작전을 바로 넣는다.
   경기 계산은 다리 · 몸통 · 머리를 숫자 하나로만 가지고 있어서, 왼쪽 오른쪽은 손 · 눈 · 눈썹 · 뼈만 나눠 말한다 */
let CB = null; /* { who, turn, on, n } 고른 사람과 곳 */
const CB_LEG = ["정강이", "무릎", "종아리"], cbPct = v => `${v > 0 ? "+" : ""}${Math.round(v)}%`, cbNum = t => t.replace(/ ([+-]\d)/g, "\u00a0$1"), cbSide = v => ({ "왼": "왼 ", "오른": "오른 " })[v];
/* 쉬는 시간이 끝난 뒤의 몸. 코너가 하는 일까지 셈해서 다음 라운드 첫 값으로 말한다 */
const cbAfter = s => { const c = { ...s, s: { ...s.s }, lift: { ...(s.lift || {}) }, sw: [...s.sw], corner: s.corner ? [...s.corner] : null }; cornerDo(c); return c; };
/* 눈에 띄는 곳 네 개까지 [열쇠, 이름, 짧은 말, 자리, 크기, 위에서부터 순서, 지친 곳인지, 묶인 것]. 다친 곳(빨강)은 빠짐없이, 남는 자리에 지친 곳.
   머리 · 눈 · 눈썹은 한 자리라 이름표 하나로 묶는다 */
function cbSpots(s) {
  const L = [], B = (s.bone || []).filter(x => x.part !== "손"), leg = B.find(x => CB_LEG.includes(x.part)), rib = B.find(x => x.part === "갈비"), k = topEye(s), n = rd;
  if (s.brk) L.push(["hand", `${s.brk}손`, "부러짐", `${s.brk} 손`, 95, 4]);
  if (leg) L.push(["leg", `${cbSide(leg.side)}${leg.part}`, "다침", `${leg.side} ${leg.part}`, 88, 5]); else if (s.leg >= 13) L.push(["leg", "다리", `충격 ${n(s.leg)}`, "앞허벅지", s.leg * 1.1, 5]);
  if (rib) L.push(["body", `${cbSide(rib.side)}갈비`, "다침", `${rib.side} 갈비`, 88, 3]); else if (s.body >= 15) L.push(["body", "몸통", `충격 ${n(s.body)}`, "배", s.body * 1.2, 3]);
  if (s.cut >= 10) L.push(["cut", `${s.eye === "왼쪽" ? "왼" : "오른"} 눈썹`, `출혈 ${n(s.cut)}`, "머리", 20 + s.cut * 1.4, 0]);
  if (s.sw[k] >= SW1) L.push(["eye", EYE[k], eyeName(s.sw[k]), "머리", 15 + s.sw[k], 0]);
  if (s.head >= 20) L.push(["head", "머리", `충격 ${n(s.head)}`, "머리", s.head, 0]);
  if (gdOf(s) < GD.at) L.push(["arm", "두 팔", `가드 ${n(gdOf(s))}`, "위팔 앞", (GD.at - gdOf(s)) * 1.3, 1, 1]);
  if (s.sta < 75) L.push(["gas", "온몸", `체력 ${n(s.sta)}`, "가슴", (100 - s.sta) * .9, 2, 1]);
  const F = L.filter(p => p[3] === "머리").sort((a, b) => b[4] - a[4]); if (F.length > 1) { F.forEach(p => L.splice(L.indexOf(p), 1)); L.push(["face", "머리", `${F.length}가지`, "머리", F[0][4], 0, 0, F]); }
  return L.sort((a, b) => (a[6] || 0) - (b[6] || 0) || b[4] - a[4]).slice(0, 4).sort((a, b) => a[5] - b[5]);
}
/* 색칠: 있는 숫자만큼만. 이름표가 붙는 크기부터 빨갛게 */
function cbPaint(s) {
  const h = {}, t = {}, v = (x, m, at) => x < at ? 0 : clamp(.22 + x / m, 0, 1), l = v(s.leg, 80, 13), b = v(s.body, 70, 15), g = clamp((85 - s.sta) / 60, 0, 1), a = Math.max(g, clamp((GD.at + 10 - gdOf(s)) / 55, 0, 1));
  h["앞허벅지"] = l; h["종아리"] = l; h["뒤허벅지"] = l * .7; h["무릎"] = l * .6; h["배"] = b; h["옆구리"] = b * .9; h["갈비"] = b * .8; h["머리"] = Math.max(v(s.head, 90, 20), v(s.cut, 60, 10), v(Math.max(...s.sw), 70, SW1));
  if (s.brk) h[`${s.brk} 손`] = 1; (s.bone || []).forEach(x => { if (BV.groups.includes(x.part)) h[`${x.side} ${x.part}`] = 1; });
  BV.groups.forEach(k => { if (!BV.places.includes(k)) t[k] = ["어깨", "위팔 앞", "위팔 뒤", "아래팔"].includes(k) ? a : g; }); return { hurt: h, tired: t };
}
/* 넣을 수 있는 것: 이미 있는 작전 · 기술 · 코너 설정만 */
const CB_AIM = ["머리", "몸통", "다리"];
function cbTac(g, v, n, d) { return { key: `t${g}`, n, d, on: () => R.S[0].tac[g] === v, get: () => R.S[0].tac[g], set: x => cbPress(`[data-act=tac][data-g="${g}"][data-v="${x}"]`, x), v }; }
const cbCare = (i, n, d) => { const L = R.S[0].corner || []; return { key: `c${i}`, n, d: d + (L.length >= cornerMax(G) && !L.includes(i) ? `. 「${CORNER[L[0]].n}」 대신` : ""), on: () => (R.S[0].corner || []).includes(i), get: () => [...(R.S[0].corner || [])], v: i, set: x => { if (x === i) return ACT.corner(i); R.S[0].corner = [...x]; document.querySelectorAll("[data-act=corner]").forEach((b, k) => b.setAttribute("aria-pressed", x.includes(k))); $("#mincnt").textContent = `${x.length} / ${cornerMax(G)}`; $("#docsay").innerHTML = docSay(); } }; };
/* 기술은 이번 경기에만 바꾼다. 원래 값은 keep 에 두고 선수에게는 원래 값이 저장된다 */
const cbUse = (T, v, n, d) => ({ key: `u${v}${T.join()}`, n, d, once: 1, on: () => T.every(t => v ? (R.S[0].use[t] ?? 1) >= v : R.S[0].use[t] === 0), get: () => null /* 되돌리기. 원래 값은 keep 에 있다 */, set: x => { const s = R.S[0], k = s.keep ||= {}; T.forEach(t => { if (x === v) { if (!(t in k)) k[t] = s.use[t] ?? 1; s.use[t] = v; } else if (t in k) { s.use[t] = k[t]; delete k[t]; } const e = document.querySelector(`[data-act=use][data-v="${t}"]`); if (e) e.outerHTML = pickBtn(t); }); useSet(); }, v });
const cbPress = (q, v) => { const e = document.querySelector(q); if (e) ACT[e.dataset.act](v, e); };
/* 작전 한 줄을 바꿨을 때 달라지는 숫자. 작전판 오른쪽 숫자와 같은 셈 */
function cbDiff(g, v, L) { const a = R.S[0], b = R.S[1], t = [...a.tac], q = a.s["작전 수행"], x = tacticFx(t, q, a, b); t[g] = v; const y = tacticFx(t, q, a, b); return L.map(([k, n]) => [n, Math.round(y[k]) - Math.round(x[k])]).filter(r => r[1]).map(r => `${r[0]} ${cbPct(r[1])}`).join(", "); }
const cbLegs = () => ["카프킥", "로킥", "오블리크 킥"].some(t => R.S[0].use[t] !== 0);
/* 노림수는 부위와, 「상처만」 일 때 어느 상처인지(wnd)를 함께 넣고 되돌린다 */
const cbAimGet = () => [R.S[0].tac[2], R.S[0].wnd || ""], cbAimSet = x => { const [t, w] = Array.isArray(x) ? x : [x, ""]; cbPress(`[data-act=tac][data-g="2"][data-v="${t}"]`, t); R.S[0].wnd = w; $("#tacout").innerHTML = tacOut(); };
const cbAim = i => i === 2 && !cbLegs() ? null : { ...cbTac(2, i, `${CB_AIM[i]} 노리기`, i === 2 && legBad(R.S[0]) >= .25 ? "우리 다리도 다쳐서 킥이 흔들려요" : `${CB_AIM[i]} 공격을 더 자주 골라요`), get: cbAimGet, set: cbAimSet };
/* 다친 그곳만 치기. k 상처 종류(cut eye leg body), s 쉬고 난 뒤의 상대 */
const cbOnly = (k, s) => { const w = k === "leg" && !cbLegs() ? null : woundOf(s, k); return w && { key: "w" + k, n: `${w.n}만 노리기`, d: `다른 곳은 거의 안 쳐요. 눈치채여 적중 ${cbPct(-WND.seen)}`, v: [3, k], on: () => R.S[0].tac[2] === 3 && R.S[0].wnd === k, get: cbAimGet, set: cbAimSet }; };
const cbShoot = v => { const a = R.S[0]; return a.use["태클"] === 0 || v < 1 || Math.max(a.s["테이크다운"], a.sp && a.sp[0] === "싱글렉" ? a.sp[1] : 0) < R.S[1].s["테이크다운 방어"] - 3 ? null : cbUse(["태클"], 2, "태클 자주", `넘어뜨릴 확률 ${cbPct(v)}`); };
const cbFar = () => { const d = cbDiff(1, 2, [["risk", "맞을 위험"], ["vol", "공격 횟수"]]); return cbTac(1, 2, "멀리서 싸우기", d || "맞을 위험이 줄어요"); };
/* 한 곳의 뜻: [문장, 고를 것들]. 문장의 숫자는 경기 계산에 쓰는 값 */
function cbMean(who, key) {
  const S = R.S, me = !who, s = cbAfter(S[who]), now = S[who], o = S[1 - who], T = [], O = [], leg = legBad(s), body = bodyBad(s), gas = gasOf(s), n = rd, bone = (s.bone || []).find(x => key === "leg" ? CB_LEG.includes(x.part) : key === "body" && x.part === "갈비");
  if (key === "face") { /* 묶인 것마다 한 줄, 고를 것은 심한 것부터 */ const F = (cbSpots(S[who]).find(p => p[0] === "face") || [])[7] || [], M = F.map(p => [p, ...cbMean(who, p[0])]), L = []; M.forEach(m => m[2].forEach(o => L.some(x => x.key === o.key) || L.push(o))); const W = L.filter(o => o.key[0] === "w").slice(0, 2); return [M.map(m => `<span><b>${m[0][1]}</b>${m[1].slice(0, F.length > 2 ? 1 : 2).join(" ")}</span>`), [...L.filter(o => o.key[0] !== "w").slice(0, W.length ? 3 - W.length : 2), ...W]]; }
  if (bone) T.push(`${boneName(bone)}이에요.`);
  if (key === "leg") {
    const td = n(leg * HB.tdD), slow = s.leg >= 24;
    if (me) { const k = n(leg * HB.kick), w = n(leg * HB.tdA); T.push(w < 1 ? "쉬고 나면 거의 풀려요." : `우리 태클 ${cbPct(-w)}${k ? `, 킥 적중 ${cbPct(-k)}` : ""}. 상대 태클에 넘어갈 확률 ${cbPct(td)}.`); if (slow) T.push("발이 느려져 피하기도 어려워요."); O.push(cbCare(3, "다리 주무르기", CORNER[3].d(now)), cbTac(3, 1, "킥 막기", `상대 킥 적중 ${cbPct(-9 * tacticFx(S[0].tac, S[0].s["작전 수행"]).q)}`)); }
    else { T.push(td < 1 ? "쉬고 나면 거의 풀려요. 더 차야 효과가 나요." : `버티는 힘이 떨어졌어요. 우리 태클 성공 ${cbPct(td)}.`); if (slow) T.push("발이 느려져 킥도 잘 못 막아요."); if (s.leg > 70) T.push("더 차면 못 딛고 끝날 수 있어요."); O.push(cbAim(2), cbOnly("leg", s), cbShoot(td)); }
  } else if (key === "body") {
    const b = n(body * HB.burn * 100), r = n(body * HB.rest * 100), h = n(body * HB.open); T.push(`${me ? "우리" : "상대"} 체력이 ${b}% 빨리 빠지고, 쉬어도 ${r}% 덜 돌아와요.`); if (h) T.push(me ? `배를 감싸느라 머리를 맞을 확률도 ${cbPct(h)}예요.` : `배를 감싸느라 머리 적중도 ${cbPct(h)}예요.`);
    if (me) O.push(cbFar()); else O.push(cbAim(1), cbOnly("body", s), h >= 2 ? cbAim(0) : null);
  } else if (key === "head") {
    const m = (1 + s.head / 60).toFixed(1), a = n(headBad(s) * HB.aim); T.push(`센 공격에 쓰러질 확률이 처음의 ${m}배예요.`); if (a) T.push(`멍해서 ${me ? "우리" : "상대"} 공격 적중도 ${cbPct(-a)}예요.`); O.push(me ? cbFar() : cbAim(0));
  } else if (key === "cut") {
    const b = n((cutBurn(s) - 1) * 100); T.push(b ? `피가 나서 체력이 ${b}% 빨리 빠져요.` : "다음 라운드에는 거의 멎어요."); if (s.cut > 34) T.push(`눈에 피가 들어가 ${me ? "우리" : "상대"} 적중 ${cbPct(-Math.min(6, n((s.cut - 24) / 10)))}.`); if (s.cut > 25) T.push("상처가 더 벌어지면 링 닥터가 멈출 수 있어요."); else if (!me) T.push("머리를 더 맞으면 상처가 벌어져요.");
    if (me) O.push(cbCare(1, "상처 누르기", CORNER[1].d(now)), cbFar()); else O.push(cbAim(0), cbOnly("cut", s));
  } else if (key === "eye") {
    const k = topEye(now), arm = k ? "왼" : "오른", v = n(blind(s, arm)); if (me) { T.push(v < 1 ? "이대로면 다음 라운드에는 다시 잘 보여요." : `상대 ${arm}손이 잘 안 보여요. 그쪽 머리 공격에 맞을 확률 ${cbPct(v)}.`); O.push(cbCare(2, "눈에 얼음 대기", CORNER[2].d(now)), cbFar()); }
    else { T.push(v < 1 ? "쉬고 나면 거의 가라앉아요." : `우리 ${arm}손이 잘 안 보여요. 그쪽 머리 공격 적중 ${cbPct(v)}.`); const a = S[0], t = arm === a.brk ? null : ["스트레이트", "왼손 훅", "오른손 훅", "잽", "오버핸드", "어퍼컷"].filter(t => armOf(a, t) === arm && a.use[t] !== 0).sort((x, y) => famOf(me0(), y) - famOf(me0(), x))[0]; if (v >= 1 && t) O.push(cbUse([t], 2, `${t} 자주`, `${arm}손으로 머리를 쳐요`)); O.push(cbAim(0), cbOnly("eye", s)); }
  } else if (key === "hand") {
    T.push(`${s.brk}손 주먹은 힘이 ${n(BRK_POW * 100)}%뿐이에요. ${me ? "잡는 힘도 떨어져 우리 태클" : "잡는 힘도 떨어져 상대 태클"} ${cbPct(-gripBad(s) * HB.grip)}.`);
    if (me) O.push(cbUse(FISTS.filter(t => armOf(S[0], t) === s.brk), 0, `${s.brk}손 쓰지 않기`, "다른 손과 발로 싸워요")); else if (S[0].use["클린치"] !== 0) O.push(cbUse(["클린치"], 2, "붙잡기 자주", "붙으면 우리가 먼저 움직일 때가 늘어요"));
  } else if (key === "arm") {
    const v = n(gdLow(s) * GD.hit), p = n(gdLow(s) * GD.pow * 100); T.push(v < 1 ? "팔이 조금 무거워요. 가드가 더 내려가면 많이 맞아요." : `팔이 무거워 가드가 내려가요. ${me ? "상대" : "우리"} 머리와 몸통 공격 적중 ${cbPct(v)}${p ? `, 충격 ${cbPct(p)}` : ""}.`); O.push(me ? cbFar() : cbAim(0));
  } else if (key === "gas") {
    const h = n(tiredDef(s) + gas * GAS.hit), w = n(tiredTd(s) + gas * GAS.td); T.push(me ? `지쳐서 맞을 확률 ${cbPct(h)}, 넘어갈 확률 ${cbPct(w)}예요.` : `지쳐서 우리 공격 적중 ${cbPct(h)}, 태클 ${cbPct(w)}예요.`); if (gas > 0) T.push("손발이 눈에 띄게 느려져요."); const c = S[0].tac[0];
    if (me) { O.push(cbCare(0, "숨 고르기", CORNER[0].d(now))); const v = CB && CB.v0 !== undefined ? CB.v0 : c; if (v > 0) O.push(cbTac(0, v - 1, `${TACTIC["성향"][v - 1]}으로`, cbDiff(0, v - 1, [["sta", "체력 소모"], ["risk", "맞을 위험"], ["vol", "공격 횟수"]]) || "체력을 아껴요")); }
    else { const v = CB && CB.v0 !== undefined ? CB.v0 : c; if (v < 4) O.push(cbTac(0, v + 1, `${TACTIC["성향"][v + 1]}으로`, cbDiff(0, v + 1, [["hit", "맞힐 확률"], ["vol", "공격 횟수"], ["sta", "체력 소모"]]) || "더 몰아쳐요")); O.push(cbShoot(w)); }
  }
  return [T, O.filter(Boolean).slice(0, 3)];
}
/* 화면 */
const cbChip = who => { const L = cbSpots(R.S[who]); return `<div class="cbc" role="group" aria-label="${who ? "상대" : "우리"}">${L.length ? L.map(p => `<button data-act="cbpick" data-v="${who},${p[0]}" data-t="${p[6] ? 1 : 0}" aria-pressed="${CB.who === who && CB.on === p[0]}" aria-label="${who ? "상대" : "우리"} ${p[1]}, ${p[2]}"><b>${p[1]}</b><small>${p[2]}</small></button>`).join("") : `<p>크게 다친 곳이 없어요</p>`}</div>`; };
function cbTell() {
  if (!CB.on) return `<p class="cbt">두 선수 모두 아직 멀쩡해요.</p>`; const p = cbSpots(R.S[CB.who]).find(x => x[0] === CB.on); if (!p) return ""; const [T, O] = cbMean(CB.who, CB.on); CB.opt = O;
  return `<p class="cbt"><b>${CB.who ? "상대" : "우리"} ${p[1]}</b>${cbNum(T.join(" "))}</p>${O.length ? `<div class="cbo">${O.map((o, i) => { const on = o.on(), mine = CB.was[o.key] !== undefined; return `<button data-act="cbset" data-v="${i}" aria-pressed="${on}" ${on && !mine ? "disabled" : ""}><b>${o.n}</b><small>${on ? mine ? "넣었어요. 누르면 되돌려요" : "이미 골라 뒀어요" : cbNum(o.d) + (o.once ? ". 이번 경기만" : "")}</small></button>`; }).join("")}</div>` : ""}`;
}
/* 라운드 사이에만. 첫 작전 때는 둘 다 멀쩡해서 볼 것이 없다 */
function cornerBody() {
  if (!R || !R.round || R.over) return ""; R.S[0].corner = R.S[0].corner || cornerAuto(R.S[0], cornerMax(G)); const A = [0, 1].flatMap(i => cbSpots(R.S[i]).map(p => [i, p]));
  if (!CB || CB.R !== R || CB.n !== R.round) { /* 지금 바꿀 것이 있는 곳부터 */ const can = p => cbMean(p[0], p[1][0])[1].some(o => !o.on()) ? 1000 : 0, t = A.map(p => [...p, can(p) + p[1][4]]).sort((a, b) => b[2] - a[2])[0]; const w0 = CB && CB.R === R ? CB.was : {}; CB = { R, n: R.round, turn: 0, was: Object.fromEntries(Object.entries(w0).filter(x => x[0][0] === "u")) /* 기술은 경기 내내 되돌릴 수 있게 */, who: t ? t[0] : 1, on: t ? t[1][0] : "" }; }
  BV.load("muscle").then(cbDraw); requestAnimationFrame(cbDraw);
  return `<section class="cbx" id="cb" aria-label="두 선수 몸 상태"><div class="cbh"><h3>몸 상태</h3><p><i class="h"></i>다친 곳 <i class="t"></i>지친 근육</p><button data-act="cbturn">뒤 보기</button></div><div class="cbv"><canvas aria-hidden="true"></canvas>${cbChip(0)}<span></span>${cbChip(1)}</div><div id="cbd" aria-live="polite">${cbTell()}</div>${BV.credit}</section>`;
}
function cbDraw() {
  const box = $("#cb"), cv = box && box.querySelector("canvas"); if (!cv || !R || !CB) return; const v = cv.parentNode, w = v.clientWidth, h = v.clientHeight, d = Math.min(window.devicePixelRatio || 1, 2); if (!w || !h) return;
  if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } const c = cv.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.scale(d, d);
  v.classList.toggle("no", figOn === 2); if (figOn !== 1) { if (!figOn) setTimeout(cbDraw, 400); return; }
  const P0 = R.S.map((s, i) => BV.spin(BV.stand(bodyOf(s.f)), CB.turn ? 1.57 + (i ? .3 : -.3) : -1.57 + (i ? -.3 : .3))), look = R.S.map((s, i) => ({ ...figLook(lookOf(s.f, i)), mo: bodyOf(s.f).mo })), col = v.querySelector(".cbc").offsetWidth, mid = w - col * 2, S = Math.min((h - 14) / (Math.max(...P0.map(p => p.top[1])) + .16), mid / 1.24), gap = Math.min(mid / 2 / S, .95) / 2, gy = h - 12;
  const P = P0.map((p, i) => { const o = {}; for (const k in p) o[k] = k === "face" ? p[k] : [p[k][0] + (i ? gap : -gap), p[k][1], p[k][2]]; return o; }), pj = p => [w / 2 + p[0] * S, gy - p[1] * S + p[2] * .1 * S];
  c.fillStyle = "rgba(0,0,0,.4)"; [-1, 1].forEach(k => { c.beginPath(); c.ellipse(w / 2 + gap * k * S, gy, S * .3, S * .045, 0, 0, 7); c.fill(); });
  BV.draw(c, P, look, { S, pj, k: 2 }, { kind: "muscle", per: R.S.map(cbPaint) });
  /* 이름표에서 그 자리로 가는 줄 */
  const r0 = v.getBoundingClientRect(); [0, 1].forEach(i => cbSpots(R.S[i]).forEach(p => {
    const e = v.querySelector(`[data-v="${i},${p[0]}"]`); if (!e) return; const r = e.getBoundingClientRect(), x0 = i ? r.left - r0.left : r.right - r0.left, y0 = r.top - r0.top + r.height / 2, on = CB.who === i && CB.on === p[0];
    const q = (/^(왼|오른) /.test(p[3]) ? [p[3]] : ["왼 " + p[3], "오른 " + p[3]]).map(k => BV.spot(P[i], look[i], k)).filter(Boolean).map(a => pj(a.p)).sort((a, b) => i ? b[0] - a[0] : a[0] - b[0])[0]; if (!q) return;
    c.lineCap = "round"; for (const [s, l] of [["rgba(0,0,0,.55)", on ? 5 : 3.5], [on ? "#ffcf33" : "rgba(255,255,255,.75)", on ? 2.5 : 1.5]]) { c.strokeStyle = s; c.lineWidth = l; c.beginPath(); c.moveTo(x0, y0); c.lineTo(...q); c.stroke(); } c.fillStyle = on ? "#ffcf33" : "#fff"; c.beginPath(); c.arc(q[0], q[1], on ? 4 : 3, 0, 7); c.fill();
  }));
}
/* 작전판 다른 칸을 눌러도 여기 단추가 맞게 바뀐다 */
const cbSync = () => { const e = $("#cbd"); if (e && CB && R) e.innerHTML = cbTell(); };
ACT.cbpick = v => { const [i, k] = v.split(","); CB.who = +i; CB.on = k; delete CB.v0; document.querySelectorAll("[data-act=cbpick]").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === v)); cbSync(); cbDraw(); };
ACT.cbturn = (v, e) => { CB.turn ^= 1; e.textContent = CB.turn ? "앞 보기" : "뒤 보기"; cbDraw(); };
ACT.cbset = v => {
  const o = CB.opt[+v]; if (!o) return; if (o.key === "t0" && CB.v0 === undefined) CB.v0 = R.S[0].tac[0];
  if (o.on()) { const w = CB.was[o.key]; if (w === undefined) return; delete CB.was[o.key]; o.set(w); if (o.key === "t0") delete CB.v0; } else { CB.was[o.key] = o.get(); o.set(o.v); }
  cbSync(); const b = document.querySelector(`[data-act=cbset][data-v="${v}"]`); if (b) b.focus({ preventScroll: true });
};
{ const f = ACT.corner; ACT.corner = (v, e) => { f(v, e); cbSync(); }; }
addEventListener("resize", () => { if ($("#cb")) cbDraw(); });
