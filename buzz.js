/* 인기: 팔로워, 후원 계약, SNS 반응. 화면과 무관한 계산만 둔다 */
const SLOTS = ["전광판", "통로 배너", "아나운서 소개"];
/* 월 후원금(만원), 받을 수 있는 조건 */
const TIER = [
  { n: "동네 가게", pay: 30, need: "1승" },
  { n: "지역 브랜드", pay: 80, need: "팔로워 1,000명" },
  { n: "전국 스포츠", pay: 400, need: "랭킹 10위 안, 팔로워 2만 명" },
  { n: "세계 브랜드", pay: 2500, need: "세계 랭킹 15위 안, 팔로워 10만 명" },
  { n: "전속 모델", pay: 10000, need: "세계 챔피언" }
];
/* 이름, 업종, 등급, 바탕색, 글자색 */
const BRAND = [
  ["번개분식", "음식", 0, "#ffcf33", "#17171a"], ["왕발세탁소", "생활", 0, "#dff1ff", "#1b439e"], ["꿀꺽정육점", "정육", 0, "#c8202c", "#ffffff"], ["새벽떡집", "떡", 0, "#f6e7d2", "#6b3d12"], ["뚝딱철물", "공구", 0, "#33404d", "#ffcf33"], ["콧노래방", "놀이", 0, "#7b2d8b", "#ffffff"],
  ["불곰음료", "음료", 1, "#17171a", "#ff8a2b"], ["무쇠보호대", "용품", 1, "#5b6670", "#ffffff"], ["총알배달단", "배달", 1, "#0f7a5a", "#ffffff"], ["산더미에너지바", "음식", 1, "#a8431a", "#fff2c9"], ["거북이렌터카", "자동차", 1, "#1f7a45", "#eaffd0"], ["찜질왕국", "생활", 1, "#f08a5d", "#17171a"],
  ["백두산맥글러브", "용품", 2, "#2459d6", "#ffffff"], ["벼락이온", "음료", 2, "#00a7c4", "#ffffff"], ["구름발운동화", "신발", 2, "#ffffff", "#c8202c"], ["콰광게임즈", "게임", 2, "#2c1a5e", "#7cf5c0"], ["거북등보험", "보험", 2, "#0b5d3b", "#ffcf33"], ["황소트럭", "자동차", 2, "#8f1420", "#ffffff"],
  ["구름고래항공", "항공", 3, "#0b3c6f", "#bfe6ff"], ["은하수전자", "전자", 3, "#101828", "#9ad1ff"], ["돌고래통신", "통신", 3, "#0077b6", "#ffffff"], ["만년설생수", "음료", 3, "#e8f6ff", "#0b3c6f"], ["사막여우호텔", "숙박", 3, "#b3541e", "#fff2d6"], ["번갯불신발", "신발", 3, "#ffe14d", "#17171a"],
  ["황금사자자동차", "자동차", 4, "#17171a", "#ffcf33"], ["천년시계", "시계", 4, "#0e2b20", "#e9d8a6"], ["봉황은행", "금융", 4, "#5a0f1b", "#ffd9a0"], ["별똥별전자", "전자", 4, "#1a1040", "#d7c8ff"]
];
const COND = {
  none: () => "조건 없음", ko: n => `KO승 ${n}번`, sub: n => `서브미션 승 ${n}번`, fin: n => `KO나 서브미션 승 ${n}번`, win: n => `${n}승`,
  loss: () => "두 번 연달아 지지 않기", weight: () => "계체 실패하지 않기", rank: () => "경기 뒤 랭킹 10위 안 지키기", wrank: () => "경기 뒤 세계 15위 안 지키기", belt: () => "세계 벨트 지키기"
};
const condStr = c => COND[c.k](c.n), isGoal = c => ["ko", "sub", "fin", "win"].includes(c.k), condDone = d => !isGoal(d.c) || d.got >= d.c.n;
const TERM = 26; /* 계약 길이 주 */

const folBase = f => Math.round((300 + hash("fo" + f.id) * 80) * Math.exp(f.pop * .075));
const folOf = f => f.mine ? (f.fol ?? (f.fol = folBase(f))) : folBase(f);
const folStr = n => n >= 1e4 ? `${(n / 1e4).toFixed(n >= 1e5 ? 0 : 1)}만` : Math.round(n).toLocaleString("ko");
/* 인기도에 견줘 이미 많으면 덜 늘어남 */
const addFol = (f, k, min = 0) => { const n = folOf(f), d = Math.round(k < 0 ? n * k : Math.max(min, n * k / (1 + (n / folBase(f)) ** 2 / 3))); f.fol = Math.max(50, f.fol + d); return d; };
const dealsOf = f => f.deals || (f.deals = []);
/* 예전 저장에 새 칸 채우기. 감독이 고르게 남아 있던 글은 선수가 마저 올린다 */
function buzzFix(G) { G.spon = G.spon || []; G.sns = G.sns || []; mine(G).forEach(f => { folOf(f); dealsOf(f); });
  G.sns.forEach(p => { if (p.ask) { const f = F(G, p.ask); if (f && f.mine) selfPost(G, f, F(G, p.op), p); delete p.ask; } if (p.call) { const f = F(G, p.call), o = F(G, p.au.id); if (f && f.mine) selfReply(G, f, o, p); delete p.call; } }); return G; }
