/* 경기 앞뒤의 이야기: 예상 승률, 계체 눈싸움, 기세, 산속 합숙, 체육관 색깔. 화면 없이도 돈다 */

/* 전문가 예상 승률 %. 실력 차에서 셈하고, 사람 눈이라 조금씩 빗나간다. 0.86 은 5,862경기를 돌려 맞춘 값 */
const winP = (f, o) => Math.round(clamp(100 / (1 + Math.exp(-.86 * (power(f) - power(o) + (hash(`od${f.id}-${o.id}`) - .5) * 1.2))), 4, 96));
const UPSET = 40, SURE = 60;
/* 뒤집으면 관심이 더 붙고, 이길 경기를 놓치면 식는다 */
const oddsOf = (p, win) => win === 0 && p <= UPSET ? { k: 1, t: "이변! 팔로워 늘어난 몫 +60%, 인기 +3" } : win === 1 && p >= SURE ? { k: -1, t: "이길 경기를 놓침. 팔로워 -20%, 인기 -3" } : { k: 0, t: "" };
function oddsFx(G, f, p, R) { const x = oddsOf(p, R.win); if (x.k) f.pop = clamp(f.pop + 3 * x.k, 0, 100); if (x.k < 0) addFol(f, -.2); return { p, ...x }; }

/* 기세 0~100. 때리면 차고 맞으면 꺼진다. 쓰러지면 0. 100이면 쓰러뜨릴 확률 +15% */
const moKO = s => 1 + (s.mo || 0) * .0015;
function surge(F, i, up, kd) {
  const a = F.S[i], b = F.S[1 - i], was = a.mo || 0; a.mo = Math.min(100, was + up); b.mo = kd ? 0 : Math.max(0, (b.mo || 0) - up * .75); if (F.cow && i === 0) b.mo = Math.min(b.mo, -YC.cow[1]);
  if (was < 100 && a.mo >= 100 && a.moR !== F.round) { a.moR = F.round; a.moSay = 1; }
}
const flowSay = (F, i, s) => { const a = F.S[i]; if (!a.moSay || F.over) return; a.moSay = 0; say(F, i, "step", `${nm(a)}, 기세가 꽉 찼습니다! 관중이 일어섭니다!`, { flow: 1 }, s + .05); };

/* 계체 눈싸움. 나설지는 선수 성격이고, 감독은 맡길지, 내보낼지, 데리고 나올지만 정한다 */
const stareOwn = f => f.tm.includes("천하태평") || f.tm.includes("마이동풍") ? 5 : VOICE_D[voiceOf(f)][4];
/* 기선을 잡을 확률. 스스로 나서면 +8, 얌전한 선수를 떠밀면 -8 */
const stareP = (f, o, own) => Math.round(clamp(66 + (attr(f, "침착함") - attr(o, "침착함")) * 2.5 + (attr(f, "공격성") - 10) + (own ? 8 : stareOwn(f) < 30 ? -8 : 0), 25, 92));
function stareDo(G, b, c) {
  const f = F(G, b.a), o = F(G, b.b), own = stareOwn(f), go = c === 1 || c === 0 && rnd(G) * 100 < own, m = b.mind = b.mind || { me: {}, op: {} }, add = (s, k, v) => m[s][k] = (m[s][k] || 0) + v; let t, fx, k = 0;
  if (c === 2) { t = `${j(f.name, "이/가")} 저울에서 내려오자마자 감독님을 따라 나갑니다.`; fx = "아무 일도 없었어요"; }
  else if (!go) { t = `${j(f.name, "이/가")} 가볍게 고개를 숙이고 돌아섭니다. 제 숨을 지켰어요.`; add("me", "집중력", 1); fx = "우리 집중력 +1"; }
  else if (rnd(G) * 100 < stareP(f, o, c === 0)) {
    k = 1; t = pick(G, [`${j(f.name, "이/가")} 코앞까지 다가섭니다. ${j(o.name, "이/가")} 먼저 눈을 돌렸어요!`, `${f.name}, 한 발도 물러서지 않습니다. ${o.name}의 목젖이 크게 움직였어요!`]);
    if (o.tm.includes("마이동풍")) { fx = "상대가 하품을 해요. 효과 없음"; k = 0; } else { add("op", "침착함", -2); fx = "상대 침착함 -2"; }
  } else { k = -1; t = pick(G, [`${j(o.name, "이/가")} 씩 웃으며 이마를 맞댑니다. ${j(f.name, "이/가")} 먼저 눈을 돌렸어요.`, `${o.name}의 한마디에 ${f.name}의 얼굴이 굳었어요.`]); if (f.tm.includes("마이동풍")) { fx = "그래도 흘려들었어요. 효과 없음"; k = 0; } else { add("me", "침착함", -2); fx = "우리 침착함 -2"; } }
  return b.stare = { k, t, fx, go: +go };
}

