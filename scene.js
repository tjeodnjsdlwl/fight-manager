/* 명장면 저장, 별명, 판정 항의, 라운드 예고. 화면은 sceneui.js */
/* ── 명장면: 그 순간 앞뒤 12초의 동작과 자리만 떼어 둔다 (한 장면에 몇 KB) ── */
const CLIP_PRE = 10, CLIP_POST = 1.7;
const r3 = v => Math.round(v * 1000) / 1000;
/* 그림에 필요한 것만 남긴 선수. 상대가 게임에서 사라져도 장면은 남는다 */
const clipMan = f => { baseOf(f); return { id: f.id, name: f.name, st: f.st, look: f.look, cm: f.cm, reach: f.reach, chest: f.chest, fist: f.fist, base: f.base, wc: f.wc, bf: fatOf(f), disc: baseOf(f), mvm: moveMix(f), mine: !!f.mine }; };
const clipBig = e => !!(e.ko || e.tap || e.mv === "kd" || e.mv === "poundko" || e.mv === "ko" || e.bone || e.nape && e.stop);
/* 한 방이 왜 통했나: 그 순간의 셈에서 필요한 것만 추린다. 예전에 저장한 장면에는 없다 */
function clipWhy(R, e, was) {
  const a = R.S[e.who], b = R.S[1 - e.who], n = e.snap, h = n[e.who], g = n[1 - e.who], T = TECH[e.tech] && tOf(a.f, e.tech), o = { L: (e.L || []).filter((l, i) => i && Math.abs(l[1]) >= 2).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, 7).map(l => [l[0], Math.round(l[1])]), sta: [h.sta, g.sta], gd: g.gd, ch: b.s["맷집"], gu: b.s["가드"] };
  if (e.p != null) o.p = Math.round(e.p); if (e.ko != null) o.ko = Math.round(e.ko); if (/카운터/.test(e.txt || "") || o.L.some(l => l[0].startsWith("카운터"))) o.ctr = 1; if (e.tap) { o.sk = [a.s["서브미션"], b.s["서브미션 방어"]]; return o; }
  const gr = e.tech === "파운딩" || e.mv === "poundko" && e.tech !== "박치기", hand = !T || T.use[0] === "손", foot = !!T && T.use[0] === "발"; /* 맞기 전까지 쌓인 충격 */ const k = { "머리": ["head", gr ? .42 : e.gm ? .46 : .5], "몸통": ["body", .8], "다리": ["leg", .72] }[e.area]; if (k) o.acc = Math.max(0, Math.round(g[k[0]] - e.dmg * k[1]));
  if (gr) { o.gr = 1; o.pw = ["파운딩", a.s["파운딩"]]; return o; } if (!T) return o;
  const cl = T.c[0] === "c" && ["cknee", "celbow", "cupper"].includes(T.c), pn = cl ? "클린치 타격" : e.tech === "박치기" ? "힘" : hand ? "펀치력" : "킥력"; o.pw = [pn, a.s[pn]]; if (a.sp && a.sp[0] === e.tech) o.sp = 1;
  /* 얼마나 정통으로 맞았나: 충격에서 다른 까닭을 모두 나눈 나머지. .4 스침 · .75 · 1.1 제대로 · 1.75 · 2.7 정통 */
  let pw = e.tech === "박치기" ? (a.s["클린치 타격"] + a.s["힘"]) / 2 : a.s[pn]; if (a.f.tm.includes("속전속결") && R.round === 1) pw += 3; if (o.sp) pw = Math.max(pw, (pw + a.sp[1] * 1.15) / 2); const w0 = { ...was.snap[e.who], f: a.f, s: a.s }, rock = o.L.some(l => l[0] === "상대가 흔들리는 중"), wt = (a.wt ?? a.f.base) - (b.wt ?? b.f.base); if (brokeOn(w0, e.tech)) o.brk = 1; if (foot && boneAt(w0, "정강이")) o.brk = 2; o.wt = Math.round(wt);
  const pb = powBad(w0, foot); if (pb < .93) o.lg = 1; let m = T.d * (.55 + pw * .045) * (o.ctr ? .95 + a.s["카운터"] * .04 : 1) * (1 + wt * .012) * (.72 + h.sta / 360) * (1 - gasOf(h) * GAS.dmg) * pb / (.62 + b.s["맷집"] * .038); if (o.brk) m *= BRK_POW; if (o.sp && BAL.dmg[e.tech]) m *= BAL.dmg[e.tech]; if (e.gm) m *= e.gm * (1 + gdLow(g) * GD.pow); else if (e.area !== "다리") m *= (1 + gdLow(g) * GD.pow) / (1 + (b.s["가드"] - 10) * .03 * (rock || o.ctr ? .5 : 1)); if (e.dmg && m > 0) o.q = Math.round(e.dmg / m * 100) / 100; return o;
}
/* 장면이 시작될 때 붙잡고 있었으면 그 자세 */
function heldAt(R, s) { const a = R.acts.filter(x => x.s <= s && x.pair).sort((x, y) => x.s - y.s).pop(); if (!a) return null; const k = { clinch: 1, clinchPull: 1, cknee: 1, celbow: 1, cupper: 1, cbutt: 1, wHold: 1, wLow: 1, wOne: 1, wSlam: 1, wTry: 1, wShoot: 1, wTurn: 1, gWalk: 1 }[a.c]; return k ? { top: a.who, n: a.c[0] === "c" ? "clinch" : a.c === "wLow" || a.c === "wOne" ? a.c : "wHold" } : null; }
function clipCut(R, e) {
  /* 끝낸 한 방: 말보다 조금 먼저 맞는다. 이어 친 묶음에서는 그 기술, 그 세기의 타격을 찾는다 */
  const hits = e.tap ? [] : [...R.acts].sort((a, b) => a.s - b.s).filter(x => x.at != null && x.part && x.who === e.who && x.at <= e.s + .05 && x.at > e.s - 1.6), tc = TECH[e.tech] && tOf(R.S[e.who].f, e.tech), same = clipBig(e) || !tc ? [] : hits.filter(x => x.c === tc.c), gap = x => Math.abs((x.f || 0) - clamp((e.dmg || 0) / 6, .25, 1.4)), blow = same.length ? same.reduce((x, y) => gap(y) <= gap(x) ? y : x) : hits.pop(), T = e.bone ? e.at : blow ? blow.at : e.s, s0 = Math.max(0, T - CLIP_PRE), s1 = T + CLIP_POST;
  const k = Math.max(0, R.track.findIndex(p => p[0] > s0) - 2), end = R.track.findIndex(p => p[0] > s1), tr = R.track.slice(k, end < 0 ? undefined : end + 2).map(p => p.map(r3)), past = R.E.filter(x => x.s <= s0).pop(), was = R.E.filter(x => x.s < T).pop() || e;
  const acts = R.acts.filter(x => x.s >= s0 && x.s <= s1).map(x => { const o = {}; for (const q in x) if (x[q] !== undefined) o[q] = typeof x[q] === "number" ? r3(x[q]) : x[q]; return o; });
  return { f: R.S.map(s => clipMan(s.f)), T: r3(T), s0: r3(s0), acts, tr, g0: past && past.ground || heldAt(R, s0), snap: was.snap.map(h => ({ ...h })), rd: R.round, ...(R.yc ? { yc: R.yc.at } : {}), t: e.t, who: e.who, tech: e.tech || "", dmg: e.dmg || 0, area: e.area || "", ...(e.quit != null ? { quit: 1 } : {}), end: e.mv !== "kd" && !!(e.ko || e.tap || e.mv === "poundko" || e.mv === "ko"), tap: e.tap ? 1 : 0, ...(e.nape ? { nape: 1 } : {}), ...(e.bone ? { bone: { ...e.bone } } : {}), eye: R.S.map(s => s.eye), ...(e.bone ? {} : { w: clipWhy(R, e, was) }) };
}
const clipName = c => `${c.yc != null ? "야차룰" : `${c.rd}라운드`} ${Math.floor(c.t / 60)}:${String(Math.floor(c.t) % 60).padStart(2, "0")}, ${c.tech}${c.bone ? `, ${boneName(c.bone)}` : c.tap ? " 탭" : c.quit ? "항복" : c.nape ? "" : c.end ? " KO" : c.big ? " 다운" : ""}`;
/* 라운드가 끝날 때마다 큰 장면을 모은다. 큰 장면이 없는 경기는 가장 센 한 방 */
function clipKeep(R) {
  if (!R.acts || !R.acts.length) return; R.clips = R.clips || []; const L = R.E.filter(e => clipBig(e) && !e.end).map(e => ({ ...clipCut(R, e), big: 1 }));
  /* 다리나 몸통이 무너져 끝난 경기 */ if (R.over && R.win >= 0 && R.how !== "판정" && R.how !== "실격" && !["닥터 스톱", "기권", "반칙"].includes(R.by) && !L.some(c => c.end)) { const e = R.E.filter(e => e.big && e.who === R.win && !e.end).pop(); if (e) L.push({ ...clipCut(R, e), big: 1, end: true }); }
  R.clips.push(...L);
  const h = R.E.filter(e => e.hit && !e.miss && e.dmg && e.tech && !clipBig(e) && !e.ground).sort((a, b) => b.dmg - a.dmg)[0]; if (h && (!R.best || h.dmg > R.best.dmg)) R.best = clipCut(R, h);
}
/* 장면을 틀면 동작마다 계산한 자료(E)가 붙고 서로를 물고 있어 저장이 깨진다. 남기거나 틀 때는 늘 그것을 뺀 사본으로 */
const clipPure = c => c && JSON.parse(JSON.stringify(c, (k, v) => k === "E" ? undefined : v));
const clipsOf = R => { const L = (R.clips || []).slice().sort((a, b) => b.end - a.end || b.dmg - a.dmg).slice(0, 3); return L.length ? L : R.best ? [R.best] : []; };
/* 올해 우리 체육관 최고의 KO 와 서브미션을 장면째 남긴다. 시상식에서 상을 받으면 다시 튼다 */
function koKeep(G, f, o, R) {
  if (R.win !== 0 || !["KO", "TKO", "서브미션"].includes(R.how)) return; const c = (R.clips || []).filter(c => c.end).pop(), y = dateOf(G.week).y; if (!c) return;
  const k = R.how === "서브미션" ? "sub" : "ko"; if (!G.kob || G.kob.y !== y) G.kob = { y, old: G.kob && G.kob.y === y - 1 ? { ko: G.kob.ko, sub: G.kob.sub } : null }; if (!G.kob[k] || R.wow > G.kob[k].wow) G.kob[k] = { wow: R.wow, w: G.week, id: f.id, o: o.name, clip: clipPure(c) };
}
/* 그 해 우리 체육관 최고의 장면: KO 먼저 */
const kobYear = (G, y) => { const b = G.kob, k = b && (b.y === y ? b : b.y === y + 1 ? b.old : null), c = k && (k.ko || k.sub); return c ? c.clip : null; };
/* 상을 받은 그 경기의 장면 */
const kobOf = (G, x, k) => { const b = G.kob; if (!b || !x) return null; return [b[k], b.old && b.old[k]].find(c => c && c.id === x.a && c.w === x.w) || null; };

