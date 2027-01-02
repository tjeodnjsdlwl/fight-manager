/* 경기 규칙을 사실적으로: KO 뒤 회복, 심판 세 명의 눈, 주심, 조르기 버티기, 막판 30초, 경기 중 뼈와 근육 부상. 화면 없이도 돈다 */

/* ── KO로 진 뒤 ── 의사가 9주(60일 남짓) 막고, 1년 안에는 또 쓰러지기 쉽다. 반년이 지나면 줄기 시작해 1년이면 원래대로 */
const KO_BAN = 9, KO_YEAR = 52, KO_MORE = 15;
/* 머리를 맞고 진 경기만 */
const headKO = R => R.how === "KO" || R.how === "TKO" && ["파운딩", "팔꿈치", "박치기"].includes(R.by);
/* koGo: 감독이 의사 말을 어기고 내보내기로 한 KO */
const koBan = (G, f) => f.koW == null || f.koGo === f.koW ? 0 : Math.max(0, f.koW + KO_BAN - G.week);
/* 쉬는 주만 적던 저장(koBan · koHurt)을 KO 주로 바꾼다 */
const koFix = G => { G.fs.forEach(f => { const e = f.koBan || f.koHurt; if (f.koW == null && e) { f.koW = e - KO_BAN; if (!f.koBan) f.koGo = f.koW; } delete f.koBan; delete f.koHurt; }); return G; };
const koGo = (G, f) => { f.koGo = f.koW; G.offers = G.offers.filter(o => o.a !== f.id); makeOffers(G); };
const koMore = (f, wk) => f.koW == null || wk < f.koW ? 0 : Math.round(KO_MORE * clamp((KO_YEAR - (wk - f.koW)) / (KO_YEAR / 2), 0, 1));

/* ── 심판과 주심 ── */
const JUDGE = [
  { n: "준 충격을 크게 봐요", s: "준 충격", w: 4 },
  { n: "눌러 둔 시간을 크게 봐요", s: "누르기", w: 3 },
  { n: "앞으로 나가는 쪽을 좋아해요", s: "앞으로 나가기", w: 3 }
];
const REF = [
  { n: "빨리 말리는 주심", d: "쓰러졌을 때 버틸 확률 -8%, 대신 크게 다칠 일이 적어요", sv: -8, st: 1.3, hurt: -.15, w: 3 },
  { n: "보통 주심", d: "특별한 버릇이 없어요", sv: 0, st: 1, hurt: 0, w: 4 },
  { n: "오래 지켜보는 주심", d: "쓰러졌을 때 버틸 확률 +8%, 대신 더 맞아서 크게 다칠 수 있어요", sv: 8, st: .72, hurt: .15, w: 3 }
];
const drawOf = (G, L) => { let q = rnd(G) * L.reduce((s, x) => s + x.w, 0); return L.findIndex(x => (q -= x.w) <= 0); };
const crewOf = G => ({ j: [0, 1, 2].map(() => Math.max(0, drawOf(G, JUDGE))), r: Math.max(0, drawOf(G, REF)) });
const refOf = F => REF[F.crew ? F.crew.r : 1];
/* 라운드 시작 때의 값. 이 라운드에 준 충격과 눌러 둔 시간을 재려고 둔다 */
const markRound = s => { s.r0 = [s.dealt, s.ctrl]; s.fwd = 0; s.rush = 0; };
/* 한 심판이 본 두 선수의 점수 */
/* [경기 전체 인상, 크게 보는 것 하나의 크기]. 한 라운드 평균이 셋 다 비슷하게 107점쯤 나온다 */
const JW = [[.35, 1.15], [.68, .5], [.68, .75]];
function judgeSee(F, k) { return F.S.map(s => s.pts * JW[k][0] + (k === 0 ? s.dealt - s.r0[0] : k === 1 ? s.ctrl - s.r0[1] : s.fwd) * JW[k][1]); }