/* 산속 합숙: 3주 동안 훈련과 작전 연습 +30%. 그동안 글도 안 올리고 팔로워도 안 는다 */
const RETREAT = { cost: 200, wk: 3, up: 1.3 };
const retreatOf = (G, f) => { const b = G.books.find(b => b.a === f.id), d = b ? b.week - G.week : 0; return b && !b.camped && !(b.far > 0) && !(f.retreat > 0) && d >= 2 && !f.inj.length ? { b, wk: Math.min(RETREAT.wk, d - 1), cost: RETREAT.cost } : null; };
function retreatGo(G, f) { const r = retreatOf(G, f); if (!r || G.money < r.cost) return false; G.money -= r.cost; f.retreat = r.wk; r.b.camped = 1; news(G, `${f.name}, 산속 합숙을 떠났습니다. ${r.wk}주 동안 훈련만 해요.`, "합숙", f.id); return true; }
const campUp = f => f.retreat > 0 ? RETREAT.up : 1;
const HIKE = ["계곡물에 들어갔다가 3초 만에 나왔습니다.", "새벽 산길을 뛰어 해보다 먼저 꼭대기에 섰습니다.", "휴대폰이 안 터지니 잠을 아홉 시간 잤습니다.", "통나무를 메고 언덕을 스무 번 올랐습니다.", "밥을 세 그릇 먹고 코치 밥까지 넘봤습니다.", "산새가 구경하는 앞에서 미트를 쳤습니다."];

const FARCAMP = ["현지 체육관에서 처음 보는 상대와 스파링했습니다.", "새벽 세 시에 깼다가 이제는 다섯 시에 깹니다.", "그 나라 말로 '한 번 더'를 배웠습니다.", "경기장까지 뛰어서 다녀왔습니다.", "현지 음식에 익숙해졌습니다. 체중도 그대로예요."];
/* 체육관 색깔: 주특기 성장 +25%, 반대쪽 -10% */
const HIT6 = ["펀치력", "펀치 정확도", "킥력", "킥 정확도", "콤비네이션", "카운터"];
const COLOR = [
  { n: "타격 명가", d: "주먹과 발", up: GROUPS["타격"], dn: GROUPS["그래플링"], c: "#c8202c" },
  { n: "레슬링 명가", d: "넘어뜨리고 누르기", up: ["테이크다운", "테이크다운 방어", "상위 압박", "클린치 싸움", "클린치 타격", "파운딩"], dn: HIT6, c: "#2459d6" },
  { n: "주짓수 명가", d: "바닥에서 조르기", up: ["서브미션", "서브미션 방어", "하위 방어", "상위 압박", "스크램블", "유연성"], dn: HIT6, c: "#1f7a45" }
];
const COLOR_COST = 300, COLOR_WAIT = 26;
const colorUp = (G, k) => { const c = COLOR[G.color]; return !c ? 1 : c.up.includes(k) ? 1.25 : c.dn.includes(k) ? .9 : 1; };
const colorFee = G => COLOR[G.color] ? COLOR_COST : 0, colorWait = G => COLOR[G.color] ? Math.max(0, COLOR_WAIT - (G.week - G.colorW)) : 0;
function setColor(G, i) { if (i === G.color || colorWait(G) || G.money < colorFee(G)) return false; G.money -= colorFee(G); G.color = i; G.colorW = G.week; news(G, `${G.gym}, ${COLOR[i].n} 간판을 달았습니다.`, "체육관"); return true; }

