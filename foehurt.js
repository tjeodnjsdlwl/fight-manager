/* 우리 선수와 싸운 상대가 얼마나 다쳤나: 진단, 나을 때까지의 주, 평생 남는 손상, 은퇴. 화면 없이도 돈다 */

const FOE_MAX = 60, FOE_DUE = [2, 6], FOE_AF = 1.7, FOE_RET = 1.8;
const FOE_AREA = { "머리": "머리", "눈가": "머리", "갈비": "몸통", "종아리": "다리" };
/* 그 자리에 가장 많이 맞힌 기술 두 가지 */
function foeBy(a, part) {
  const ar = FOE_AREA[part]; if (!ar) return "";
  const L = Object.entries(a.stat || {}).filter(([t, c]) => TECH[t] && TECH[t].a === ar && c[1] > 0).sort((x, y) => y[1][1] - x[1][1]).slice(0, 2);
  return L.length ? L.map(([t, c]) => `${t} ${c[1]}번`).join(", ") + " 맞힘" : "";
}
const FOE_WHY = { "정강이": "찬 킥이 우리 정강이에 막힘", "팔꿈치": "암바에 걸리고도 버팀", "무릎": "무릎이 꺾임", "손": "우리 이마를 때리다 부러짐" };
/* 경기에서 쌓인 충격 → 진단. 화면에 보이던 출혈과 부은 눈은 꼭 나온다 */
function foeDiag(G, o, R) {
  const s = R.S[1], a = R.S[0], out = [], lost = R.win === 0, koed = lost && headKO(R), sw = s.sw || [0, 0], k = sw[0] >= sw[1] ? 0 : 1, risk = .6 + o.hid["부상 위험"] * .04, lead = o.st === "사우스포" ? "오른" : "왼", r = Math.round;
  const put = (part, g, why, side, eye) => { if (out.some(i => i.part === part)) return; const was = (o.old || []).some(x => x.part === part && (x.g || 0) > 0), i = makeInjury(G, o, part, g, why, side); if (was) { i.re = Math.min(90, i.re + 10); i.af = Math.min(90, i.af + 10); i.twice = 1; } if (g) i.af = Math.min(90, Math.round(i.af * FOE_AF + 2)); if (eye) i.eye = eye; i.tot = i.weeks; out.push(i); };
  const sev = v => { const q = rnd(G) + v; return q < .8 ? 0 : q < 1.35 ? 1 : 2; }, by = (p, t) => [t, foeBy(a, p)].filter(Boolean).join(". ");
  if (s.npG >= 0) { put("후두부", s.npG, NAPE_WHY, ""); out[0].af = foeNo(out[0])[4]; }
  (s.bone || []).slice().sort((x, y) => y.g - x.g).forEach(x => put(x.part, x.g, FOE_WHY[x.part] || by(x.part, BONE_WHY[x.part]), x.side));
  moreHurt(G, o, s, a, R, koed, risk, (part, g, why, side) => { put(part, g, why, side); const i = out[out.length - 1]; if (i && i.part === part && lostOf(i)) i.af = 100; });
  if (s.cut >= 25 || sw[k] >= SW1) { const g = sw[k] >= SW2 && rnd(G) < .12 + (sw[k] - SW2) / 150 ? 2 : s.cut >= 25 ? 1 : 0; put("눈가", g, by("눈가", [s.cut >= 1 ? `출혈 ${r(s.cut)}` : "", sw[k] >= SW1 ? `눈 부음 ${r(sw[k])}` : ""].filter(Boolean).join(", ")), "", sw[k] >= 5 ? ["왼", "오른"][k] : s.eye === "왼쪽" ? "왼" : "오른"); }
  if (out.some(i => i.part === "두개골")) { /* 더 큰 진단이 이미 있다 */ } else if (koed) { if (rnd(G) < .8 * Math.max(1, risk)) put("머리", sev(.3 + clamp((s.head - 60) / 200, 0, .25) + refOf(R).hurt), by("머리", `${R.by} ${R.how}`)); } else if (s.head > 45 && rnd(G) < (s.head - 30) / 90 * risk) put("머리", rnd(G) < .85 ? 0 : 1, by("머리", `머리 충격 ${r(Math.min(100, s.head))}`));
  const bodyEnd = lost && (R.how === "KO" || R.how === "TKO") && (TECH[R.by] || {}).a === "몸통", legEnd = lost && (R.how === "KO" || R.how === "TKO") && (TECH[R.by] || {}).a === "다리";
  if (legEnd || s.leg > 20 && rnd(G) < (s.leg - 15) / 45 * risk) put("종아리", sev(s.leg / 250), by("종아리", `다리 충격 ${r(Math.min(100, s.leg))}`), lead);
  if (bodyEnd || s.body > 20 && rnd(G) < (s.body - 15) / 50 * risk) put("갈비", sev(s.body / 300), by("갈비", `몸통 충격 ${r(Math.min(100, s.body))}`));
  if (lost && R.how === "서브미션") { const j = JOINT[R.by]; if (rnd(G) < (j ? .45 : .06)) put(j || "어깨", sev(.1), `${R.by}에 걸림`); }
  if (!s.brk && s.hands > 70 && rnd(G) < .12 * risk) put("손", sev(.1), "주먹을 많이 씀"); if (s.checked > 2 && rnd(G) < .06 * s.checked * risk) put("정강이", sev(.1), `우리가 정강이로 막은 킥 ${s.checked}번`);
  return out.sort((x, y) => y.weeks - x.weeks);
}
/* 이 경기를 끝으로 글러브를 벗을 확률 % */
function foeQuit(G, o, W, koed) {
  if (o.bow || W < 4 && !koed) return 0; const ko = (o.lm || [0])[0] || 0, big = W >= 12 ? 1.5 : .6;
  let p = (W >= 40 ? 20 : W >= 26 ? 12 : W >= 12 ? 6 : 1) + Math.max(0, o.age - 29) * 1.2 * big + Math.max(0, ko - 2) * 2.5 + (o.kd >= 10 ? 3 : 0) + Math.max(0, -o.streak - 2) * 2;
  if (o.org && (isChamp(G, o) || rankOf(G, o) <= 5)) p *= .5; return Math.round(clamp(p * FOE_RET * (1.5 - attr(o, "투지") / 20), 0, 60));
}
/* 예전 저장: 아직 남아 있는 상대 부상에서 기록을 만든다 */
function foeLog(G) {
  if (G.hurt) return G.hurt; G.hurt = []; G.hurtN = 0; G.hurtT = { n: 0, wk: 0, left: 0, ret: 0, by: {} }; const L = [];
  G.fs.filter(f => f.mine).forEach(f => f.hist.forEach(h => { const o = F(G, h.id); if (!o || o.mine) return; const q = [...o.inj, ...(o.old || [])].filter(i => i.w === h.w && INJURY[i.part]); if (q.length) L.push([h.w, f, o, h, q]); }));
  L.sort((a, b) => a[0] - b[0]).forEach(([w, f, o, h, q]) => foePut(G, f, o, { how: h.how, tech: h.by, rd: h.rd, win: h.r === "승" ? 0 : h.r === "패" ? 1 : -1 }, q.map(i => ({ ...i, name: i.name || i.n })), w, 0)); foeWeek(G, 1); return G.hurt;
}
const foeNo = x => INJURY[x.part].g[x.g];
/* 한 줄 적기 */
function foePut(G, f, o, h, L, w, p) {
  const W = Math.max(0, ...L.map(i => foeNo(i)[1])), e = { id: ++G.hurtN, f: o.id, n: o.name, age: o.age, by: f.id, bn: f.name, w, ...h, wk: W, p, due: w + FOE_DUE[0] + Math.floor(hash("due" + o.id + w) * (FOE_DUE[1] - FOE_DUE[0] + 1)), L: L.map(i => ({ n: i.name, side: i.side, eye: i.eye, part: i.part, g: i.g, tot: foeNo(i)[1], re: i.re ?? foeNo(i)[3], af: i.af ?? foeNo(i)[4], afx: i.afx || {}, why: i.why, ...(i.twice ? { twice: 1 } : {}) })) };
  G.hurt.unshift(e); const T = G.hurtT; [T, T.by[f.id] = T.by[f.id] || { n: 0, wk: 0, left: 0, ret: 0 }].forEach(t => { t.n++; t.wk += W; });
  if (G.hurt.length > FOE_MAX) { const at = G.hurt.map(x => !!(x.end && !x.ret && !x.L.some(i => i.left))).lastIndexOf(true); G.hurt.splice(at > 0 ? at : G.hurt.length - 1, 1); } return e;
}
/* 경기 바로 뒤 */
function foeHurt(G, f, o, R) {
  o.inj = []; foeLog(G); const L = R.yc ? ycDiag(G, o, R, 1) : foeDiag(G, o, R), koed = R.win === 0 && headKO(R), ban = koed ? KO_BAN : 0; if (!L.length && !ban) return null; o.inj = L;
  const W = Math.max(ban, ...L.map(i => i.weeks)), e = foePut(G, f, o, { how: R.how, tech: R.by, rd: R.yc ? 0 : R.round, ...(R.yc ? { yc: 1 } : {}), win: R.win, ...(ban ? { ban } : {}) }, L, G.week, foeQuit(G, o, W, koed));
  if (W > e.wk) { [G.hurtT, G.hurtT.by[f.id]].forEach(t => t.wk += W - e.wk); e.wk = W; }
  if (L[0] && L[0].weeks >= 6 && !(s1npG(R) > 1)) news(G, `${o.name}, ${f.name}전에서 ${L[0].name}. ${e.wk}주 진단입니다.`, "부상", o.id); return e;
}
const foeAdd = (G, e, k) => { G.hurtT[k]++; const t = G.hurtT.by[e.by]; if (t) t[k]++; };
/* 매주: 나았는지, 평생 남았는지, 그만두는지 */
function foeWeek(G, quiet) {
  if (!G.hurt) return; const say = (t, id) => { if (!quiet) news(G, t, "부상", id); };
  G.hurt.forEach(e => {
    if (e.end) return; const o = F(G, e.f), quit = () => { e.ret = e.end = G.week; foeAdd(G, e, "ret"); };
    if (!o) { e.end = G.week; return; }
    if (o.retired) { quit(); e.rec = [o.w, o.l, o.d]; say(`${o.name}, ${e.bn}전 부상에서 돌아오지 못하고 은퇴했습니다.`, o.id); return; }
    e.L.forEach(i => { if (i.done) return; const now = o.inj.find(x => x.w === e.w && x.part === i.part && x.side === i.side); if (now) { i.now = now.weeks; return; } i.done = G.week; delete i.now; const was = (o.old || []).find(x => x.w === e.w && x.part === i.part && x.side === i.side); if (!was || !was.left) return; const lost = lostOf(i);
      i.left = was.left; foeAdd(G, e, "left"); const v1 = ovr(o); for (const k in i.left) o.at[k] -= i.left[k]; const v0 = ovr(o); for (const k in i.left) o.at[k] += i.left[k]; if (v0 > v1) i.ov = [v0, v1]; say(`${o.name}, ${i.n}. ${lost ? `되돌릴 수 없습니다. ${lost}` : "후유증이 평생 남습니다"}${Object.keys(i.left).length ? `. ${fxStr(i.left)}` : ""}`, o.id); });
    if (e.p > 0 && !e.dec && G.week >= e.due && !busy(G, o.id)) { e.dec = 1; if (rnd(G) * 100 < e.p) { vacate(G, o); o.retired = true; G.eye = (G.eye || []).filter(x => x.f !== o.id); G.offers = G.offers.filter(x => x.b !== o.id); e.rec = [o.w, o.l, o.d]; e.age = o.age; quit(); news(G, `${o.name}, 은퇴를 선언했습니다. ${e.bn}전이 마지막 경기로 남았습니다. ${o.w}승 ${o.l}패`, "은퇴", o.id); return; } }
    if (e.L.every(i => i.done) && G.week >= e.w + (e.ban || 0) && (e.dec || !(e.p > 0))) { e.end = G.week; if (e.wk >= 12 && !e.L.some(i => i.left)) say(`${j(o.name, "이/가")} ${G.week - e.w}주 만에 부상에서 돌아왔습니다.`, o.id); }
  });
}
/* 지금 몇 주 남았나 */
const foeLeft = (G, e) => e.end ? 0 : Math.max(0, e.w + (e.ban || 0) - G.week, ...e.L.map(i => i.done ? 0 : i.now ?? Math.max(1, e.w + i.tot - G.week)));
const foeMark = e => e.L.some(i => i.left);
