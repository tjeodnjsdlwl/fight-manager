/* 코치진, 상대 보고서, 캠프 작전 연습. 화면 없이도 돈다 */
/* 코치 능력 셋: 지도 = 훈련 효과, 눈 = 보고서가 맞을 확률, 작전 = 연습이 몸에 붙는 빠르기 */
const ROLES = {
  "타격 코치": { up: ["타격", "킥", "수비", "스파링"], d: "타격, 킥, 수비, 스파링 훈련" },
  "레슬링 코치": { up: ["레슬링"], d: "레슬링 훈련, 태클과 붙잡기 보고서" },
  "주짓수 코치": { up: ["주짓수"], d: "주짓수 훈련, 바닥 싸움 보고서" },
  "체력 코치": { up: ["체력", "감량"], d: "체력 훈련, 피로와 부상 줄이기" },
  "분석관": { up: ["영상 분석"], d: "상대 보고서를 빨리, 정확하게" }
};
const STAFF_MAX = [1, 3, 5, 5], SELF = { teach: 0, eye: 5, plan: 5 }; /* 코치가 없으면 감독이 직접 본다 */
const staffFix = G => { worldFix(G); if (!G.staff) G.staff = []; if (!G.mkt) freshStaff(G); return G; };
function makeCoach(G, role) {
  const q = 8.5 + G.fame / 13 + gauss(G) * 3, v = k => clamp(Math.round(q + gauss(G) * 4 + k), 4, 20), c = { id: G.nid++, name: randomName(G, rnd(G) < .15 && farTown(G)), role, age: ri(G, 34, 61), teach: v(0), eye: role === "분석관" ? Math.max(7, v(2.5)) : v(-1), plan: v(0) };
  c.pay = Math.round(2 + (c.teach ** 2 + c.eye ** 2 + c.plan ** 2) * .035); return c;
}
function freshStaff(G) { G.mkt = Object.keys(ROLES).flatMap(r => [makeCoach(G, r), ...(rnd(G) < .5 ? [makeCoach(G, r)] : [])]); G.mktW = G.week; }
const coachOf = (G, role) => (G.staff || []).find(c => c.role === role);
function hire(G, id) { const c = G.mkt.find(x => x.id === id); if (!c || !coachOf(G, c.role) && G.staff.length >= STAFF_MAX[G.lv]) return false; G.staff = G.staff.filter(x => x.role !== c.role); G.staff.push(c); c.w = G.week; c.hit = c.hit || [0, 0]; G.mkt = G.mkt.filter(x => x !== c); news(G, `${c.name}, ${G.gym}의 ${j(c.role, "이/가")} 되었습니다.`, "코치"); return true; }
function fire(G, id) { const c = G.staff.find(x => x.id === id); if (!c) return; G.staff = G.staff.filter(x => x !== c); news(G, `${c.role} ${j(c.name, "이/가")} 체육관을 떠났습니다.`, "코치"); }
const staffPay = G => (G.staff || []).reduce((a, c) => a + c.pay, 0);
/* 훈련 효과 배수: 지도 20이면 +30% */
const teachMul = (G, d) => { const c = (G.staff || []).find(c => ROLES[c.role].up.includes(d)); return (c ? 1 + c.teach * .015 : 1) * roomGrow(G, d); };
const bodyCoach = G => { const c = coachOf(G, "체력 코치"); const r = 1 - roomLv(G, "body") * .02; return c ? { risk: 1 - c.teach * .02, tire: (1 - c.teach * .008) * r } : { risk: 1, tire: r }; };
/* 연습은 가장 작전이 밝은 코치가 맡는다 */
const planCoach = G => (G.staff || []).reduce((a, c) => c.plan > (a || SELF).plan ? c : a, null);
/* 보고서는 그 분야에서 가장 눈 좋은 사람이 쓴다. 분석관이 아닌 코치는 자기 분야만 */
function eyeOf(G, field) { const L = (G.staff || []).filter(c => c.role === "분석관" || c.role === field); return L.reduce((a, c) => c.eye > a.eye ? c : a, { name: "감독 본인", ...SELF }); }
const sureOf = eye => clamp(Math.round(48 + eye * 2.4), 50, 96); /* 한 줄이 맞을 확률 % */