const sponMonth = (G, f) => dealsOf(f).reduce((a, d) => a + d.pay * f.share / 100, 0);
const resting = f => f.inj.length > 0 && f.inj.some(i => i.weeks > 4); /* 오래 쉬는 주에는 후원금과 기간이 멈춤 */
const sponWeek = G => Math.round(mine(G).reduce((a, f) => a + (resting(f) ? 0 : sponMonth(G, f) / 4), 0));
const penalty = (f, d) => Math.round(d.pay * TERM / 4 * .2 * f.share / 100);
function tierOf(G, f) {
  const n = folOf(f); let t = f.w < 1 ? -1 : 0; if (n >= 1000) t = 1; const r = rankOf(G, f); if (n >= 20000 && (r <= 10 || f.org === 2)) t = 2; if (f.org === 2 && r <= 15 && n >= 1e5) t = 3; if (f.org === 2 && r === 0) t = 4;
  if (f.spCap && G.week < f.spCap.until) t = Math.min(t, f.spCap.t); return t;
}
function sponOffer(G, f) {
  const top = tierOf(G, f); if (top < 0) return; const D = dealsOf(f), mineO = G.spon.filter(o => o.f === f.id); if (mineO.length > 2) return;
  const t = rnd(G) < .45 ? top : ri(G, 0, top), free = SLOTS.map((_, s) => s).filter(s => !D.some(d => d.s === s) && !mineO.some(o => o.s === s)), low = D.filter(d => d.t < t && !mineO.some(o => o.s === d.s)).map(d => d.s);
  const pool = free.length ? free : low; if (!pool.length) return; const s = pick(G, pool), kinds = D.filter(d => d.s !== s).map(d => BRAND[d.b][1]);
  const bs = BRAND.map((b, i) => i).filter(i => BRAND[i][2] === t && !kinds.includes(BRAND[i][1]) && !mineO.some(o => o.b === i) && !D.some(d => d.b === i)); if (!bs.length) return;
  const own = f.style.includes("타격가") ? "ko" : f.style.includes("그래플러") ? "sub" : "fin";
  const c = t === 0 ? { k: "none" } : t === 4 ? { k: "belt" } : t === 3 ? { k: "wrank" } : t === 2 ? { k: "rank" } : pick(G, [{ k: own, n: 1 }, { k: "win", n: 2 }, { k: "loss" }, { k: "weight" }]);
  G.spon.push({ f: f.id, s, b: pick(G, bs), t, pay: Math.round(TIER[t].pay * (.85 + rnd(G) * .2 + f.hid["스타성"] * .012) * (f.tm.includes("감언이설") ? 1.3 : 1) / 5) * 5, c, until: G.week + 4 });
}
/* 받기. 이미 찬 자리면 앞 계약을 위약금 내고 끝냄 */
function sponTake(G, o) {
  const f = F(G, o.f), D = dealsOf(f), old = D.find(d => d.s === o.s); if (D.some(d => d !== old && BRAND[d.b][1] === BRAND[o.b][1])) return { ok: false };
  let pen = 0; if (old) { pen = penalty(f, old); G.money -= pen; } f.deals = D.filter(d => d !== old); f.deals.push({ s: o.s, b: o.b, t: o.t, pay: o.pay, c: o.c, left: TERM, got: 0 }); G.spon = G.spon.filter(x => x !== o);
  news(G, `${j(BRAND[o.b][0], "이/가")} ${f.name}의 ${SLOTS[o.s]} 후원을 시작합니다. 월 ${won(o.pay)}`, "후원", f.id); return { ok: true, pen };
}
function sponBreak(G, f, d, why) {
  const p = penalty(f, d); G.money -= p; G.brk = (G.brk || 0) + 1; f.deals = dealsOf(f).filter(x => x !== d); if (why !== "해지") f.spCap = { t: Math.max(0, d.t - 1), until: G.week + 16 };
  news(G, `${BRAND[d.b][0]} 후원이 끊겼습니다. ${why}. 위약금 ${won(p)}`, "후원", f.id); return p;
}
/* 매주: 기간 줄이기, 새 제안, 팔로워, 잡담 */
function buzzWeek(G) {
  buzzFix(G); G.spon = G.spon.filter(o => { const f = F(G, o.f); return f && f.mine && o.until > G.week; });
  mine(G).forEach(f => {
    const goal = folBase(f); if (!(f.retreat > 0 || quiet(f))) f.fol += Math.round((goal - f.fol) * (f.fol < goal ? .08 : .02));
    if (!resting(f)) [...dealsOf(f)].forEach(d => {
      if (--d.left > 0) return;
      if (!condDone(d)) return sponBreak(G, f, d, `기한 안에 ${condStr(d.c)} 조건을 못 채웠습니다`);
      f.deals = f.deals.filter(x => x !== d); G.spon = G.spon.filter(o => o.f !== f.id || o.s !== d.s); G.spon.push({ f: f.id, s: d.s, b: d.b, t: d.t, pay: Math.round(Math.min(d.pay * 1.15, TIER[d.t].pay * 1.3) / 5) * 5, c: d.c, until: G.week + 5, again: true });
      news(G, `${BRAND[d.b][0]} 후원 계약을 끝까지 지켰습니다. 더 좋은 조건으로 다시 하자고 합니다.`, "후원", f.id);
    });
    if (rnd(G) < .3) sponOffer(G, f); selfTalk(G, f);
  });
  chatter(G);
}
/* 경기 뒤: 팔로워와 후원 조건 */
function buzzFight(G, f, o, b, R, aw) {
  buzzFix(G); const from = f.fol, win = R.win === 0, ko = R.how === "KO" || R.how === "TKO", sub = R.how === "서브미션", rows = [], notes = [];
  if (win) addFol(f, ((ko || sub ? .22 : .08) + (b.title ? .6 : 0) + aw.filter(a => a[1].includes(f)).length * .1) * (b.up > 0 ? 1.6 : 1), ko || sub ? 60 : 25); else if (R.win === 1) addFol(f, -.03);
  f.press = false; [...dealsOf(f)].forEach(d => {
    const c = d.c, was = condDone(d); if (win && (c.k === "win" || c.k === "ko" && ko || c.k === "sub" && sub || c.k === "fin" && (ko || sub))) d.got++;
    if (isGoal(c) && !was && condDone(d)) notes.push([BRAND[d.b][0], "조건 달성", 1]);
    const bad = c.k === "loss" && f.streak <= -2 ? "두 번 연달아 졌습니다" : c.k === "weight" && b.miss ? "계체에 실패했습니다" : c.k === "rank" && f.org < 2 && rankOf(G, f) > 10 ? "랭킹 10위 밖으로 밀렸습니다" : c.k === "wrank" && rankOf(G, f) > 15 ? "세계 15위 밖으로 밀렸습니다" : c.k === "belt" && !(f.org === 2 && isChamp(G, f)) ? "세계 벨트를 잃었습니다" : "";
    if (bad) { const p = sponBreak(G, f, d, bad); rows.push([`${BRAND[d.b][0]} 위약금`, -p]); notes.push([BRAND[d.b][0], "계약이 끊김", -1]); }
  });
  const star = fightPosts(G, f, o, b, R); return { from, to: f.fol, rows, notes, star };
}