/* ── 막판 30초 ── 선수가 성격대로 하거나 감독이 정해 준다 */
const LATE = ["선수에게 맡김", "몰아치기", "아끼기"], LATE_S = 15, LATE_STA = 5;
const lateP = s => s.late === 1 ? 1 : s.late === 2 || s.sta < 25 ? 0 : clamp(.22 + (s.s["공격성"] - 10) * .05 + (s.s["투지"] - 10) * .03, .04, .8);
function lateTick(G, F) {
  if (F.lateR === F.round || F.s < RS - LATE_S || F.s < F.hold) return; F.lateR = F.round;
  F.S.forEach((s, i) => { if (rnd(G) >= lateP(s) || F.s < s.rock) return; s.rush = 1; s.p30 = s.pts; s.sta = Math.max(0, s.sta - LATE_STA); s.cd = Math.min(s.cd, .4); });
  const L = F.S.filter(s => s.rush); if (L.length) say(F, F.S.indexOf(L[0]), "step", L.length > 1 ? "막판 30초! 두 선수 모두 몰아칩니다!" : pick(G, [`막판 30초! ${j(nm(L[0]), "이/가")} 몰아칩니다!`, `${nm(L[0])}, 라운드를 가져가려고 마지막 힘을 쏟습니다!`]), { late: 1 });
}
/* 심판은 마지막 장면을 잘 기억한다 */
const lateEnd = F => F.S.forEach(s => { if (s.rush) s.pts += 2 + (s.pts - s.p30) * .5; });

/* ── 경기 중 뼈, 근육 부상 ── */
const leadOf = s => s.f.st === "사우스포" ? "오른" : "왼";
const boneAt = (s, part) => (s.bone || []).find(x => x.part === part);
const boneName = x => INJURY[x.part].g[x.g][0];
const BONE_KIND = { "정강이": "뼈", "손": "뼈", "갈비": "뼈", "무릎": "인대", "팔꿈치": "인대", "종아리": "근육" };
/* who = 부러뜨린 쪽, v = 다친 쪽. at 은 부딪친 순간 */
function snapIt(F, v, part, side, g, s, by, txt, x = {}) { F.S[v].bone.push({ part, side, g }); say(F, 1 - v, "step", txt, { big: true, bone: { v, part, side, g }, at: s, tech: by, ...x }, s + .08); }
/* 부러져서 못 싸우면 그 자리에서 끝 */
function snapEnd(F, v, s, by) { const x = by === "정강이 골절" && boneAt(F.S[v], "정강이"); if (x) { /* 꺾인 다리를 딛으려다 주저앉는다 */ act(F, s + .5, v, x.side === leadOf(F.S[v]) ? "shinL" : "shinR"); act(F, s + 2.2, 1 - v, "cheer"); finish(F, 1 - v, "TKO", by); F.s = s + .5; return; } act(F, s + .05, v, "koS"); act(F, s + 1, 1 - v, "cheer"); finish(F, 1 - v, "TKO", by); F.s = s; }
/* 정강이로 받아 냈을 때 찬 쪽의 정강이. 이미 다리를 다친 채 찼을 때만 상한다. 쌓인 데미지가 클수록, 세게 찰수록 잘 부러지고,
   금이 간 다리로 또 차다 막히면 완전히 부러진다. 끝나면 참. SHIN = [부러지기 시작하는 다리 데미지, 기본 확률, 금 간 다리의 배수] */
