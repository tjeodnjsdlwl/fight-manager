/* 야차룰: 앙숙이 길에서 붙자고 한다. 글러브, 심판, 닥터, 시간제한이 없고 쓰러지거나 항복하면 끝. 화면 없이도 돈다.
   싸움 계산은 sim.js 를 그대로 쓰고, 길거리에서만 다른 것은 F.yc 가 있을 때만 켠다 */
const YC = {
  p: .05, cool: 30, gap: 5, /* 한 선수에게 도전장이 오는 확률(주), 다음까지 쉬는 주, 체육관 전체로 쉬는 주 */
  max: 1200, cut: 3, face: 2.8, hand: 4.5, butt: 2.2, arm: 1.1, /* 가장 오래 끄는 초, 맨주먹의 배수: 찢어짐, 얼굴 뼈, 손뼈, 박치기 버릇, 특성 */ up: .58, /* 링이라면 가벼웠을 부상이 한 단계 커질 확률 */
  no: [4, 6], mul: 1.3, fine: 300, ban: 12, spon: 30, pop: 8, fol: .15, fame: 3, cow: [15, 20], wins: 3
};
/* w 부딪히는 곳, out 몸이 갈 수 있는 넓이, wall 벽에 박을 때 배수, floor 바닥 배수, cam 들킬 확률 %, go 거는 말 */
const YC_AT = [
  { n: "밤 뒷골목", w: "담벼락", f: "아스팔트", out: 2.75, wall: 1.3, floor: 1, cam: 32, t: "좁아서 벽에 자주 몰려요", go: "밤 11시, 시장 뒷골목. 혼자 와라." },
  { n: "지하 주차장", w: "기둥", f: "시멘트", out: 3.5, wall: 1.1, floor: 1.6, cam: 52, t: "시멘트 바닥이라 넘어지면 가장 위험해요", go: "지하 3층 주차장. 글러브는 두고 와." },
  { n: "다리 밑 강변", w: "교각", f: "콘크리트", out: 3.98, wall: 1, floor: .8, cam: 20, t: "넓고 사람이 없어서 가장 오래 싸워요", go: "다리 밑으로 나와. 말릴 사람 없는 데서 하자." }
];
/* 세 번 이기면 붙는 특성. 타고나는 기질을 뽑을 때는 나오지 않게 목록에서는 숨긴다 */
const YC_TRAIT = "길거리 싸움꾼";
Object.defineProperty(TRAITS, YC_TRAIT, { value: { t: "투지 +1 / 맨손 싸움에서 피해 +10%", mod: { "투지": 1 } }, enumerable: false });
const ycX = (F, k) => F.yc ? YC[k] : 1, ycArm = (F, a) => F.yc && a.f.tm.includes(YC_TRAIT) ? YC.arm : 1;

/* ── 싸움 계산 ── 쉬는 시간 없이 끝날 때까지 한 번에. 장소마다 벽까지의 거리가 다르다 */
function ycRun(G, F, run) {
  const at = YC_AT[F.yc.at], was = [FEN.mid, FEN.out]; RS = YC.max; FEN.out = at.out; FEN.mid = at.out - .34; RK = was[1] / at.out;
  try { return run(); } finally { RS = RS0; [FEN.mid, FEN.out] = was; RK = 1; }
}
/* 심판과 케이지가 나오는 말을 길거리 말로 */
const YC_SAY = [
  [/움직임이 없자 심판이 두 선수를 떼어 가운데로 보냅니다\./, "둘 다 지쳐서 서로 밀치고 떨어집니다."], [/움직임이 없자 심판이 두 선수를 떼어 놓습니다\./, "둘 다 지쳐서 서로 밀치고 떨어집니다."],
  [/심판이 떼어 냅니다\./, "그제야 팔을 풉니다."], [/심판이 (바로 |뛰어들어 )?말립니다([!.])/g, "더는 못 싸웁니다$2"], [/심판이 뛰어듭니다!/, "싸움이 끝났습니다!"], [/심판이 경기를 끝냅니다!/, "더는 못 싸웁니다!"], [/심판이 급히 경기를 멈춥니다!/, "앞이 안 보입니다!"], [/심판이 상처를 살핍니다\./, "말릴 사람이 없습니다."],
  [/매트에 떨어집니다!/, "바닥에 떨어집니다!"], [/마우스피스를 고쳐 뭅니다\./, "피를 뱉어 냅니다."], [/관중이 일어섭니다!/, "그대로 몰아칩니다!"], [/경기 끝!/g, "싸움 끝!"]
];
const ycTxt = (F, t) => { if (!/심판|케이지|매트|마우스|관중|경기/.test(t)) return t; for (const [a, b] of YC_SAY) t = t.replace(a, b); return t.replace(/케이지/g, YC_AT[F.yc.at].w); };
const ycRows = (F, L) => L && L.map(l => /케이지(에|를)/.test(l[0]) ? [l[0].replace(/케이지(에|를)/, YC_AT[F.yc.at].w + "$1"), l[1]] : l);

