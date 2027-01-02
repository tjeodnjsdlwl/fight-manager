/* 경기를 사실적으로: 경기 중 부상(부러진 손, 부은 눈), 라운드 사이 1분, 계체 다음 날 몸 불리기. 화면 없이도 돈다 */

/* ── 경기 중 부상 ── */
/* 팔꿈치를 뺀 주먹. 딱딱한 머리를 때리면 부러질 수 있다 */
const FISTS = ["잽", "스트레이트", "왼손 훅", "오른손 훅", "오버핸드", "어퍼컷", "보디 잽", "보디 훅", "짧은 어퍼컷"];
/* 때리는 쪽: 왼 / 오른 */
const armOf = (s, t) => t === "박치기" ? s.land % 2 ? "왼" : "오른" : sideOf(s.f, t);
const brokeOn = (s, t) => !!s.brk && FISTS.includes(baseT(t)) && armOf(s, t) === s.brk;
const BRK_POW = .4, SW1 = 25, SW2 = 45, EYE = ["왼눈", "오른눈"];
/* 다친 손은 절반만 쓴다. 다 빠지면 멀쩡한 쪽으로 */
function spare(G, a, C) {
  const L = C.filter(t => !TECH[t] || !brokeOn(a, t) || rnd(G) < .5); if (L.some(t => t !== "페인트")) return L;
  const K = ["잽", "스트레이트", "로킥", "앞차기"].filter(t => a.use[t] !== 0 && !brokeOn(a, t)); return [K.length ? pick(G, K) : C[C.length - 1]];
}
/* 머리에 주먹을 맞힌 뒤: 때린 손이 부러지는지 */
function handRisk(G, F, i, t, q, s) {
  const a = F.S[i]; if (a.brk || !FISTS.includes(baseT(t))) return; const arm = armOf(a, t);
  const p = .0016 * [0, .3, .5, 1, 1.8, 2.6][q] * (t === "잽" ? .35 : 1) * (.5 + a.f.hid["부상 위험"] * .05) * (.4 + a.s["펀치력"] * .055) * (1 + a.hands / 160) * ycX(F, "hand") * (a.f.weak && a.f.weak["손"] ? 1.6 : 1);
  if (rnd(G) >= p) return; a.brk = arm; const A = nm(a);
  snapIt(F, i, "손", arm, rnd(G) < .7 ? 1 : 2, s, t, pick(G, [`${A}, ${arm}손을 털어 냅니다. 이마를 때린 손이 부러진 것 같습니다!`, `${A}의 ${arm}손이 이마에 걸렸습니다! 얼굴을 찡그립니다. 손이 부러졌습니다!`]), { brk: i });
}
/* 눈 붓기. 오른손에 맞으면 왼눈이 붓는다. arm = 때린 쪽 */
function swell(F, v, arm, dmg, s) {
  const b = F.S[v], k = arm === "오른" ? 0 : 1, was = b.sw[k]; b.sw[k] = Math.min(100, was + dmg * .37 * clamp(1.5 - b.s["피부"] * .045, .5, 1.4));
  const n = was < SW2 && b.sw[k] >= SW2 ? 1 : was < SW1 && b.sw[k] >= SW1 ? 0 : -1; if (n < 0) return;
  say(F, 1 - v, "step", n ? `${nm(b)}의 ${EYE[k]}이 감겼습니다! 그쪽 주먹이 안 보입니다!` : `${nm(b)}의 ${EYE[k]}이 부어오릅니다.`, { big: n > 0, swl: v }, s + .08);
}
/* 부은 눈 쪽으로 들어오는 공격은 잘 안 보인다. 붓기 25 에서 +1, 60 이면 +8 */
const blind = (b, arm) => clamp((b.sw[arm === "오른" ? 0 : 1] - 20) * .2, 0, 8);
const eyeName = v => v >= SW2 ? "감김" : "부음";
const hurtList = s => [...(s.brk ? [`${s.brk}손 부러짐`] : []), ...(s.bone || []).filter(x => x.part !== "손").map(x => `${x.part === "갈비" ? "" : x.side + " "}${boneName(x)}`), ...(s.face || []).filter(x => x.g).map(x => `${x.side ? x.side + "쪽 " : ""}${boneName(x)}`), ...(s.sw || []).flatMap((v, k) => v >= SW1 ? [`${EYE[k]} ${eyeName(v)}`] : [])];