const SHIN = [20, .014, 5], shinP = (a, hurt) => a.leg < SHIN[0] ? 0 : clamp(SHIN[1] * hurt * (.3 + (a.leg - SHIN[0]) / 28) * (boneAt(a, "정강이") ? SHIN[2] : 1), 0, .5);
function shinRisk(G, F, i, t, hurt, s) {
  const a = F.S[i], was = boneAt(a, "정강이"); if (was && was.g > 1) return false; const side = was ? was.side : armOf(a, t), p = shinP(a, hurt) * (.5 + a.f.hid["부상 위험"] * .05) * (a.f.weak && a.f.weak["정강이"] ? 1.6 : 1); if (rnd(G) >= p) return false;
  const A = nm(a), lg = Math.round(a.leg), end = !!was || rnd(G) < clamp(.15 + (a.leg - SHIN[0]) * .007, .15, .6); a.leg = Math.max(a.leg, Math.min(108, a.leg + 16)); if (was) a.bone = a.bone.filter(x => x !== was);
  snapIt(F, i, "정강이", side, end ? 2 : 1, s, t, end ? was ? `금이 간 ${side} 다리로 또 찼습니다! 체크에 걸려 ${A}의 정강이가 부러졌습니다! 심판이 바로 말립니다!` : `다친 다리로 찬 킥이 체크에 걸렸습니다! ${A}의 ${side} 정강이가 부러졌습니다! 심판이 바로 말립니다!` : `데미지가 ${lg}까지 쌓인 다리로 찼다가 막혔습니다! ${A}, ${side} 정강이에 금이 간 것 같습니다!`, end ? { mv: "ko", stop: 1 } : {}); if (end) snapEnd(F, i, s, "정강이 골절"); else act(F, s + .42, i, "buckle"); return end;
}
/* 다리와 몸통을 맞은 쪽. 끝나면 참 */
function hitRisk(G, F, i, t, q, s) {
  const v = 1 - i, b = F.S[v], B = nm(b), side = leadOf(b), w = k => (.5 + b.f.hid["부상 위험"] * .05) * (b.f.weak && b.f.weak[k] ? 1.6 : 1) * (1 + BX(F.S[i], "bone") / 100); if (q < 4) return false;
  const t0 = baseT(t); if (t0 === "오블리크 킥" && !boneAt(b, "무릎") && rnd(G) < (q === 5 ? .075 : .03) * w("무릎")) {
    const end = rnd(G) < .22; b.leg = Math.min(108, b.leg + 20); snapIt(F, v, "무릎", side, end ? 2 : 1, s, t, end ? `${B}의 ${side} 무릎이 뒤로 꺾였습니다! 일어서지 못합니다. 경기 끝!` : `${B}의 ${side} 무릎이 꺾입니다! 안쪽이 상한 것 같습니다.`, end ? { mv: "ko", stop: 1 } : {}); if (end) snapEnd(F, v, s, "무릎 부상"); return end;
  }
  if (t0 === "카프킥" && b.leg > 28 && !boneAt(b, "종아리") && rnd(G) < .045 * w("종아리")) { b.leg = Math.min(108, b.leg + 12); snapIt(F, v, "종아리", side, 1, s, t, `${B}, ${side} 종아리를 붙잡습니다! 근육이 찢어진 것 같습니다!`); }
  if (["보디킥", "니킥", "보디 훅"].includes(t0) && q === 5 && b.body > 14 && !boneAt(b, "갈비") && rnd(G) < .05 * w("갈비")) { b.body += 6; b.sta = Math.max(0, b.sta - 8); snapIt(F, v, "갈비", /* 마주 서 있어서 왼손발은 상대 오른쪽에 닿는다 */ armOf(F.S[i], t) === "왼" ? "오른" : "왼", 2, s, t, `${B}, 옆구리를 감쌉니다! 갈비뼈가 부러진 것 같습니다!`); }
  return false;
}