/* 얼마나 아픈가, 얼마나 버티나. 아픔이 버티는 힘을 넘으면 스스로 그만하자고 한다 */
const YC_GRIT = { "사생결단": 16, "백절불굴": 10, "안하무인": 7, "금강불괴": 4, "천하태평": -5, "전전긍긍": -14 };
const ycPain = s => Math.min(110, s.head) * .46 + Math.min(110, s.body) * .4 + Math.min(110, s.leg) * .3 + Math.min(90, s.cut) * .24 + Math.max(0, 55 - s.sta) * .5 + (s.bone || []).reduce((n, x) => n + 9 * x.g, 0) + (s.face || []).reduce((n, x) => n + 7 * x.g, 0);
const ycGrit = s => 36 + s.s["투지"] * 2.7 + s.f.tm.reduce((n, t) => n + (YC_GRIT[t] || 0), 0);
function ycTick(G, F) {
  const y = F.yc; if (F.s < y.next) return false; y.next = F.s + 1; F.S.forEach((s, i) => { if (s.sta < 12) y.low[i]++; });
  if (F.s < 10 || F.path || F.g && F.g.out) return false; const last = F.s > RS - 6, D = F.S.map(s => ycPain(s) - ycGrit(s));
  for (const i of D[0] >= D[1] ? [0, 1] : [1, 0]) { const p = last ? 100 : clamp(D[i] * .55, 0, 30); if (p > 0 && rnd(G) * 100 < p) { ycQuit(G, F, i); return true; } } return false;
}
function ycQuit(G, F, i) {
  const o = 1 - i, B = nm(F.S[i]), s = F.s; F.q = []; finish(F, o, "항복", "항복");
  if (F.g) { const up = F.g.top === i; act(F, s + 1.1, F.g.top, "rise", {}); return say(F, o, "ko", up ? `위에 있던 ${j(B, "이/가")} 먼저 손을 듭니다. 더는 못 싸우겠답니다! 항복입니다!` : `${j(B, "이/가")} 바닥을 두드립니다. "그만, 그만!" 항복입니다!`, { big: true, quit: i }, s + .2); }
  if (F.cl) { act(F, s, o, "break", { pair: 1 }); F.cl = null; } act(F, s + .5, i, "docStand"); act(F, s + 1.1, o, "cheer");
  say(F, o, "ko", pick(G, [`${B}, 두 손을 들고 물러섭니다. "내가 졌다." 항복입니다!`, `${j(B, "이/가")} 고개를 젓습니다. 더는 못 싸우겠답니다! 항복입니다!`]), { big: true, quit: i }, s + .3);
}
/* 넘어지면 머리를 바닥에 찧는다. 태클을 건 쪽도 무릎이 까진다 */
function ycFall(G, F, w, s) {
  if (!F.yc || F.over) return; const v = 1 - w, a = F.S[w], b = F.S[v], at = YC_AT[F.yc.at], u = rnd(G), d = (1.6 + u * u * 10) * (.7 + a.s["힘"] * .03) * at.floor * ycArm(F, a) / (.62 + b.s["맷집"] * .038), B = nm(b), kp = clamp((d - 7.5) * 6 * (1 + b.head / 70), 0, 65); F.yc.knee[w]++; if (d < 4.5) { b.head += d * .5; a.dealt += d * .5; return; }
  b.head += d * .85; a.dealt += d; b.sta -= d * .3; F.yc.skull[v] = Math.max(F.yc.skull[v], d); surge(F, w, d); const D = Math.round(d * 10) / 10, x = { big: true, dmg: D, area: "머리", tech: "바닥" };
  if (d > 7 && rnd(G) < .3) bleed(F, v, d * 1.6, s + .1);
  if (rnd(G) * 100 < kp || b.head >= 110) { F.q = []; F.s = s + .8; act(F, s + 1.6, w, "rise", {}); finish(F, w, "KO", "바닥"); return say(F, w, "ko", `${B}의 뒤통수가 ${at.f} 바닥에 그대로 부딪힙니다! 일어나지 못합니다! 싸움 끝!`, { ...x, ko: kp }, s + .3); }
  say(F, w, "step", d > 7 ? `쿵! ${B}의 뒤통수가 ${at.f} 바닥에 부딪힙니다! 머리 충격 +${D}` : `${B}, 딱딱한 바닥에 머리를 찧습니다. 머리 충격 +${D}`, x, s + .3);
}
/* 벽에 밀어 박기 */
function ycSlam(G, F, w, s, again) {
  const v = 1 - w, a = F.S[w], b = F.S[v], at = YC_AT[F.yc.at], A = nm(a), B = nm(b), d = (1.5 + rnd(G) * 4.6 + a.s["힘"] * .14) * at.wall * (.72 + a.sta / 360) * ycArm(F, a) / (.62 + b.s["맷집"] * .038), D = Math.round(d * 10) / 10, kp = clamp((d - 7.5) * 5 * (1 + b.head / 70), 0, 50), x = { big: d > 5, dmg: D, area: "머리", tech: "벽에 밀어 박기" };
  F.yc.slam[w]++; b.head += d * .5; b.body += d * .4; b.sta -= 1 + d * .25; a.sta -= .5; a.dealt += d; surge(F, w, d); act(F, s, w, "wSlam", { pair: 1, at: s + .12, part: "몸통", f: clamp(d / 6, .4, 1.3) }); if (d > 5 && rnd(G) < .25) bleed(F, v, d * 2, s + .15);
  if (rnd(G) * 100 < kp || b.head >= 110) { F.q = []; F.cl = null; F.s = s + .2; act(F, s + .75, v, "koS"); act(F, s + 1.9, w, "cheer"); finish(F, w, "KO", "벽에 밀어 박기"); return say(F, w, "ko", `${j(A, "이/가")} ${j(B, "을/를")} ${at.w}에 들이받습니다! ${B}, 그대로 미끄러져 내립니다! 싸움 끝!`, { ...x, big: true, ko: kp }, s + .15); }
  say(F, w, "step", again ? pick(G, [`다시 쿵! ${j(A, "이/가")} ${j(B, "을/를")} ${at.w}에 또 박습니다! 머리 충격 +${D}`, `${A}, 멱살을 잡고 ${at.w}에 한 번 더! 머리 충격 +${D}`]) : `${j(A, "이/가")} ${j(B, "을/를")} ${at.w}에 밀어 박습니다! 쿵! 머리 충격 +${D}`, x, s + .15);
}
/* 낭심 차기와 눈 찌르기. 거칠고 밀리는 선수일수록 꺼낸다 */
const ycFoulP = (F, a, b) => clamp(.012 + (a.s["공격성"] - 8) * .0032 + (a.head - b.head) * .0006 + (a.f.tm.includes("안하무인") ? .018 : 0) + (a.f.tm.includes("사생결단") ? .01 : 0) - (a.f.tm.includes("천하태평") ? .015 : 0), .004, .07) * (F.yc.foul[F.S.indexOf(a)] > 2 ? .3 : 1);
function ycFoul(G, F, i) {
  const a = F.S[i], b = F.S[1 - i], A = nm(a), B = nm(b), low = rnd(G) < .6, t = low ? "낭심 차기" : "눈 찌르기", h = low ? .34 : .2, s = F.s + h + .02, sk = low ? "킥 정확도" : "펀치 정확도", df = low ? "거리 조절" : "머리 움직임", L = [["기본 적중률", low ? 46 : 42], [`${sk} ${a.s[sk]} - 상대 ${df} ${b.s[df]}`, (a.s[sk] - b.s[df]) * 1.6]]; if (F.yc.foul[i]) L.push(["한 번 당해서 조심함", -8 * F.yc.foul[i]]); gasL(L, b, GAS.pound);
  const p = clamp(L.reduce((n, l) => n + l[1], 0), 8, 80), ok = rnd(G) * 100 < p, x = { tech: t, p, L }, clip = low ? "teep" : "jab"; F.yc.foul[i]++; a.busy = s + .5; a.cd = .8 + rnd(G); a.sta -= .5;
  if (!ok) { act(F, F.s, i, clip, { miss: 1, off: 1 }); act(F, s - .14, 1 - i, low ? "back" : "lean", { lo: 1 }); return say(F, i, "step", low ? `${j(A, "이/가")} 낭심을 노리고 찹니다! ${j(B, "이/가")} 겨우 피합니다.` : `${j(A, "이/가")} 손가락을 세워 눈을 노립니다! 빗나갑니다.`, { ...x, miss: true }, s); }
  a.land++; a.thrown++; act(F, F.s, i, clip, { at: s, part: low ? "몸통" : "머리", f: .7 }); act(F, s, 1 - i, low ? "foldB" : "reelL");
  if (low) { const d = 4 + a.s["킥력"] * .2; b.body += d; b.sta -= 7; b.rock = Math.max(b.rock, s + 2.4); b.busy = s + 1.1; a.dealt += d; F.yc.groin[1 - i]++; surge(F, i, 10); say(F, i, "bodyk", `${A}의 발이 낭심에 꽂힙니다! ${B}, 숨도 못 쉬고 몸을 접습니다! 체력 -7`, { ...x, big: true, dmg: Math.round(d * 10) / 10, area: "몸통" }, s); }
  else { const k = rnd(G) < .5 ? 0 : 1, sd = ["왼", "오른"][k]; b.sw[k] = Math.min(100, b.sw[k] + 34); b.rock = Math.max(b.rock, s + 1.6); b.busy = s + .8; F.yc.eye[1 - i] = sd; surge(F, i, 8); if (!faceAt(b, "눈") && rnd(G) < .55) (b.face = b.face || []).push({ part: "눈", side: sd, g: rnd(G) < .07 ? 1 : 0 }); say(F, i, "jab", `${j(A, "이/가")} ${B}의 ${sd}쪽 눈을 찌릅니다! 앞이 안 보입니다!`, { ...x, big: true, area: "머리" }, s); }
  F.S[1 - i].seq = (F.S[1 - i].seq || 0) + 1; a.cd = .25;
}
const ycNew = at => ({ at, next: 1, low: [0, 0], skull: [0, 0], knee: [0, 0], slam: [0, 0], foul: [0, 0], groin: [0, 0], eye: ["", ""] });

