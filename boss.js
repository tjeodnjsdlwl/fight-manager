/* 감독 성장과 해외 유학. 경기를 치르고 공부한 만큼 단계가 오르고, 오를 때마다 셋 중 하나를 배운다. 화면 없이도 돈다 */
const BOSS = {
  voice: { n: "큰 목소리", g: "경기", max: 2, t: "경기 중 외침이 들릴 확률 +12%" },
  shout: { n: "끝까지 외치기", g: "경기", max: 1, t: "한 라운드에 외침을 세 번까지 해요 (원래 두 번)" },
  min: { n: "빈틈없는 1분", g: "경기", max: 1, t: "라운드 사이 60초에 세 가지를 해요 (원래 두 가지)" },
  lines: { n: "꼼꼼한 작전가", g: "작전", max: 2, t: "미리 정하는 작전이 한 줄 늘어요" },
  combo: { n: "연결의 달인", g: "작전", max: 2, t: "콤비네이션 칸이 하나 늘어요" },
  camp: { n: "반복 연습", g: "작전", max: 2, t: "작전 연습이 15% 더 빨리 몸에 붙어요" },
  scout: { n: "상대 읽기", g: "작전", max: 2, t: "상대 보고서가 매주 5 더 쌓이고, 한 줄이 맞을 확률 +4%" },
  teach: { n: "직접 시범", g: "훈련", max: 2, t: "모든 훈련 효과 +6%" },
  heal: { n: "몸 돌보기", g: "훈련", max: 2, t: "훈련 중 다칠 확률 -20%, 쌓이는 피로 -6%" },
  heart: { n: "다독이는 말", g: "살림", max: 1, t: "져도 사기가 40% 덜 떨어져요" },
  eyes: { n: "신인 보는 눈", g: "살림", max: 1, t: "영입 후보가 52% 알려진 채로 나와요 (원래 12%)" },
  deal: { n: "흥정의 달인", g: "살림", max: 2, t: "계약할 때 체육관 몫을 3% 더 받을 수 있고, 이적료 -10%" }
};
const BOSS_MAX = 15, bossLv = (G, k) => G.boss && G.boss.sk[k] || 0, bossNeed = lv => 40 + lv * 60;
/* 매주 하는 공부: 이름, 한 주 비용(만원), 한 주 경험 */
const STUDY = [["책과 경기 영상", 0, 5], ["지도자 강습", 50, 12], ["명장 특강", 250, 25]];
/* 예전 저장: 그동안 치른 경기만큼 경험을 인정한다. 한 번에 6단계까지 */
function bossFix(G) {
  if (G.boss || !G.total) return G; const B = G.boss = { xp: 0, lv: 1, sk: {}, pick: 0, study: 0 }, T = G.total, n = T.w + T.l + (T.d || 0); if (!n) return G;
  B.xp = T.w * 35 + (n - T.w) * 20 + G.week * 5; while (B.lv < 6 && B.xp >= bossNeed(B.lv)) { B.xp -= bossNeed(B.lv++); B.pick++; } B.xp = Math.min(B.xp, bossNeed(B.lv) - 1); B.old = 1; return G;
}
function bossGain(G, v) { const B = bossFix(G).boss; B.xp += v; while (B.lv < BOSS_MAX && B.xp >= bossNeed(B.lv)) { B.xp -= bossNeed(B.lv++); B.pick++; news(G, `감독 ${B.lv}단계가 됐습니다. 새로 하나를 배울 수 있어요.`, "감독"); } if (B.lv >= BOSS_MAX) B.xp = 0; bossAsk(G); }
/* 고를 것이 있으면 한 번 묻는다. 「나중에」를 누르면 다음 단계가 될 때까지 다시 묻지 않는다 */
const bossAsk = G => { const B = G.boss; if (B.pick > (B.later || 0) && !G.ask.some(a => a.k === "boss")) G.ask.push({ k: "boss" }); };
/* 셋 중 하나. 같은 단계에서는 언제 열어도 같은 셋이 나온다 */
function bossPick(G) {
  const B = G.boss, n = B.lv - B.pick, L = Object.keys(BOSS).filter(k => bossLv(G, k) < BOSS[k].max).sort((a, b) => hash(G.gym + n + a) - hash(G.gym + n + b)), out = [];
  for (const k of L) if (out.length < 3 && !out.some(x => BOSS[x].g === BOSS[k].g)) out.push(k); for (const k of L) if (out.length < 3 && !out.includes(k)) out.push(k); return out;
}
function bossLearn(G, k) { const B = G.boss; if (!B.pick || !BOSS[k] || bossLv(G, k) >= BOSS[k].max) return false; B.sk[k] = bossLv(G, k) + 1; B.pick--; B.later = 0; news(G, `감독이 「${BOSS[k].n}」${j(BOSS[k].n, "을/를").slice(BOSS[k].n.length)} 배웠습니다.`, "감독"); return true; }
/* 경기에서 얻는 경험. 준비와 외침이 맞아떨어질수록 많이 배운다 */
function bossFight(G, b, R, odds) {
  const w = R.win === 0, L = [["경기를 치름", 20]], hit = (R.calls || []).filter(c => c.o.r && c.o.r.lv > 1).length, full = (R.S[0].cbs || []).reduce((s, c) => s + c.full, 0);
  if (w) L.push(["이김", 15]); if (w && !["판정", "실격"].includes(R.how)) L.push(["판정까지 안 가고 끝냄", 8]); if (w && odds <= 45) L.push([`예상 승률 ${odds}%를 뒤집음`, 12]); if (w && b.title) L.push(["벨트를 걸고 이김", 40]);
  if (hit) L.push([`딱 맞은 외침과 작전 ${hit}번`, Math.min(16, hit * 4)]); if (full) L.push([`만든 콤비네이션이 다 들어감 ${full}번`, Math.min(12, full * 4)]);
  const v = L.reduce((s, x) => s + x[1], 0), a = bossFix(G).boss.lv; bossGain(G, v); R.bossXp = { L, v, up: G.boss.lv > a };
}
function bossWeek(G) { const B = bossFix(G).boss; if (G.money < 0 && B.study) { B.study = 0; news(G, "돈이 모자라 감독 공부를 책과 경기 영상으로 바꿨습니다.", "감독"); } if (B.lv < BOSS_MAX) bossGain(G, STUDY[B.study][2]); abroadWeek(G); }