/* ── 라운드 사이 1분: 두 가지만 ── */
const cutKeep = (s, on) => s.cutman ? (on ? .5 : .75) : on ? .65 : .92;
const topEye = s => s.sw[0] >= s.sw[1] ? 0 : 1, rd = Math.round;
const CORNER = [
  { n: "숨을 고르게 한다", d: s => `체력 ${rd(s.sta)} → ${Math.min(100, rd(s.sta + 6))}`, w: s => (100 - s.sta) * .5, go: s => s.sta = Math.min(100, s.sta + 6) },
  { n: "상처를 누른다", d: s => s.cut < 1 ? "찢어진 곳 없음" : `출혈 ${rd(s.cut)} → ${rd(s.cut * cutKeep(s, 1))}`, w: s => s.cut > 6 ? s.cut * 1.7 : 0, go: () => { } },
  { n: "부은 눈에 얼음", d: s => { const k = topEye(s), v = s.sw[k]; return v < 5 ? "붓지 않음" : `${EYE[k]} 붓기 ${rd(v)} → ${rd(v * .5)}`; }, w: s => { const v = Math.max(...s.sw); return v > 16 ? v * 1.1 : 0; }, go: s => s.sw = s.sw.map(v => v * .5) },
  { n: "다리를 주무른다", d: s => s.leg < 3 ? "멀쩡함" : `다리 충격 ${rd(s.leg)} → ${rd(Math.max(0, s.leg - 15))}`, w: s => s.leg > 12 ? s.leg * .8 : 0, go: s => s.leg = Math.max(0, s.leg - 15) },
  { n: "작전을 길게 말한다", d: () => "다음 라운드 작전 수행 +4", w: () => 15, fx: { "작전 수행": 4 } },
  { n: "다그친다", d: () => "다음 라운드 투지 +3, 침착함 -1", w: s => s.kd ? 13 : 6, fx: { "투지": 3, "침착함": -1 } }
];
/* 코치가 권하는 두 가지. 상대 코너도 이렇게 고른다 */
const cornerMax = G => 2 + bossLv(G, "min"), cornerAuto = (s, n = 2) => CORNER.map((c, i) => [i, c.w(s)]).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]);
/* 말로 한 것은 한 라운드만 간다 */
function cornerDo(s) {
  if (s.lift) for (const k in s.lift) s.s[k] -= s.lift[k]; s.lift = {}; const L = s.corner || cornerAuto(s); s.corner = null; s.cut *= cutKeep(s, L.includes(1));
  L.forEach(i => { const c = CORNER[i]; if (c.go) c.go(s); for (const k in c.fx || {}) { const v = clamp(s.s[k] + c.fx[k], 1, 22) - s.s[k]; s.s[k] += v; s.lift[k] = (s.lift[k] || 0) + v; } });
}

/* ── 계체 다음 날 몸 불리기 ── */
const WATER = [
  { n: "천천히 채운다", r: .45, fx: { "발놀림": 1 }, say: "속이 편하고 발이 가벼워요" },
  { n: "넉넉히 채운다", r: .75, p: 8, fx: { "힘": 1 }, say: "보통 이렇게 해요" },
  { n: "한껏 채운다", r: 1, p: 25, fx: { "힘": 2, "클린치 싸움": 1, "발놀림": -1 }, say: "크고 무겁게 올라가요" }
];
const SICK = { "체력": -4, "집중력": -1 }, ROOM = 2;
const fxTxt = x => Object.entries(x).map(([k, v]) => `${k} ${v > 0 ? "+" : ""}${v}`).join(", ");
/* 저울에 선 몸무게와 되찾을 수 있는 양 */
const scaleKg = (f, miss) => miss ? f.kg : Math.min(limitOf(f), f.kg);
const waterKg = (f, w0, i) => +(w0 + Math.max(0, f.base - w0) * WATER[i].r).toFixed(1);
const sickP = (f, i, pen) => WATER[i].p ? Math.round(clamp(WATER[i].p + (11 - attr(f, "감량 능력")) * .8 + (pen || 0) * 3, 2, 60)) : 0;
/* 상대가 먼저 고른다 */
function waterFor(G, b) {
  if (b.water) return b.water; const f = F(G, b.a), o = F(G, b.b), a0 = scaleKg(f, b.miss), o0 = Math.min(limitOf(f), o.base), z = rnd(G) + (attr(o, "공격성") - 11) * .02, k = z < .25 ? 0 : z < .75 ? 1 : 2, can = o.base - o0 >= ROOM;
  return b.water = { a0, can: f.base - a0 >= ROOM, ka: can1(f, a0), kb: can ? waterKg(o, o0, k) : +o.base.toFixed(1), ko: can ? k : -1, os: can && rnd(G) * 100 < sickP(o, k), k: -1, sick: false };
}
const can1 = (f, w0) => +Math.max(w0, Math.min(f.base, w0 + 1)).toFixed(1);
function waterDo(G, b, i) {
  const w = waterFor(G, b), f = F(G, b.a); if (w.done) return w; w.done = 1; const m = b.mind = b.mind || { me: {}, op: {} }, add = (s, x) => { for (const k in x) m[s][k] = (m[s][k] || 0) + x[k]; };
  if (w.can) { w.k = i; w.ka = waterKg(f, w.a0, i); w.sick = rnd(G) * 100 < sickP(f, i, b.pen); add("me", WATER[i].fx); if (w.sick) add("me", SICK); }
  if (w.ko >= 0) add("op", WATER[w.ko].fx); if (w.os) add("op", SICK); return w;
}
/* 몸무게 차이가 때리는 충격에 주는 % */
const kgHit = (x, y) => Math.round((x - y) * 1.2);
