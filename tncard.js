/* 토너먼트 강화 카드. 대진이 나올 때 한 장, 이길 때마다 한 장. 세 장 가운데 골라 대회가 끝날 때까지 쌓는다.
   상대도 두 번 이길 때마다 한 장씩 얻는다. t.cd = { 선수: [[카드, 등급], …] }, t.rr = 다시 뽑기를 썼는지.
   같은 카드를 또 뽑으면 강화되고, 정해진 두 장이 모이면 조합 효과가 붙는다 */
const TC_T = ["노말", "레어", "유니크"];
/* 등급이 나올 확률 %. 128강 앞부터 결승 앞까지, 올라갈수록 좋은 카드가 잘 나온다 */
const TC_P = [[80, 18, 2], [74, 22, 4], [66, 27, 7], [58, 31, 11], [48, 36, 16], [38, 40, 22], [28, 42, 30]];
/* 이름, 그림, 효과 글(# 자리에 숫자), 등급별 %, 우승하면 남길 수 있는 능력치, [함께 붙는 나쁜 효과 글, 등급별 %, 나쁜 효과 이름].
   그림 뒤 글에 once 가 붙은 카드는 뽑는 순간 한 번 쓰고 사라진다 */
const TC = {
  punch: ["묵직한 주먹", "fist", "펀치 피해 +#%", [15, 26, 44], "펀치력"],
  kick: ["쇠몽둥이 다리", "fist", "킥 피해 +#%", [27, 43, 64], "킥력"],
  hit: ["매의 눈", "eye", "타격 적중률 +#%", [10, 16, 25], "펀치 정확도"],
  ko: ["한 방", "fist", "머리 피해와 KO 확률 +#%", [13, 21, 32], "카운터"],
  first: ["기습", "bolt", "1라운드 피해 +#%", [16, 28, 46], "순발력"],
  fury: ["막판 뒤집기", "bolt", "체력 50 아래면 피해 +#%", [42, 68, 105], "투지"],
  td: ["탱크", "grab", "테이크다운 성공률 +#%", [32, 52, 82], "테이크다운"],
  sub: ["문어발", "grab", "서브미션 성공률 +#%", [50, 85, 140], "서브미션"],
  pound: ["망치질", "grab", "파운딩 피해 +#%", [50, 85, 140], "파운딩"],
  def: ["강철 몸", "guard", "받는 피해 -#%", [10, 16, 24], "맷집"],
  dodge: ["흐르는 물", "guard", "상대 적중률 -#%", [9, 14, 21], "머리 움직임"],
  chin: ["무쇠 턱", "guard", "머리 피해와 KO당할 확률 -#%", [12, 19, 29], "맷집"],
  tdd: ["깊은 뿌리", "guard", "상대 테이크다운 성공률 -#%", [25, 42, 65], "테이크다운 방어"],
  gas: ["두 개의 심장", "heart", "체력 소모 -#%", [14, 22, 34], "체력"],
  rest: ["깊은 숨", "heart", "라운드 사이 회복 +#%", [60, 100, 160], "회복력"],
  heal: ["질긴 피부", "heart", "출혈과 다칠 확률 -#%", [35, 55, 80], "피부"],
  purse: ["흥행 카드", "coin", "대전료와 상금 +#%", [20, 40, 80], "큰 경기"],
  glass: ["유리 대포", "bolt", "주는 피해 +#%", [18, 30, 50], "공격성", ["받는 피해 +#%", [8, 12, 18]]],
  /* 능력치를 올린다 */
  power: ["괴력", "arm", "힘 +#, 펀치력과 킥력도 그 절반만큼", [3, 5, 8], "힘"],
  speed: ["번개 발", "bolt", "순발력과 발놀림 +#", [3, 5, 8], "순발력"],
  all: ["백전노장", "star", "침착함, 집중력, 경기 운영, 작전 수행 +#", [2, 4, 6], "침착함"],
  /* 싸우는 법을 바꾼다 */
  stand: ["오뚝이", "tumb", "KO될 순간 한 번 버티고 체력 +#", [10, 25, 45], "투지"],
  vamp: ["흡혈귀", "drop", "준 피해의 #%만큼 체력 회복", [10, 17, 27], "회복력"],
  thorn: ["가시 갑옷", "thorn", "맞은 피해의 #%를 되돌려줌", [10, 18, 29], "맷집"],
  snow: ["눈덩이", "snow", "이긴 경기마다 주는 피해 +#%", [4, 6, 10], "집중력"],
  exec: ["사냥 본능", "axe", "상대가 휘청이거나 머리를 크게 다치면 피해 +#%", [35, 60, 95], "공격성"],
  bone: ["뼈 사냥꾼", "bone", "이와 코, 뼈를 부러뜨릴 확률 +#%", [150, 260, 420], "힘"],
  one: ["외길 주먹", "one", "펀치 피해 +#%", [32, 50, 76], "펀치력", ["킥 피해 -#%", [50, 50, 50], "nokick"]],
  /* 뽑는 순간 쓴다 */
  loot: ["약탈자", "bag", "앞으로 #번, 이기면 카드 한 장 더", [1, 2, 3], "", 0, "once"],
  dice: ["도박사", "dice", "다음 세 장이 모두 유니크. 이번 경기는 체력 #으로 시작", [60, 75, 90], "", 0, "once"],
  twin: ["쌍둥이 거울", "twin", "가장 좋은 카드를 # 등급으로 한 장 더", TC_T, "", 0, "once"],
  temper: ["담금질", "anvil", "낮은 카드 #장을 한 등급 위로", [1, 2, 3], "", 0, "once"]
};
const tcOnce = k => TC[k][6] === "once";
/* 같은 카드를 또 뽑으면 그냥 더하지 않고 이만큼 더 세진다: 1장, 2장, 3장부터 */
const TC_UP = [1, 1, 1.25, 1.6], tcUp = n => TC_UP[Math.min(3, n)], tcLv = n => n > 2 ? "각성" : n > 1 ? "강화" : "";
/* 조합: 두 장이 모이면 붙는 효과 [이름, 카드, 카드, 글, 효과] */
const TC_SET = [
  ["철거반", "punch", "ko", "머리 피해와 KO 확률 +15%", { ko: 15 }], ["나비와 벌", "hit", "dodge", "내 적중률 +8%, 상대 적중률 -8%", { hit: 8, dodge: 8 }], ["요새", "def", "chin", "받는 피해 -10%", { def: 10 }],
  ["늪", "td", "sub", "서브미션 성공률 +50%", { sub: 50 }], ["말뚝", "tdd", "pound", "파운딩 피해 +50%", { pound: 50 }], ["불사신", "stand", "vamp", "버틸 때 체력 +30", { stand: 30 }],
  ["폭주 기관차", "gas", "rest", "3라운드부터 피해 +25%", { late: 25 }], ["벼랑 끝", "glass", "fury", "체력 50 아래면 피해 +40%", { fury: 40 }], ["고슴도치", "thorn", "heal", "되돌려주는 피해 +12%", { thorn: 12 }],
  ["통나무 베기", "kick", "power", "킥 피해 +25%", { kick: 25 }], ["첫차", "first", "speed", "1라운드 피해 +25%", { first: 25 }], ["사형 집행", "exec", "bone", "휘청이는 상대에게 피해 +35%", { exec: 35 }], ["눈사태", "snow", "all", "이긴 경기마다 피해 +4%", { snow: 4 }]
];
const tcSets = L => TC_SET.filter(([, a, b]) => L.some(x => x[0] === a) && L.some(x => x[0] === b));
/* 줄이는 효과는 아무리 쌓아도 여기까지 */
const TC_CAP = { def: 60, dodge: 50, chin: 70, tdd: 75, gas: 60, heal: 85, thorn: 90, vamp: 80, nokick: 50 };
const tcOf = (t, id) => t && t.cd && t.cd[id] || [];
/* 쌓은 카드의 합 */
function tcSum(L) { const s = {}, n = {}; L.forEach(([k, r]) => { n[k] = (n[k] || 0) + 1; s[k] = (s[k] || 0) + TC[k][3][r]; const x = TC[k][5], o = x && (x[2] || "open"); if (x) s[o] = (s[o] || 0) + x[1][r]; }); for (const k in n) s[k] = Math.round(s[k] * tcUp(n[k])); tcSets(L).forEach(x => { for (const k in x[4]) s[k] = (s[k] || 0) + x[4][k]; }); for (const k in s) if (TC_CAP[k]) s[k] = Math.min(TC_CAP[k], s[k]); return s; }
/* 선수에게 맞는 카드가 조금 더 잘 나온다 */
function tcWt(f, k, L = [], r = 0) { if (tcOnce(k)) return !f.mine || k !== "twin" && k !== "temper" && r > 5 || k === "twin" && !L.length || k === "temper" && !L.some(x => x[1] < 2) ? 0 : .6; const gr = (attr(f, "테이크다운") + attr(f, "상위 압박") + attr(f, "서브미션")) / 3, kk = (attr(f, "킥력") + attr(f, "킥 정확도")) / 2; return ["td", "sub", "pound"].includes(k) ? clamp((gr - 3) / 7, .25, 1.6) : k === "kick" ? clamp((kk - 3) / 7, .3, 1.6) : k === "purse" && !f.mine ? 0 : k === "heal" ? .7 : 1; }
/* 가진 카드는 더 자주 다시 나오고(강화), 조합의 나머지 한 장도 조금 더 잘 나온다 */
const tcPull = (L, k) => L.some(x => x[0] === k) ? 2.4 : TC_SET.some(([, a, b]) => k === a && L.some(x => x[0] === b) || k === b && L.some(x => x[0] === a)) ? 1.7 : 1;
const tcTier = (G, r) => { const P = TC_P[Math.min(TC_P.length - 1, r)], z = rnd(G) * 100; return z < P[0] ? 0 : z < P[0] + P[1] ? 1 : 2; };
/* 서로 다른 카드 n장 */
function tcDraw(G, f, r, n = 3, skip = [], H = [], top = 0) { const L = []; while (L.length < n) { const K = Object.keys(TC).filter(k => !skip.includes(k) && !L.some(x => x[0] === k)), W = K.map(k => tcWt(f, k, H, r) * tcPull(H, k)); let z = rnd(G) * W.reduce((s, w) => s + w, 0), i = 0; while (i < K.length - 1 && (z -= W[i]) > 0) i++; L.push([K[i], top ? 2 : tcTier(G, r)]); } return L; }
const tcAdd = (t, id, c) => { t.cd = t.cd || {}; (t.cd[id] = t.cd[id] || []).push(c); };
/* 상대도 두 번 이길 때마다 한 장. 우리와 만날 때 정한다 */
const tcFoe = (G, t, f, k) => { while (tcOf(t, f.id).length < Math.floor(k / 2)) tcAdd(t, f.id, tcDraw(G, f, tcOf(t, f.id).length * 2 + 1, 1, [], tcOf(t, f.id))[0]); };
/* 우리 선수에게 세 장을 펼친다. 뽑힌 카드는 저장해 두어 껐다 켜도 그대로다 */
function tcAsk(G, t, f, r) {
  let got = 0; if (r > 0 && t.lt > 0) { /* 약탈자: 이긴 상대의 카드를 빼앗고, 상대가 빈손이면 아무 카드나 */ t.lt--; const m = (t.r[r - 1] || []).find(m => m.a === f.id || m.b === f.id), O = m ? tcOf(t, m.a === f.id ? m.b : m.a).slice().sort((x, y) => y[1] - x[1]) : []; got = O[0] ? [...O[0]] : tcDraw(G, f, r, 1, Object.keys(TC).filter(tcOnce), tcOf(t, f.id))[0]; tcAdd(t, f.id, got); got = [...got, O[0] ? 1 : 0]; }
  const top = t.gu ? 1 : 0; t.gu = 0; G.ask.push({ k: "tnc", t: t.id, f: f.id, r, L: tcDraw(G, f, r, 3, [], tcOf(t, f.id), top), ...(got ? { got } : {}), ...(top ? { top } : {}) });
}
/* 거울이 비출 카드: 등급이 가장 높은 것, 같으면 많이 모은 것 */
const tcBest = L => L.slice().sort((x, y) => y[1] - x[1] || L.filter(z => z[0] === y[0]).length - L.filter(z => z[0] === x[0]).length)[0];
/* 뽑는 순간 쓰는 카드를 쓴 뒤의 카드 묶음 */
function tcUse(L, [k, r]) { if (k === "twin") return [...L, [tcBest(L)[0], r]]; if (k === "temper") { const N = L.map(x => [...x]); for (let n = TC[k][3][r]; n > 0; n--) { const x = N.filter(x => x[1] < 2).sort((x, y) => x[1] - y[1])[0]; if (!x) break; x[1]++; } return N; } return tcOnce(k) ? L : [...L, [k, r]]; }
function tcPick(G, a, i) { const t = tnById(G, a.t), c = a.L[i]; if (!t || !c) return false; const [k, r] = c; if (k === "loot") t.lt = (t.lt || 0) + TC[k][3][r]; if (k === "dice") { t.gu = 1; t.gb = [a.r, TC[k][3][r]]; } t.cd = t.cd || {}; t.cd[a.f] = tcUse(tcOf(t, a.f), c); return true; }
function tcRoll(G, a) { const t = tnById(G, a.t), f = F(G, a.f); if (!t || t.rr || !f) return false; t.rr = 1; a.L = tcDraw(G, f, a.r, 3, a.L.map(x => x[0]), tcOf(t, f.id), a.top); return true; }
/* 경기에 싣기 */
const BX = (s, k) => s.bx && s.bx[k] || 0;
const tcLoad = (G, S, id) => { const t = tnById(G, id); if (!t) return; S.forEach(s => {
  const L = tcOf(t, s.f.id); if (s.f.id === t.me && t.gb && t.gb[0] === t.st - 1) s.sta = Math.min(s.sta, t.gb[1]); if (!L.length) return; const b = s.bx = tcSum(L); s.tw = Math.max(0, t.st - 1);
  const up = (k, v) => { if (v) s.s[k] = Math.max(s.s[k], Math.min(24, s.s[k] + v)); }; ["침착함", "집중력", "경기 운영", "작전 수행"].forEach(k => up(k, b.all)); up("힘", b.power); up("펀치력", Math.round((b.power || 0) / 2)); up("킥력", Math.round((b.power || 0) / 2)); up("순발력", b.speed); up("발놀림", b.speed);
}); };
/* 때리는 쪽과 맞는 쪽 카드를 함께 본 피해 배수. kind = punch, kick, pound */
const bxDmg = (F, a, b, kind, head) => !a.bx && !b.bx ? 1 : (1 + (BX(a, kind) + BX(a, "glass") + (F.round === 1 ? BX(a, "first") : 0) + (a.sta < 50 ? BX(a, "fury") : 0) + BX(a, "snow") * (a.tw || 0) + (F.round > 2 ? BX(a, "late") : 0) + (b.head > 50 || F.s < b.rock ? BX(a, "exec") : 0) + (kind === "punch" ? BX(a, "one") : 0)) / 100) * (kind === "kick" ? 1 - BX(a, "nokick") / 100 : 1) * (1 - BX(b, "def") / 100) * (1 + BX(b, "open") / 100) * (head ? bxKo(a, b) : 1);
const bxKo = (a, b) => !a.bx && !b.bx ? 1 : (1 + BX(a, "ko") / 100) * (1 - BX(b, "chin") / 100);
/* 맞힌 뒤: 흡혈귀는 체력을 채우고, 가시 갑옷은 때린 쪽도 아프게 한다 */
function bxHit(a, b, dmg) { const v = BX(a, "vamp"), t = BX(b, "thorn"); if (v) a.sta = Math.min(100, a.sta + dmg * v / 100); if (t) { const d = dmg * t / 100; a.head += d * .35; a.sta = Math.max(0, a.sta - d * .25); b.dealt += d; b.pts += d; } }
/* 오뚝이: 끝날 순간을 경기에 한 번 버틴다 */
function bxStand(F, v, s) { const b = F.S[v], k = BX(b, "stand"); if (!k || b.stood) return false; b.stood = 1; b.sta = Math.min(100, b.sta + k); b.head = Math.min(b.head, 45); say(F, v, "step", `오뚝이! ${nm(b)}, 정신을 놓을 순간 눈을 번쩍 뜹니다! 체력 +${k}`, { big: true }, s + .12); return true; }
/* 확률표에 한 줄로 보탠다. up 은 내 카드, dn 은 상대 카드 */
function bxL(L, a, b, up, dn) { if (!a.bx && !b.bx) return; const p = Math.max(0, L.reduce((s, l) => s + l[1], 0)), u = p * BX(a, up) / 100, d = (p + u) * BX(b, dn) / 100; if (u) L.push([`강화 카드: ${TC[up][0]}`, u]); if (d) L.push([`상대 강화 카드: ${TC[dn][0]}`, -d]); }
/* 우승한 선수는 쌓은 카드 가운데 하나를 몸에 남긴다 */
function tcKeep(G, a, k) { const f = F(G, a.f), n = TC[k][4]; f.at[n] = Math.min(20, f.at[n] + 1); news(G, `${f.name}, 토너먼트 우승으로 ${n} +1. 「${TC[k][0]}」 카드가 몸에 남았습니다.`, "대회", f.id); return n; }
