/* 감량 일정, 사기, 선수 면담, 기자회견 질문. 화면 없이도 돈다 */
/* 계체까지 남은 주를 보고 이번 주에 감량을 며칠 할지. 하루에 .38kg 쯤 빠진다 */
function cutDays(f, left) {
  const day = .38 * POWER[f.force ?? 1][1], r = f.kg - limitOf(f) - safeCut(f) + .25 - 2 * day, W = left - 1; if (left > 20) return 0;
  if (W < 1) return clamp(Math.ceil((r + 2 * day) / day), 2, 4); if (r <= 0) return f.kg < f.base - .6 && f.kg > limitOf(f) + safeCut(f) ? 1 : 0;
  return r > (W - 1) * 2 * day || f.kg < f.base - .6 ? clamp(Math.ceil(r / (W * day)), 1, 4) : 0;
}
const lastWeek = (f, left) => { const n = cutDays(f, left); return ["영상 분석", "감량", n > 2 ? "감량" : "휴식", n > 3 ? "감량" : "휴식", "감량", "휴식"]; };
/* 사기가 하는 일: 60이 보통 */
const moodFx = f => ({ "투지": Math.round((f.morale - 60) / 14), "집중력": Math.round((f.morale - 60) / 18), "순발력": Math.round((f.morale - 60) / 26) });
const moodGrow = f => f.mine ? clamp(1 + (f.morale - 60) * .004, .8, 1.14) : 1;