/* 한 주가 지날 때. 합숙은 큰 경기 4주 전에만 묻고, 나머지는 캠프 화면에서 보낸다 */
function daysWeek(G) {
  messWeek(G);
  mine(G).forEach(f => {
    if (f.retreat > 0) { f.retreat--; const ab = f.away !== undefined; news(G, f.retreat ? `${f.name}, ${pick(G, ab ? FARCAMP : HIKE)}` : ab ? `${f.name}, ${CITY[f.away][0]} 시간에 몸이 다 맞았습니다.` : `${j(f.name, "이/가")} 산에서 내려왔습니다. 눈빛이 달라졌어요.`, ab ? "원정" : "합숙", f.id); if (!f.retreat) delete f.away; }
    const r = retreatOf(G, f); if (r && r.b.week - G.week === 4 && !r.b.campQ && G.money >= r.cost && (r.b.title || winP(f, F(G, r.b.b)) <= 45 || ["라이벌", "체육관 대결"].includes(r.b.tag) || !G.campSeen)) { r.b.campQ = G.campSeen = 1; G.ask.push({ k: "retreat", f: f.id, b: r.b.id }); }
  });
}

/* ── 선수가 사고를 치고, 감독이 수습한다 ── */
/* 말투마다 사고 치는 정도: 독설, 예의, 장난, 분석, 허세 */
const MESS_V = [1.7, .35, 1.2, .5, 1.5];
/* if: 생길 수 있는 때, w: 말투마다 자주 치는 정도, do: 바로 생기는 일 */
const MESS = {
  "생방송": { n: "한밤 생방송 사고", t: (f, x) => `새벽 두 시에 생방송을 켜고 ${j(x.g, "을/를")} 30분 동안 흉봤어요. 영상이 다 퍼졌어요.`, w: [3, 0, 1, 1, 3], do: (G, f, x) => { const g = pick(G, G.gyms); x.g = g.n; g.heat = clamp(g.heat + 12, 0, 100); return `${g.n}과 사이 나쁨 +12, 팔로워 +${folStr(addFol(f, .05, 10))}`; } },
  "땡땡이": { n: "훈련 빼먹고 놀이공원", t: () => "배탈이 났다더니, 회전목마를 타는 사진이 올라왔어요.", w: [1, .5, 3, .5, 2], do: (G, f) => { f.morale = clamp(f.morale + 4, 0, 100); G.fame = Math.max(0, G.fame - 1); return "사기 +4, 명성 -1"; } },
  "소란": { n: "야식집 말다툼", t: () => "옆자리 손님과 큰소리로 다투는 영상이 돌아요. 깨진 그릇값을 물어 줬어요.", w: [2, .3, 1, .3, 2], do: (G, f) => { G.money -= 40; f.morale = clamp(f.morale - 4, 0, 100); return "물어 준 돈 40만원, 사기 -4"; } },
  "후원": { n: "후원사가 화났어요", t: (f, x) => `${x.b} 후원을 받으면서 다른 회사 물건을 들고 웃는 사진을 올렸어요.`, if: (G, f) => dealsOf(f).length > 0, w: [1, 1, 2, 1, 2], do: (G, f, x) => { const d = pick(G, dealsOf(f)), p = Math.max(5, Math.round(d.pay * f.share / 200)); x.b = BRAND[d.b][0]; G.money -= p; return `후원금 보름치 ${won(p)} 돌려줌`; } },
  "뒷말": { n: "감독 뒷말", t: () => "동료와 나눈 문자가 새어 나갔어요. 작전이 답답하다는 말이 길게 적혀 있었어요.", if: (G, f) => f.trust < 50, w: [2, 1, 1, 2, 2], do: G => { G.fame = Math.max(0, G.fame - 2); return "명성 -2"; } },
  "야식": { n: "감량 중에 야식", t: () => "체중계 옆에서 라면 세 봉지를 끓이는 영상이 올라왔어요.", if: (G, f) => { const b = G.books.find(b => b.a === f.id); return b && b.week - G.week <= 5 && b.week - G.week > 1 && f.kg > limitOf(f); }, w: [1, .7, 3, .5, 1], do: (G, f) => { f.kg = +(f.kg + .8).toFixed(1); return "몸무게 +0.8kg"; } },
  "댓글": { n: "팬과 댓글 싸움", t: () => "댓글 하나에 답글을 마흔일곱 개나 달았어요. 팬들이 등을 돌리고 있어요.", w: [3, .2, 1, 2, 2], do: (G, f) => `팔로워 ${folStr(addFol(f, -.05))}` },
  "벌금": { n: "말이 지나쳤어요", t: () => "상대를 깎아내린 글 때문에 협회에서 벌금을 물렸어요.", if: () => false, w: [0, 0, 0, 0, 0], do: () => "벌금 60만원" }
};
/* 말투별 변명 */
const EXCUSE = [["틀린 말 한 거 없는데요.", "먼저 시비 건 건 그쪽입니다."], ["면목 없습니다. 제가 어리석었습니다.", "정말 죄송합니다. 드릴 말씀이 없습니다."], ["그게... 한 번만 웃어 주시면 안 될까요?", "제가 아니라 제 손가락이 그랬어요."], ["상황을 잘못 계산했습니다.", "변수를 하나 놓쳤습니다. 사람들 눈이요."], ["관심도 실력입니다, 감독님.", "제가 유명하니까 이런 일도 생기는 겁니다."]];
/* 남은 주 수 */
const quiet = f => f.phone > 0, scold = f => f.tame > 0;
/* 한 주에 사고 칠 확률 */
const messW = (G, f, base) => { const T = t => f.tm.includes(t); return clamp(.016 * MESS_V[voiceOf(f)] * (1.5 - f.trust / 100) * (1.6 - f.hid["프로 의식"] * .06) * (T("작심삼일") || T("안하무인") ? 1.3 : 1) * (base ? 1 : (scold(f) ? .4 : 1) * (quiet(f) ? .3 : 1) * (f.retreat > 0 || f.abroad ? 0 : 1)), 0, .08); };
const messYear = (G, f) => Math.round((1 - (1 - messW(G, f, 1)) ** 52 * (f.tm.includes("호사다마") ? .9 ** 13 : 1)) * 100);
function messAdd(G, f, k) {
  if (G.ask.some(a => a.k === "mess") || !MESS[k]) return false; const M = MESS[k], x = {}, fx = M.do(G, f, x); f.messL = (f.messL || []).filter(w => w > G.week - 52).concat(G.week);
  G.ask.push({ k: "mess", f: f.id, m: k, t: M.t(f, x), fx, ex: pick(G, EXCUSE[voiceOf(f)]), n: f.messL.length }); return true;
}
/* 말투에 맞는 사고 하나 */
function messPick(G, f) {
  const v = voiceOf(f), L = Object.keys(MESS).filter(k => MESS[k].w[v] > 0 && (!MESS[k].if || MESS[k].if(G, f)) && !(quiet(f) && ["생방송", "댓글", "야식", "후원"].includes(k)));
  let q = rnd(G) * L.reduce((s, k) => s + MESS[k].w[v], 0); for (const k of L) { q -= MESS[k].w[v]; if (q <= 0) return messAdd(G, f, k); }
}
function messWeek(G) {
  mine(G).forEach(f => {
    if (f.tame > 0) f.tame--; if (f.phone > 0 && !--f.phone) news(G, `${f.name}, 휴대폰을 돌려받았습니다.`, "소식", f.id);
    if (!(f.messL && G.week - f.messL[f.messL.length - 1] < 8) && rnd(G) < messW(G, f)) messPick(G, f);
  });
}
/* 감싸면 신뢰가 오르지만 자꾸 감싸면 덜 오른다. 혼내기는 신뢰가 낮으면 튕겨 나온다 */
const hugT = n => [8, 4, 2][Math.min(2, n - 1)], scoldP = f => Math.round(clamp(30 + f.trust * .6 + f.hid["프로 의식"] * 1.5, 20, 95));
const TAME = 26, PHONE = 8;
function messDo(G, a, c) {
  const f = F(G, a.f), up = (k, v) => f[k] = clamp(f[k] + v, 0, 100); let r;
  if (c === 0) { up("trust", hugT(a.n)); up("morale", 4); G.fame = Math.max(0, G.fame - 2); r = `감독이 대신 고개를 숙였습니다. 신뢰 +${hugT(a.n)}, 사기 +4, 명성 -2`; }
  else if (c === 1) { if (rnd(G) * 100 < scoldP(f)) { up("trust", -4); f.tame = TAME; r = `눈물이 쏙 빠지게 혼났습니다. 신뢰 -4, ${TAME}주 동안 도발이 절반으로`; } else { up("trust", -10); up("morale", -8); r = "문을 쾅 닫고 나갔습니다. 신뢰 -10, 사기 -8"; } }
  else { up("trust", -3); f.phone = PHONE; f.press = false; r = `휴대폰을 감독 서랍에 넣었습니다. 신뢰 -3, ${PHONE}주 동안 글 없음`; }
  news(G, `${f.name}, ${MESS[a.m].n}. ${r}`, "사고", f.id); return r;
}