/* 선수마다 빈틈 두 개. 그 기술이 더 잘 들어간다 */
const HOLES = {
  "앞다리": { t: "앞다리를 잘 안 들어요", by: ["카프킥", "로킥", "오블리크 킥"], role: "타격 코치", at: "킥 체크" },
  "몸통": { t: "팔꿈치가 벌어져 몸통이 열려요", by: ["보디 잽", "보디 훅", "보디킥", "앞차기"], role: "타격 코치", at: "가드" },
  "옆머리": { t: "옆에서 오는 공격에 손이 늦어요", by: ["왼손 훅", "오른손 훅", "오버핸드", "하이킥", "백스핀 엘보"], role: "타격 코치", at: "가드" },
  "정면": { t: "고개가 가운데에 멈춰 있어요", by: ["잽", "스트레이트", "어퍼컷", "플라잉 니"], role: "타격 코치", at: "머리 움직임" },
  "태클": { t: "몸이 떠 있어 태클을 늦게 봐요", by: ["태클"], role: "레슬링 코치", at: "테이크다운 방어" },
  "붙잡힘": { t: "붙으면 머리를 내줘요", by: ["클린치", "니킥", "팔꿈치", "짧은 어퍼컷", "박치기"], role: "레슬링 코치", at: "클린치 싸움" }
};
const HOLE = 9;
const holesOf = f => f.holes || (f.holes = Object.keys(HOLES).map(k => [k, hash(f.id + "hole" + k) * 9 + (f.at[HOLES[k].at] - 10) * .6]).sort((a, b) => a[1] - b[1]).slice(0, 2).map(x => x[0]));
const patchOf = (f, k) => (f.patch && f.patch[k]) || 0;
/* 가장 자주 꺼내는 무기 하나 */
function weaponOf(f) {
  if (f.sp) return f.sp[0] === "싱글렉" ? "태클" : TECH[f.sp[0]] ? f.sp[0] : "태클"; const s = { f, s: Object.fromEntries(ATTRS.map(k => [k, attr(f, k, {})])), sp: null }, fv = BASE[baseOf(f)].fav;
  return ["스트레이트", hkT(f, "왼손 훅"), "오버핸드", "카프킥", "로킥", "보디킥", "보디 훅", "하이킥", "태클"].map(t => [t, (t === "태클" ? s.s["테이크다운"] : skillOf(s, t)) + ((fv[t] || (t === "태클" ? 1 : fv[TECH[t].use[0]])) - 1) * 5 + hash(f.id + t) * 3]).sort((a, b) => b[1] - a[1])[0][0];
}