/* ── 선수가 찾아오는 면담 ── */
const bump = (f, k, v) => { f[k] = clamp(f[k] + v, 0, 100); };
const lastLoss = f => { const h = f.hist[f.hist.length - 1]; return h && h.r === "패" ? h : null; };
const VOW = { rematch: "재대결", title: "타이틀전" }, VOW_W = 40;
const vowSet = (G, f, k, o) => { f.vow = { k, o: o || 0, by: G.week + VOW_W }; bump(f, "trust", 6); };
/* 대답: [감독이 하는 일, 설명, 바뀌는 숫자, 실제로 하는 일] */
const VISIT = {
  "재대결": { p: 3, if: (G, f) => { const h = lastLoss(f), o = h && F(G, h.id); return o && !o.retired && !o.mine && o.org === f.org && wcOf(o) === wcOf(f) && !f.vow; }, x: (G, f) => ({ o: lastLoss(f).id }), t: (G, f, a) => `지난번에 진 ${F(G, a.o).name}, 한 번만 더 붙게 해 주십시오. 잠이 안 옵니다.`, o: (G, f, a) => [
    ["잡아 주겠다고 약속한다", `${VOW_W}주 안에 그 경기를 받아야 해요`, "신뢰 +6, 못 지키면 -12", () => { vowSet(G, f, "rematch", a.o); const o = F(G, a.o); o.dare = f.id; return "약속했습니다. 상대에게도 연락을 넣었어요"; }],
    ["아직 이르다고 말한다", "조금 더 갈고닦고 붙자고 해요", "사기 -4, 훈련 태도 +1", () => { bump(f, "morale", -4); f.at["훈련 태도"] = Math.min(20, f.at["훈련 태도"] + 1); return "입을 꾹 다물고 샌드백으로 갔습니다"; }],
    ["진 경기를 같이 돌려 본다", "왜 졌는지 하나씩 짚어요", "경기 운영 +0.5, 사기 +2", () => { bump(f, "morale", 2); f.at["경기 운영"] = Math.min(20, f.at["경기 운영"] + .5); return "세 번 돌려 봤습니다. 고개를 끄덕였어요"; }]] },
  "휴식": { p: 3, if: (G, f) => f.fat > 42, t: () => "감독님, 몸이 천근입니다. 일주일만 쉬면 안 되겠습니까?", o: (G, f) => [
    ["푹 쉬고 오라고 한다", "이번 주 훈련이 통째로 비어요", "피로 -40, 사기 +8", () => { f.fat = Math.max(0, f.fat - 40); bump(f, "morale", 8); f.xp = Object.fromEntries(Object.entries(f.xp || {}).map(([k, v]) => [k, v * .75])); return "집에 가서 열네 시간을 잤답니다"; }],
    ["반만 줄여 준다", "아침 훈련만 빼 줘요", "피로 -15, 사기 +3", () => { f.fat = Math.max(0, f.fat - 15); bump(f, "morale", 3); return "그 정도면 버틸 만하답니다"; }],
    ["지금이 고비라고 한다", "투지는 오르지만 서운해해요", "투지 +0.5, 신뢰 -5", () => { f.at["투지"] = Math.min(20, f.at["투지"] + .5); bump(f, "trust", -5); return "이를 악물고 다시 뛰었습니다"; }]] },
  "타이틀": { p: 3, if: (G, f) => f.org > 0 && !isChamp(G, f) && rankOf(G, f) <= 6 && f.streak >= 2 && !f.vow, t: (G, f) => `${rankStr(G, f)}까지 왔습니다. 이제 벨트 걸린 경기를 하고 싶습니다.`, o: (G, f) => [
    ["올해 안에 잡아 준다고 약속한다", `${VOW_W}주 안에 타이틀전을 받아야 해요`, "신뢰 +6, 사기 +6, 못 지키면 신뢰 -12", () => { vowSet(G, f, "title"); bump(f, "morale", 6); return "눈빛이 달라졌습니다"; }],
    ["한 명만 더 이기고 가자", "서두르지 않아요", "침착함 +0.5", () => { f.at["침착함"] = Math.min(20, f.at["침착함"] + .5); return "알겠다고 했습니다. 표정은 조금 아쉬워 보여요"; }],
    ["아직 멀었다고 한다", "콧대를 꺾어요", "사기 -8, 훈련 태도 +1.5", () => { bump(f, "morale", -8); f.at["훈련 태도"] = Math.min(20, f.at["훈련 태도"] + 1.5); return "문을 조금 세게 닫고 나갔습니다"; }]] },
  "가불": { p: 1.2, if: (G, f) => G.money > 250 && f.pop < 45, t: () => "이번 달 월세가 밀렸습니다. 백만원만 먼저 당겨 주실 수 있을까요?", o: (G, f) => [
    ["그냥 준다", "갚지 말고 이겨서 보답하라고 해요", "돈 -100만, 신뢰 +10, 충성심 +1", () => { G.money -= 100; bump(f, "trust", 10); f.hid["충성심"] = Math.min(20, f.hid["충성심"] + 1); return "봉투를 두 손으로 받았습니다"; }],
    ["관원 지도 일을 준다", "저녁 수업을 맡겨요", "피로 +10, 신뢰 +4", () => { f.fat = Math.min(100, f.fat + 10); bump(f, "trust", 4); return "저녁반 아이들이 벌써 좋아합니다"; }],
    ["안 된다고 한다", "체육관도 빠듯해요", "신뢰 -5, 사기 -4", () => { bump(f, "trust", -5); bump(f, "morale", -4); return "괜찮다고는 했습니다"; }]] },
  "재능": { p: 2, if: (G, f) => f.w + f.l < 8 || f.streak <= -2, t: () => "솔직하게 말씀해 주세요. 제가 이 일에 재능이 있긴 한 겁니까?", o: (G, f) => [
    ["느낀 그대로 말한다", `감독이 보는 잠재력은 별 ${potStar(f)}개예요`, potStar(f) >= 4 ? "사기 +12" : potStar(f) === 3 ? "사기 +3, 신뢰 +5" : "사기 -6, 신뢰 +8", () => { const s = potStar(f); if (s >= 4) bump(f, "morale", 12); else if (s === 3) { bump(f, "morale", 3); bump(f, "trust", 5); } else { bump(f, "morale", -6); bump(f, "trust", 8); } return s >= 4 ? "입꼬리가 내려오질 않습니다" : "솔직하게 말해 줘서 고맙답니다"; }],
    ["재능보다 땀이라고 한다", "하던 대로 하자고 해요", "훈련 태도 +1", () => { f.at["훈련 태도"] = Math.min(20, f.at["훈련 태도"] + 1); return "말없이 줄넘기를 다시 잡았습니다"; }],
    ["밥부터 먹자고 한다", "국밥집에 데려가요", "돈 -5만, 사기 +6, 신뢰 +2", () => { G.money -= 5; bump(f, "morale", 6); bump(f, "trust", 2); return "국밥 두 그릇을 비웠습니다"; }]] },
  "불면": { p: 2, if: (G, f) => f.morale < 46, t: () => "요즘 잠을 못 잡니다. 눈을 감으면 자꾸 그날 경기가 보여요.", o: (G, f) => [
    ["밤새 이야기를 들어 준다", "체육관 불을 끄지 않았어요", "사기 +12, 신뢰 +5", () => { bump(f, "morale", 12); bump(f, "trust", 5); return "새벽 네 시에야 웃었습니다"; }],
    ["상담 선생님을 붙인다", "전문가에게 맡겨요", "돈 -80만, 사기 +18", () => { G.money -= 80; bump(f, "morale", 18); return "두 번 만나더니 잠을 잔답니다"; }],
    ["훈련으로 잊자고 한다", "몸을 움직이면 나아질 거예요", "사기 +4, 피로 +8", () => { bump(f, "morale", 4); f.fat = Math.min(100, f.fat + 8); return "땀은 흘렸지만 표정은 그대로예요"; }]] },
  "배우기": { p: 2.5, if: () => true, x: (G, f) => { const L = [...GROUPS["타격"], ...GROUPS["그래플링"]].filter(k => room(f, k) >= 1 && !(f.want || {})[k]); return { sk: L.length ? pick(G, L) : "가드" }; }, t: (G, f, a) => `요즘 영상을 많이 봤습니다. ${j(a.sk, "을/를")} 제대로 배워 보고 싶습니다.`, o: (G, f, a) => [
    ["그 훈련을 넣어 준다", "훈련표에 +를 하나 찍어요", `사기 +6, ${a.sk} 집중 훈련`, () => { f.want = { ...(f.want || {}), [a.sk]: 1 }; bump(f, "morale", 6); return "바로 매트로 뛰어갔습니다"; }],
    ["직접 시범을 보인다", "감독이 한 시간 붙잡고 가르쳐요", `${a.sk} +0.4, 신뢰 +2`, () => { f.at[a.sk] = Math.min(20, f.at[a.sk] + .4); bump(f, "trust", 2); return "감독님 허리가 조금 아픕니다"; }],
    ["지금 할 일부터 하자고 한다", "계획을 지켜요", "집중력 +0.5, 사기 -3", () => { f.at["집중력"] = Math.min(20, f.at["집중력"] + .5); bump(f, "morale", -3); return "알겠다고 하고 돌아갔습니다"; }]] },
  "체급": { p: 2, if: (G, f) => f.kg - limitOf(f) > 7.5 && wcStep(wcOf(f), 1) !== undefined && !busy(G, f.id), t: (G, f) => `살 빼는 게 너무 힘듭니다. ${j(WC[wcStep(wcOf(f), 1)].n, "으로/로")} 올리면 안 되겠습니까?`, o: (G, f) => [
    ["체급을 올려 준다", isChamp(G, f) ? "벨트는 내려놓아야 해요" : "더 큰 상대와 싸우게 돼요", "감량 줄어듦, 사기 +8", () => { const w = wcStep(wcOf(f), 1); if (!moveClass(G, f, w)) return "지금은 옮길 수 없었습니다"; bump(f, "morale", 8); return `${WC[w].n} 선수가 됐습니다`; }],
    ["식단 선생님을 붙인다", "먹으면서 빼는 법을 배워요", "돈 -120만, 감량 능력 +2", () => { G.money -= 120; f.at["감량 능력"] = Math.min(20, f.at["감량 능력"] + 2); return "닭가슴살이 이렇게 맛있는 줄 몰랐답니다"; }],
    ["조금만 더 버티자고 한다", "지금 체급에서 힘이 더 세요", "사기 -5", () => { bump(f, "morale", -5); return "한숨을 쉬고 체중계에 올라갔습니다"; }]] },
  "부모님": { p: 1.2, if: (G, f) => f.age <= 25 && !(f.vis1 || []).includes("부모님"), t: () => "어머니가 그만두라고 하십니다. 얼굴 다칠까 봐 경기를 못 보시겠대요.", o: (G, f) => [
    ["체육관에 모셔 온다", "훈련하는 모습을 보여 드려요", "신뢰 +8, 수비 훈련 +", () => { bump(f, "trust", 8); f.want = { ...(f.want || {}), "가드": Math.max(1, (f.want || {})["가드"] || 0) }; return "어머니가 반찬을 다섯 통 두고 가셨습니다"; }],
    ["경기에 초대한다", "맨 앞자리를 비워 둬요", "투지 +1, 큰 경기 -0.5", () => { f.at["투지"] = Math.min(20, f.at["투지"] + 1); f.at["큰 경기"] = Math.max(1, f.at["큰 경기"] - .5); return "어머니 앞에서 지고 싶지 않답니다"; }],
    ["스스로 정하라고 한다", "네 인생이라고 말해요", "침착함 +0.5, 신뢰 -2", () => { f.at["침착함"] = Math.min(20, f.at["침착함"] + .5); bump(f, "trust", -2); return "하룻밤 생각하고 다시 나왔습니다"; }]] },
  "형님": { p: 2.5, if: (G, f) => mine(G).length > 1 && mine(G).some(x => x !== f && mentorK(f, x)), x: (G, f) => { const x = mine(G).find(x => x !== f && mentorK(f, x)); return { o: x.id, sk: mentorK(f, x) }; }, t: (G, f, a) => `${F(G, a.o).name} 선수한테 ${j(a.sk, "을/를")} 배우고 싶습니다. 말 좀 해 주시겠습니까?`, o: (G, f, a) => { const x = F(G, a.o); return [
    ["둘을 붙여 준다", "4주 치를 한 번에 배워요", `${a.sk} +0.7, 가르치는 쪽 피로 +10`, () => { f.at[a.sk] = Math.min(20, f.at[a.sk] + .7); x.fat = Math.min(100, x.fat + 10); bump(f, "morale", 4); return `${j(x.name, "이/가")} 귀찮은 척하면서 다 알려 줬습니다`; }],
    ["직접 부탁해 보라고 한다", "둘이 알아서 하게 둬요", "둘 다 신뢰 +2", () => { bump(f, "trust", 2); bump(x, "trust", 2); return "둘이 떡볶이를 먹으러 갔습니다"; }],
    ["각자 할 일이 있다고 한다", "섞이지 않게 해요", "사기 -3", () => { bump(f, "morale", -3); return "알겠다고 했습니다"; }]]; } },
  "은퇴": { p: 3, if: (G, f) => f.age >= 32 && f.streak <= -1, t: () => "거울을 보니 아저씨가 서 있습니다. 저, 언제까지 할 수 있을까요?", o: (G, f) => [
    ["할 수 있는 데까지 같이 간다", "끝까지 옆에 있겠다고 해요", "신뢰 +8, 사기 +6", () => { bump(f, "trust", 8); bump(f, "morale", 6); return "눈이 조금 빨개졌습니다"; }],
    ["몸 관리에 돈을 쓴다", "재활 선생님을 붙여요", "돈 -150만, 회복력 +1.5", () => { G.money -= 150; f.at["회복력"] = Math.min(20, f.at["회복력"] + 1.5); return "아침이 훨씬 가볍답니다"; }],
    ["후배를 가르쳐 보라고 한다", "다음 길을 보여 줘요", "경기 운영 +1, 투지 -0.5", () => { f.at["경기 운영"] = Math.min(20, f.at["경기 운영"] + 1); f.at["투지"] = Math.max(1, f.at["투지"] - .5); return "의외로 잘 가르칩니다"; }]] }
};
/* 저 선수가 훨씬 잘하는 기술 하나 */
const mentorK = (f, x) => [...GROUPS["타격"], ...GROUPS["그래플링"]].filter(k => x.at[k] - f.at[k] >= 3 && f.at[k] < 17).sort((a, b) => (x.at[b] - f.at[b]) - (x.at[a] - f.at[a]))[0];
/* 약속을 지켰는지 */
function vowWeek(G, f) {
  const v = f.vow; if (!v) return; const o = v.o && F(G, v.o), gone = v.k === "rematch" && (!o || o.retired || o.mine || o.org !== f.org || wcOf(o) !== wcOf(f));
  if (gone) { delete f.vow; return; }
  if (G.books.some(b => b.a === f.id && (v.k === "title" ? b.title : b.b === v.o))) { delete f.vow; bump(f, "trust", 6); bump(f, "morale", 8); news(G, `${VOW[v.k]} 약속을 지켰습니다. ${f.name}, 신뢰 +6, 사기 +8`, "약속", f.id); return; }
  if (o) o.dare = f.id; if (G.week > v.by) { delete f.vow; bump(f, "trust", -12); bump(f, "morale", -8); news(G, `${VOW[v.k]} 약속을 못 지켰습니다. ${f.name}, 신뢰 -12, 사기 -8`, "약속", f.id); }
}
function talksWeek(G) {
  const M = mine(G), few = M.length < 2; M.forEach(f => {
    vowWeek(G, f); if (f.retreat > 0 || f.inj.length && f.inj[0].weeks > 6 || G.week - (f.visW ?? f.joined ?? 0) < (few ? 4 : 7) || G.ask.some(a => a.k === "visit") || rnd(G) > (few ? .34 : .16)) return;
    const L = Object.keys(VISIT).filter(k => VISIT[k].if(G, f) && !(f.vis1 || []).slice(-3).includes(k)); if (!L.length) return;
    let q = rnd(G) * L.reduce((s, k) => s + VISIT[k].p, 0), k = L[0]; for (const x of L) { q -= VISIT[x].p; if (q <= 0) { k = x; break; } }
    f.visW = G.week; f.vis1 = [...(f.vis1 || []), k].slice(-8); G.ask.push({ k: "visit", f: f.id, m: k, ...(VISIT[k].x ? VISIT[k].x(G, f) : {}) });
  });
}
function visitDo(G, a, c) { const f = F(G, a.f), r = VISIT[a.m].o(G, f, a)[c][3](); news(G, `${f.name} 면담. ${r}.`, "면담", f.id); return r; }