/* ── SNS. 글쓴이는 게임 속 선수들. 말투는 특성에서 나오고, 없으면 타고난 성격대로 ── */
const VOICE = ["독설", "예의", "장난", "분석", "허세"];
const VOICE_T = { "안하무인": 0, "와신상담": 0, "사생결단": 0, "용호상박": 0, "전전긍긍": 1, "일편단심": 1, "이심전심": 1, "살신성인": 1, "천하태평": 2, "호사다마": 2, "작심삼일": 2, "천고마비": 2, "지피지기": 3, "임기응변": 3, "형설지공": 3, "후반지배": 3, "언행일치": 4, "인산인해": 4, "일격필살": 4, "대담무쌍": 4 };
const voiceOf = f => { const t = (f.tm || []).find(t => t in VOICE_T); return t ? VOICE_T[t] : Math.floor(hash("v" + f.id) * 4.999); };
/* {w} 이긴 선수 {l} 진 선수 {t} 끝낸 기술 {r} 라운드. {w|이/가} 는 조사까지 */
const fill = (s, v) => s.replace(/\{(\w)(?:\|([^}]+))?\}/g, (_, k, p) => p ? j(String(v[k]), p) : v[k]);
const SAY = {
  KO: [
    ["{l|은/는} 턱을 들고 다니더라. 언젠가 이렇게 될 줄 알았다.", "{r}라운드까지 버틴 게 용하다. {l|은/는} 기본기부터 다시.", "저 수비로 케이지에 올라온 게 문제지."],
    ["{w} 선수 축하합니다. {l} 선수도 얼른 회복하길 바랍니다.", "두 선수 모두 멋졌습니다. {w} 선수, 대단한 {t}였어요.", "{l} 선수, 고개 숙이지 마세요. 누구에게나 있는 밤입니다."],
    ["{t} 소리에 우리 집 개가 깼다", "방금 {l} 어디 갔냐. 바닥에 있네", "팝콘 뜯는 사이에 끝났다. 환불되나요"],
    ["{l|이/가} 들어오는 순간을 노린 {t}. 타이밍 싸움에서 이겼다.", "{w|은/는} 거리 조절이 좋다. {t|이/가} 나올 수밖에 없는 자리였다.", "{l|은/는} 손이 내려가 있었다. 이 단계에서는 그게 바로 끝이다."],
    ["{w}, 잘하네. 그래도 나한텐 안 통한다.", "나였으면 1라운드에 끝냈다.", "그 {t}, 나도 매일 한다. {w}, 다음은 나랑 하자."]
  ],
  서브미션: [
    ["{l|은/는} 바닥에서 할 줄 아는 게 없더라.", "탭이 빠른 것도 재능이다. {l}, 칭찬이다.", "{t} 방어는 첫 달에 배우는 거 아닌가."],
    ["{w} 선수의 {t}, 교본에 실어도 되겠습니다. 축하합니다.", "{l} 선수, 다치기 전에 잘 탭했습니다. 다시 봅시다.", "주짓수의 아름다움을 보여 준 경기였습니다."],
    ["보는 내가 다 숨막힌다", "{t} 풀다가 내 목이 뻐근해졌다", "{l|이/가} 탭 치는 속도가 오늘 제일 빨랐다"],
    ["{t} 전에 손목부터 잡았다. 순서가 정확했다.", "{l|은/는} 일어나려다 목을 내줬다. 서두른 게 패인.", "{w|은/는} 조르기까지 급하지 않았다. 좋은 그래플러다."],
    ["나는 저런 {t} 눈 감고도 빠져나온다.", "{w}, 바닥에서 나랑 1분만 버텨 봐라.", "잘 봤다. 다음엔 진짜 그래플링을 보여 주지."]
  ],
  판정: [
    ["졸다가 판정 소리에 깼다.", "이긴 {w}도 자랑할 경기는 아니다.", "{l|은/는} 왜 안 나가고 기다리기만 했나."],
    ["끝까지 싸운 두 선수에게 박수를 보냅니다.", "{w} 선수, 힘든 경기 이겨 내셨네요. 축하합니다.", "이런 경기가 선수를 키웁니다. 둘 다 고생했습니다."],
    ["심판들 채점할 때 내가 더 떨렸다", "끝까지 봤다. 내 체력도 바닥났다", "둘이 정들었겠다"],
    ["{w|이/가} 라운드 막판마다 점수를 챙겼다. 경기 운영의 승리.", "유효타 차이가 컸다. {l|은/는} 거리를 못 잡았다.", "큰 한 방보다 꾸준함이 이긴 경기."],
    ["판정까지 가는 건 내 방식이 아니다.", "{w}, 나랑 하면 판정까지 못 간다.", "둘 다 나한테는 몸풀기다."]
  ],
  예상: [
    ["{l|이/가} 이긴다는 사람은 경기 안 본 사람이다. {w}.", "{l}, 이번에 크게 배울 거다.", "{l} 쪽 코너는 수건부터 챙겨라.", "{w|이/가} 이긴다. {l}, 원망은 거울 보고 해라."],
    ["어려운 경기지만 {w} 선수가 조금 앞선다고 봅니다.", "두 선수 다 다치지 않길. 저는 {w} 선수를 응원합니다.", "{w} 선수 몸이 좋아 보입니다. {l} 선수도 힘내세요.", "두 분 모두 존경합니다. 굳이 고르면 {w} 선수입니다."],
    ["동전 던졌더니 {w} 나왔다. 그럼 {w}", "{w} 이기면 저녁은 고기다", "우리 집 고양이가 {w} 쪽으로 걸어갔다. 끝난 경기다", "{l} 이기면 삭발한다. 참고로 지금 삭발이다"],
    ["지금 흐름이면 {w|이/가} 유리하다. {l|은/는} 초반을 버텨야 한다.", "숫자로 보면 {w} 쪽이다. 변수는 체력.", "비슷해 보여도 {w} 쪽이 실수가 적다.", "{l|이/가} 이기려면 길게 끌어야 한다. 짧으면 {w}."],
    ["누가 이기든 다음은 나다. 굳이 고르면 {w}.", "{w|이/가} 이겨야 나랑 할 맛이 나지.", "{w|이/가} 이기면 그때 나를 불러라.", "구경은 해 준다. {w|이/가} 이길 것 같긴 하다."]
  ],
  잡담: [
    ["요즘 신인들은 스파링보다 사진을 더 찍는다.", "랭킹 믿지 마라. 케이지는 거짓말 안 한다.", "사진 올릴 시간에 잽 백 번이 낫다.", "말로 싸우는 사람이 제일 먼저 넘어진다."],
    ["오늘도 훈련 잘 마쳤습니다. 응원 감사합니다.", "후배들과 땀 흘린 하루. 다들 다치지 마세요.", "좋은 스승을 만난 것이 제 가장 큰 운입니다.", "모두 다친 곳 없이 한 주 마치시길 바랍니다."],
    ["감량 중인데 옆집에서 삼겹살 굽는다. 고소한다", "체중계가 고장 났다. 고장 났어야만 한다", "체육관 와이파이 비밀번호 바꾼 사람 자수해라", "빨래 돌렸더니 붕대가 뱀이 됐다"],
    ["스텝 영상만 두 시간 봤다. 발이 먼저고 주먹은 나중이다.", "다리를 아끼는 선수가 3라운드에 웃는다.", "잘 때리는 선수보다 덜 맞는 선수가 오래간다.", "상대 어깨를 보면 주먹이 먼저 보인다."],
    ["벨트 닦아 놔라. 곧 내 거다.", "아무나 붙여 줘라. 이번 주도 심심하다.", "요즘 대회에 스타가 없다. 아, 나 있지.", "사인 받을 사람은 지금 받아라. 곧 비싸진다."]
  ]
};
const CALL = ["{a}, 요즘 시끄럽던데 나랑 붙을 자신은 있나?", "{a} 정도면 두 라운드 안에 정리한다. 도장 찍어라.", "다음 상대 찾고 있다. {a}, 도망가지 마라."];
const LIVE = {
  big: ["와 방금 {t} 봤냐", "저걸 맞고 서 있네", "{l}, 가드 올려!", "{t} 소리 뭐야", "{w|이/가} 흐름 잡았다"],
  kd: ["다운!!!", "{l} 일어나야 돼", "끝나나? 끝나나?", "{w} 침착해라, 천천히"],
  td: ["태클 깔끔하네", "바닥 가면 {w} 세상이지", "{l|은/는} 빨리 일어나야 한다"],
  leg: ["{l} 앞다리 봐라. 못 버틴다", "카프킥은 진짜 아프다. 해 본 사람은 안다", "다리 절기 시작했다"],
  high: ["저 하이킥 맞았으면 뉴스 났다", "{w}, 킥 욕심 내네"],
  sub: ["어 이거 들어갔나?", "숨 막힌다 진짜", "{l} 버틴다! 대단하다"],
  end: ["끝났다!!", "이걸 끝내네", "{w}!!! 오늘 밤 주인공", "다시보기 어디서 보냐"]
};
const authorOf = f => ({ id: f.id, name: f.name, look: f.look, pic: f.pic, mine: !!f.mine, st: f.style });
/* 글쓴이 후보: 국내 랭킹 위쪽, 라이벌, 은퇴하지 않은 우리 선수 */
function voices(G, skip = []) { const top = [...(mine(G).some(f => f.org === 2) ? worldOf(G).slice(0, 6) : []), ...national(G).slice(0, 9)], r = G.fs.filter(f => f.rival && !f.retired && !f.mine).slice(-3); return [...new Set([...top, ...r, ...mine(G)])].filter(f => !skip.includes(f.id)); }
const roleOf = (G, id) => { const f = F(G, id); return !f || f.retired ? "은퇴 선수" : f.mine ? G.gym : isChamp(G, f) ? rankStr(G, f) : rankOf(G, f) <= 15 ? `${f.org === 2 ? "세계" : "랭킹"} ${rankOf(G, f)}위` : ORG[f.org]; };
const likesOf = (R, f) => Math.round((folOf(f) * (.02 + rnd(R) * .07)) + 5 + rnd(R) * 20);
function post(G, p) { G.sns.unshift({ id: G.nid++, w: G.week, ...p }); if (G.sns.length > 30) { const i = G.sns.map(x => x.k).lastIndexOf(G.sns.filter(x => x.k === "사진").length > 8 ? "사진" : "글"); G.sns.splice(i < 1 ? 30 : i, 1); } return G.sns[0]; }
function fightPosts(G, f, o, b, R) {
  const win = R.win === 0, v = { w: (R.win === 1 ? o : f).name, l: (R.win === 1 ? f : o).name, t: R.by, r: R.round, a: f.name }, S = SAY[R.how === "TKO" ? "KO" : R.how] || SAY["판정"], A = voices(G, [f.id, o.id]).sort(() => rnd(G) - .5), used = new Set();
  if (R.by === "기권" || R.by === "닥터 스톱") v.t = "압박";
  if (R.win >= 0) A.slice(0, 4).forEach(a => { const s = pick(G, S[voiceOf(a)]); if (used.has(s)) return; used.add(s); post(G, { k: "글", au: authorOf(a), t: fill(s, v), like: likesOf(G, a) }); });
  /* 저격: 비슷한 자리의 말 센 선수가 이름을 부름 */
  const c = A.slice(4).concat(G.fs.filter(x => !x.mine && !x.retired && x.org === f.org && wcOf(x) === wcOf(f) && Math.abs(x.elo - f.elo) < 130 && x.id !== o.id && !isChamp(G, x))).find(x => !x.mine && x.org === f.org && wcOf(x) === wcOf(f) && !isChamp(G, x) && [0, 4].includes(voiceOf(x)) && !busy(G, x.id));
  if (win && c && rnd(G) < .45) selfReply(G, f, c, post(G, { k: "글", au: authorOf(c), t: fill(pick(G, CALL), v), like: likesOf(G, c) }));
  /* 스타의 응원: 이기면 가끔 랭킹 5위 안 선수가 우리 선수를 올려 줌 */
  let star = null; const top = (f.org === 2 ? worldOf(G) : national(G)).slice(0, 6).filter(x => !x.mine && x.id !== o.id); if (win && R.how !== "판정" && top.length && rnd(G) < .25) { star = pick(G, top); const d = addFol(f, .3, 150); f.press = true; post(G, { k: "글", au: authorOf(star), t: fill("다들 {a} 경기 봤나? 이 선수, 오래 기억하게 될 거다.", v), like: likesOf(G, star) * 3, fx: `팔로워 +${folStr(d)}, 부담 때문에 다음 경기 침착함 -1` }); star = star.name; }
  const shot = { a: authorOf(f), b: authorOf(o), who: R.win === 1 ? 1 : 0, how: R.how, by: R.by };
  /* 상대도 제 말투대로 올린다 */
  { const r = win ? "패" : R.win < 0 ? "무" : "승", w = toneOdds(o, r, f); let q = rnd(G) * (w[0] + w[1] + w[2]), i = 0; while (i < 2 && q >= w[i]) q -= w[i++]; post(G, { k: "사진", au: authorOf(o), t: fill(pick(G, OWN[voiceOf(o)][r][i]), { o: f.name }), like: likesOf(G, o) * (R.win === 1 ? 2 : 1), shot }); }
  selfPost(G, f, o, post(G, { k: "사진", au: authorOf(f), t: "", like: 0, shot, res: win ? "승" : R.win < 0 ? "무" : "패", on: o.name })); return star;
}
/* ── 우리 선수의 SNS. 감독은 손대지 않는다. 선수가 제 말투대로 올리고, 받아치고, 넘긴다 ── */
/* 말투마다 [설명, 경기 뒤 글이 감사 · 높임 · 도발일 비율, 이름을 부르는 글에 받아칠 확률 %] */
const VOICE_D = [["거침없이 찌르는 말투", 25, 5, 70, 80], ["늘 공손한 말투", 40, 56, 4, 10], ["농담으로 넘기는 말투", 55, 20, 25, 45], ["차분히 따지는 말투", 28, 62, 10, 25], ["큰소리치는 말투", 32, 6, 62, 90]];
const TONE = ["팬에게 감사", "상대를 높임", "도발", "감독에게 고마움", "감독 탓"];
/* 말투 → 결과 → [감사, 높임, 도발]. 감독 = [고마움, 탓] */
const OWN = [
  { 승: [["응원 소리 들렸다. 시끄럽고 좋더라.", "내 편 들어 준 사람들, 오늘은 발 뻗고 자라.", "이긴 날에도 욕하는 사람이 있네. 부지런하다. 고맙다.", "오늘 온 사람들은 본전 뽑았다."], ["{o}, 맷집 하나는 인정한다.", "{o}, 도망은 안 가더라. 그건 좋게 본다."], ["{o}, 그 실력으로 여기까지 온 게 용하다.", "다음엔 좀 센 상대로 줘라. 땀도 안 났다.", "{o|이/가} 이긴다던 사람들, 댓글 지우지 마라. 다 봐 뒀다.", "{o}, 다음에는 준비하고 와라.", "손이 덜 풀렸다. {o} 말고 한 명 더 데려와라."]],
    패: [["졌다. 그래도 끝까지 남아 준 사람들은 기억한다.", "진 날 남는 사람이 진짜다. 얼굴 봐 뒀다.", "오늘은 욕먹을 만했다. 그래도 와 줘서 고맙다."], ["{o|이/가} 더 잘했다. 이 말 두 번은 안 한다.", "{o}, 오늘은 네가 맞았다."], ["{o}, 오늘 운 다 썼다. 다음엔 없다.", "한 번 이겼다고 들뜨지 마라, {o}.", "졌다고 조용해질 줄 알았나. 다시 잡아라.", "{o}, 축하 파티는 짧게 해라. 금방 다시 간다."]],
    무: [["판정은 마음에 안 든다. 응원은 마음에 든다."], ["{o}, 쉽게 안 무너지더라."], ["{o}, 종이 살렸다. 고마워해라.", "무승부? 나는 이긴 걸로 기억한다."]],
    감독: [["작전 짠 감독이 제일 독하다. 그래서 같이한다.", "감독 말 안 들었으면 졌다. 이건 인정한다.", "욕은 내가 먹고 작전은 감독이 짠다. 좋은 팀이다."], ["작전이 이상했다. 누구라고는 말 안 한다.", "코너가 조용하더라. 나만 싸웠다."]] },
  { 승: [["응원해 주신 덕분에 이겼습니다. 정말 고맙습니다.", "먼 길 와 주신 분들, 조심히 들어가셨길 바랍니다.", "부족했는데 끝까지 이름을 불러 주셔서 힘이 났습니다.", "이 승리를 함께 땀 흘린 동료들에게 돌립니다."], ["{o} 선수, 정말 강했습니다. 많이 배웠습니다.", "좋은 경기를 만들어 준 {o} 선수에게 고맙습니다.", "{o} 선수, 얼른 회복하시고 또 뵙겠습니다."], ["죄송하지만 {o} 선수, 다음에도 제가 이깁니다."]],
    패: [["좋은 결과를 못 드려 죄송합니다. 응원은 다 들었습니다.", "고개 숙여 감사드립니다. 더 준비해서 오겠습니다.", "실망시켜 드려 죄송합니다. 다시 일어서겠습니다."], ["{o} 선수, 축하합니다. 오늘은 저보다 강했습니다.", "{o} 선수에게 배운 밤입니다. 처음부터 다시 하겠습니다.", "{o} 선수의 준비가 더 좋았습니다. 존경합니다."], ["{o} 선수, 다음에는 제 차례입니다. 실례하겠습니다."]],
    무: [["승부를 못 내 아쉽습니다. 끝까지 봐 주셔서 고맙습니다."], ["{o} 선수와 꼭 다시 겨루고 싶습니다."], ["{o} 선수, 다음에는 끝을 보겠습니다."]],
    감독: [["감독님 말씀대로 했더니 이겼습니다. 감사합니다, 감독님.", "오늘 승리는 감독님 것입니다.", "힘들 때 믿어 주신 감독님께 고개 숙여 감사드립니다."], ["체육관과 이야기를 나눠 봐야 할 것 같습니다.", "제 탓이 큽니다. 다만 작전은 아쉬웠습니다."]] },
  { 승: [["이겼다! 오늘 치킨은 내가 산다. 말만", "응원 덕분에 이겼다. 얼굴은 좀 부었다", "엄마, 나 이겼어. 전화 좀 받아", "이긴 기념으로 오늘은 버스 말고 택시 탄다"], ["{o} 주먹 진짜 맵다. 청양고추인 줄", "{o}, 다음에 밥이나 먹자. 얼음찜질하면서"], ["{o}, 퇴근이 빠르시네요", "운동이 덜 됐다. 집에 가서 줄넘기한다", "{o}, 내 주먹이 반갑다고 인사하더라"]],
    패: [["졌다. 그래도 응원 소리는 우리가 이겼다", "오늘은 얼음주머니랑 대화 좀 할게요. 고마워요", "졌는데 배는 고프네. 인생이란"], ["{o} 주먹에 별을 봤다. 예쁘더라", "{o}, 어디서 배웠어? 나도 등록 좀"], ["{o}, 이제 전반전 끝났다. 후반전에 보자", "{o}, 오늘 건 연습 경기로 치자"]],
    무: [["비겼다. 치킨도 반반으로 시킨다"], ["{o|이랑/랑} 정들겠다. 한 번 더 하자"], ["{o}, 가위바위보로라도 정하자"]],
    감독: [["우리 감독님 목이 다 쉬었다. 꿀물 들고 간다", "감독님이 웃었다. 1년에 두 번 있는 일이다", "감독님 말 들으면 자다가도 이긴다"], ["코너에서 뭐라고 했는지 아직도 모르겠다", "작전판 거꾸로 든 사람 누구야"]] },
  { 승: [["계획대로 풀렸다. 응원은 계획보다 컸다.", "거리 싸움이 전부였다. 끝까지 봐 준 분들께 고맙다.", "응원해 준 분들 덕에 끝까지 계산대로 움직였다."], ["{o}의 움직임은 영상보다 빨랐다. 좋은 선수다.", "{o|은/는} 빈틈이 적었다. 답을 찾는 데 오래 걸렸다.", "이겼지만 고칠 곳이 세 군데 보였다. {o} 덕분이다."], ["{o}의 약점은 영상 10분이면 다 보인다.", "{o|은/는} 준비한 게 하나뿐이었다. 하나만 막으면 됐다."]],
    패: [["진 이유를 찾았다. 응원해 준 분들께는 결과로 갚겠다.", "진 날의 기록이 제일 값지다. 끝까지 봐 준 분들께 고맙다."], ["{o}의 거리 조절이 좋았다. 졌고, 배웠다.", "{o|이/가} 준비를 더 잘했다. 영상부터 다시 본다.", "{o|은/는} 내 버릇을 읽고 있었다. 버릇부터 고친다."], ["{o}, 답은 나왔다. 다시 하면 다르다.", "{o}, 같은 답은 두 번 안 통한다."]],
    무: [["채점표를 다시 봤다. 응원만큼은 만점이었다."], ["{o|과/와} 나는 지금 딱 같은 자리에 있다."], ["숫자로는 내가 앞섰다. {o}도 알 것이다."]],
    감독: [["감독의 작전이 맞았다. 나는 그대로 했을 뿐이다.", "코너의 한마디가 정확했다. 그게 차이였다.", "감독과 세운 계획표, 오늘 전부 지웠다."], ["준비한 작전이 상대와 맞지 않았다. 내 탓만은 아니다.", "준비 방향부터 틀렸다. 다시 이야기해야 한다."]] },
  { 승: [["내 팬들은 보는 눈이 있다. 오늘도 맞았지?", "왔고, 이겼고, 간다. 박수는 받아 둔다.", "오늘 온 사람들은 나중에 손주한테 자랑해라."], ["{o}, 나랑 이만큼 버텼으면 잘한 거다.", "{o}, 내 옆에 서 있던 것만으로도 경력이다."], ["벨트 닦아 놔라. 내가 가지러 간다.", "{o}? 벌써 이름도 가물가물하다.", "이 체급에 나를 막을 사람이 있긴 하나.", "불 켜라. 벌써 끝났다."]],
    패: [["오늘은 주인공이 좀 늦는 날이다. 자리 지켜 줘라.", "별도 가끔은 구름에 가린다. 기다려 줘서 고맙다.", "졌는데도 박수가 나오더라. 이게 나다."], ["{o}, 오늘 하루는 너한테 빌려준다.", "{o}, 나를 이긴 건 평생 자랑거리다."], ["{o}, 잠깐 맡겨 둔 거다. 곧 찾으러 간다.", "챔피언 이야기에는 원래 이런 장면이 한 번 있다.", "{o}, 2편 예고 나왔다. 제목은 복수."]],
    무: [["비겨도 제일 멋있던 건 나다. 봐 줘서 고맙다."], ["{o}, 나랑 비긴 걸 평생 자랑해라."], ["{o}, 다음엔 채점까지 안 간다."]],
    감독: [["나를 고른 감독도 보는 눈이 있다. 그건 인정.", "최고의 선수에게는 최고의 감독이 붙는다.", "감독님, 사인은 나중에 해 드릴게요."], ["나는 잘했다. 작전이 나를 못 따라왔다.", "명마도 길을 잘못 들면 늦는다."]] }
];
/* 경기가 없는 날. {o} 상대 {n} 연승 {k} 요즘 키우는 것 */
const DAILY = [
  { 예고: ["{o}, 이번 주가 마지막 휴가다. 푹 쉬어라.", "{o} 경기 봤다. 졸려서 끝까지는 못 봤다.", "{o} 쪽에서 말이 많더라. 케이지에서는 몇 마디나 하나 보자.", "다음 주다. {o|은/는} 변명이나 미리 적어 둬라.", "{o} 걱정은 안 한다. {o} 코너가 걱정이다.", "내가 진다는 사람들, 다음 주에 조용히 만들어 준다."],
    부상: ["누워 있으니까 다들 조용하네. 다 적어 두고 있다.", "쉬는 동안 내 자리 넘보는 사람들 봤다. 기다려라.", "다쳤다고 끝난 줄 아는 사람들, 돌아가면 제일 먼저 찾는다."], 감량: ["배고프다. 말 걸지 마라.", "닭가슴살 얼굴만 봐도 화가 난다.", "내 앞에서 먹는 얘기 하는 사람, 이름 적는다.", "체중계랑 싸우는 중이다. 이쪽이 먼저다."],
    연패: ["욕해도 된다. 대신 다음 경기도 봐라.", "바닥에서 보니까 누가 등 돌리는지 잘 보인다."], 연승: ["{n}연승이다. 아직도 운이라는 사람 손 들어라.", "{n}연승. 다음 상대는 각오하고 와라."], 훈련: ["오늘 스파링 상대 셋 다 집에 일찍 갔다.", "{k} 연습 중이다. 누구한테 쓸지는 정해 놨다.", "남들 쉴 때 한 번 더 때렸다. 그 차이다.", "샌드백이 또 터졌다. 새로 사 달라고 해야겠다."] },
  { 예고: ["준비 잘 마쳤습니다. {o} 선수도 다치지 말고 만나요.", "다음 주 경기입니다. 좋은 모습 보여 드리겠습니다.", "{o} 선수, 좋은 경기 부탁드립니다.", "떨리지만 준비한 것을 믿겠습니다. 응원 부탁드립니다.", "함께 땀 흘린 분들 덕분에 여기까지 왔습니다. 잘하고 오겠습니다.", "{o} 선수와 같은 케이지에 서게 되어 영광입니다."],
    부상: ["치료 잘 받고 있습니다. 걱정해 주셔서 고맙습니다.", "조급해하지 않고 잘 낫겠습니다.", "쉬는 동안 다른 선수들 경기를 응원하겠습니다."], 감량: ["감량 막바지입니다. 조금만 더 힘내겠습니다.", "물 한 모금이 이렇게 고마운 줄 몰랐습니다.", "체중 잘 맞추고 있습니다. 걱정하지 마세요.", "식단 챙겨 주시는 분들께 늘 감사합니다."],
    연패: ["요즘 결과가 좋지 않습니다. 더 땀 흘리겠습니다.", "응원이 아깝지 않은 선수로 돌아오겠습니다."], 연승: ["{n}연승, 모두 응원 덕분입니다. 들뜨지 않겠습니다.", "{n}연승을 했지만 아직 배울 것이 많습니다."], 훈련: ["오늘도 훈련 잘 마쳤습니다. 감독님, 고생하셨습니다.", "요즘 {k}에 집중하고 있습니다. 조금씩 늘고 있습니다.", "새벽 운동 마치고 먹는 밥이 제일 맛있습니다.", "체육관 청소까지 하고 들어갑니다. 좋은 하루 보내세요."] },
  { 예고: ["다음 주에 {o} 만난다. 선물은 주먹이다", "경기 끝나면 먹을 것 37개 적어 놨다", "{o|이랑/랑} 약속 잡혔다. 장소는 케이지", "긴장돼서 양말을 짝짝이로 신고 나왔다. 좋은 징조다", "등장할 때 넘어지지만 말자. 다음 주 목표다", "{o}, 살살 하자는 말은 안 할게. 너만 살살 해 줘"],
    부상: ["병원 밥에도 등급이 있다. 오늘은 별 두 개", "의사 선생님이 뛰지 말래서 누워서 섀도복싱 했다", "리모컨 드는 팔만 세지고 있다"], 감량: ["꿈에 떡볶이가 나왔다. 깨기 싫었다", "오늘 저녁은 공기다. 맛은 담백하다", "먹는 방송 보면서 물 마셨다. 반은 먹은 셈이다", "샐러드가 말을 걸기 시작했다"],
    연패: ["연패 탈출 방 구합니다. 보증금 없음", "이기는 법 아시는 분 쪽지 주세요. 저는 까먹었습니다"], 연승: ["{n}연승 기념으로 라면에 계란 {n}개", "{n}연승 중. 집에서는 아직도 설거지 담당"], 훈련: ["줄넘기 천 개 했다. 셌냐고? 대충", "{k} 연습하다가 집 문을 부쉈다. 감독님께는 비밀", "스파링 중에 웃음 터져서 둘 다 혼났다", "감독님이 한 세트만 더 하자고 하셨다. 세 번째 들었다"] },
  { 예고: ["{o}의 첫 2분을 서른 번 돌려 봤다. 준비됐다.", "이번 경기는 거리에서 정해진다. 지켜봐 달라.", "{o}의 버릇 하나를 찾았다. 무엇인지는 경기 날 공개.", "준비는 97%까지 왔다. 나머지 3%는 케이지에서 채운다.", "1라운드는 문제 읽기, 2라운드는 풀이. 순서대로 간다.", "{o} 쪽도 나를 연구했을 것이다. 그래서 하나를 숨겨 뒀다."],
    부상: ["회복도 훈련이다. 하루에 하나씩 나아진다.", "쉬는 동안 경기 영상 40개를 봤다. 보이는 게 다르다.", "몸은 쉬고 머리는 일한다."], 감량: ["물 2리터, 소금 0. 계획대로 빠지고 있다.", "어제보다 줄었다. 그래프 모양이 예쁘다.", "감량도 작전이다. 마지막 이틀이 진짜다.", "배고픔은 40분이면 지나간다. 재 봤다."],
    연패: ["진 경기들을 나란히 놓고 봤다. 같은 실수였다.", "지는 데도 이유가 있다. 이번 주는 그 이유만 판다."], 연승: ["{n}연승. 이길 때 고쳐야 진짜 강해진다.", "{n}연승에는 운도 섞여 있다. 운이 없는 날을 준비한다."], 훈련: ["오늘은 {k}만 두 시간 했다. 조금 보인다.", "쉬는 것도 훈련표에 있다. 빼먹지 않는다.", "훈련 일지를 처음부터 다시 읽었다. 답은 늘 적혀 있었다.", "같은 동작 500번. 480번째부터 맞기 시작했다."] },
  { 예고: ["다음 주, 불은 내가 끈다. 자리 잡고 앉아라.", "{o}, 사진 많이 찍어 둬라. 멀쩡할 때.", "다음 주 대회 포스터, 내 얼굴이 좀 작더라.", "{o} 이름은 다음 주까지만 외워 두면 된다.", "경기 말고 대관식이라고 불러라.", "늦게 오는 사람은 못 본다. 금방 끝난다."],
    부상: ["내가 쉬는 동안 랭킹 잘 지키고 있어라.", "영웅은 원래 한 번 누웠다 일어난다.", "내가 없으니까 대회가 심심하지? 알고 있다."], 감량: ["굶어도 잘생겼다. 이건 어쩔 수 없다.", "살이 빠질수록 복근이 말을 건다.", "체중계도 내 앞에서는 긴장한다.", "조각은 원래 깎아야 나온다."],
    연패: ["바닥을 찍었으니 이제 오를 일만 남았다.", "전설에는 꼭 힘든 장면이 있다. 지금이 그 장면이다."], 연승: ["{n}연승. 세기 귀찮으니까 누가 대신 세라.", "{n}연승? 겨우 그만큼이었나. 더 많은 줄 알았다."], 훈련: ["체육관 거울이 제일 바쁘다. 나만 본다.", "{k}까지 좋아지면 반칙 아닌가.", "훈련 구경하러 오는 사람이 늘었다. 표를 팔아야 하나.", "오늘도 완벽했다. 내일은 더 완벽할 예정이다."] }
];
const BITE = [["말 길게 할 것 없다. 날짜 잡아라.", "입 말고 주먹으로 하자.", "이름 부른 거 후회하게 해 준다."], ["좋습니다. 케이지에서 뵙겠습니다.", "말씀 잘 들었습니다. 피하지 않겠습니다."], ["좋다, 진 사람이 밥 사기", "주소 보내라. 아니, 날짜 보내라", "내 이름 받침까지 맞게 썼네. 합격"], ["기록을 비교해 봤다. 해볼 만하다. 붙자.", "이길 확률이 더 높다. 피할 이유가 없다."], ["줄 서라고 하려다 특별히 먼저 받아 준다.", "겁도 없이 나를 부르네. 좋다.", "나를 부르면 유명해지긴 한다. 와라."]];
const PASS = [["너 말고 위에서 연락 오면 그때 답한다.", "알림 껐다."], ["말씀 감사합니다. 경기는 감독님이 정하십니다.", "좋게 봐 주셔서 고맙습니다. 훈련하러 가겠습니다."], ["읽음 표시 안 뜨게 하는 법 아는 사람", "지금 라면 물 올려서 바쁨"], ["지금은 서로 얻을 게 없다.", "순위표부터 보고 다시 이야기하자."], ["누구시죠?", "내 급이 되면 다시 불러라."]];
/* 최근에 한 말은 피한다 */
function sayOwn(G, f, L, v) { const K = L.filter(s => !(f.said || []).includes(s)), s = pick(G, K.length ? K : L); f.said = [s, ...(f.said || [])].slice(0, 8); return fill(s, v); }
/* 경기 뒤 무슨 글을 올릴지: 말투의 비율에 특성, 결과, 감독과의 신뢰를 얹는다 */
function toneOdds(f, res, o) {
  const T = t => f.tm.includes(t), [, a, b, c] = VOICE_D[voiceOf(f)], m = [a, b, c, 0, 0];
  if (T("안하무인")) m[2] += 30; if (T("천하태평")) m[2] *= .5; if (T("전전긍긍")) m[2] *= .3; if (T("용호상박") && o && (o.rival || o.dare === f.id)) m[2] += 40; if (res === "패") m[2] *= T("와신상담") ? 2.5 : .6; if (f.tame > 0) m[2] *= .5;
  const s = m[0] + m[1] + m[2]; if (res === "승" && f.trust >= 75) m[3] = s * .22; if (res === "패" && f.trust < 35) m[4] = s * .6;
  const n = s + m[3] + m[4]; return m.map(v => v / n);
}
function selfPost(G, f, o, p) {
  if (quiet(f)) { p.t = `${j(G.gym, "이/가")} 대신 올립니다. ${{ 승: "오늘 이겼습니다. 응원 고맙습니다.", 패: "오늘은 졌습니다. 다시 준비하겠습니다.", 무: "오늘은 비겼습니다. 끝까지 봐 주셔서 고맙습니다." }[p.res]}`; p.like = Math.round(likesOf(G, f) / 2); p.fx = `휴대폰을 맡아 둔 동안. 팔로워 +${folStr(addFol(f, .02, 5))}`; return p.fx; }
  const W = toneOdds(f, p.res, o), D = OWN[voiceOf(f)]; let q = rnd(G), i = 0, r; while (i < 4 && q >= W[i]) q -= W[i++];
  p.tone = i; p.t = sayOwn(G, f, i > 2 ? D.감독[i - 3] : D[p.res][i], { o: p.on });
  if (i === 0) { f.morale = clamp(f.morale + 5, 0, 100); r = `팔로워 +${folStr(addFol(f, .04, 10))}, 사기 +5`; }
  else if (i === 1) { G.fame = clamp(G.fame + 1, 0, 100); const was = o && o.rival; if (o) o.rival = false; r = was ? "명성 +1, 상대와 앙금이 풀림" : "명성 +1"; }
  else if (i === 2) {
    if (o) o.rival = true; f.talkW = G.week; const loud = f.tm.includes("안하무인");
    if (rnd(G) < .3) { f.morale = clamp(f.morale - 8, 0, 100); r = `역효과. 팔로워 ${folStr(addFol(f, -.05))}, 사기 -8`; } else r = `팔로워 +${folStr(addFol(f, .15 * (loud ? 1.8 : 1), 40))}, ${j(p.on, "이/가")} 라이벌이 됨`;
    if (loud && rnd(G) < .15) { G.money -= 60; r += ", 벌금 60만원"; messAdd(G, f, "벌금"); } news(G, `${f.name}, SNS에서 ${j(p.on, "을/를")} 도발했습니다. ${r}`, "SNS", f.id);
  } else if (i === 3) { G.fame = clamp(G.fame + 1, 0, 100); f.morale = clamp(f.morale + 3, 0, 100); r = "명성 +1, 사기 +3"; }
  else { G.fame = clamp(G.fame - 2, 0, 100); f.trust = clamp(f.trust - 3, 0, 100); r = "명성 -2, 신뢰 -3"; news(G, `${f.name}, SNS에 작전 탓을 했습니다. 감독과의 신뢰가 낮을 때 생기는 일이에요. ${r}`, "SNS", f.id); }
  p.like = likesOf(G, f) + 10; p.fx = `${TONE[i]}. ${r}`; return r;
}
/* 이름을 부르는 글에 받아칠 확률 %. 받아치면 라이벌전 제안이 꼭 오고, 받을지는 감독이 정한다 */
function biteP(f) { const T = t => f.tm.includes(t); if (T("마이동풍")) return 0; let p = VOICE_D[voiceOf(f)][4]; if (T("안하무인")) p += 15; if (T("용호상박")) p += 30; if (T("천하태평")) p *= .5; if (T("전전긍긍")) p *= .4; return clamp(Math.round(p), 0, 97); }
function selfReply(G, f, o, p) {
  const c = quiet(f) || f.retreat > 0 ? 0 : biteP(f), v = voiceOf(f); delete p.call; if (!f || !o || o.retired) { p.fx = "대답하지 않음"; return false; }
  if (rnd(G) * 100 >= c) { if (c) { p.to = f.id; p.re = sayOwn(G, f, PASS[v], {}); } p.fx = c ? "받아치지 않음" : "읽고도 대답하지 않음"; return false; }
  o.rival = true; o.dare = f.id; f.press = true; f.talkW = G.week; const d = addFol(f, .1, 30); p.to = f.id; p.re = sayOwn(G, f, BITE[v], {}); p.fx = `받아침. 팔로워 +${folStr(d)}, 다음 경기 침착함 -1`;
  news(G, `${f.name}, SNS에서 ${o.name}의 도발에 받아쳤습니다. 라이벌전 제안이 오면 받을지 정해 주세요.`, "SNS", f.id); return true;
}
/* 경기가 없는 날에도 제 이야기를 올린다 */
function selfTalk(G, f) {
  if (f.retreat > 0 || quiet(f)) return; /* 합숙 중이거나 감독이 휴대폰을 맡았을 때 */
  const b = G.books.find(b => b.a === f.id), d = b ? b.week - G.week : 99, V = DAILY[voiceOf(f)], bold = f.tm.includes("언행일치"), loud = [0, 4].includes(voiceOf(f)); if (d !== 1 && G.week - (f.talkAt || -9) < 4) return;
  const k = d === 1 ? (bold || rnd(G) < .7 ? "예고" : "") : rnd(G) > .25 ? "" : f.inj.length ? "부상" : d <= 4 && f.kg - limitOf(f) > 3 && !b.hungry ? "감량" : f.streak <= -2 ? "연패" : f.streak >= 3 && rnd(G) < .5 ? "연승" : "훈련"; if (!k) return;
  const X = f.xp || {}, top = Object.keys(X).filter(k => [...GROUPS["타격"], ...GROUPS["그래플링"], ...GROUPS["방어"]].includes(k)).sort((a, b) => X[b] - X[a])[0]; let L = V[k]; if (k === "훈련" && !top) L = L.filter(s => !s.includes("{k")); f.talkAt = G.week; if (k === "감량") b.hungry = 1;
  if (k === "예고" && bold && !b.call) { b.call = 2; return post(G, { k: "글", au: authorOf(f), t: `${F(G, b.b).name}, 두 라운드 안에 끝낸다. 시계 맞춰 놔라.`, like: likesOf(G, f) + 10, fx: "라운드 예고. 맞히면 인기 3배, 틀리면 인기 -8" }); }
  const t = sayOwn(G, f, L, { o: b ? F(G, b.b).name : "", n: f.streak, k: top }), n = addFol(f, k === "예고" ? (loud ? .06 : .03) * (f.tm.includes("안하무인") ? 1.8 : 1) : .02, 5); post(G, { k: "글", au: authorOf(f), t, like: likesOf(G, f) + 10, fx: `팔로워 +${folStr(n)}` });
}
/* 경기 없는 주의 글: 다가오는 경기 예상과 잡담 */
function chatter(G) {
  const b = G.books.find(b => b.week - G.week === 1 || b.week - G.week === 3), A = voices(G, b ? [b.a, b.b] : []); if (!A.length) return;
  if (b) { const f = F(G, b.a), o = F(G, b.b); A.sort(() => rnd(G) - .5).slice(0, 2).forEach(a => { const up = a.mine || power(f) + gauss(G) * 1.6 > power(o); post(G, { k: "글", au: authorOf(a), t: fill(pick(G, SAY["예상"][voiceOf(a)]), { w: (up ? f : o).name, l: (up ? o : f).name }), like: likesOf(G, a) }); }); }
  else if (rnd(G) < .3 && A.some(a => !a.mine)) { const a = pick(G, A.filter(a => !a.mine)), s = pick(G, SAY["잡담"][voiceOf(a)]); if (!G.sns.slice(0, 12).some(p => p.t === s)) post(G, { k: "글", au: authorOf(a), t: s, like: likesOf(G, a) }); }
}
/* 경기 중 실시간 글: 사건 번호 → 글. 라운드를 계산할 때 한꺼번에 만든다 */
function livePosts(G, R, E) {
  const out = {}, A = voices(G, R.S.map(s => s.f.id)); if (!A.length) return out; let last = -3; const seen = new Set();
  E.forEach((e, i) => {
    const fin = R.over && i >= E.length - 2 && (e.tap || ["ko", "highko", "poundko"].includes(e.mv)), W = e.who ? 1 : 0, k = fin ? "end" : e.mv === "kd" ? "kd" : e.big && e.hit ? "big" : e.mv === "tackle" ? "td" : e.mv === "calf" && e.hit && e.snap[1 - W].leg > 30 ? "leg" : e.mv === "high" && e.miss ? "high" : ["guil", "subtop", "subbot"].includes(e.mv) ? "sub" : "";
    if (!k || (!fin && k !== "kd" && (i - last < 3 || rnd(G) < .35))) return;
    const P = []; for (let n = 0; n < (fin ? 3 : k === "kd" ? 2 : 1); n++) { const a = pick(G, A), s = pick(G, LIVE[k]); if (seen.has(s) || P.some(p => p.au.id === a.id)) continue; seen.add(s); P.push({ au: authorOf(a), t: fill(s, { w: R.S[W].f.name, l: R.S[1 - W].f.name, t: e.tech || "공격" }) }); }
    if (P.length) { out[i] = P; last = i; }
  });
  return out;
}