/* ── 얼굴과 머리의 부상 ── 센 정타가 얼굴에 들어갔을 때. 확률은 정타 한 번에 %, 경기는 눈이 터졌을 때만 멈춘다 */
const FACE_P = { "코": 1.15, "치아": .9, "턱": .34, "눈": .26 }, FACE_X = { "팔꿈치": 1.5, "박치기": 2, "하이킥": 1.6, "백스핀 엘보": 2.2, "플라잉 니": 2.4, "사커킥": 2.2, "뛰어 밟기": 2.4, "니킥": 1.5 };
/* 닥터가 들어와 살펴보는 부상과, 보고 나서 경기를 멈출 확률 % (단계마다) */
const DOC_SEE = { "눈": [0, 55, 100], "턱": [0, 0, 40], "코": [0, 0, 15], "치아": [0, 0, 5] }, DOC_SAY = { "눈": ["", "눈앞에 손가락을 펴 보이며 몇 개로 보이는지 묻습니다.", "눈꺼풀을 들어 보고는 바로 고개를 젓습니다."], "턱": ["", "", "턱을 잡고 입을 다물어 보라고 합니다."], "코": ["", "", "코를 만져 보며 숨이 쉬어지는지 묻습니다."], "치아": ["", "", "입을 벌려 빠진 이가 목에 걸리지 않았는지 봅니다."] };
const faceAt = (s, part) => (s.face || []).find(x => x.part === part);
function faceRisk(G, F, i, t, dmg, s) {
  const v = 1 - i, b = F.S[v], B = nm(b), m = (FACE_X[baseT(t)] || 1) * clamp(dmg / 7, .6, 1.8) * (.5 + b.f.hid["부상 위험"] * .05) * (1 - BX(b, "heal") / 100) * (1 + BX(F.S[i], "bone") / 100) * ycX(F, "face"), z = rnd(G) * 100; let q = z;
  const part = Object.keys(FACE_P).find(k => (q -= FACE_P[k] * m) <= 0); if (!part || faceAt(b, part)) return false;
  const u = rnd(G), side = (TECH[t] ? armOf(F.S[i], t) : rnd(G) < .5 ? "왼" : "오른") === "왼" ? "오른" : "왼", g = part === "눈" ? u < .04 ? 2 : u < .2 ? 1 : 0 : part === "코" ? u < .1 ? 2 : 1 : part === "치아" ? u < .15 ? 2 : u < .75 ? 1 : 0 : u < .45 ? 2 : 1;
  (b.face = b.face || []).push({ part, side: part === "눈" ? side : "", g }); if (BX(F.S[i], "bone")) { b.sta = Math.max(0, b.sta - 8); b.head += 5; } const put = (txt, x = {}) => say(F, i, "step", txt, { big: true, face: { v, part, g }, tech: t, ...x }, s + .08);
  if (part === "코") { b.cut += 4; b.sta = Math.max(0, b.sta - 4); put(g > 1 ? `${B}의 코가 완전히 주저앉았습니다! 숨을 입으로 쉽니다!` : `${B}의 코뼈가 부러진 것 같습니다! 코피가 쏟아집니다!`); }
  if (part === "치아") put(g > 1 ? `${B}의 이가 여러 개 튀어나옵니다! 매트에 떨어집니다!` : g ? `${B}의 앞니가 부러졌습니다! 마우스피스를 고쳐 뭅니다.` : `${B}, 입을 감쌉니다. 앞니에 금이 간 것 같습니다.`);
  if (part === "턱") { b.head += 6; put(g > 1 ? `${B}의 턱이 부러진 것 같습니다! 입을 다물지 못합니다!` : `${B}의 턱이 옆으로 빠졌습니다! 손으로 밀어 맞춥니다.`); }
  if (part === "눈") { b.sw[side === "왼" ? 0 : 1] = Math.max(b.sw[side === "왼" ? 0 : 1], g ? 90 : 30); put(g > 1 ? `${B}의 ${side}쪽 눈이 터졌습니다! 심판이 급히 경기를 멈춥니다!` : g ? `${B}, ${side}쪽 눈앞이 번쩍한 뒤 잘 안 보인다고 합니다!` : `${B}, ${side}쪽 눈을 비빕니다. 눈이 긁혔습니다.`); }
  if (DOC_SEE[part][g] && !b.docF) b.docF = { part, g, side: part === "눈" ? side + "쪽 " : "", s };
  return false;
}
/* 경기가 끝난 뒤의 진단. 경기 중에 드러난 것은 그대로, 나머지는 쌓인 충격으로. put(곳, 단계, 까닭, 쪽) */
const FACE_WHY = { "코": "경기 중에 코를 맞아 부러짐", "치아": "경기 중에 입을 맞음", "턱": "경기 중에 턱을 맞음", "눈": "경기 중에 눈을 맞음" };
function moreHurt(G, f, s, a, R, koed, risk, put) {
  (s.face || []).forEach(x => put(x.part, x.g, FACE_WHY[x.part], x.side)); const t = R.by, big = FACE_X[baseT(t)] || (t === "파운딩" ? 1.2 : 1), p = (v, fn) => { if (rnd(G) < v * risk) fn(rnd(G)); };
  const head = koed && ((TECH[t] || {}).a === "머리" || t === "파운딩"), by = `${t} ${R.how}`;
  if (head) { p(.035 * big, u => put("두개골", u < .1 ? 2 : u < .4 ? 1 : 0, by)); if (!faceAt(s, "턱")) p(.05 * big, u => put("턱", u < .2 ? 2 : u < .5 ? 1 : 0, by)); p(.02, u => put("목", u < .06 ? 2 : u < .3 ? 1 : 0, "쓰러지며 목이 꺾임")); }
  if (!faceAt(s, "코") && s.head > 35) p((s.head - 30) / 500, () => put("코", 0, `머리 충격 ${Math.round(Math.min(100, s.head))}`)); if (s.head > 50) p(.02, () => put("귀", 1, "귀 쪽을 세게 맞음"));
  if (s.body > 30) p((s.body - 20) / 420, u => put("내장", u < .05 ? 2 : u < .3 ? 1 : 0, `몸통 충격 ${Math.round(Math.min(100, s.body))}`));
  if (a.ctrl > 90) p(.05, u => put("귀", u < .12 ? 2 : 0, `${Math.floor(a.ctrl / 60)}분 ${Math.round(a.ctrl % 60)}초 동안 깔려 있었음`)); if (a.td > 2) p(.03, u => put("목", u < .15 ? 1 : 0, `${a.td}번 넘어감`)); p(.015, u => put("발목", u < .08 ? 2 : u < .3 ? 1 : 0, "경기 중에 발목이 비틀림"));
}

