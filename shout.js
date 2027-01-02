/* 코너의 외침. 같은 말도 상황과 성격에 맞으면 눈빛이 달라지고, 안 맞으면 못 들은 척하거나 흔들린다.
   맞고 안 맞은 까닭은 외친 뒤에 숫자로 남긴다. 화면 없이도 돈다 */

/* 외침마다 [공격 횟수 %, 맞을 위험 %, 태클 배수, 넘어질 위험 %, 맞힐 확률 %, KO 확률 %, 잡을 확률 %]. 4 = 없음, 5 = 흔들림 */
const ORD_FX = [[50, -13, 1, -3, 13, 22, 0], [11, -48, .65, -20, 13, 9, 0], [3, -23, 2.6, -9, 6, 0, 15], [-12, -38, .6, -11, 7, 0, 0], [0, 0, 1, 0, 0, 0, 0], [-20, 46, 1, 12, -11, -8, 0]];
/* t[6] = 외침, t[7] = 먹힌 정도 (1 이면 다, .4 면 조금) */
const ordFx = t => { const O = ORD_FX[t[6] ?? 4] || ORD_FX[4], m = t[7] ?? 1; return m === 1 ? O : O.map((v, i) => i === 2 ? 1 + (v - 1) * m : v * m); };
const ORDER = [
  { n: "몰아쳐", d: "쉬지 않고 때려요", t: (a, lv) => { a[0] = lv > 1 ? 4 : Math.min(4, a[0] + 1); a[1] = 0; } },
  { n: "거리 둬", d: "멀리서 덜 맞아요", t: (a, lv) => { a[0] = lv > 1 ? 1 : Math.min(a[0], 2); a[1] = 2; } },
  { n: "붙잡아", d: "태클과 클린치를 노려요", t: (a, lv) => { a[1] = 0; a[5] = lv > 1 ? 0 : Math.min(a[5] ?? 50, 30); } },
  { n: "숨 돌려", d: "체력과 가드를 되찾아요", t: (a, lv) => { a[0] = lv > 1 ? 0 : Math.min(a[0], 1); a[1] = 2; } }
];
const ORDER_T = 25, SHAKE_T = 25, orderMax = G => 2 + bossLv(G, "shout");
const orderP = (s, G) => Math.round(clamp(48 + s.s["작전 수행"] * 2.4 + bossLv(G, "voice") * 12, 40, 98));
/* 반응 네 가지. 점수가 이 값 이상이면 */
const REACT = [{ lv: 2, at: 5, n: "눈빛이 달라졌어요", s: "눈빛이 달라집니다" }, { lv: 1, at: 2, n: "고개를 끄덕여요", s: "고개를 끄덕입니다" }, { lv: 0, at: -2, n: "못 들은 척해요", s: "못 들은 척합니다" }, { lv: -1, at: -99, n: "흔들렸어요", s: "눈빛이 흔들립니다" }];
/* 숨 돌려: 체력이 줄어드는 빠르기의 배수. 음수면 되찾는다. 가드는 몇 배로 돌아오나 */
const CALM = { 2: [-3.2, 3], 1: [-.7, 1.4] };