/* 보고서: 쌓일수록 한 줄씩 늘어난다. 틀린 줄도 섞인다 */
const NOTE_AT = [15, 32, 50, 68, 84, 100];
const repOf = b => b.rep || (b.rep = { p: 0, n: [] });
const others = (L, not) => L.filter(x => !not.includes(x));
function addNote(G, o, R) {
  const k = ["무기", "구멍", "체력", "구멍", "바닥", "부상"][R.n.length]; if (!k) return; const field = k === "바닥" ? "주짓수 코치" : k === "체력" || k === "부상" ? "체력 코치" : "타격 코치";
  let who = eyeOf(G, field), v, real; const H = holesOf(o), said = R.n.filter(n => n.k === "구멍").map(n => n.v), lv = (x, a, c) => x <= a ? 0 : x >= c ? 2 : 1;
  if (k === "무기") real = weaponOf(o); if (k === "구멍") { real = others(H, said)[0] || others(H, [])[0]; who = eyeOf(G, HOLES[real].role); } if (k === "체력") real = lv(attr(o, "체력"), 8, 13); if (k === "바닥") real = lv(attr(o, "서브미션 방어"), 8, 13); if (k === "부상") real = Object.keys(o.weak || {})[0] || "";
  const sure = Math.min(98, sureOf(who.eye) + bossLv(G, "scout") * 4), right = rnd(G) * 100 < sure; v = real;
  if (!right) { if (k === "무기") v = pick(G, others(["스트레이트", "왼손 훅", "오버핸드", "카프킥", "보디킥", "하이킥", "태클"], [real])); if (k === "구멍") v = pick(G, others(Object.keys(HOLES), [...H, ...said])); if (k === "체력" || k === "바닥") v = pick(G, others([0, 1, 2], [real])); if (k === "부상") v = real ? "" : pick(G, ["무릎", "갈비", "어깨", "손"]); }
  R.n.push({ k, v, ok: v === real || k === "구멍" && H.includes(v), sure, by: who.name, cid: who.id || 0, rv: 0 });
}
function scoutUp(G, b, v) { const R = repOf(b), o = F(G, b.b); R.p = clamp(R.p + v, 0, 100); while (R.n.length < NOTE_AT.length && R.p >= NOTE_AT[R.n.length]) addNote(G, o, R); }
/* 한 주에 쌓이는 정도: 분석관 눈 + 영상 분석하는 날 */
const scoutRate = (G, f) => { const a = coachOf(G, "분석관"); return (8 + bossLv(G, "scout") * 5 + (a ? a.eye * 1.1 : 0) + f.plan.filter(d => d === "영상 분석").length * 7) * (1 + roomLv(G, "lab") * .1); };
const noteText = n => ({ "무기": () => `주 무기는 ${n.v}`, "구멍": () => HOLES[n.v].t, "체력": () => ["2라운드부터 눈에 띄게 지쳐요", "체력은 보통이에요", "끝까지 안 지쳐요"][n.v], "바닥": () => ["바닥에서 목과 팔을 쉽게 내줘요", "바닥 방어는 보통이에요", "바닥에서 잘 안 걸려요"][n.v], "부상": () => n.v ? `${j(n.v, "이/가")} 덜 나은 것 같아요` : "아픈 데는 없어 보여요" })[n.k]();