/* ── 조르기 버티기 ── 투지가 높으면 탭을 치지 않는다. 빠져나올 틈은 10% 남짓, 못 빠져나오면 관절이 상하거나 정신을 잃는다 */
const HOLD_P = 10, JOINT = { "암바": "팔꿈치", "힐훅": "무릎" };
const holdP = s => clamp((s.s["투지"] - 12) * .12, 0, .75);
const holdOut = s => clamp(HOLD_P + (s.s["서브미션 방어"] - 10) * .6, 5, 16);
/* 돌려주는 값: 0 탭, 1 버텨서 빠져나옴, 2 버티다 끝남 */
const holdTry = (G, s) => rnd(G) >= holdP(s) ? 0 : rnd(G) * 100 < holdOut(s) ? 1 : 2;
/* 버티다 끝난 조르기: 관절기는 뼈와 인대가 상하고, 목조르기는 정신을 잃는다 */
function holdEnd(G, F, i, name, base, mv) {
  const v = 1 - i, b = F.S[v], B = nm(b), A = nm(F.S[i]), part = JOINT[name], x = { ...base, big: true, tap: true };
  if (!part) return say(F, i, mv, `${j(B, "이/가")} 끝까지 탭을 치지 않다가 정신을 잃었습니다! 심판이 떼어 냅니다. ${A}의 ${name}!`, { ...x, held: 2 }, F.s);
  const side = part === "무릎" ? leadOf(b) : leadOf(b) === "왼" ? "오른" : "왼"; snapIt(F, v, part, side, rnd(G) < .6 ? 1 : 2, F.s, name, `${j(B, "이/가")} 탭을 치지 않습니다! ${side} ${part}에서 소리가 났습니다! 심판이 말립니다. ${A}의 ${name}!`, { ...x, mv, held: 2 });
}
const BONE_WHY = { "손": "경기 중에 이마를 때려 부러짐", "정강이": "내 킥이 상대 정강이에 막힘", "무릎": "경기 중에 무릎이 꺾임", "종아리": "카프킥을 맞고 찢어짐", "갈비": "몸통에 정타를 맞고 부러짐", "팔꿈치": "암바에 걸리고도 버팀" };

