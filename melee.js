/* 라이벌전 난투: 경기가 끝나자마자 양쪽 코너 사람들이 케이지로 뛰어든다. 앙숙일 때만, 가끔. 화면 없이도 돈다 */
const MEL = { base: 24, tag: 16, dare: 14, loud: 8, heat: 10, ko: 6, max: 60, T: 8.6 }, MEL_FINE = [80, 200, 500]; /* 벌금 만원: 국내 작은 대회, 국내, 세계 */
const meleeFoe = (b, f, o) => ["라이벌", "체육관 대결"].includes(b.tag) || !!o.rival || o.dare === f.id;
/* 난투가 날 확률 %: [이름, 값] 의 줄들 */
function meleeWhy(G, b, f, o, R) {
  if (!meleeFoe(b, f, o)) return []; const g = gymOf(G, o), L = [["앙숙끼리의 경기", MEL.base]]; if (["라이벌", "체육관 대결"].includes(b.tag)) L.push([b.tag === "라이벌" ? "라이벌전으로 잡힌 경기" : "체육관 대결", MEL.tag]); if (o.dare === f.id) L.push(["SNS에서 서로 도발함", MEL.dare]);
  [f, o].forEach(x => x.tm.includes("안하무인") && L.push([`${x.name}의 기질 안하무인`, MEL.loud])); if (g && g.heat >= 40) L.push([`${g.n}과 사이가 나쁨`, MEL.heat]); if (R && R.over && R.how === "KO") L.push(["KO로 끝남", MEL.ko]); return L;
}
const meleeP = L => Math.min(MEL.max, L.reduce((s, l) => s + l[1], 0));
/* 같은 경기는 몇 번을 다시 계산해도 같은 결과. 크게 다친 사람이 있으면 아무도 안 뛰어든다 */
const meleeOn = (G, b, f, o, R) => R.over && R.by !== "닥터 스톱" && !R.S.some(s => s.npG > 0 || (s.bone || []).some(x => x.g > 1)) && !R.towel && hash(`mel${f.id}_${o.id}_${G.week}`) * 100 < meleeP(meleeWhy(G, b, f, o, R));
/* 감독의 수습 [이름, 설명, 벌금 배수, 출전 정지 주] */
const MEL_DO = [["먼저 고개를 숙인다", "상대 체육관에 찾아가 사과해요", .5, 0], ["우리 선수 편을 든다", "먼저 뛰어든 건 저쪽이라고 해요", 1, 4], ["다시 붙자고 한다", "카메라 앞에서 재대결을 걸어요", 1.5, 6]];
const meleeFine = (b, i) => Math.round(MEL_FINE[b.org || 0] * MEL_DO[i][2] * (b.tn && MEL_DO[i][3] ? 1.3 : 1) / 10) * 10;
function meleeEnd(G, b, R, f, o) { return R.mel && f.mine ? { k: "mel", f: f.id, o: o.id, fine: [0, 1, 2].map(i => meleeFine(b, i)), tn: b.tn ? 1 : 0 } : null; }
function meleeDo(G, a, i) {
  const f = F(G, a.f), o = F(G, a.o), g = o && gymOf(G, o), fine = a.fine[i], wk = a.tn ? 0 : MEL_DO[i][3]; G.money -= fine; if (wk) f.ban = Math.max(f.ban || 0, G.week + wk); const heat = n => { if (g) g.heat = clamp(g.heat + n, 0, 100); }; let r;
  if (i === 0) { f.trust = clamp(f.trust - 3, 0, 100); G.fame = clamp(G.fame + 1, 0, 100); heat(-15); if (o) { o.rival = false; if (o.dare === f.id) o.dare = 0; } r = "명성 +1, 앙금이 풀림"; }
  else if (i === 1) { f.trust = clamp(f.trust + 6, 0, 100); f.morale = clamp(f.morale + 8, 0, 100); heat(6); r = "신뢰 +6, 사기 +8"; }
  else { f.pop = clamp(f.pop + 5, 0, 100); const d = addFol(f, .12, 40); heat(15); if (o) { o.rival = true; o.dare = f.id; } r = `인기 +5, 팔로워 +${folStr(d)}, 재대결 제안이 들어옴`; }
  news(G, `${f.name}와 ${o ? o.name : "상대"}의 경기 뒤 난투에 벌금 ${won(fine)}${wk ? `, 출전 정지 ${wk}주` : ""}. ${r}`.replace(/^(.*?)와 /, (_, n) => `${j(n, "과/와")} `), "경기", f.id); return r;
}