/* 지금까지 앞선 정도. 지난 라운드 채점과 이번 라운드에 쌓은 점수 */
const aheadOf = (F, i) => { const c = F.cards[0].reduce((s, x) => s + x[i] - x[1 - i], 0), d = F.S[i].pts - F.S[1 - i].pts; return c + (d > 14 ? 1 : d < -14 ? -1 : 0); };
/* 외친 말이 지금 얼마나 맞는가. L = [까닭, 점수] */
function fitOf(F, i, k) {
  const a = F.S[i], b = F.S[1 - i], A = a.s, B = b.s, L = [], add = (n, v) => { if (v) L.push([n, v]); }, up = (v, x, y) => v >= y ? 2 : v >= x ? 1 : 0;
  const last = F.round >= F.max, lead = aheadOf(F, i), g = F.g, hot = g && F.s < (g.hot || 0), foe = F.s < b.rock || hot && g.top === i, me = F.s < a.rock || hot && g.top !== i, low = g && g.top !== i, sta = Math.round(a.sta), bst = Math.round(b.sta);
  const agg = A["공격성"], gut = A["투지"], cool = A["침착함"], leg = Math.round(a.leg);
  if (k === 0) {
    if (foe) add("상대가 휘청임", 4); if (me) add("아직 다리가 풀려 있음", -5); else if (low) add("아래에 깔려 있음", -3);
    if (bst < 45) add(`상대 체력 ${bst}`, bst < 28 ? 3 : 2); if (sta < 45) add(`우리 체력 ${sta}`, sta < 28 ? -4 : -2);
    if (lead < 0) add("지고 있음", last ? 3 : 2); if (lead > 0 && last) add("앞서고 있음", -2);
    const u = Math.round(pressFit(a, b) * 100); if (u >= 25) add(`밀어붙이기 궁합 +${u}`, u >= 50 ? 2 : 1); if (u <= -25) add(`밀어붙이기 궁합 ${u}`, u <= -50 ? -2 : -1);
    if (gut >= 13) add(`투지 ${gut}`, up(gut, 13, 16)); if (agg <= 7) add(`공격성 ${agg}`, -2); else if (agg >= 15) add(`공격성 ${agg}`, 1);
  }
  if (k === 1) {
    if (me) add("다리가 풀려 있음", 3); if (foe) add("상대가 휘청이는데 물러섬", -5); if (g || F.cl) add(low ? "아래에 깔려 있음" : "이미 붙어 있음", -3);
    if (lead > 0) add("앞서고 있음", last ? 3 : 2); if (lead < 0) add("지고 있음", last ? -4 : -2);
    if (A["발놀림"] >= 13) add(`발놀림 ${A["발놀림"]}`, up(A["발놀림"], 13, 16)); const r = a.f.reach - b.f.reach; if (r >= 5) add(`리치 +${r}cm`, up(r, 5, 10)); if (r <= -7) add(`리치 ${r}cm`, -1);
    if (b.tac[0] >= 3 || b.rush) add("상대가 달려듦", 1); if (leg >= 40) add(`우리 다리 충격 ${leg}`, leg >= 60 ? -3 : -2); if (agg >= 14) add(`공격성 ${agg}`, -up(agg, 14, 16));
  }
  if (k === 2) {
    const td = Math.max(A["테이크다운"], a.sp && a.sp[0] === "싱글렉" ? a.sp[1] : 0), d = Math.round(td - B["테이크다운 방어"]), c = Math.round(A["클린치 싸움"] - B["클린치 싸움"]);
    if (me) add("다리가 풀려 시간을 벌어야 함", 4); if (low) add("아래에 깔려 있음", -3); else if (g || F.cl) add("이미 붙잡고 있음", 1);
    if (d >= 2) add(`테이크다운 ${Math.round(td)} 대 방어 ${B["테이크다운 방어"]}`, up(d, 2, 5)); if (d <= -3) add(`테이크다운 ${Math.round(td)} 대 방어 ${B["테이크다운 방어"]}`, d <= -6 ? -3 : -2); if (c >= 4) add(`클린치 싸움 +${c}`, 1); if (c <= -4) add(`클린치 싸움 ${c}`, -1);
    if (b.leg >= 40) add(`상대 다리 충격 ${Math.round(b.leg)}`, b.leg >= 60 ? 2 : 1); if (bst < 40) add(`상대 체력 ${bst}`, 1); if (sta < 30) add(`우리 체력 ${sta}`, -2); if (gripBad(a) > .3) add("손이나 팔을 다침", -2);
    if (B["펀치력"] >= 15 && !me) add(`상대 펀치력 ${B["펀치력"]}`, 1); if (a.use["태클"] === 0 && a.use["클린치"] === 0) add("태클도 클린치도 안 쓰기로 함", -3);
  }
  if (k === 3) {
    if (foe) add("상대가 휘청이는데 쉼", -5); if (me) add("다리가 풀려 있음", 1); if (sta < 55) add(`우리 체력 ${sta}`, sta < 30 ? 4 : sta < 42 ? 3 : 2); if (sta > 75) add(`우리 체력 ${sta}`, -3);
    if (gdOf(a) < 45) add(`우리 가드 ${Math.round(gdOf(a))}`, 1); if (lead > 0) add("앞서고 있음", 1); if (lead < 0) add("지고 있음", last ? -4 : -2);
    if (cool >= 13) add(`침착함 ${cool}`, up(cool, 13, 16)); if (agg >= 14) add(`공격성 ${agg}`, -up(agg, 14, 16)); if (bst < 30) add(`상대 체력 ${bst}`, -1);
  }
  if (a.f.mine) { const t = Math.round(a.f.trust); if (t >= 75) add(`신뢰 ${t}`, 1); if (t < 40) add(`신뢰 ${t}`, t < 25 ? -2 : -1); }
  const same = (a.said || []).filter(x => x === k).length; if (same >= 2) add(`같은 말 ${same + 1}번째`, -Math.min(4, (same - 1) * 2));
  const v = L.reduce((s, l) => s + l[1], 0); return { v, L, ...REACT.find(r => v >= r.at) };
}
/* 작전판 숫자가 얼마나 바뀌었나 [이름, 바뀐 값, 좋은 쪽] */
function fxDiff(a, b, t0, t1) {
  const x = tacticFx(t0, a.s["작전 수행"], a, b), y = tacticFx(t1, a.s["작전 수행"], a, b);
  return [["공격 횟수", y.vol - x.vol, 1], ["맞힐 확률", y.hit - x.hit, 1], ["맞을 위험", y.risk - x.risk, -1], ["태클 시도", (y.wr / x.wr - 1) * 100, y.wr > x.wr ? 1 : 0], ["잡을 확률", y.grab - x.grab, 1], ["KO 확률", y.ko - x.ko, 1]].map(([n, v, g]) => [n, Math.round(v), g]).filter(l => Math.abs(l[1]) >= 2);
}
/* 외침 하나가 선수에게 닿는 순간. src 가 "plan" 이면 미리 정한 작전 */
const callName = o => o.k !== undefined ? ORDER[o.k].n : `${o.t}만`;
function shoutIn(F, i, o) {
  const s = F.S[i], b = F.S[1 - i], plan = o.src === "plan", O = ORDER[o.k], who = plan ? `미리 정한 작전 「${callName(o)}」.` : `감독의 외침 「${O.n}!」`;
  shoutOff(s, F); onlyOff(s, F); if (!o.ok) { o.r = null; return say(F, i, "step", `${who} ${plan ? `${j(nm(s), "이/가")} 때를 놓쳤습니다.` : `관중 소리에 묻혀 ${j(nm(s), "이/가")} 듣지 못합니다.`}`, { ord: o }); }
  const r = O ? fitOf(F, i, o.k) : fitTech(F, i, o); if (plan) { r.L.push(["미리 연습함", 1]); r.v++; Object.assign(r, REACT.find(q => r.v >= q.at)); } if (O) (s.said = s.said || []).push(o.k);
  o.r = { lv: r.lv, v: r.v, n: r.n, L: r.L, fx: [], at: [s.dealt, b.dealt] };
  if (r.lv > 0 && !O) onlyIn(F, i, o); else if (r.lv) {
    s.tac0 = s.tac; s.tac = [...s.tac]; if (r.lv > 0) { O.t(s.tac, r.lv); s.tac[6] = o.k; s.tac[7] = r.lv > 1 ? 1 : .4; } else { s.tac[6] = 5; s.tac[7] = 1; } s.ordEnd = F.s + (r.lv > 0 ? ORDER_T : SHAKE_T); s.ordO = o;
    if (r.lv > 0 && o.k === 0) s.cd = Math.min(s.cd, .3); if (r.lv > 0 && o.k === 3) { const c = CALM[r.lv]; s.calm = s.ordEnd; s.calmK = c[0]; s.calmG = c[1]; }
    o.r.fx = fxDiff(s, b, s.tac0, s.tac); if (r.lv > 0 && o.k === 3) o.r.fx.unshift(["체력 회복", Math.round(-CALM[r.lv][0] * s.burn * ORDER_T), 1, ""]); o.r.t = r.lv > 0 ? ORDER_T : SHAKE_T;
  }
  say(F, i, "step", `${who} ${nm(s)}, ${r.s}.`, { ord: o });
}
/* 끝나는 순간: 그동안 준 충격과 받은 충격을 적어 둔다 */
const callGot = (F, s, o) => { if (o && o.r && F) { const i = F.S.indexOf(s); o.r.got = [Math.round(s.dealt - o.r.at[0]), Math.round(F.S[1 - i].dealt - o.r.at[1])]; } };
function shoutOff(s, F) { if (!s.tac0) return; s.tac = s.tac0; s.tac0 = null; s.calm = 0; callGot(F, s, s.ordO); s.ordO = null; }
function onlyOff(s, F) { if (!s.only) return; callGot(F, s, s.only.o); s.only = null; }
/* 한 박자마다: 끝난 외침을 거두고, 감독의 말과 미리 정한 작전을 전한다. brain 은 자동 시험에서만 쓴다 */
function orderTick(G, F) {
  F.S.forEach(s => { if (s.tac0 && F.s >= s.ordEnd) shoutOff(s, F); if (s.only && F.s >= s.only.to) onlyOff(s, F); });
  for (const o of F.orders || []) if (!o.done && F.s >= o.s) { o.done = 1; shoutIn(F, 0, o); }
  if (F.S[0].f.lines) lineTick(G, F); if (F.brain) F.brain(G, F);
}
const orderEnd = F => F.S.forEach(s => { shoutOff(s, F); onlyOff(s, F); s.calm = 0; });