/* ── 가드 내구도 0~100. 막을수록 깎이고 가드 능력이 높으면 덜 깎인다. 떨어지면 더 맞고 더 아프다. 0 이 되면 잠깐 활짝 열린다 ── */
const GD = { at: 65, hit: .17, pow: .002, open: 2.5, openHit: 12, up: 15, rest: .22, back: 28, k: 1.15 };
const gdOf = s => s.gd ?? 100, gdLow = s => Math.max(0, GD.at - gdOf(s));
/* 덜 막아서 더 맞는 %p */
const gdHit = (s, t) => gdLow(s) * GD.hit + (t < (s.gdOpen || 0) ? GD.openHit : 0);
/* 막은 팔이 받는 충격. w = 기술 세기, part = 얼마나 정통으로 막았나 */
function gdWear(G, F, i, by, w, part, at) {
  const s = F.S[i], a = F.S[by], was = gdOf(s); s.gd = Math.max(0, was - (1.6 + w * 1.15) * part * GD.k * (.6 + ((a.s["힘"] || 10)) * .04) / Math.pow(Math.max(4, s.s["가드"]) / 10, 1.4) * (1 + gasOf(s) * GAS.wear)); s.gdAt = at;
  if (was > 0 && s.gd <= 0) { s.gdOpen = at + GD.open; s.gdN = (s.gdN || 0) + 1; say(F, by, "step", pick(G, [`${nm(s)}의 가드가 무너집니다! 팔을 못 올립니다!`, `계속 막던 ${nm(s)}, 두 팔이 내려갑니다! 가드가 뚫렸습니다!`]), { big: false, gd: i }, at + .02); }
}
/* 안 맞고 있으면 조금씩, 쉬는 시간에는 크게 돌아온다 */
const gdRest = (s, t, dt) => { if (s.gdOpen && t >= s.gdOpen) { s.gdOpen = 0; s.gd = Math.max(gdOf(s), GD.up); } if (t - (s.gdAt ?? -9) > 1.5 && gdOf(s) < 100) s.gd = Math.min(100, gdOf(s) + GD.rest * (.7 + s.s["회복력"] * .03) * (1 - gasOf(s)) * (s.calm > t ? s.calmG : 1) * dt); };
const gdRound = s => { s.gd = Math.min(100, gdOf(s) + GD.back + s.s["회복력"] * 1.2); s.gdAt = -9; s.gdOpen = 0; };

/* ── 닿는 거리에서는 둘 다 가만히 있지 않는다. at 초 안에 치거나, 붙잡거나, 빠지거나, 옆으로 돈다. 무엇을 할지는 선수 성격과 특기대로 ── */
const NEAR = { gap: 1.45, at: .25, hit: .4, on: 1 };
function nearStep(G, F) {
  if (!NEAR.on) return; const S = F.S, g = gapF(F), last = F.nearG ?? 9, idle = g < NEAR.gap && !F.q.length && S.every(s => F.s >= s.busy);
  if (!idle || Math.abs(g - last) > .16) { F.nearG = g; F.nearT = F.s; return; } if (F.s - (F.nearT ?? F.s) < NEAR.at) return;
  /* 먼저 움직이는 쪽: 공격성과 순발력이 높을수록 */
  const w = S.map(s => Math.max(1, s.s["공격성"] + s.s["순발력"] * .5 - (F.s < s.rock ? 12 : 0))), i = rnd(G) * (w[0] + w[1]) < w[0] ? 0 : 1, a = S[i], b = S[1 - i], A = a.s, foot = A["발놀림"];
  const M = a.base.mv, W = { hit: F.s < a.rock ? 0 : (2 + A["공격성"] * .22) * (.5 + a.sta / 200) * NEAR.hit, out: (2.2 + foot * .12 + (F.s < a.rock ? 6 : 0) + (a.sta < 40 ? 2 : 0)) * M[1], side: (1.6 + foot * .16) * M[2] };
  let q = rnd(G) * (W.hit + W.out + W.side), k = "side"; for (const n in W) { q -= W[n]; if (q <= 0) { k = n; break; } }
  F.nearG = g; F.nearT = F.s; const t = F.s + .8 + rnd(G) * .5; if (k === "hit") { a.cd = 0; a.go = true; return; }
  if (k === "out") { a.in = { k: "out", until: t }; a.slip = t; if (rnd(G) < .5) b.in = { k: b.s["공격성"] > 11 ? "in" : "L", until: t }; return; }
  const d = rnd(G) < .5 ? "L" : "R"; a.in = { k: d, until: t }; a.slip = t; b.in = { k: rnd(G) < .5 ? "out" : d, until: t };
}

