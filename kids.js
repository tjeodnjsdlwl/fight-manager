/* 유소년반과 올해 목표. 화면 없이도 돈다 */
/* 시설: 이름, 여는 값, 한 주 값, 크는 빠르기, 자리, 잠재력 더하기 (만원) */
const KIDLV = [["동네 반", 300, 20, 1, 2, 0], ["선수반", 4000, 60, 1.15, 3, 2], ["세계 유망주반", 40000, 180, 1.3, 4, 4]];
/* 어디서 온 아이인지: 말, 처음부터 좋은 능력치 */
const KID_FROM = [["유도 도장 집 막내", { "테이크다운": 3, "클린치 싸움": 2 }], ["복싱 전국대회 3위", { "펀치 정확도": 3, "콤비네이션": 2 }], ["놀이터에서 발견", { "순발력": 3, "유연성": 2 }], ["레슬링부 주장", { "테이크다운": 2, "상위 압박": 3 }], ["육상부 출신", { "체력": 3, "발놀림": 2 }], ["태권도 4품", { "킥 정확도": 3, "킥력": 2 }], ["영상 보고 독학", { "경기 운영": 3, "카운터": 1 }], ["쌀집 둘째, 힘이 장사", { "힘": 4 }], ["체조 하다 온 아이", { "유연성": 3, "스크램블": 2 }], ["동생 넷 돌보는 맏이", { "침착함": 3, "투지": 2 }], ["관장님 따라다닌 지 3년", { "훈련 태도": 4 }], ["씨름 장사 손주", { "힘": 2, "테이크다운 방어": 3 }], ["하루 줄넘기 만 개", { "회복력": 3, "체력": 2 }], ["말수 없는 전학생", { "집중력": 4 }]];
const KFOCUS = [["골고루", ["타격", "그래플링", "방어", "신체", "정신"]], ["타격", ["타격", "방어"]], ["그래플링", ["그래플링", "신체"]], ["기초 체력", ["신체", "정신"]]];
const KID_PRO = 18, KID_MAX = 20;
const kidsOf = G => G.kids ? G.kids.L : [];
const kidSeat = G => KIDLV[G.kids.lv][4], kidCost = G => G.kids ? KIDLV[G.kids.lv][2] : 0;
function kidMake(G) {
  const lv = KIDLV[G.kids.lv], age = ri(G, 13, 16), fr = pick(G, KID_FROM), pot = clamp(ri(G, 7, 15) + lv[5] + (rnd(G) < .12 ? 5 : 0), 1, 20);
  const k = makeFighter(G, { sum: 272 + (age - 13) * 15 + ri(G, -10, 10), age, pot, elo: 1000, foreign: 0, wc: ri(G, 0, 5) }); for (const a in fr[1]) k.at[a] = Math.min(16, k.at[a] + fr[1][a]);
  k.look.beard = 0; k.from = fr[0]; k.fo = 0; k.med = []; k.know = 60; return k;
}
const kidTry = G => { G.kids.next = [0, 1, 2].map(() => kidMake(G)); G.kids.w = G.week; };
function kidOpen(G) { if (G.kids || G.money < KIDLV[0][1]) return false; G.money -= KIDLV[0][1]; G.kids = { lv: 0, L: [], next: [], w: G.week }; kidTry(G); news(G, `${G.gym}에 유소년반이 생겼습니다.`, "유소년"); return true; }
function kidUp(G) { const n = KIDLV[G.kids.lv + 1]; if (!n || G.money < n[1]) return false; G.money -= n[1]; G.kids.lv++; kidTry(G); news(G, `유소년반이 ${j(n[0], "으로/로")} 커졌습니다.`, "유소년"); return true; }
function kidTake(G, i) { const k = G.kids.next[i]; if (!k || G.kids.L.length >= kidSeat(G)) return false; k.in = G.week; G.kids.L.push(k); G.kids.next.splice(i, 1); news(G, `${k.age}세 ${j(k.name, "이/가")} 유소년반에 들어왔습니다. ${k.from}.`, "유소년"); return true; }
const kidDrop = (G, id) => { G.kids.L = G.kids.L.filter(k => k.id !== id); };
/* 한 해에 능력치 합이 얼마나 크는지 */
const kidRate = (G, k) => (11 + k.hid["잠재력"] * .7) * KIDLV[G.kids.lv][3] * (1 + (GYM[G.lv].up - 1) * .5) * (.8 + k.at["훈련 태도"] * .02);
/* 이대로 데뷔하면 총합이 얼마쯤 되는지 */
const kidGoalSum = (G, k) => { const left = Math.max(0, (KID_PRO - k.age) * 52 - dateOf(G.week).w + 1); return sumAt(k) + kidRate(G, k) * left / 52; };
const kidLeft = (G, k) => Math.max(0, (KID_PRO - k.age) * 52 - dateOf(G.week).w + 1);
function kidsWeek(G) {
  const K = G.kids; if (!K) return; const d = dateOf(G.week);
  K.L.forEach(k => { let n = kidRate(G, k) / 52; const A = KFOCUS[k.fo || 0][1].flatMap(g => GROUPS[g]); while (n > 0) { const a = pick(G, A), s = Math.min(n, .5); if (k.at[a] < 16) k.at[a] += s; else { const b = pick(G, ATTRS); if (k.at[b] < 16) k.at[b] += s; } n -= s; } });
  if (G.week - K.w >= 13) kidTry(G);
  if (d.w === 26) K.L.forEach(k => {
    if (k.age < 14) return; const z = (sumAt(k) - (348 + (k.age - 13) * 22)) / 14 + gauss(G) * 1.6, m = z > 1.6 ? "금" : z > .7 ? "은" : z > 0 ? "동" : ""; k.med.push([d.y, m]); if (!m) { news(G, `${k.name}, 청소년 대회 첫판에서 졌습니다. 울지는 않았습니다.`, "유소년"); return; }
    cntUp(G, "medal"); G.fame = clamp(G.fame + (m === "금" ? 1.5 : .5), 0, 100); k.at["큰 경기"] = Math.min(18, k.at["큰 경기"] + (m === "금" ? 1.5 : .7)); news(G, `${k.name}, 청소년 대회에서 ${m}메달을 땄습니다. 명성 +${m === "금" ? 1.5 : .5}`, "유소년");
  });
}
function kidsYear(G) { if (!G.kids) return; [...G.kids.L].forEach(k => { k.age++; if (k.age > KID_MAX) return kidLeave(G, k); if (k.age >= KID_PRO) G.ask.push({ k: "debut", kid: k.id }); }); }
/* 데뷔: 진짜 선수가 된다 */
function kidPro(G, k) { delete k.cap; k.base = k.kg; k.w = k.l = 0; k.elo = Math.round(1000 + (sumAt(k) - 405) * 2.2); G.fs.push(k); kidDrop(G, k.id); }
function kidDebut(G, id) {
  const k = kidsOf(G).find(k => k.id === id); if (!k || mine(G).length >= GYM[G.lv].slot) return null; kidPro(G, k); k.home = 1; k.trust = 80; sign(G, k, 35, 8); k.trust = 80; k.pop = 4 + k.med.filter(m => m[1]).length * 3; cntUp(G, "debut"); G.fame = clamp(G.fame + 2, 0, 100);
  news(G, `${j(k.name, "이/가")} ${k.age}세에 프로로 데뷔합니다. ${Math.max(1, Math.round((G.week - k.in) / 52))}년을 우리와 함께 컸습니다.`, "유소년", k.id); makeOffers(G); return k;
}
function kidLeave(G, k) { kidPro(G, k); joinGym(G, k); k.know = 90; G.fame = clamp(G.fame + 1, 0, 100); news(G, `유소년반 출신 ${j(k.name, "이/가")} 다른 체육관에서 프로가 됐습니다. 언젠가 만날 수도 있어요.`, "유소년", k.id); }