/* 작전 연습: 고른 기술, 상대 무기 막기, 우리 빈틈 메우기가 하루치 연습을 나눠 갖는다 */
const DRILL = "작전 연습";
const famOf = (f, t) => { /* 원래 나가는 쪽이 아니면 덜 익숙하다 */ if (TECH[t] && TECH[t].base) return offT(f, t) ? Math.round(famOf(f, TECH[t].base) * .8) : famOf(f, TECH[t].base); if (f.sp && (f.sp[0] === t || f.sp[0] === "싱글렉" && t === "태클")) return 100; const v = BASE[baseOf(f)].fav, T = TECH[t], b = clamp(Math.round(25 + ((v[t] || (T && v[T.use[0]]) || 1) - 1) * 40), 10, 50); return Math.max(b, (f.fam && f.fam[t]) || 0); };
const guardOfT = (f, t) => (f.def && f.def[t]) || 0;
function drillList(f) {
  const u = Object.entries(f.use || {}).filter(([t, v]) => v > 1 && famOf(f, t) < 100).map(([t]) => ["기술", t]), d = f.drill || {};
  return [...u, ...(d.guard || []).filter(t => guardOfT(f, t) < 100).map(t => ["막기", t]), ...(d.patch || []).filter(k => patchOf(f, k) < 100).map(k => ["빈틈", k]), ...(f.sets || []).map((c, i) => [c, i]).filter(([c]) => c.fam < 100 && !c.rest).map(([, i]) => ["콤보", i])];
}
/* 하루치 */
const drillDay = (G, f) => { const c = planCoach(G) || SELF; return campUp(f) * (1 + bossLv(G, "camp") * .15) * (17 + Math.max(c.plan, SELF.plan) * 1.1) * (.8 + attr(f, "작전 수행") * .02) * [.8, 1, 1.1, 1.2][f.force] * (f.fat > 85 ? .6 : f.fat > 70 ? .85 : f.fat > 50 ? .94 : 1); };
function practice(G, f) {
  const L = drillList(f); if (!L.length) return; const v = drillDay(G, f) / L.length;
  L.forEach(([k, t]) => { if (k === "기술") { f.fam = f.fam || {}; f.fam[t] = Math.min(100, famOf(f, t) + v); } if (k === "막기") { f.def = f.def || {}; f.def[t] = Math.min(100, guardOfT(f, t) + v); } if (k === "빈틈") { f.patch = f.patch || {}; f.patch[t] = Math.min(100, patchOf(f, t) + v * .7); } if (k === "콤보") { const c = f.sets[t]; c.fam = Math.min(100, c.fam + v * KB_EASE[c.C.length]); } });
}
/* 쉬면 조금씩 잊는다 */
function rust(f) { for (const k of ["fam", "def", "patch"]) if (f[k]) for (const t in f[k]) { f[k][t] -= k === "patch" ? 1 : 2; if (f[k][t] <= 0) delete f[k][t]; } (f.sets || []).forEach(c => c.fam = Math.max(10, c.fam - 2)); }
const practiceDays = f => f.plan.filter(d => d === DRILL).length;
function setPractice(G, f, n) {
  if (f.auto) { f.prac = n; replan(G, f); return; }
  const back = coachPlan(G, f).map(d => d === DRILL ? "스파링" : d); let c = practiceDays(f);
  for (let i = 5; i >= 0 && c > n; i--) if (f.plan[i] === DRILL) { f.plan[i] = back[i] === "휴식" ? "스파링" : back[i]; c--; }
  for (const skip of [["휴식", "감량", "영상 분석", DRILL], ["감량", DRILL]]) for (let i = 0; i < 6 && c < n; i++) if (!skip.includes(f.plan[i])) { f.plan[i] = DRILL; c++; }
}
/* 보고서를 믿고 짜 주는 캠프 */
function campAdvice(G, f, b) {
  const R = repOf(b), u = f.use = { ...(f.use || {}) }, s = { f, s: Object.fromEntries(ATTRS.map(k => [k, attr(f, k)])), sp: f.sp }, sk = t => t === "태클" ? s.s["테이크다운"] : t === "클린치" ? s.s["클린치 싸움"] : skillOf(s, t);
  for (const t in u) if (u[t] > 1 && famOf(f, t) < 100) u[t] = 1; let first = 3;
  R.n.filter(n => n.k === "구멍" && !n.bad).forEach(n => { const t = HOLES[n.v].by.filter(t => u[t] !== 0).sort((x, y) => sk(y) + famOf(f, y) * .06 - sk(x) - famOf(f, x) * .06)[0]; if (t) { u[t] = Math.max(u[t] || 1, first); first = 2; } });
  if (first === 3 && !f.sp) { const t = ["잽", "스트레이트", hkT(f, "왼손 훅"), "카프킥", "로킥", "보디킥", "태클"].sort((x, y) => sk(y) + famOf(f, y) * .08 - sk(x) - famOf(f, x) * .08)[0]; u[t] = 2; }
  const w = R.n.find(n => n.k === "무기"); f.drill = { guard: w ? [w.v] : [], patch: [holesOf(f).slice().sort((x, y) => patchOf(f, x) - patchOf(f, y))[0]] };
  if (!practiceDays(f)) setPractice(G, f, 2);
}
/* 한 주가 지날 때 */
function campWeek(G, f) { const b = G.books.find(b => b.a === f.id); if (b) scoutUp(G, b, scoutRate(G, f)); if (!practiceDays(f)) rust(f); (f.sets || []).forEach(c => c.old = Math.max(0, (c.old || 0) - .45)); }
/* 라운드가 끝나면 코치가 보고서를 눈으로 확인한다 */
function checkNotes(G, R, all) { const L = R.rep ? R.rep.n : [], out = []; const p = .3 + Math.max(SELF.eye, ...(G.staff || []).map(c => c.eye)) * .02; L.forEach(n => { if (!n.rv && (all || rnd(G) < p)) { n.rv = 1; n.bad = !n.ok; out.push(n); } }); return out; }
function gradeNotes(G, R) { if (!R.rep || R.graded) return; R.graded = 1; checkNotes(G, R, true); R.rep.n.forEach(n => { const c = (G.staff || []).find(c => c.id === n.cid); if (c) { c.hit = c.hit || [0, 0]; c.hit[1]++; if (n.ok) c.hit[0]++; } }); }