/* ── 해외 유학 ── 4주 동안 외국 체육관에서 배우고 오면 능력치 하나의 한계가 1 오른다 */
const ABROAD_WK = 4, SCHOOL = [
  { n: "사막의 레슬링 학교", s: "사막에", up: ["테이크다운", "테이크다운 방어", "상위 압박"], plan: ["레슬링", "레슬링", "휴식", "레슬링", "체력", "휴식"], cost: 1500 },
  { n: "바닷가 주짓수 도장", s: "바닷가에", up: ["서브미션", "서브미션 방어", "하위 방어"], plan: ["주짓수", "주짓수", "휴식", "주짓수", "체력", "휴식"], cost: 1200 },
  { n: "눈 덮인 타격 체육관", s: "눈 덮인 산에", up: ["카운터", "펀치 정확도", "킥 정확도"], plan: ["타격", "킥", "휴식", "타격", "체력", "휴식"], cost: 1400 }
];
const tripsOf = f => f.trips || [], abroadCost = (f, i) => Math.round(SCHOOL[i].cost * 1.5 ** tripsOf(f).length / 10) * 10;
/* 지금 못 가는 까닭. 갈 수 있으면 빈 글 */
const abroadNo = (G, f) => f.abroad ? "벌써 유학 중이에요" : busy(G, f.id) ? "경기가 잡혀 있어서 지금은 못 가요" : f.inj.length ? "다친 데가 다 나아야 갈 수 있어요" : f.retreat > 0 ? "합숙이 끝나야 갈 수 있어요" : f.left < 1 ? "새 계약부터 맺어야 해요" : "";
const abroadFull = (f, k) => tripsOf(f).some(t => t.k === k) ? "배우고 왔어요" : capOf(f)[ATTRS.indexOf(k)] >= 20 ? "이미 20이에요" : "";
function abroadGo(G, f, i, k) {
  const c = abroadCost(f, i); if (abroadNo(G, f) || abroadFull(f, k) || !SCHOOL[i].up.includes(k) || G.money < c) return false;
  G.money -= c; f.abroad = { s: i, k, w: ABROAD_WK }; f.home = [...f.plan]; f.plan = [...SCHOOL[i].plan]; G.offers = G.offers.filter(o => o.a !== f.id); news(G, `${f.name}, ${ABROAD_WK}주 동안 ${j(SCHOOL[i].n, "으로/로")} 유학을 떠났습니다.`, "유학", f.id); return true;
}
const TRIP_NEWS = [["모래바람 속에서 하루 두 번씩 매트에 섰습니다.", "새벽마다 모래 언덕을 뛰어 올랐습니다.", "학교 대표와 붙어 세 번 넘어뜨리고 네 번 넘어졌습니다."], ["파도 소리를 들으며 바닥 기술을 배웁니다.", "검은 띠 관장에게 열 번 항복했습니다. 표정은 밝습니다.", "도장 막내들에게 이름을 다 외우게 했습니다."], ["눈밭에서 맨발로 발놀림을 익힙니다.", "하루에 삼천 번씩 미트를 칩니다.", "추위에 입이 얼었지만 주먹은 풀렸습니다."]];
function abroadWeek(G) {
  mine(G).forEach(f => { const a = f.abroad; if (!a) return; if (--a.w > 0) return news(G, `${f.name}, ${TRIP_NEWS[a.s][(ABROAD_WK - 1 - a.w) % 3]}`, "유학", f.id);
    const i = ATTRS.indexOf(a.k), c = capOf(f), v = c[i]; c[i] = Math.min(20, v + 1); (f.xp = f.xp || {})[a.k] = (f.xp[a.k] || 0) + .5; f.trips = [...tripsOf(f), { k: a.k, s: a.s, w: G.week }]; f.plan = f.home || f.plan; delete f.abroad; delete f.home; news(G, `${j(f.name, "이/가")} 유학에서 돌아왔습니다. ${a.k} 한계 ${v} → ${c[i]}`, "유학", f.id); });
  G.fs.forEach(f => { if (f.abroad && !f.mine) { delete f.abroad; delete f.home; } });
}
