/* 토너먼트 강화 카드. 대진이 나올 때 한 장, 이길 때마다 한 장. 세 장 가운데 골라 대회가 끝날 때까지 쌓는다.
   상대도 두 번 이길 때마다 한 장씩 얻는다. t.cd = { 선수: [[카드, 등급], …] }, t.rr = 다시 뽑기를 썼는지 */
const TC_T = ["노말", "레어", "유니크"];
/* 등급이 나올 확률 %. 128강 앞부터 결승 앞까지, 올라갈수록 좋은 카드가 잘 나온다 */
const TC_P = [[80, 18, 2], [74, 22, 4], [66, 27, 7], [58, 31, 11], [48, 36, 16], [38, 40, 22], [28, 42, 30]];
/* 이름, 그림, 효과 글(# 자리에 숫자), 등급별 %, 우승하면 남길 수 있는 능력치, [함께 붙는 나쁜 효과 글, 등급별 %] */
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
  glass: ["유리 대포", "bolt", "주는 피해 +#%", [18, 30, 50], "공격성", ["받는 피해 +#%", [8, 12, 18]]]
};
/* 줄이는 효과는 아무리 쌓아도 여기까지 */
const TC_CAP = { def: 60, dodge: 50, chin: 70, tdd: 75, gas: 60, heal: 85 };
const tcOf = (t, id) => t && t.cd && t.cd[id] || [];
/* 쌓은 카드의 합 */
function tcSum(L) { const s = {}; L.forEach(([k, r]) => { s[k] = (s[k] || 0) + TC[k][3][r]; if (TC[k][5]) s.open = (s.open || 0) + TC[k][5][1][r]; }); for (const k in s) if (TC_CAP[k]) s[k] = Math.min(TC_CAP[k], s[k]); return s; }
/* 선수에게 맞는 카드가 조금 더 잘 나온다 */
function tcWt(f, k) { const gr = (attr(f, "테이크다운") + attr(f, "상위 압박") + attr(f, "서브미션")) / 3, kk = (attr(f, "킥력") + attr(f, "킥 정확도")) / 2; return ["td", "sub", "pound"].includes(k) ? clamp((gr - 3) / 7, .25, 1.6) : k === "kick" ? clamp((kk - 3) / 7, .3, 1.6) : k === "purse" && !f.mine ? 0 : k === "heal" ? .7 : 1; }
const tcTier = (G, r) => { const P = TC_P[Math.min(TC_P.length - 1, r)], z = rnd(G) * 100; return z < P[0] ? 0 : z < P[0] + P[1] ? 1 : 2; };
/* 서로 다른 카드 n장 */
function tcDraw(G, f, r, n = 3, skip = []) { const L = []; while (L.length < n) { const K = Object.keys(TC).filter(k => !skip.includes(k) && !L.some(x => x[0] === k)), W = K.map(k => tcWt(f, k)); let z = rnd(G) * W.reduce((s, w) => s + w, 0), i = 0; while (i < K.length - 1 && (z -= W[i]) > 0) i++; L.push([K[i], tcTier(G, r)]); } return L; }
const tcAdd = (t, id, c) => { t.cd = t.cd || {}; (t.cd[id] = t.cd[id] || []).push(c); };
/* 상대도 두 번 이길 때마다 한 장. 우리와 만날 때 정한다 */
const tcFoe = (G, t, f, k) => { while (tcOf(t, f.id).length < Math.floor(k / 2)) tcAdd(t, f.id, tcDraw(G, f, tcOf(t, f.id).length * 2 + 1, 1)[0]); };
/* 우리 선수에게 세 장을 펼친다. 뽑힌 카드는 저장해 두어 껐다 켜도 그대로다 */
const tcAsk = (G, t, f, r) => G.ask.push({ k: "tnc", t: t.id, f: f.id, r, L: tcDraw(G, f, r) });
function tcPick(G, a, i) { const t = tnById(G, a.t); if (!t || !a.L[i]) return false; tcAdd(t, a.f, a.L[i]); return true; }
function tcRoll(G, a) { const t = tnById(G, a.t), f = F(G, a.f); if (!t || t.rr || !f) return false; t.rr = 1; a.L = tcDraw(G, f, a.r, 3, a.L.map(x => x[0])); return true; }
/* 경기에 싣기 */
const BX = (s, k) => s.bx && s.bx[k] || 0;
const tcLoad = (G, S, id) => { const t = tnById(G, id); if (t) S.forEach(s => { const L = tcOf(t, s.f.id); if (L.length) s.bx = tcSum(L); }); };
/* 때리는 쪽과 맞는 쪽 카드를 함께 본 피해 배수. kind = punch, kick, pound */
const bxDmg = (F, a, b, kind, head) => !a.bx && !b.bx ? 1 : (1 + (BX(a, kind) + BX(a, "glass") + (F.round === 1 ? BX(a, "first") : 0) + (a.sta < 50 ? BX(a, "fury") : 0)) / 100) * (1 - BX(b, "def") / 100) * (1 + BX(b, "open") / 100) * (head ? bxKo(a, b) : 1);
const bxKo = (a, b) => !a.bx && !b.bx ? 1 : (1 + BX(a, "ko") / 100) * (1 - BX(b, "chin") / 100);
/* 확률표에 한 줄로 보탠다. up 은 내 카드, dn 은 상대 카드 */
function bxL(L, a, b, up, dn) { if (!a.bx && !b.bx) return; const p = Math.max(0, L.reduce((s, l) => s + l[1], 0)), u = p * BX(a, up) / 100, d = (p + u) * BX(b, dn) / 100; if (u) L.push([`강화 카드: ${TC[up][0]}`, u]); if (d) L.push([`상대 강화 카드: ${TC[dn][0]}`, -d]); }
/* 우승한 선수는 쌓은 카드 가운데 하나를 몸에 남긴다 */
function tcKeep(G, a, k) { const f = F(G, a.f), n = TC[k][4]; f.at[n] = Math.min(20, f.at[n] + 1); news(G, `${f.name}, 토너먼트 우승으로 ${n} +1. 「${TC[k][0]}」 카드가 몸에 남았습니다.`, "대회", f.id); return n; }
