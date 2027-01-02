/* 후두부 가격: 등을 잡고 치거나, 고개를 돌린 순간에 뒤통수를 맞는다. 링에서는 반칙(주의, 감점, 실격), 길거리에서는 말릴 사람이 없다.
   세게 맞으면 소뇌 출혈(떨림과 어지럼이 평생)이나 척수 손상(선수 생활 끝)이 된다. 화면 없이도 돈다 */
/* 서서 뒤통수까지 돌아 들어가는 기술만 */ const NAPE_ARC = /^(왼손 훅|오른손 훅|오버핸드|백스핀 엘보|하이킥)/;
const NAPE = { back: [.05, .2], turn: [.009, .028], g2: [.04, .06], g1: [.06, .09], g0: .5, ban: [4, 12, 26], fame: [3, 6, 10], sad: [4, 10, 22], ycBan: 52, ycPay: 500, me: 1 /* 길거리 5,200번을 싸워 잰 값, 우리 선수 몫 % */ }, NAPE_T = "후두부 가격";
INJURY["후두부"] = { why: "뒤통수를 맞음", g: [["후두부 타박", 3, { "집중력": -2, "발놀림": -1 }, 14, 6, { "집중력": -1 }], ["소뇌 출혈", 44, { "발놀림": -9, "순발력": -7, "집중력": -6 }, 25, 100, { "발놀림": -4, "순발력": -3, "집중력": -2 }, 1, "손 떨림과 어지럼이 평생 남아요"], ["척수 손상", 99, { "발놀림": -12, "힘": -12 }, 0, 100, {}, 1, "혼자 걷기 어려워요. 선수 생활은 끝났어요"]] };
/* 경기 계산의 무작위 순서를 건드리지 않게, 그 순간의 값으로 따로 굴린다 */
const napeR = (F, at, n) => hash(`${n}${at.toFixed(3)}_${F.S[0].dealt.toFixed(3)}_${F.S[1].dealt.toFixed(3)}_${F.round}nape`);
const napeWild = a => clamp(1 + (a.s["공격성"] - 10) * .06 + (10 - a.s["침착함"]) * .04 + (a.f.tm.includes("안하무인") ? .4 : 0), .3, 2.2) * Math.pow(.45, a.npN || 0);
/* 맞은 자리에서 굴린다. 돌려주는 값: 0 아님, 1 맞았지만 계속, 2 여기서 끝. ground = 등을 잡고 치는 중 */
function napeHit(G, F, i, t, dmg, at, ground) {
  if (!ground && !NAPE_ARC.test(t)) return 0;
  const a = F.S[i], v = 1 - i, b = F.S[v], y = F.yc ? 1 : 0, p = ground ? NAPE.back[y] * napeWild(a) : NAPE.turn[y] * napeWild(a) * (at < b.rock ? 3 : 1); if (napeR(F, at, 1) >= p) return 0;
  const A = nm(a), B = nm(b), m = clamp(dmg / 6, .4, 2) * (.6 + b.f.hid["부상 위험"] * .04) * (b.head > 60 ? 1.3 : 1), u = napeR(F, at, 2), g = u < NAPE.g2[y] * m ? 2 : u < (NAPE.g2[y] + NAPE.g1[y]) * m ? 1 : u < NAPE.g0 ? 0 : -1, D = Math.round(dmg * 10) / 10, x = { big: true, hit: true, tech: NAPE_T, area: "머리", dmg: D, nape: { v, g } };
  /* 서서는 고개를 숙이며 들어오다 맞는다 */ if (!ground) act(F, at - .3, v, "duck");
  a.npN = (a.npN || 0) + 1; b.head += dmg * .3; b.npG = Math.max(b.npG ?? -1, g); b.rock = Math.max(b.rock, at + 1.8);
  const dq = !y && (g > 0 || a.npN > 2), end = g > 1 || dq;
  if (!end) {
    if (y) say(F, i, "step", g ? `${j(A, "이/가")} 뒤통수를 내려찍습니다! ${B}, 팔다리가 떨립니다!` : `${j(A, "이/가")} ${B}의 뒤통수를 때립니다! 말릴 사람이 없습니다!`, x, at + .06);
    else if (a.npN > 1) { a.ded = (a.ded || 0) + 1; a.dedR = (a.dedR || 0) + 1; say(F, i, "step", `${A}, 또 뒤통수를 쳤습니다! 심판이 감점 1점을 줍니다!`, x, at + .06); }
    else { a.warn = 1; say(F, i, "step", `${ground ? "" : "고개를 숙이는 순간, "}${A}의 타격이 뒤통수에 맞았습니다! 심판이 "뒤통수는 안 돼!" 하고 주의를 줍니다.`, x, at + .06); }
    if (g > 0) b.sta = Math.max(0, b.sta - 20); return 1;
  }
  /* 여기서 끝: 링이면 친 쪽이 실격, 길거리면 쓰러진 채로 끝난다 */
  F.q = []; if (ground) { F.s = Math.min(RS - .1, at + .7); act(F, F.s, i, "rise", y ? {} : { calm: 1 }); } else { F.s = at; if (g > 0) act(F, at + .06, v, "koF"); if (!y) act(F, at + 1.1, i, "docWait"); }
  finish(F, y ? i : v, y ? "KO" : "실격", NAPE_T);
  say(F, i, y ? "ko" : "foulko", g > 1 ? y ? `${B}의 뒤통수에 그대로 꽂힙니다! 몸이 축 늘어집니다. 움직이지 못합니다! 싸움 끝!` : `뒤통수를 맞은 ${j(B, "이/가")} 움직이지 못합니다! 심판이 급히 막아섭니다! 반칙, ${A} 실격입니다!` : g ? `뒤통수를 맞은 ${j(B, "이/가")} 몸을 가누지 못합니다! 더 싸울 수 없습니다. 반칙, ${A} 실격입니다!` : `${A}, 세 번째 후두부 가격! 심판이 경기를 끝냅니다. 실격입니다!`, { ...x, stop: 1 }, ground ? at + .25 : F.s); return 2;
}
/* 라운드 점수에서 감점을 뺀다 */
const napeCard = F => F.S.forEach((s, k) => { if (s.dedR) { F.cards.forEach(c => c[c.length - 1][k] -= s.dedR); s.dedR = 0; } });