/* ── 올해 목표 ── */
const cntUp = (G, k, n = 1) => { G.cnt = G.cnt || {}; G.cnt[k] = (G.cnt[k] || 0) + n; }, cntOf = (G, k) => (G.cnt || {})[k] || 0;
const topOf = (G, fn) => Math.max(0, ...mine(G).map(fn)), rankIn = (G, org) => Math.min(99, ...mine(G).filter(f => f.org === org).map(f => rankOf(G, f)));
const ovNow = f => Math.round(ovr(f)), r5 = v => Math.round(v / 5) * 5, stepOf = r => r > 15 ? 15 : r > 10 ? 10 : r > 5 ? 5 : 3;
const many = k => (G, g) => { const v = Math.min(g.n, cntOf(G, k) - g.b); return [v / g.n, `${v} / ${g.n}`, v >= g.n]; }, reach = fn => (G, g) => { const v = fn(G); return [clamp((v - g.b) / Math.max(1, g.n - g.b), 0, 1), v >= g.n ? "해냈어요" : `지금 ${v}`, v >= g.n]; };
const ranker = org => (G, g) => { const r = rankIn(G, org), q = Math.min(r, 30); return [clamp((30 - q) / (30 - g.n), 0, 1), r <= g.n ? "해냈어요" : r > 15 ? "지금 순위 밖" : `지금 ${r}위`, r <= g.n]; };
/* 난이도 0 쉬움, 1 보통, 2 어려움. n = 목표 숫자, b = 시작할 때 값, p = [채운 비율, 글, 이뤘는지] */
const GOALS = {
  win: { h: 0, t: n => `경기에서 ${n}번 이기기`, n: G => 3 + mine(G).length * 2, b: G => cntOf(G, "win"), p: many("win") },
  fin: { h: 0, t: n => `KO나 서브미션으로 ${n}번 끝내기`, n: G => 1 + mine(G).length * 2, b: G => cntOf(G, "fin"), p: many("fin") },
  fame: { h: 0, t: n => `명성 ${n} 만들기`, if: G => G.fame < 82, n: G => r5(G.fame + 16), b: G => Math.round(G.fame), p: reach(G => Math.round(G.fame)) },
  medal: { h: 0, t: n => `유소년 대회 메달 ${n}개`, if: G => kidsOf(G).some(k => k.age >= 14 && k.age < KID_PRO), n: () => 1, b: G => cntOf(G, "medal"), p: many("medal") },
  ovr: { h: 1, t: n => `오버롤 ${n} 선수 키우기`, if: G => topOf(G, ovNow) < 88, n: G => topOf(G, ovNow) + (topOf(G, ovNow) < 60 ? 4 : 2), b: G => topOf(G, ovNow), p: reach(G => topOf(G, ovNow)) },
  streak: { h: 1, t: n => `${n}연승 달리기`, if: G => topOf(G, f => f.streak) < 6, n: G => Math.max(3, topOf(G, f => f.streak) + 2), b: () => 0, p: reach(G => topOf(G, f => f.streak)) },
  pop: { h: 1, t: n => `인기 ${n} 스타 만들기`, if: G => topOf(G, f => f.pop) < 80, n: G => r5(topOf(G, f => f.pop) + 17), b: G => Math.round(topOf(G, f => f.pop)), p: reach(G => Math.round(topOf(G, f => f.pop))) },
  debut: { h: 1, t: () => "유소년 한 명 프로 데뷔시키기", if: G => kidsOf(G).some(k => k.age >= KID_PRO), n: () => 1, b: G => cntOf(G, "debut"), p: many("debut") },
  gym: { h: 1, t: () => "체육관 넓히기", if: G => GYM[G.lv + 1] && G.money > GYM[G.lv + 1].cost * .3, n: G => G.lv + 1, b: G => G.lv, p: (G, g) => [G.lv >= g.n ? 1 : clamp(G.money / GYM[g.n].cost, 0, .99), G.lv >= g.n ? "해냈어요" : `모은 돈 ${won(G.money)}`, G.lv >= g.n] },
  rank: { h: 2, t: n => `국내 랭킹 ${n}위 안에 한 명`, if: G => mine(G).some(f => f.org === 1) && rankIn(G, 1) > 3, n: G => stepOf(rankIn(G, 1)), b: () => 0, p: ranker(1) },
  up: { h: 2, t: () => "국내 단체에 한 명 올리기", if: G => !mine(G).some(f => f.org > 0), n: () => 1, b: () => 0, p: G => { const y = mine(G).some(f => f.org > 0), v = y ? 1 : clamp((topOf(G, f => f.elo) - 950) / 180, 0, .9); return [v, y ? "해냈어요" : "아직 동네 대회", y]; } },
  belt: { h: 2, t: n => n > 1 ? `타이틀전에서 ${n}번 이기기` : "타이틀전에서 이기기", if: G => Math.min(rankIn(G, 1), rankIn(G, 2)) <= 5, n: G => mine(G).filter(f => isChamp(G, f)).length > 1 ? 3 : rankIn(G, 1) === 0 || rankIn(G, 2) === 0 ? 2 : 1, b: G => cntOf(G, "belt"), p: many("belt") },
  world: { h: 2, t: () => "세계 무대에 한 명 보내기", if: G => rankIn(G, 1) <= 1 && !mine(G).some(f => f.org === 2), n: () => 1, b: () => 0, p: G => { const y = mine(G).some(f => f.org === 2); return [y ? 1 : .5, y ? "해냈어요" : "아직 국내", y]; } },
  wrank: { h: 2, t: n => `세계 랭킹 ${n}위 안에 한 명`, if: G => mine(G).some(f => f.org === 2) && rankIn(G, 2) > 3, n: G => stepOf(rankIn(G, 2)), b: () => 0, p: ranker(2) }
};
const goalOne = G => [80, 200, 500, 1500][G.lv], goalAll = G => [500, 1500, 3000, 10000][G.lv], HALL_FEE = 5;
function goalNew(G) {
  const old = G.goal ? G.goal.L.map(g => g.k) : [], L = [0, 1, 2].map(h => { const K = Object.keys(GOALS).filter(k => GOALS[k].h === h && (!GOALS[k].if || GOALS[k].if(G))), N = K.filter(k => !old.includes(k)); return pick(G, N.length ? N : K.length ? K : ["win"]); });
  G.goal = { y: dateOf(G.week).y, one: goalOne(G), all: goalAll(G), L: [...new Set(L)].map(k => ({ k, n: GOALS[k].n(G), b: GOALS[k].b(G) })) };
}
const goalText = g => GOALS[g.k].t(g.n), goalP = (G, g) => g.ok ? [1, "해냈어요", true] : GOALS[g.k].p(G, g);
function goalWeek(G) {
  if (!mine(G).length && !G.goal) return; if (!G.goal) goalNew(G); const Y = G.goal; if (Y.won) return;
  Y.L.forEach(g => { if (!g.ok && goalP(G, g)[2]) { g.ok = G.week; G.money += Y.one; news(G, `올해 목표를 이뤘습니다. ${goalText(g)}. 상금 ${won(Y.one)}`, "목표"); } });
  if (Y.L.every(g => g.ok)) { Y.won = 1; G.money += Y.all; G.hallP = (G.hallP || 0) + 1; G.fame = clamp(G.fame + 3, 0, 100); news(G, `올해 목표를 모두 이뤘습니다! 투자금 ${won(Y.all)}, 명예 점수 +1`, "목표"); G.ask.push({ k: "goalall", y: Y.y, all: Y.all, L: Y.L.map(goalText) }); }
}
function goalYear(G) { if (!mine(G).length) return; const o = G.goal; if (o) goalWeek(G); const a = o ? [o.L.filter(g => g.ok).length, o.L.length] : null; goalNew(G); G.ask.push({ k: "goalnew", a, y: G.goal.y }); }
/* 경기가 끝나면 세어 둔다 */
function goalFight(G, b, R) { if (R.win !== 0) return; cntUp(G, "win"); if (!["판정", "실격"].includes(R.how)) cntUp(G, "fin"); if (b.title) cntUp(G, "belt"); }