/* ── 별명: 팬들이 이긴 방식, 진 방식, 말투를 보고 붙인다 ── */
const NICKS = {
  주먹: ["철거반장", "택배기사", "벼락", "두꺼비집"], 킥: ["나무꾼", "지붕 수리공", "회초리"], 조르기: ["보아뱀", "매듭", "안전띠"], 바닥: ["떡방아", "압력밥솥"], 판정: ["완주왕", "시계태엽", "마라톤"],
  빠름: ["칼퇴근", "3분 카레"], 연승: ["급행열차", "초록불"], 역전: ["오뚝이", "용수철"], 말투: ["확성기", "모범생", "개구쟁이", "계산기", "황금 어깨"],
  다운: ["두부턱", "유리잔"], 아쉬움: ["한 끗", "은메달"], 체중: ["야식왕"], 연패: ["산타"], 허풍: ["양치기"]
};
const NICK_BAD = ["다운", "아쉬움", "체중", "연패", "허풍"];
const NICK_WHY = { 주먹: "주먹으로 끝낸 경기가 많아서", 킥: "발로 끝낸 경기가 많아서", 조르기: "조르기로 끝낸 경기가 많아서", 바닥: "눕혀 놓고 끝내서", 판정: "끝까지 가서 이기는 일이 많아서", 빠름: "1라운드에 끝내는 일이 많아서", 연승: "멈추지 않고 이겨서", 역전: "쓰러졌다가도 이겨서", 말투: "말투가 재미있어서", 다운: "자꾸 쓰러져서", 아쉬움: "아깝게 지는 일이 많아서", 체중: "체중을 못 맞춰서", 연패: "이기는 법을 잊은 것 같아서", 허풍: "예고한 라운드에 못 끝내서" };
const KICKS = ["하이킥", "카프킥", "로킥", "오블리크 킥", "보디킥", "앞차기", "플라잉 니", "니킥"];
const nickPick = (f, k) => k === "말투" ? NICKS.말투[voiceOf(f)] : NICKS[k][Math.floor(hash("nk" + k + f.id) * NICKS[k].length * .999)];
/* 지금 팬들이 부를 만한 이유들. 앞에 있을수록 강한 이유 */
function nickWhy(f) {
  const W = f.hist.filter(h => h.r === "승"), L = f.hist.filter(h => h.r === "패"), n = p => W.filter(p).length, ko = h => h.how === "KO" || h.how === "TKO", out = [], add = (k, c) => c && out.push(k);
  add("허풍", (f.lie || 0) >= 3); add("체중", (f.fatN || 0) >= 2); add("다운", L.filter(ko).length >= 2 && L.filter(ko).length >= W.length * .4); add("연패", f.streak <= -4); add("아쉬움", L.filter(h => h.by === "스플릿").length >= 2);
  add("역전", (f.upN || 0) >= 2); add("연승", f.streak >= 6); add("빠름", n(h => !["판정", "실격"].includes(h.how) && h.rd === 1) >= 3);
  add("바닥", n(h => ko(h) && h.by === "파운딩") >= 2); add("킥", n(h => ko(h) && KICKS.includes(baseT(h.by))) >= 2); add("조르기", n(h => h.how === "서브미션") >= 3); add("주먹", n(h => ko(h) && !KICKS.includes(baseT(h.by)) && h.by !== "파운딩") >= 3); add("판정", n(h => h.how === "판정") >= 4); add("말투", W.length >= 3); return out;
}
/* 다른 체육관 선수는 전적에서 바로 나온다 */
function nickOf(f) {
  if (f.nick) return f.nick.n; if (f.mine || f.kid || (f.w || 0) < 8 || hash("nn" + f.id) > .65) return ""; const k = f.ko >= f.w * .45 ? (hash("kk" + f.id) < .3 ? "킥" : "주먹") : f.sub >= f.w * .35 ? "조르기" : hash("vv" + f.id) < .4 ? "말투" : "판정"; return nickPick(f, k);
}
function nickFight(G, b, R, f) {
  const won = R.win === 0; if (won && R.S[0].kd > 0) f.upN = (f.upN || 0) + 1; if (b.miss) f.fatN = (f.fatN || 0) + 1; if (b.call && b.callOk === false) f.lie = (f.lie || 0) + 1;
  const n = f.w + f.l + f.d, old = f.nick, bad = k => NICK_BAD.includes(k), why = nickWhy(f).filter(k => !(won && bad(k) && k !== "체중")); if (!why.length) return null;
  /* 한 번 붙은 별명은 오래간다. 놀림받는 별명은 두 번 이어 이기면 떨어진다 */
  if (old && !(old.bad && f.streak >= 2) && n - old.c < 7) return null; const k = why.find(k => !old || nickPick(f, k) !== old.n && !(old.bad && bad(k))); if (!k || old && !old.bad && !bad(k) && rnd(G) < .5) return null;
  if (!old && rnd(G) < .35) return null; const v = voiceOf(f), nk = f.nick = { n: nickPick(f, k), k, bad: bad(k), c: n }, like = !nk.bad || v === 2 || v === 4, mo = like ? 3 : -4; f.pop = clamp(f.pop + 5, 0, 100); f.morale = clamp(f.morale + mo, 0, 100);
  nk.say = nk.bad ? ["누가 지었는지 이름 대라.", "더 열심히 하겠습니다.", "재밌는데요? 티셔츠 만들어요.", "통계상 곧 바뀔 별명입니다.", "나쁜 별명도 유명해야 생기는 거지."][v] : ["그 별명 값을 하겠다. 다음 상대 나와라.", "좋은 별명 붙여 주셔서 감사합니다.", "마음에 들어요. 엄마가 웃었어요.", "근거가 있는 별명이네요.", "이제야 나를 알아보는군."][v];
  news(G, `팬들이 ${j(f.name, "을/를")} “${nk.n}”${j(nk.n, "이라고/라고").slice(nk.n.length)} 부르기 시작했습니다.`, "인기", f.id); return { ...nk, why: NICK_WHY[k], mo };
}