/* ── 싸운 뒤의 진단 ── 링에서 쓰는 진단에 길거리에서만 생기는 부상을 더한다. i = 누구의 몸인지 */
function ycDiag(G, f, R, i) {
  const y = R.yc, s = R.S[i], M = i ? R : { ...R, S: [R.S[1], R.S[0]], win: R.win < 0 ? -1 : 1 - R.win }, L = foeDiag(G, f, M), at = YC_AT[y.at], risk = (.6 + f.hid["부상 위험"] * .04) * hurtMul(f);
  const put = (part, g, why, side) => { if (L.length > 4 || L.some(x => x.part === part)) return; const x = makeInjury(G, f, part, g, why, side); if (g) x.af = Math.min(90, Math.round(x.af * FOE_AF + 2)); if (lostOf(x)) x.af = 100; x.tot = x.weeks; L.push(x); }, p = (v, fn) => { if (rnd(G) < v * risk) fn(rnd(G)); };
  p(Math.min(.42, s.hands / 110), u => put("손", u < .45 ? 1 : 0, `글러브 없이 주먹을 ${s.hands}번 냄`)); if (y.skull[i]) p(clamp((y.skull[i] - 3) / 13, .05, .7), u => put(u < .3 ? "두개골" : "머리", u < .3 ? (u < .03 ? 1 : 0) : u < .7 ? 0 : 1, `${at.f} 바닥에 머리를 찧음`));
  if (y.knee[i]) p(.16 * Math.min(3, y.knee[i]), u => put("무릎", u < .12 ? 1 : 0, `${at.f} 바닥에 무릎을 찧음`)); if (y.slam[1 - i]) p(.14 * Math.min(4, y.slam[1 - i]), u => put(u < .5 ? "갈비" : "어깨", u < .16 ? 1 : 0, `${at.w}에 ${y.slam[1 - i]}번 박힘`));
  if (s.cut > 8) p(clamp(s.cut / 60, .1, .8), u => put("눈가", s.cut > 30 ? 1 : 0, `맨주먹에 찢어짐, 출혈 ${Math.round(s.cut)}`)); if (s.head > 28) p((s.head - 15) / 120, u => put("코", u < .45 ? 1 : 0, "맨주먹에 코를 맞음")); if (y.low[i] > 8) p(clamp(y.low[i] / 70, 0, .7), u => put(u < .4 ? "내장" : "머리", u > .85 ? 1 : 0, `지친 채로 ${y.low[i] * CLK}초를 더 싸움`));
  if (!L.length && rnd(G) < .4) put(s.hands > 12 ? "손" : "눈가", 0, s.hands > 12 ? `글러브 없이 주먹을 ${s.hands}번 냄` : "맨주먹에 맞음");
  /* 말릴 사람도 지혈할 사람도 없어서 링보다 크게 다친다 */
  L.forEach((x, n) => { if (x.g > 1 || x.part === "후두부" || rnd(G) >= YC.up * (x.part === "정강이" || x.part === "눈" ? .35 : 1)) return; const z = makeInjury(G, f, x.part, x.g + 1, x.why, x.side); z.af = lostOf(z) ? 100 : Math.min(90, Math.round(z.af * FOE_AF + 2)); z.tot = z.weeks; if (x.eye) z.eye = x.eye; L[n] = z; });
  const fix = i ? [[/^$/, ""]] : [[/상대|우리/g, m => m === "상대" ? "우리" : "상대"], [/(\d+번) 맞힘/g, "$1 맞음"]]; L.forEach(x => { for (const [a, b] of fix) x.why = x.why.replace(a, b); x.why = x.why.replace(/경기 중에/g, "싸우다가"); }); return L.sort((a, b) => b.weeks - a.weeks);
}