/* ── 바닥난 체력. 30 아래부터 급격히 무너진다. gasOf 는 0(멀쩡)~1(체력 0) ── */
const GAS = { at: 30, hit: 15, td: 44, cl: 25, blk: .45, wear: .9, rate: .5, dmg: .22, move: .3, up: 15, pound: 12, sub: 12, ko: .25 };
const gasOf = s => clamp((GAS.at - s.sta) / GAS.at, 0, 1), GAS_N = "상대 체력이 바닥남";
const gasL = (L, b, v) => { const w = gasOf(b) * v; if (w >= 1) L.push([GAS_N, w]); };
const gasSay = (G, F) => F.S.forEach((s, i) => { if (s.gasN || s.sta > 12 || F.g || F.cl || F.q.length) return; s.gasN = 1; say(F, i, "step", pick(G, [`${nm(s)}, 숨이 턱까지 찼습니다! 두 손이 내려갑니다!`, `${j(nm(s), "이/가")} 입을 벌리고 숨을 몰아쉽니다. 다리가 안 움직입니다!`]), { gas: i }); });

/* ── 다친 몸이 기술에 미치는 영향. 값은 0(멀쩡)~1(가장 나쁨), HB 는 가장 나쁠 때의 크기(%p 또는 비율) ── */
const HB = { on: .82, tdA: 26, tdD: 20, kick: 9, kickD: .28, kickU: .55, punchD: .12, up: 11, clL: 12, burn: .4, rest: .5, open: 7, aim: 9, ctr: .4, grip: 14, slip: 5, rib: 8, combo: .3 };
const legBad = s => HB.on * clamp((s.leg - 12) / 80 + (boneAt(s, "무릎") ? .4 : 0) + (boneAt(s, "정강이") ? .3 : 0) + (boneAt(s, "종아리") ? .15 : 0), 0, 1);
const bodyBad = s => HB.on * clamp((s.body - 10) / 65 + (boneAt(s, "갈비") ? .35 : 0), 0, 1), breathBad = s => faceAt(s, "코") ? .15 * faceAt(s, "코").g : 0; /* 코가 부러지면 쉬는 시간에 숨이 덜 돌아온다 */
const headBad = s => HB.on * clamp((s.head - 35) / 65 + (faceAt(s, "턱") ? .2 : 0), 0, 1);
const gripBad = s => HB.on * clamp((s.brk ? .65 : 0) + (boneAt(s, "팔꿈치") ? .65 : 0), 0, 1);
const badL = (L, n, v) => { if (Math.abs(v) >= 1) L.push([n, v]); };
/* 넘어뜨리기: 파고드는 힘은 다리에서, 잡는 힘은 손에서 */
function tdBad(L, a, b, k = 1) { badL(L, "내 다리를 다쳐 파고들지 못함", -legBad(a) * HB.tdA * k); badL(L, "내 손이나 팔을 다쳐 못 잡음", -gripBad(a) * HB.grip * k); badL(L, "내 갈비가 아파 못 밀어붙임", -bodyBad(a) * HB.rib * k); badL(L, "상대 다리를 다쳐 못 버팀", legBad(b) * HB.tdD * k); }
/* 때리기 */
function hitBad(L, a, b, T, cl) { if (T.use[0] === "발") badL(L, "내 다리를 다쳐 킥이 흔들림", -legBad(a) * HB.kick); badL(L, "머리가 멍해 조준이 흔들림", -headBad(a) * HB.aim); if (T.a === "머리" && !cl) badL(L, "상대가 몸통을 감싸느라 머리가 빔", bodyBad(b) * HB.open); }
/* 때리는 힘: 킥은 다리로 딛고, 주먹도 다리에서 올라온다 */
const powBad = (s, kick) => 1 - legBad(s) * (kick ? HB.kickD : HB.punchD);
/* 조르기 */
function subBad(L, a, b) { badL(L, "내 손이나 팔을 다쳐 못 조임", -gripBad(a) * HB.grip); badL(L, "피 때문에 미끄러움", -HB.on * clamp((a.cut + b.cut - 20) / 80, 0, 1) * HB.slip); badL(L, "상대 갈비가 아픔", bodyBad(b) * HB.rib); }
/* 연타: 이어서 칠수록 숨이 찬다. n 번째 타격은 (1 + n × .3)배 */
const comboCost = n => 1 + n * HB.combo;