/* ── 판정 항의 ── */
const PRO_P = 10, PRO_FINE = 100;
/* 심판 한 명이라도 우리 손을 들었거나, 세 장을 합쳐 5점 안으로 졌거나, 때린 충격은 우리가 더 컸을 때 */
const proCan = R => { if (R.how !== "판정" || R.win !== 1) return false; const v = R.cards.map(c => c.reduce((s, x) => s + x[0] - x[1], 0)); return v.some(x => x > 0) || v.reduce((a, x) => a + x, 0) >= -5 || R.S[0].dealt > R.S[1].dealt; };
const proPre = (G, f, o, b) => ({ fe: f.elo, oe: o.elo, fs: f.streak, os: o.streak, org: f.org, wc: wcOf(f), belt: b.title ? beltOf(G, f.org)[wcOf(f)] : 0, ob: [...(o.belts || [])], ow: [...(o.wbelts || [])] });
function proDo(G, f, o, b, R, pre) {
  const ok = rnd(G) * 100 < PRO_P; f.trust = clamp(f.trust + 3, 0, 100); R.pro = ok ? 1 : 2;
  if (!ok) { G.money -= PRO_FINE; news(G, `${f.name} 측의 판정 항의가 기각됐습니다. 벌금 ${won(PRO_FINE)}`, "경기", f.id); return "항의가 기각됐어요. 벌금을 냈어요"; }
  f.l--; o.w--; if (f.lm && f.lm[2]) f.lm[2]--; f.nc = (f.nc || 0) + 1; f.elo = pre.fe; o.elo = pre.oe; f.streak = pre.fs; o.streak = pre.os; [[f, o], [o, f]].forEach(([a, x]) => { const h = [...a.hist].reverse().find(h => h.id === x.id && h.w === G.week); if (h) h.r = "무효"; });
  if (b.title && pre.belt) { beltOf(G, pre.org)[pre.wc] = pre.belt; if (o.belts) o.belts = pre.ob; if (o.wbelts) o.wbelts = pre.ow; }
  G.total.l = Math.max(0, G.total.l - 1); G.log = G.log.filter(x => !(x.a === o.id && x.w === G.week)); G.ask = G.ask.filter(a => !(a.k === "after" && a.f === f.id)); f.morale = clamp(f.morale + 12, 0, 100); f.pop = clamp(f.pop + 3, 0, 100); makeOffers(G);
  news(G, `${f.name} 대 ${o.name}, 판정이 뒤집혀 무효 경기가 됐습니다. 패배 기록이 지워집니다.`, "경기", f.id); return "받아들여졌어요! 무효 경기가 됐어요";
}

/* ── 라운드 예고 ── */
const callSay = b => b && b.call ? `${b.call}라운드 안에 끝낸다고 예고했어요` : "";
/* 정산에서 부른다. 인기가 얼마나 움직였는지 남겨 결과 화면에 보여 준다 */
function callEnd(G, b, R, f) {
  if (!b.call) return; const y = R.win === 0 && !["판정", "실격"].includes(R.how) && R.round <= b.call, t = f.tm.includes("언행일치"), p0 = f.pop; f.pop = clamp(f.pop + (y ? (t ? 18 : 10) : t ? -8 : -4), 0, 100); b.callOk = y; b.callFx = Math.round(f.pop - p0);
  news(G, y ? `${f.name}, 예고한 대로 ${b.call}라운드 안에 끝냈습니다! 팬들이 난리입니다.` : `${f.name}, ${b.call}라운드 안에 끝낸다던 예고가 빗나갔습니다.`, "인기", f.id);
}