/* ── 도전장 ── 앙숙이 있는 선수에게 한 해에 한 번쯤. SNS에서 서로 도발했으면 두 배로 잦다 */
const ycFoe = (f, o) => !!o && (o.dare === f.id || o.rival && f.hist.some(h => h.id === o.id));
const ycFit = (G, f) => f.age >= 18 && !f.retired && !f.inj.some(i => i.weeks > 0) && !busy(G, f.id) && !banned(G, f) && !koBan(G, f) && !f.abroad && !f.bow;
const ycFoes = (G, f) => G.fs.filter(o => !o.mine && ycFoe(f, o) && ycFit(G, o) && Math.abs(o.base - f.base) < 9);
const ycRate = (f, o, G) => YC.p * (o.dare === f.id || G.week - (f.talkW ?? -99) < 10 ? 2 : 1);
function streetWeek(G) {
  if (G.ask.some(a => a.k === "street") || G.week - (G.ycW ?? -99) < YC.gap) return;
  for (const f of mine(G)) {
    if (!ycFit(G, f) || G.week - (f.ycW ?? f.joined) < (f.ycW == null ? 8 : YC.cool)) continue; const L = ycFoes(G, f).sort((a, b) => (b.dare === f.id) - (a.dare === f.id) || Math.abs(a.elo - f.elo) - Math.abs(b.elo - f.elo)), o = L[0]; if (!o || hash(`${G.week}w${f.id}_${o.id}yc${G.gym}`) >= ycRate(f, o, G)) continue;
    f.ycW = G.ycW = G.week; G.ask.push({ k: "street", f: f.id, o: o.id, at: Math.floor(hash(`${G.week}a${f.id}at${G.gym}street`) * 2.999), pot: ycPot(f, o, G) }); return;
  }
}
/* 판돈 만원: 유명할수록 크다. 50만원에서 500만원 */
const ycPot = (f, o, G) => clamp(Math.round((50 + (f.pop + o.pop) * 2.2 + (f.org + o.org) * 40 + hash(`${G.week}p${f.id}pot${G.gym}street`) * 60) / 10) * 10, 50, 500);
/* 이길 확률 %: 링의 승률에 길거리에서 통하는 능력을 더한다. 투지, 맷집, 힘, 클린치 타격이 좋으면 오르고 판정으로 이기던 선수는 내린다 */
const YC_KEY = [["투지", .05], ["맷집", .05], ["힘", .03], ["클린치 타격", .03]];
function ycWhy(f, o) {
  const p0 = clamp(100 / (1 + Math.exp(-.86 * (power(f) - power(o)))), 3, 97), lg = p => Math.log(p / (100 - p)), L = [["링에서 붙으면", Math.round(p0)]]; let x = lg(p0);
  for (const [k, w] of YC_KEY) { const was = 100 / (1 + Math.exp(-x)); x += (attr(f, k) - attr(o, k)) * w; L.push([`${k} ${attr(f, k)} 대 ${attr(o, k)}`, 100 / (1 + Math.exp(-x)) - was]); }
  if (f.tm.includes(YC_TRAIT)) { const was = 100 / (1 + Math.exp(-x)); x += .25; L.push([`특성 ${YC_TRAIT}`, 100 / (1 + Math.exp(-x)) - was]); } return { p: Math.round(clamp(100 / (1 + Math.exp(-x)), 3, 97)), L };
}
/* 크게 다칠 확률 %. 3,000번 싸워 잰 값에 맞췄다 */
const ycHurtP = (f, p, at) => Math.round(clamp(92 - (p - 50) * .12 - (attr(f, "맷집") - 10) * .5 + [0, 2, -2][at] + (hurtMul(f) - 1) * 20, 60, 98));
/* 말려도 몰래 나갈 확률 % */
const ycSneak = f => Math.round(clamp(24 + (attr(f, "공격성") - 10) * 3 + (attr(f, "투지") - 10) * 2 - (f.trust - 50) * .35 + (f.tm.includes("사생결단") ? 12 : 0) + (f.tm.includes("안하무인") ? 10 : 0) - (f.tm.includes("천하태평") ? 14 : 0) - (f.tm.includes("전전긍긍") ? 14 : 0), 4, 85));
/* 링에서 하자고 하면 받을 확률 %. 질 것 같은 상대일수록, 단체가 같을수록 잘 받는다 */
const ycRing = (f, o, G) => Math.round(clamp(30 + (ycWhy(o, f).p - 50) * .3 + (o.org === f.org ? 12 : 0) + (wcOf(o) === wcOf(f) ? 6 : 0) + G.fame * .1, 8, 80));
/* 감독의 결정. 0 보낸다, 1 말린다, 2 링에서 하자고 한다 → 싸우러 나가면 "go", 아니면 결과 글 */
function streetDo(G, a, v) {
  const f = F(G, a.f), o = F(G, a.o);
  if (v === 0) { a.go = 1; f.trust = clamp(f.trust + 3, 0, 100); return "go"; }
  if (v === 2) {
    if (rnd(G) * 100 < ycRing(f, o, G)) { const pay = Math.round(purseOf(G, f, o, false) * YC.mul / 10) * 10, wk = G.week + ri(G, 6, 8), week = f.org === 2 ? evUp(wk) : wk; accept(G, { a: f.id, b: o.id, week, show: pay, win: pay, until: G.week + 1, org: f.org, tag: "라이벌", ...(f.org === 2 ? { far: evCity(week) } : {}) }); return `${j(o.name, "이/가")} 받아들였어요. ${dateStr(week)}에 링에서 붙어요`; }
    f.pop = clamp(f.pop - 2, 0, 100); news(G, `${o.name}, 링에서 붙자는 ${f.name} 측의 말을 비웃었습니다. "겁먹었네."`, "경기", f.id); return "상대가 비웃었어요. 인기 -2";
  }
  f.pop = clamp(f.pop - YC.no[0], 0, 100); f.morale = clamp(f.morale - YC.no[1], 0, 100); if (rnd(G) * 100 < ycSneak(f)) { a.go = 2; f.trust = clamp(f.trust - 4, 0, 100); return "go"; }
  news(G, `${f.name}, ${o.name}의 길거리 도전을 받지 않았습니다.`, "경기", f.id); return `${j(f.name, "을/를")} 말렸어요. 인기 -${YC.no[0]}, 사기 -${YC.no[1]}`;
}
/* 싸움 한 판. 같은 도전장은 몇 번을 다시 열어도 같은 싸움 */
function streetFight(G, a, rec) { const seed = G.seed; G.seed = Math.floor(hash(`${G.week}f${a.f}_${a.o}_${a.pot}fight${G.gym}`) * 2147483000) + 1; const R = newFight(G, F(G, a.f), F(G, a.o), { yc: a.at }); R.rec = !!rec; R.orders = []; R.edge = 0; simRound(G, R); G.seed = seed; return R; }