/* ── 미리 정하는 작전 ── 「이러면 → 이렇게」를 경기 전에 적어 두면, 그때가 왔을 때 선수가 스스로 한다. 줄마다 라운드에 한 번 */
const LINE_MAX = 3, ONLY_T = 35;
/* g 묶음, t 글, n 고를 수 있는 숫자, ok 지금이 그때인가, now 다른 작전 중이어도 바로 */
const WHEN = [
  { g: "체력", t: n => `내 체력이 ${n} 아래면`, n: [60, 50, 40, 30], ok: (F, a, b, n) => a.sta < n },
  { g: "체력", t: n => `상대 체력이 ${n} 아래면`, n: [60, 50, 40, 30], ok: (F, a, b, n) => b.sta < n },
  { g: "쌓인 충격", t: n => `상대 다리 충격이 ${n} 넘으면`, n: [30, 40, 50, 60], ok: (F, a, b, n) => b.leg > n },
  { g: "쌓인 충격", t: n => `상대 몸통 충격이 ${n} 넘으면`, n: [20, 30, 40], ok: (F, a, b, n) => b.body > n },
  { g: "쌓인 충격", t: n => `상대 머리 충격이 ${n} 넘으면`, n: [30, 45, 60], ok: (F, a, b, n) => b.head > n },
  { g: "쌓인 충격", t: n => `내 다리 충격이 ${n} 넘으면`, n: [30, 45, 60], ok: (F, a, b, n) => a.leg > n },
  { g: "휘청일 때", t: () => "상대가 휘청이면", n: [0], now: 1, ok: (F, a, b) => F.s < b.rock || F.g && F.g.top === 0 && F.s < (F.g.hot || 0) },
  { g: "휘청일 때", t: () => "내가 휘청이면", n: [0], now: 1, ok: (F, a, b) => F.s < a.rock || F.g && F.g.top === 1 && F.s < (F.g.hot || 0) },
  { g: "점수", t: n => `${n}라운드에 앞서 있으면`, n: [2, 3, 4, 5], ok: (F, a, b, n) => F.round === n && F.s > 4 && aheadOf(F, 0) > 0 },
  { g: "점수", t: n => `${n}라운드에 지고 있으면`, n: [2, 3, 4, 5], ok: (F, a, b, n) => F.round === n && F.s > 4 && aheadOf(F, 0) < 0 },
  { g: "라운드", t: n => `${n}라운드가 시작되면`, n: [1, 2, 3, 4, 5], ok: (F, a, b, n) => F.round === n && F.s > 2 }
];
const lineMax = G => LINE_MAX + bossLv(G, "lines");
const lineP = s => Math.round(clamp(66 + s.s["작전 수행"] * 2, 60, 98));
/* 줄에 적은 할 일: "0"~"3" 외침, "카프킥" 한 기술만, "번개" 처럼 이름 붙인 콤비네이션은 "c0", "c1" */
const lineDo = (f, a) => { if (/^[0-3]$/.test(a)) return { k: +a, t: ORDER[+a].n }; if (/^c\d$/.test(a)) { const c = (f.sets || [])[+a[1]]; return c ? { t: `「${c.n}」`, c: +a[1] } : null; } return TECH[a] || a === "태클" || a === "클린치" ? { t: a } : null; };
const lineText = (f, l) => { const d = lineDo(f, l.a); return [WHEN[l.c].t(l.n), d ? d.k !== undefined ? d.t : `${d.t}만` : "없음"]; };
function lineTick(G, F) {
  const s = F.S[0], b = F.S[1], L = s.f.lines; if (!L.length || F.s < 2 || F.s > RS - 5) return; const on = s.tac0 || s.only, man = on && (s.ordO || {}).src !== "plan" && !s.only;
  for (let i = 0; i < Math.min(L.length, lineMax(G)); i++) {
    const l = L[i], w = WHEN[l.c], d = w && lineDo(s.f, l.a); if (!d || (s.fired = s.fired || {})[i] === F.round || on && (man || !w.now || i > (s.lineI ?? 9)) || !w.ok(F, s, b, l.n)) continue;
    s.fired[i] = F.round; s.lineI = i; const o = { s: F.s, src: "plan", i, w: w.t(l.n), ok: rnd(G) * 100 < lineP(s), ...d }; shoutIn(F, 0, o); return;
  }
}
/* 한 기술만 쓰기로 한 줄이 지금 얼마나 맞는가 */
function fitTech(F, i, o) {
  const a = F.S[i], b = F.S[1 - i], L = [], add = (n, v) => { if (v) L.push([n, v]); }, cb = o.c !== undefined ? a.f.sets[o.c] : null, C = cb ? cb.C.filter(t => TECH[t]) : [o.t], t = cb ? C[C.length - 1] : o.t, T = TECH[t];
  if (F.s < a.rock) add("아직 다리가 풀려 있음", -4); if (t === "박치기" ? F.g && F.g.top !== i && (F.g.pos === 1 || F.g.pos === 2) : F.g || F.cl && t !== "클린치") add(F.g && F.g.top !== i ? "아래에 깔려 있음" : "붙어 있음", -2);
  if (T) {
    const n = { "머리": "머리", "몸통": "몸통", "다리": "다리" }[T.a], d = Math.round({ "머리": b.head, "몸통": b.body, "다리": b.leg }[T.a]); if (d >= 25) add(`상대 ${n} 충격 ${d}`, d >= 55 ? 3 : d >= 40 ? 2 : 1);
    if (T.use[0] === "발" && legBad(a) > .3) add("우리 다리를 다침", -3); if (T.use[0] === "손" && a.brk) add("손을 다침", -2);
    const p = Math.round(C.reduce((s, t) => s + skillOf(a, t), 0) / C.length), df = Math.round(T.a === "다리" ? b.s["킥 체크"] : T.a === "몸통" ? (b.s["가드"] + b.s["발놀림"]) / 2 : b.s["머리 움직임"] * .6 + b.s["발놀림"] * .4), g = p - df; if (g >= 3 || g <= -3) add(`솜씨 ${p} 대 상대 방어 ${df}`, g >= 6 ? 2 : g >= 3 ? 1 : g <= -6 ? -3 : -2);
  } else return { ...fitOf(F, i, 2) };
  const fm = Math.round(cb ? cb.fam : a.fam ? a.fam(t) : 60); if (fm >= 60 || fm < 40) add(`익힘 ${fm}%`, fm >= 85 ? 2 : fm >= 60 ? 1 : fm < 30 ? -2 : -1);
  const sn = b.seen[baseT(t)] || 0; if (!cb && sn >= 14) add(`상대가 ${sn}번이나 봄`, sn >= 22 ? -2 : -1); if (F.s < b.rock) add("상대가 휘청임", 2); if (a.sta < 32 && T.d > 4) add(`우리 체력 ${Math.round(a.sta)}`, -2); if (C.some(t => a.use[baseT(t)] === 0)) add("안 쓰기로 한 기술", -4);
  const v = L.reduce((s, l) => s + l[1], 0); return { v, L, ...REACT.find(r => v >= r.at) };
}
/* 한 기술이나 한 콤비네이션에 집중한다. p = 공격 가운데 그 기술의 몫, hit = 적중률 % */
const ONLY = { 2: [.65, 8], 1: [.42, 3] };
function onlyIn(F, i, o) { const s = F.S[i], [p, hit] = ONLY[o.r.lv]; s.only = { t: o.t, c: o.c, p, hit, to: F.s + ONLY_T, o }; o.r.t = ONLY_T; o.r.fx = [[`${o.t} 쓰는 몫`, Math.round(p * 100), 1, "%"], [o.t === "태클" ? "태클 성공률" : "맞힐 확률", hit, 1]]; }
