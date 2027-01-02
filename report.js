/* 경기 뒤 분석 보고서와 경기 중 지시. 화면 없이도 돈다 */
/* 확률을 이룬 줄을 몇 가지 까닭으로 묶는다 */
const WHY = [["거리 조절", "거리 조절"], ["케이지 활용", "케이지 활용"], ["빈틈", "상대 빈틈"], ["캠프에서", "캠프 연습"], ["막기를 연습함", "상대의 대비"], ["특기를 연구함", "상대의 대비"], ["특기를 경계함", "상대의 대비"], ["특기 감각", "특기 감각"], ["특기를 노리는", "특기 감각"], ["섞어 쓰기", "섞어 쓰기"], ["체육관이 연구함", "상대의 대비"], [" - 상대 ", "기본 실력"], ["힘 차이", "기본 실력"], ["경기 운영과", "경기 운영"], ["작전:", "작전"], ["상대가 앞으로", "상대 작전"], ["상대가 조심함", "상대 작전"], ["상대 작전", "상대 작전"], ["킥을 경계함", "상대 작전"], ["리치", "리치 차이"], ["거리가 모자람", "거리 조절"], ["내 체력이", "지친 몸"], ["상대가 지침", "지친 상대"], ["코너의 외침", "외침"], ["미리 정한 작전", "미리 정한 작전"], ["콤비네이션 「", "내가 만든 연결"], ["연결을 읽힘", "내가 만든 연결"], ["연결이 ", "내가 만든 연결"], ["여러 번 봐서", "읽힘"], ["앞 타격이", "연결 공격"], ["머리를 막느라", "연결 공격"], ["아래를 의식해", "연결 공격"], ["주먹", "연결 공격"], ["카운터", "카운터"], ["흔들리는", "흔들린 상대"], ["몰림", "케이지 압박"], ["사우스포", "사우스포"], ["잽이 길목", "상대 잽"], ["올라운더라", "읽기 힘든 상대"]];
const whyOf = s => { const w = WHY.find(w => s.includes(w[0])); return w ? w[1] : null; };
function noteTry(a, t, p, L) { a.nTry = (a.nTry || 0) + 1; a.px = a.px || {}; a.px[t] = (a.px[t] || 0) + p; a.why = a.why || {}; L.forEach((l, i) => { const k = i && whyOf(l[0]); if (k) a.why[k] = (a.why[k] || 0) + l[1]; }); }
/* 라운드마다 쌓인 값을 적어 둔다 */
function roundLog(F) {
  F.rl = F.rl || []; F.rl.push(F.S.map(s => ({ d: Math.round(s.dealt), l: s.land, n: s.thrown, td: s.td, tt: s.tdTry, c: Math.round(s.ctrl), sta: Math.max(0, Math.round(s.sta)) })));
  F.calls = F.calls || []; F.E.filter(e => e.ord).forEach(e => F.calls.push({ rd: F.round, t: e.t, o: e.ord })); F.keys = F.keys || []; F.E.filter(e => e.big && !e.doc).forEach(e => F.keys.push({ r: F.round, t: e.t, who: e.who, x: e.txt, k: e.mv, tech: e.tech }));
  if (F.over && F.win >= 0) { const c = F.cards[0], pre = F.how === "판정" ? c.slice(0, -1) : c, d = pre.reduce((s, x) => s + x[0] - x[1], 0); F.back = pre.length > 0 && (F.win === 0 ? d < 0 : d > 0); }
}
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
/* 분석관이 좋을수록 더 많은 까닭을 찾아낸다 */
const reportDepth = G => { const a = coachOf(G, "분석관"); return a ? 3 + Math.floor(a.eye / 4) : 3; };
function fightReport(G, f, o, R, b) {
  const A = R.S[0], O = R.S[1], good = [], bad = [], fix = [], win = R.win === 0, add = (L, w, t) => L.push([w, t]), rl = R.rl || [], prev = [{ d: 0, l: 0, c: 0 }, { d: 0, l: 0, c: 0 }];
  const rounds = rl.map((r, i) => { const p = i ? rl[i - 1] : prev; return { d: [r[0].d - p[0].d, r[1].d - p[1].d], l: [r[0].l - p[0].l, r[1].l - p[1].l], sta: r[0].sta, card: R.cards[0][i] || null }; });
  /* 고른 작전이 통했나 */
  const plan = Object.entries(A.use).filter(([t, v]) => v > 1).map(([t, v]) => { const c = A.stat[t] || [0, 0]; return { t, use: v, n: c[0], hit: c[1], exp: c[0] && A.px && A.px[t] ? Math.round(A.px[t] / c[0]) : 0, fam: Math.round(famOf(f, t)) }; });
  plan.forEach(p => { if (!SHORT_T.includes(p.t) && p.n < 3) add(bad, 7, `${j(p.t, "을/를")} ${USE[p.use]}로 정했지만 ${p.n}번밖에 못 썼어요.`); else if (p.n >= 3) { const base = TECH[p.t] ? TECH[p.t].p : 33, r = pct(p.hit, p.n); if (r >= base + 6) add(good, 9 + p.n * .1, `${p.t} 작전이 통했어요. ${p.n}번 중 ${p.hit}번 (${r}%), 보통은 ${base}%예요.`); if (r <= base - 8) { add(bad, 9, `${p.t} 작전이 막혔어요. ${p.n}번 중 ${p.hit}번 (${r}%), 보통은 ${base}%예요.`); if (p.fam < 70) fix.push([8, { k: "day", d: DRILL, t: `${p.t} 익힘이 ${p.fam}%예요. 캠프에서 더 연습해요` }]); } } });
  /* 상대 빈틈을 노렸나, 우리 빈틈을 찔렸나 */
  const cnt = (S, k) => HOLES[k].by.reduce((s, t) => { const c = S.stat[t] || [0, 0]; return [s[0] + c[0], s[1] + c[1]]; }, [0, 0]);
  O.hole.forEach(k => { const [n, h] = cnt(A, k), by = HOLES[k].by.slice(0, 2).join(", "); if (n < 5) add(bad, 6, `상대의 진짜 빈틈은 「${HOLES[k].t}」였는데 ${n}번만 노렸어요. ${by}에 약해요.`); else if (h >= 4) add(good, 7 + h * .1, `상대 빈틈 「${HOLES[k].t}」를 ${h}번 찔렀어요.`); });
  A.hole.forEach(k => { const [n, h] = cnt(O, k); if (h >= 6) { add(bad, 6 + h * .15, `우리 빈틈 「${HOLES[k].t}」를 ${h}번 찔렸어요.`); fix.push([5 + h * .1, { k: "patch", v: k, t: `빈틈 메우기 연습: ${k}` }]); } else if (n >= 5 && h <= 2) add(good, 5, h ? `우리 빈틈을 노린 공격 ${n}번 중 ${h}번만 맞았어요.` : `우리 빈틈을 노린 공격 ${n}번을 모두 피했어요.`); });
  /* 흐름 */
  const last = rl[rl.length - 1] || prev, ac = pct(A.land, A.thrown), oc = pct(O.land, O.thrown);
  if (O.td >= 3) { add(bad, 7 + O.td * .4, `${O.tdTry}번 중 ${O.td}번 넘어졌고 ${Math.round(O.ctrl / 60 * 10) / 10}분 동안 깔려 있었어요.`); fix.push([7 + O.td * .3, { k: "day", d: "레슬링", t: "태클 막기가 급해요" }]); } else if (O.tdTry >= 4 && O.td <= 1) add(good, 7, `태클 ${O.tdTry}번 중 ${O.tdTry - O.td}번을 막았어요.`);
  if (A.td >= 3) add(good, 6 + A.td * .3, `${A.td}번 넘어뜨려 ${Math.round(A.ctrl / 60 * 10) / 10}분을 위에서 보냈어요.`);
  const legs = ["카프킥", "로킥", "오블리크 킥"].reduce((s, t) => s + (O.stat[t] || [0, 0])[1], 0); if (legs >= 7) { add(bad, 5 + legs * .2, `다리 차기를 ${legs}번 맞았어요. 킥 체크가 ${attr(f, "킥 체크")}예요.`); fix.push([4 + legs * .25, { k: "day", d: "수비", t: "킥 체크를 키워요" }]); } if (O.checked >= 3) add(good, 5 + O.checked * .3, `상대 킥을 ${O.checked}번 정강이로 막았어요.`); if (A.checked >= 3) add(bad, 5 + A.checked * .3, `우리 킥이 ${A.checked}번 막혀 다리만 상했어요. 상대 킥 체크가 ${attr(o, "킥 체크")}예요.`);
  const lowR = rounds.findIndex(r => r.sta < 45); if (lowR >= 0 && lowR < rounds.length) { add(bad, 6, `${lowR + 1}라운드에 체력이 ${rounds[lowR].sta}까지 떨어졌어요.`); fix.push([6, { k: "day", d: "체력", t: "후반 체력이 모자라요" }]); } else if (rounds.length >= 3 && rounds[rounds.length - 1].sta > 60) add(good, 4, `마지막까지 체력이 ${rounds[rounds.length - 1].sta} 남았어요.`);
  if (ac >= oc + 7) add(good, 6, `적중률이 ${ac}%로 상대(${oc}%)보다 높았어요.`); if (ac <= oc - 7) { add(bad, 6, `적중률이 ${ac}%로 상대(${oc}%)보다 낮았어요.`); fix.push([5, { k: "day", d: f.style.includes("그래플러") ? "타격" : f.sp ? "특기" : "타격", t: "정확도를 올려요" }]); }
  if (R.how === "서브미션" && !win && R.win >= 0) { add(bad, 10, `${R.by}에 걸려 끝났어요. 서브미션 방어가 ${attr(f, "서브미션 방어")}예요.`); fix.push([10, { k: "day", d: "주짓수", t: "조르기 방어를 배워요" }]); }
  if ((R.how === "KO" || R.how === "TKO") && R.win === 1) { add(bad, 10, `${R.by}에 무너졌어요. 그때까지 머리에 쌓인 충격이 ${Math.min(100, Math.round(A.head))}이었어요.`); fix.push([8, { k: "day", d: "수비", t: "맞지 않는 연습이 필요해요" }]); }
  if (win && R.how === "실격") add(good, 10, `상대가 ${j(R.by, "으로/로")} 실격했어요.`); else if (win && R.how !== "판정") add(good, 10, `${j(R.by, "으로/로")} ${R.round}라운드에 끝냈어요.`);
  const CA = R.calls || [], hitC = CA.filter(c => c.o.r && c.o.r.lv > 0), shook = CA.find(c => c.o.r && c.o.r.lv < 0); if (CA.length > 1 && hitC.length * 2 >= CA.length) add(good, 4 + hitC.length * .5, `외침과 작전 ${CA.length}번 중 ${hitC.length}번이 먹혔어요.`); if (shook) { const w = shook.o.r.L.filter(l => l[1] < 0).sort((x, y) => x[1] - y[1])[0]; add(bad, 6, `${shook.rd}라운드에 「${callName(shook.o)}」 때문에 흔들렸어요.${w ? ` ${w[0]}.` : ""}`); }
  const CS = (A.cbs || []).filter(c => c.n); CS.forEach(c => { if (c.full >= 2) add(good, 6 + c.full * .5, `「${c.nm}」 연결이 ${c.n}번 중 ${c.full}번 다 들어갔어요.`); if (c.rd >= 3 && c.rd * 3 >= c.n) add(bad, 6, `「${c.nm}」 연결을 ${c.rd}번 읽혔어요. 덜 쓰거나 새로 만들어 보세요.`); });
  if (R.studied && (A.stat[R.studied] || [0])[0] > 3) add(bad, 6, `상대 체육관이 우리 ${j(R.studied, "을/를")} 미리 연구해 왔어요. 다른 무기도 섞어 보세요.`);
  /* 적중률에 보탬이 된 까닭과 깎은 까닭 (한 번 공격할 때 평균 %) */
  const why = S => Object.entries(S.why || {}).map(([k, v]) => [k, Math.round(v / Math.max(1, S.nTry) * 10) / 10]).filter(x => Math.abs(x[1]) >= .4).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 7);
  /* 승부처 */
  const K = R.keys || [], W = R.win < 0 ? 0 : R.win, hard = K.find(k => k.k === "kd" || /휘청|풀렸/.test(k.x)), swing = rounds.map((r, i) => [i, W ? r.d[1] - r.d[0] : r.d[0] - r.d[1]]).sort((a, b) => b[1] - a[1])[0];
  const turn = hard ? { r: hard.r, t: hard.t, x: hard.x, us: hard.who === 0 } : swing && swing[1] > 6 ? { r: swing[0] + 1, x: `${swing[0] + 1}라운드에 ${R.win === 1 ? "상대가" : "우리가"} 충격 ${swing[1]}만큼 앞서며 흐름을 가져갔어요.`, us: !W } : { r: rounds.length, x: "끝까지 팽팽했어요. 작은 차이가 승부를 갈랐어요." };
  const st = Object.entries(A.stat).filter(([t]) => t !== "태클" || A.tdTry).sort((x, y) => y[1][0] - x[1][0]); f.main = st[0] ? st[0][0] : f.main; const D = reportDepth(G), cut = L => L.sort((a, b) => b[0] - a[0]).slice(0, Math.ceil(D / 2) + 1).map(x => x[1]);
  const hurt = Object.entries(O.stat).filter(([, c]) => c[1] > 1).sort((x, y) => y[1][1] - x[1][1]).slice(0, 3).map(([t, c]) => [t, c[0], c[1]]), seenD = new Set();
  return { o: o.id, n: o.name, w: G.week, r: R.win < 0 ? "무" : win ? "승" : "패", how: R.how, by: R.by, rd: R.round, title: !!b.title, rounds, plan, calls: CA.slice(0, 16).map(({ rd, t, o }) => ({ rd, t, o: { k: o.k, t: o.t, src: o.src, w: o.w, r: o.r && { lv: o.r.lv, n: o.r.n, L: o.r.L, t: o.r.t, got: o.r.got } } })), sets: CS.map(c => [c.nm, c.n, c.full, c.rd]), good: cut(good), bad: cut(bad), fix: fix.sort((x, y) => y[0] - x[0]).map(x => x[1]).filter(x => { const k = x.d || x.v; if (seenD.has(k)) return false; seenD.add(k); return true; }).slice(0, 3), ours: why(A), theirs: why(O), turn, hurt, depth: D, by2: (coachOf(G, "분석관") || {}).name || "" };
}
/* 보고서의 고칠 점을 훈련표에 넣는다 */
function fixDo(G, f, x) {
  if (x.k === "patch") { const d = f.drill = { guard: [], patch: [], ...(f.drill || {}) }; if (!d.patch.includes(x.v)) d.patch.push(x.v); if (!practiceDays(f)) setPractice(G, f, 1); return "작전 연습에 넣었어요"; }
  if (f.auto && (x.d === "특기" || TRAIN[x.d].up.length)) { const L = x.d === "특기" ? ["특기"] : TRAIN[x.d].up.slice(0, 3); const was = wantPut(f, L, 2), nm = k => k === "특기" ? f.sp[0] : k; f.planW = G.week; replan(G, f); return `${L.map(nm).join(", ")}에 ++를 찍었어요${was.length ? `. ${was.map(nm).join(", ")}의 표시는 뺐어요` : ""}`; }
  if (f.plan.includes(x.d)) { const c = {}; f.plan.forEach(d => c[d] = (c[d] || 0) + 1); if (c[x.d] >= 2) return `${x.d} 훈련이 이미 ${c[x.d]}일 있어요`; }
  const n = {}; f.plan.forEach(d => n[d] = (n[d] || 0) + 1); const i = [...f.plan.keys()].filter(i => f.plan[i] !== "휴식" && f.plan[i] !== x.d && f.plan[i] !== "감량").sort((a, b) => n[f.plan[b]] - n[f.plan[a]] || b - a)[0]; const k = i ?? 1, old = f.plan[k]; f.plan[k] = x.d; f.planW = G.week; return `${DAYS[k]}요일 ${j(old, "을/를")} ${j(x.d, "으로/로")} 바꿨어요`;
}

/* 라운드 시작 순간을 담아 두었다가, 지시가 나오면 같은 난수로 다시 돌린다. 지시 전까지는 똑같이 흘러간다 */
const KEEPREF = new Set(["f", "base", "fam", "patch", "def"]);
const saveRound = (G, F) => ({ seed: G.seed, F: { round: F.round, cards: structuredClone(F.cards), war: F.war, wow: F.wow, rl: structuredClone(F.rl || []), keys: [...(F.keys || [])], calls: [...(F.calls || [])], rdAt: undefined }, S: F.S.map(s => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, KEEPREF.has(k) || typeof v === "function" ? v : structuredClone(v)]))) });
function redoRound(G, F, sv) { G.seed = sv.seed; Object.assign(F, structuredClone(sv.F)); F.over = false; F.win = -1; F.how = F.by = ""; F.back = false; F.S.forEach((s, i) => { Object.keys(s).forEach(k => { if (!(k in sv.S[i])) delete s[k]; }); Object.entries(sv.S[i]).forEach(([k, v]) => s[k] = KEEPREF.has(k) || typeof v === "function" ? v : structuredClone(v)); }); F.orders.forEach(o => o.done = 0); return simRound(G, F); }