/* ── 경기 뒤 ── 우리 선수가 쳤으면 징계와 죄책감, 선수 생활이 끝난 쪽은 떠날 준비. 돌려주는 값은 결과 화면에 쓴다 */
function napeAfter(G, f, o, R) {
  const me = R.S[0], op = R.S[1], g = op.npG ?? -1, mineG = me.npG ?? -1, y = !!R.yc, dq = R.how === "실격" && R.by === NAPE_T, S = {};
  if (dq && R.win === 1 || g > 0) {
    const k = Math.max(0, g); S.did = k; f.morale = clamp(f.morale - NAPE.sad[k], 0, 100); S.sad = NAPE.sad[k];
    if (!y) { S.ban = NAPE.ban[k]; S.fame = NAPE.fame[k]; } else if (k > 1) { S.ban = NAPE.ycBan; S.fame = NAPE.fame[k]; S.pay = NAPE.ycPay; G.money -= S.pay; }
    if (S.ban) { f.ban = Math.max(f.ban || 0, G.week + S.ban); G.offers = G.offers.filter(x => x.a !== f.id); G.fame = clamp(G.fame - S.fame, 0, 100); }
    if (k > 0) news(G, `${f.name}, 후두부 가격으로 ${o.name}에게 ${k > 1 ? "영구 장애를" : "평생 남을 부상을"} 입혔습니다.${S.ban ? ` 출전 정지 ${S.ban}주, 명성 -${S.fame}` : ""}`, "사고", f.id); else news(G, `${f.name}, 후두부 가격으로 실격했습니다. 출전 정지 ${S.ban}주`, "사고", f.id);
  }
  if (g > 1) napeEnd(G, o, f.name);
  if (mineG > 1) { S.got = 2; f.dis = f.dis || { w: G.week, by: o.name }; f.inj.forEach(i => { if (i.care < 0) i.care = 0; }); G.ask.push({ k: "nape", f: f.id, o: o.id, y: y ? 1 : 0 }); napeTop(G); news(G, `${f.name}, ${o.name}전에서 뒤통수를 맞아 척수를 다쳤습니다. 다시 링에 설 수 없습니다.`, "부상", f.id); }
  else if (mineG > 0) S.got = 1; return S.did == null && !S.got ? null : S;
}
/* 나을 수 없는 부상은 낫는 중이 아니라 몸에 남은 기록으로 옮긴다 */
const napeMove = (G, f) => { f.inj = f.inj.filter(i => { if (i.part !== "후두부" || i.g < 2) return true; (f.old = f.old || []).push({ n: i.name, side: "", w: i.w, end: G.week, part: i.part, g: i.g, left: {}, ...(i.by ? { by: i.by } : {}) }); return false; }); };
/* 상대 선수의 마지막 */
function napeEnd(G, o, by) {
  napeMove(G, o); vacate(G, o); o.retired = true; o.bowed = 1; o.end = G.week; o.dis = { w: G.week, by }; G.eye = (G.eye || []).filter(x => x.f !== o.id); G.offers = G.offers.filter(x => x.b !== o.id); G.ask = G.ask.filter(a => a.o !== o.id || a.k !== "street");
  const e = (G.hurt || []).find(e => e.f === o.id && e.w === G.week); if (e && !e.ret) { e.L.forEach(i => { if (i.part === "후두부") { i.done = G.week; i.left = {}; foeAdd(G, e, "left"); } }); e.p = 0; e.dec = 1; e.rec = [o.w, o.l, o.d]; e.ret = e.end = G.week; foeAdd(G, e, "ret"); }
}
/* 감독이 정한다: 치료비를 어디까지 댈지. 선수는 어느 쪽이든 글러브를 벗는다 */
const NAPE_DO = [["치료비를 끝까지 댄다", 500, 6, 8], ["위로금을 준다", 100, 0, 0], ["협회 보험에 맡긴다", 0, -5, -8]];
function napeDo(G, a, v) {
  const f = F(G, a.f), d = NAPE_DO[v]; G.ask = G.ask.filter(x => x !== a && x.f !== a.f); if (!f) return; G.money -= d[1]; G.fame = clamp(G.fame + d[2], 0, 100); mine(G).forEach(x => { if (x !== f) x.trust = clamp(x.trust + d[3], 0, 100); });
  G.books = G.books.filter(b => b.a !== f.id); (G.tn || []).forEach(t => { if (t.me === f.id) t.me = 0; }); napeMove(G, f); f.bowed = 1; f.dis = f.dis || { w: G.week }; retire(G, f); G.ask.unshift(G.ask.pop()); const h = G.hall[G.hall.length - 1]; if (h) { h.bow = 1; h.dis = 1; }
}
/* 이 선수에게 물어볼 다른 일(진단, 재계약 …)보다 먼저 */
const napeTop = G => { const a = G.ask.find(a => a.k === "nape"); if (a) G.ask = [a, ...G.ask.filter(x => x !== a && x.f !== a.f)]; };
const NAPE_WHY = "뒤통수를 맞음", s1npG = R => R.S[1].npG ?? -1, foeDis = e => e.L.some(i => i.part === "후두부" && i.g > 1);
/* 다른 선수끼리의 경기에서도 같은 일이 생긴다 */
function napeWorld(G, a, b, R) { [[a, b], [b, a]].forEach(([f, x], i) => { const g = R.S[i].npG ?? -1; if (g < 1) return; if (g > 1) { f.inj = [makeInjury(G, f, "후두부", 2)]; napeEnd(G, f, x.name); news(G, `${f.name}, ${x.name}전에서 뒤통수를 맞아 척수를 다쳤습니다. 다시 링에 설 수 없습니다.`, "부상", f.id); } else f.inj = [makeInjury(G, f, "후두부", 1)]; }); }