/* ── 정산 ── */
function streetEnd(G, a, R) {
  const f = F(G, a.f), o = F(G, a.o), at = YC_AT[a.at], w = R.win === 0, rows = [], g = gymOf(G, o), S = { w, from: folOf(f), rows, at };
  rows.push([w ? "판돈을 땀" : "판돈을 잃음", w ? a.pot : -a.pot]); f.yc = f.yc || { w: 0, l: 0 }; f.yc[w ? "w" : "l"]++; f.yc.n = o.name; f.yc.at = G.week; f.ycW = G.week;
  const koed = headKO(R); if (koed) (w ? o : f).koW = G.week; f.kd += R.S[0].kd; o.kd += R.S[1].kd; f.fat = clamp(f.fat + 35, 0, 100);
  f.pop = clamp(f.pop + (w ? YC.pop : -3), 0, 100); S.pop = w ? YC.pop : -3; addFol(f, w ? YC.fol : .05, 30); S.to = f.fol; f.morale = clamp(f.morale + (w ? 12 : -14), 0, 100);
  if (w) { o.cow = f.id; S.cow = 1; } o.rival = true; o.dare = f.id; o.know = Math.max(o.know, 60); if (g) g.heat = clamp(g.heat + 12, 0, 100);
  if (f.yc.w >= YC.wins && !f.tm.includes(YC_TRAIT)) { f.tm.push(YC_TRAIT); S.trait = 1; news(G, `${f.name}, 길거리 싸움 ${f.yc.w}승. 「${YC_TRAIT}」라고 불립니다. 투지 +1`, "성장", f.id); }
  /* 협회 */ S.cam = at.cam; if (rnd(G) * 100 < at.cam) { S.hit = 1; f.ban = Math.max(f.ban || 0, G.week + YC.ban); rows.push(["협회 벌금", -YC.fine]); G.fame = clamp(G.fame - YC.fame, 0, 100); const D = dealsOf(f); if (D.length && rnd(G) * 100 < YC.spon) { const d = D.slice().sort((x, y) => y.pay - x.pay)[0]; f.deals = D.filter(x => x !== d); S.spon = d.b; } }
  rows.forEach(r => G.money += r[1]);
  S.foe = foeHurt(G, f, o, R); S.inj = ycDiag(G, f, R, 0); S.inj.forEach(i => { i.by = o.name; const n = sameAt(f, i); if (n >= 0) f.inj[n] = i; else f.inj.push(i); G.ask.push({ k: "care", f: f.id, i: n >= 0 ? n : f.inj.length - 1 }); });
  news(G, `${f.name}, ${at.n}에서 ${o.name}과 맨손으로 붙어 ${w ? "이겼" : "졌"}다는 소문이 돕니다.`.replace(/^(.*?에서 )(.*?)과 /, (_, x, n) => x + j(n, "과/와") + " "), "경기", f.id); S.nape = napeAfter(G, f, o, R); if (S.hit) news(G, `${f.name}의 길거리 싸움 영상이 협회에 들어갔습니다. 벌금 ${won(YC.fine)}, 출전 정지 ${YC.ban}주${S.spon ? ", 후원 한 곳이 계약을 끊었습니다" : ""}`, "경기", f.id);
  { const v = voices(G, [f.id, o.id])[0]; if (v) post(G, { k: "글", au: authorOf(v), like: likesOf(G, v), t: w ? `어젯밤 ${at.n.replace("밤 ", "")} 영상 봤냐. ${f.name}, 맨손이 더 무섭다.` : `${f.name}, 어젯밤 ${at.n.replace("밤 ", "")}에서 맞고 들어갔다던데 진짜냐.` }); } return S;
}
/* 길거리에서 진 상대는 다음 링 경기에서 기가 죽어 있다 */
function ycCow(R) { const s = R.S[1]; R.cow = 1; s.mo = -YC.cow[1]; [["투지", 14], ["집중력", 18], ["순발력", 26]].forEach(([k, d]) => s.s[k] = Math.max(1, s.s[k] - Math.round(YC.cow[0] / d))); }