/* ── 기자회견 질문 더하기. 앞의 8개는 world.js ── */
PRESS.push(
  { q: "연승이 길어지고 있습니다. 부담은 없으신가요?", if: f => f.streak >= 3 }, { q: "연패 중입니다. 이번에도 지면 어떻게 되는 겁니까?", if: f => f.streak <= -2 },
  { q: "지난 경기를 KO로 끝내셨죠. 이번에도 판정까지 안 갑니까?", if: f => { const h = f.hist[f.hist.length - 1]; return h && h.r === "승" && /KO/.test(h.how || ""); } }, { q: "상대는 아직 진 적이 거의 없습니다. 어디가 약해 보입니까?", if: (f, o) => o.l <= 2 && o.w >= 6 },
  { q: "나이 차이가 꽤 납니다. 경험으로 누르실 겁니까?", if: (f, o) => f.age - o.age >= 6 }, { q: "상대가 훨씬 노련합니다. 어린 패기로 되겠습니까?", if: (f, o) => o.age - f.age >= 6 },
  { q: "키 차이가 큽니다. 안으로 들어갈 방법은 있습니까?", if: (f, o) => o.cm - f.cm >= 6 }, { q: "상대는 바닥 싸움의 달인입니다. 넘어지면 끝 아닙니까?", if: (f, o) => attr(o, "서브미션") >= 14 },
  { q: "상대 주먹이 무섭다는 말이 많습니다. 턱은 준비됐습니까?", if: (f, o) => attr(o, "펀치력") >= 15 }, { q: "세계 무대입니다. 국내와 무엇이 다릅니까?", if: (f, o, g, b) => b.org === 2 },
  { q: "비행기를 오래 타셨습니다. 컨디션은 어떻습니까?", if: (f, o, g, b) => b.far > 0 }, { q: "고향 팬들 앞입니다. 응원이 힘이 됩니까, 부담이 됩니까?", if: (f, o, g, b) => b.far === 0 },
  { q: "이번 대회 표가 다 팔렸다고 합니다. 누구 덕입니까?", if: f => f.pop >= 45 }, { q: "처음 보는 분도 계실 것 같습니다. 자기소개를 부탁드립니다.", if: f => f.pop < 15 },
  { q: "최근 글 때문에 말이 많았습니다. 하실 말씀 있으신가요?", if: f => (f.messL || []).length > 0 }, { q: "산에서 훈련하셨다던데, 곰은 만나셨습니까?", if: (f, o, g, b) => b.camped && !(b.far > 0) },
  { q: "챔피언 자리는 지키기가 더 어렵다던데요.", if: (f, o, g, b) => b.title && f.streak > 1 }, { q: "벌써 세 번째 만남입니다. 이제 질리지 않으십니까?", if: (f, o) => f.hist.filter(h => h.id === o.id).length >= 2 },
  { q: "감량이 힘들었다는 소문이 있습니다. 괜찮으십니까?", if: f => f.kg - limitOf(f) > 4 }, { q: "부상에서 돌아온 지 얼마 안 됐습니다. 몸은 다 나았습니까?", if: f => Object.keys(f.weak).length > 0 },
  { q: "이번 경기 전날 밤, 무엇을 드실 겁니까?" }, { q: "상대의 어떤 점을 훔치고 싶으십니까?" }, { q: "이기면 가장 먼저 누구에게 전화하시겠습니까?" }, { q: "훈련 중에 가장 많이 한 기술은 무엇입니까?" }, { q: "관중석에 어린 팬이 왔습니다. 한마디 해 주시죠." }, { q: "심판 판정까지 가면 자신 있으십니까?" }
);
/* 같은 대답도 말을 바꿔 가며 */
const PSAY_T = [
  ["준비한 대로 하겠습니다. 말은 케이지에서 하죠.", "특별한 건 없습니다. 하던 대로 합니다.", "질문은 감사합니다만, 답은 토요일 밤에 드리겠습니다.", "긴장은 상대가 하라고 하죠."],
  ["좋은 선수입니다. 이겨야 진짜 인정받겠죠.", "저 선수 경기는 다 챙겨 봤습니다. 배울 게 많아요.", "이런 상대를 만나서 영광입니다.", "누가 이기든 좋은 경기가 될 겁니다."],
  ["우리가 이깁니다. 준비는 끝났습니다.", "지는 그림은 한 번도 안 그려 봤습니다.", "이번 캠프가 제일 좋았습니다. 보시면 압니다.", "축하 케이크를 벌써 맞춰 뒀습니다."],
  ["그 선수는 두 라운드도 못 버팁니다. 겁먹은 눈을 봤거든요.", "상대요? 이름이 뭐였죠?", "그 선수 영상은 자장가로 틀어 놓습니다.", "지금이라도 기권하면 못 본 척해 주겠습니다."],
  ["2라운드 안에 끝냅니다. 시계를 보고 계세요.", "10분이면 충분합니다. 화장실은 미리 다녀오세요.", "3라운드 표는 환불해 드려야겠네요.", "두 번째 공이 울리면 끝난 줄 아십시오."]
];
const pressSay = (b, i) => PSAY_T[i][(b.id + i) % 4];
/* 요즘 나온 질문은 빼고, 이 경기에 맞는 질문부터 */
function pressPick(G, f, o, g, b) {
  const old = G.pq = G.pq || [], ok = p => !p.if || p.if(f, o, g, b), all = PRESS.map((p, i) => i).filter(i => ok(PRESS[i]) && !old.includes(i)), hot = all.filter(i => PRESS[i].if), L = hot.length && rnd(G) < .75 ? hot : all.length ? all : [5, 6, 7];
  const q = pick(G, L); G.pq = [...old, q].slice(-14); return q;
}
