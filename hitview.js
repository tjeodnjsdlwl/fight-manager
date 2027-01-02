/* 한 방 분석: 다시 보기에서 살 · 근육 · 뼈를 바꿔 보고, 큰 한 방은 맞는 순간에 멈춰 힘이 간 길과 맞은 곳을 비춘다.
   그림은 bodyview.js, 장면 속 숫자는 scene.js 의 clipWhy, 재생은 sceneui.js */

/* ── 말: 장면에 남은 셈에서만 고른다 ── */
const HIT_CHOKE = ["길로틴", "뒤에서 목조르기", "어깨 조르기", "삼각 조르기"];
/* 셈의 줄 이름 → [코치 말 두 가지, 보여 줄 숫자] */
const HIT_L = [
  [/^상대가 지쳐서 손이|^상대 체력이 바닥|^상대가 지침/, "tired"],
  [/^상대가 흔들리는 중/, ["이미 휘청거리던 상대라 막지 못했어요.", "흔들린 틈을 놓치지 않고 이어서 때렸어요."]],
  [/^상대가 쓰러진 직후/, ["쓰러진 직후라 막을 틈이 없었어요.", "넘어진 상대에게 바로 이어서 때렸어요."]],
  [/^앞 타격이 들어가/, ["앞에 맞힌 한 방이 자세를 흔들어 놓았어요.", "하나를 먼저 맞히고 이어서 친 게 좋았어요."]],
  [/^아래를 의식해/, ["아래를 막느라 손이 내려온 순간이었어요.", "아래쪽을 먼저 보게 만든 게 통했어요."]],
  [/^머리를 막느라/, ["머리를 막느라 아래가 비어 있었어요.", "위를 먼저 보게 만든 게 통했어요."]],
  [/^상대 가드가 떨어짐/, ["막던 팔이 지쳐서 가드가 내려와 있었어요.", "계속 막게 한 덕분에 가드가 열려 있었어요."], (c, w) => ["맞은 쪽 가드", w.gd]],
  [/^상대가 케이지에/, ["케이지에 몰려서 물러날 곳이 없었어요.", "케이지로 밀어붙인 덕분에 맞히기 쉬웠어요."]],
  [/^상대 (왼|오른)눈/, ["눈이 부은 쪽이라 잘 못 봤어요.", "부은 눈 쪽으로 들어가서 늦게 봤어요."]],
  [/^빈틈: /, (c, w, l) => c.tech === "니킥" ? ["붙잡히면 빈틈이 생기는 상대였어요."] : [`맞은 쪽 빈틈이 드러났어요. ${l[0].slice(4)}.`]],
  [/^거리 조절 /, ["때리기 좋은 거리를 더 잘 잡았어요.", "거리 싸움에서 앞섰어요."], (c, w, l) => ["거리 조절", l[0].slice(6).replace("대", "대 ").replace(/\s+/g, " ")]],
  [/^리치 /, ["팔다리가 긴 쪽이 먼저 닿았어요.", "긴 팔다리를 살린 거리였어요."], (c, w, l) => ["리치 차이", (l[0].match(/[+-]?\d+cm/) || [""])[0]]],
  [/^캠프에서 연습한/, ["캠프에서 연습한 기술이 그대로 나왔어요.", "연습한 만큼 잘 들어갔어요."], (c, w, l) => ["기술 익힘", (l[0].match(/\d+%/) || [""])[0]]],
  [/^상대가 앞으로 나옴/, ["앞으로 나오던 상대를 맞혔어요.", "상대가 들어오는 길에 걸렸어요."]],
  [/사우스포 경험/, ["왼손잡이와 많이 안 싸워 본 상대였어요."]],
  [/^상대가 몸통을 감싸느라/, ["아픈 몸통을 감싸느라 머리가 비어 있었어요."]],
  [/^상대가 충격을 받음/, ["머리를 많이 맞아서 버티기 어려웠어요."]],
  [/^상대 갈비가/, ["몸통이 아파서 버티기 어려웠어요."]],
  [/^특기/, ["가장 자신 있는 기술이었어요.", "특기답게 정확했어요."]],
  [/^(펀치|킥) 정확도|^클린치 타격|- 상대 /, (c, w, l) => c.tap ? ["거는 솜씨가 막는 솜씨보다 앞섰어요."] : ["맞히는 솜씨가 막는 솜씨보다 앞섰어요.", "솜씨 차이가 그대로 나온 장면이에요."], (c, w, l) => { const m = l[0].match(/ (\d+) - .* (\d+)( \(|$)/); return m && ["솜씨 차이", `${m[1]} 대 ${m[2]}`]; }]
];
/* 장면 → { say: [문장], facts: [[이름, 값]], good } */
function hitRead(c) {
  const w = c.w, S = c.snap || [], v = 1 - c.who, area = c.area, Z = [], T = TECH[c.tech], add = (s, t, f) => Z.push({ s, t: [].concat(t), f }), n = Math.floor(hash("hit" + c.T + c.tech) * 97), pick1 = t => t[n % t.length], acc = w && w.acc != null ? w.acc : area && S[v] ? Math.round(S[v][{ "머리": "head", "몸통": "body", "다리": "leg" }[area]] || 0) : 0, sta = w ? w.sta : S.map(s => s.sta), P = w && w.p, first = [], F = [];
  const good = !!(c.end || c.big || c.dmg >= 5 || c.tap), accF = [`쌓인 ${area} 충격`, acc], tiredF = ["맞은 쪽 체력", sta[v === c.who ? 0 : 1]]; if (!w) tiredF[1] = S[v] ? S[v].sta : undefined;
  if (w) {
    /* 맞은 세기 */
    if (w.q && good) { if (w.q >= 2.15) first.push(["정통으로 맞았어요.", "빗나감 없이 한가운데에 맞았어요."]); else if (w.q >= 1.4) first.push(["제대로 힘이 실린 한 방이었어요.", "깊게 들어간 한 방이었어요."]); }
    /* 쌓인 충격이 무너뜨린 경우: 이 한 방만으로는 쓰러질 셈이 아니었다 */
    if (c.end && area === "다리") first.splice(0, 9, ["다리에 쌓인 충격 때문에 더 서 있지 못했어요."]), F.push(accF);
    else if (c.end && area === "몸통" && acc >= 50) first.splice(0, 9, ["몸통에 쌓인 충격을 더 버티지 못했어요."]), F.push(accF);
    else if (area === "머리" && !w.gr && w.ko != null && w.ko < 3 && acc >= 80) first.splice(0, 9, ["이 한 방보다 그동안 쌓인 머리 충격이 컸어요.", "세지 않은 한 방인데, 쌓인 머리 충격이 한계였어요."]), F.push(accF);
    else if (area === "머리" && (w.ko != null || w.gr) && acc >= 25) add(Math.log(1 + acc / 60), w.gr ? ["머리에 쌓인 충격이 커서 더 버티지 못했어요."] : ["앞에서 머리를 많이 맞아 둔 게 컸어요.", "머리에 쌓인 충격이 있어서 쉽게 무너졌어요."], accF);
    if (w.ctr) add(.8, !w.L.length ? ["들어오는 상대를 맞받아쳤어요."] : ["상대 공격이 안 통한 틈에 바로 되받아쳤어요.", "상대가 공격하고 난 틈을 노려 맞받아쳤어요."]);
    let tired = 0; w.L.forEach(l => { if (l[1] <= 0) return; const q = HIT_L.find(h => h[0].test(l[0])); if (!q) return; const s = P ? Math.log(P / Math.max(4, P - l[1])) : l[1] / 30; if (q[1] === "tired") { tired += l[1]; return; } add(s, typeof q[1] === "function" ? q[1](c, w, l) : q[1], q[2] && q[2](c, w, l)); });
    if (tired) add(P ? Math.log(P / Math.max(4, P - tired)) : tired / 30, c.tap ? ["지쳐서 버틸 힘이 없었어요.", "체력이 떨어져서 빠져나오지 못했어요."] : ["상대가 지쳐서 손이 내려가 있었어요.", "체력이 떨어진 상대라 막는 손이 늦었어요."], tiredF);
    if (!c.tap) { if (w.pw && w.pw[1] >= 13) add(Math.log(.55 + w.pw[1] * .045), w.pw[0] === "클린치 타격" ? ["붙어서 때리는 힘이 좋았어요."] : w.pw[0] === "파운딩" ? ["위에서 때리는 솜씨가 좋았어요."] : [`${j(w.pw[0], "이/가")} 좋아서 더 아팠어요.`, `좋은 ${j(w.pw[0], "이/가")} 그대로 나왔어요.`], w.pw); if (w.ch <= 7) add(-Math.log(.62 + w.ch * .038), ["맷집이 약한 편이라 더 크게 흔들렸어요."], ["맞은 쪽 맷집", w.ch]); if (T && T.d >= 7) add(.22, [`${j(c.tech, "은/는")} 맞히기 어렵지만 맞으면 커요.`]); if (w.wt >= 4) add(Math.log(1 + w.wt * .012), ["몸무게가 더 나가서 힘이 더 실렸어요."], ["몸무게 차이", `+${w.wt}kg`]); }
  } else if (c.end && area && acc >= 60) add(1, [`${area}에 쌓인 충격이 컸어요.`], accF);
  /* 크게 안 통한 까닭 */
  if (!good && w) {
    Z.length = 0; if (w.q && w.q < .9) add(.9, ["살짝 빗맞아서 힘이 덜 실렸어요.", "스치듯 맞아서 크게 아프지는 않았어요."]); if (w.brk === 1) add(.95, ["부러진 손으로 때려서 힘이 안 실렸어요."]); if (w.brk === 2) add(.95, ["다친 정강이로 차서 힘이 안 실렸어요."]); if (w.lg) add(.3, ["다리를 다쳐서 힘을 다 싣지 못했어요."]);
    if (w.sta[0] < 55) add(1 - (.72 + w.sta[0] / 360) + .1, ["때린 선수도 지쳐서 힘이 덜 실렸어요."], ["때린 쪽 체력", w.sta[0]]); if (w.pw && w.pw[1] <= 8) add(-Math.log(.55 + w.pw[1] * .045), [`${j(w.pw[0], "이/가")} 약한 편이라 덜 아팠어요.`], w.pw); if (w.ch >= 13) add(Math.log(.62 + w.ch * .038), ["맷집이 좋은 상대라 잘 버텼어요."], ["맞은 쪽 맷집", w.ch]); if (w.gu >= 13 && area !== "다리") add((w.gu - 10) * .03, ["막는 팔에 걸려서 덜 아팠어요."], ["맞은 쪽 가드 솜씨", w.gu]); if (T && T.d <= 1.5) add(.35, [`${j(c.tech, "은/는")} 원래 가벼운 공격이에요.`]);
  }
  Z.sort((a, b) => b.s - a.s); const say = first.map(pick1).slice(0, 1); if (Z[0]) say.push(pick1(Z[0].t)); if (say.length < 2 && Z[1]) say.push(pick1(Z[1].t)); /* 두드러진 까닭이 없을 때: 언제나 맞는 말 하나 */ if (w && !say.length) say.push(c.tap ? `상대가 빠져나가기 전에 끝까지 ${HIT_CHOKE.includes(c.tech) ? "조였" : "꺾었"}어요.` : good ? `${area}에 들어간 한 방이었어요.` : "맞았지만 크게 흔들릴 만큼은 아니었어요.");
  Z.slice(0, 2).forEach(z => z.f && F.push(z.f)); if (P != null) F.push([c.tap ? "성공할 확률" : "맞힐 확률", P + "%"]); F.push(tiredF); if (w && w.pw) F.push(w.pw); if (area && acc) F.push(accF); if (w) F.push([c.tap ? "거는 쪽 체력" : "때린 쪽 체력", w.sta[0]]);
  const seen = {}; return { say, good, facts: F.filter(f => f && f[1] != null && f[1] !== "" && !seen[f[0]] && (seen[f[0]] = 1)).slice(0, 3).map(f => [c.tap ? f[0].replace("맞은 쪽", "잡힌 쪽") : f[0], f[1]]) };
}
const hitAble = c => !c.bone && !!(c.tap || c.dmg && c.area) && !!(TECH[c.tech] || c.tech === "파운딩" || SUBS[c.tech]);

/* ── 힘이 간 길 ── */
/* 조르기와 꺾기는 누워서 버티는 힘이라 자세만으로 셈할 수 없다: 그 기술에 쓰는 근육을 적어 둔다 */
const HIT_SUB = {
  arm: { "등": .7, "어깨": .6, "가슴": .6, "위팔 앞": .95, "아래팔": .85, "배": .45 },
  tri: { "배": .6, "엉덩이": .75, "앞허벅지": .5, "뒤허벅지": .95, "종아리": .5, "위팔 앞": .5, "등": .4 },
  bar: { "배": .45, "엉덩이": .95, "뒤허벅지": .8, "등": .7, "위팔 앞": .65, "아래팔": .7 },
  heel: { "배": .55, "등": .8, "뒤허벅지": .6, "엉덩이": .5, "위팔 앞": .85, "아래팔": .9 }
};
const hitSub = t => HIT_SUB[{ "삼각 조르기": "tri", "암바": "bar", "힐훅": "heel" }[t] || "arm"], HIT_SUBC = { sTri: "tri", sArmbar: "bar", sHeel: "heel" };
/* 때린 손발: 게임 동작 이름 → [앞 l · 뒤 r, 끝 관절] */
const hitLimb = (s, who, tech) => {
  const q = s.pair, T = TECH[tech] && tOf(RV.c.f[who], tech), own = n => { const C = CL[n], m = n.replace(/2$/, ""), k = C.hk || HAND[m] || "rf"; return [k[0], C.hdb ? "He" : C.knee ? "Kn" : m === "spin" ? "El" : k[1] === "h" ? "Hd" : "An"]; }, C = { cknee: ["r", "Kn"], celbow: ["r", "El"], cupper: ["r", "Hd"], cbutt: ["r", "He"], gSoccer: ["r", "An"], gStomp: ["r", "An"] }, WL = { wButt: ["r", "He"], wpButt: ["l", "He"], wKnee: ["r", "Kn"], wElbow: ["r", "El"], wShort: ["r", "Hd"], wpKnee: ["l", "Kn"], wpElbow: ["l", "El"], wpPunch: ["l", "Hd"] };
  if (q && q.who === who) { const n = q.n; if (WL[n]) return [(WL[n][0] === "l") !== !!q.C.fa ? "l" : "r", WL[n][1]]; if (/^gButt/.test(n)) return ["r", "He"]; if (/^g(Soccer|Stomp)/.test(n)) return [q.C.fa ? "l" : "r", "An"]; return /^gPoundL/.test(n) ? ["l", "Hd"] : /^gElbow/.test(n) ? [q.C.fa ? "l" : "r", "El"] : /^gPound/.test(n) ? ["r", "Hd"] : /^(gBackHit|s[A-Z])/.test(n) ? [q.C.fa ? "l" : "r", "Hd"] : C[n] || (T && C[T.c] ? [...C[T.c], 1] : ["r", "Hd", 1]); }
  const c = CL[s.S[who].n]; if (!q && c && c.kind === "hit") return own(s.S[who].n); /* 치는 동작을 못 찾았다: 손발은 기술 이름으로만 알고, 힘이 간 길은 그리지 않는다 */ return [...(T ? C[T.c] || (CL[T.c] ? own(T.c) : ["r", "Hd"]) : ["r", "Hd"]), 1];
};
/* 길 = [이름, 부위들]. 디딘 발에서 때리는 끝까지 */
function hitPath(side, end, sub) {
  const S = side + " ", O = (side === "왼" ? "오른" : "왼") + " ", b = (L, p = ["왼 ", "오른 "]) => L.flatMap(k => p.map(x => x + k));
  if (sub) return [["몸통", b(["배", "옆구리", "등"])], ["다리", b(["엉덩이", "앞허벅지", "뒤허벅지", "종아리"])], ["어깨", b(["어깨", "가슴"])], ["팔", b(["위팔 앞", "위팔 뒤", "아래팔"])]];
  if (end === "He") return [["발", b(["종아리"])], ["엉덩이", b(["엉덩이", "앞허벅지", "뒤허벅지"])], ["몸통", b(["배", "옆구리", "등"])], ["목과 이마", b(["목", "어깨"])]];
  if (end === "Hd" || end === "El") return [["발", b(["종아리"])], ["엉덩이", b(["엉덩이", "앞허벅지", "뒤허벅지"])], ["몸통", b(["배", "옆구리", "등"])], ["어깨", [S + "어깨", S + "가슴"]], ["팔", [S + "위팔 앞", S + "위팔 뒤", S + "아래팔"]]];
  return [["디딘 발", [O + "종아리", O + "앞허벅지", O + "뒤허벅지"]], ["엉덩이", b(["엉덩이"])], ["몸통", b(["배", "옆구리", "등"])], [end === "Kn" ? "무릎 올린 다리" : "차는 다리", [S + "앞허벅지", S + "뒤허벅지", S + "종아리"]]];
}

/* ── 장면을 미리 한 번 돌려 자세를 적어 둔다: 근육 힘은 앞뒤 움직임을 봐야 셀 수 있다 ── */
const HREC = 60;
function hitRecord() {
  const c = RV.c, s0 = RV.s, s = new Stage({}, c.f[0], c.f[1]); if (c.yc != null) ycDress(s, c.yc); for (const k of ["tired", "dmg", "cut", "hurt"]) s[k] = s0[k]; const rp = new Replay(s, c.acts, c.tr); rp.s = c.s0; if (c.tr.length) s.place(rp.at(c.s0), 0); if (c.g0) s.play(c.g0.n || GLOOP[c.g0.pos || 0], c.g0.top, {});
  const a = Math.max(c.s0 + .02, RV.a - .1), P = [[], []], N = []; let t0 = null, sc = null; while (rp.s < RV.z + .1) { rp.step(rp.s < a - .04 ? Math.min(.034, a - .02 - rp.s) : 1 / HREC); const F = s.frame(); if (!sc && RV.hv && rp.s >= c.T - .004) sc = hitScene(s); if (rp.s >= a - .03) { t0 ??= rp.s; F.forEach((J, i) => P[i].push(anatPose(J))); N.push(s.pair ? [s.pair.n, s.pair.who] : 0); } } return { t0, P, N, sc, m: [{}, {}] };
}
const hitTable = o => { const r = {}; for (const k in o) { r["왼 " + k] = o[k]; r["오른 " + k] = o[k]; } return r; };
/* 적어 둔 자세의 i 번째 순간에 쓰는 힘 */
function hitForce(R0, who, i) {
  const L = R0.P[who], n = L.length; i = clamp(i, 0, n - 1); if (R0.m[who][i]) return R0.m[who][i]; const a = Math.max(0, i - 4), q = R0.N[i], f = q && q[0][0] === "s" && q[1] === who ? hitTable(HIT_SUB[HIT_SUBC[q[0].replace(/T$/, "")] || "arm"]) : BV.force(L.slice(a, i + 5), { at: i - a }); return R0.m[who][i] = f || {};
}
const hitAt = (R0, who, t) => { const x = (t - R0.t0) * HREC, i = Math.floor(x / 2) * 2, k = clamp((x - i) / 2, 0, 1), a = hitForce(R0, who, i), b = hitForce(R0, who, i + 2), o = {}; for (const n in a) o[n] = hitTone(a[n] + ((b[n] ?? a[n]) - a[n]) * k); return o; };
/* 가만히 버티는 힘은 옅게, 세게 쓰는 힘은 뚜렷하게 */
const hitTone = v => clamp((v - .18) / .7, 0, 1);

/* ── 맞은 곳: 그 순간 그림에서 때린 끝과 가장 가까운 자리 ── */
const HIT_NEAR = { "보디 잽": ["배"], "앞차기": ["배"], "보디 훅": ["갈비", "옆구리"], "보디킥": ["갈비", "옆구리"], "니킥": ["배", "갈비"], "카프킥": ["종아리"], "로킥": ["앞허벅지", "뒤허벅지"], "오블리크 킥": ["무릎", "앞허벅지"] };
function hitScene(s = RV.s) {
  const c = RV.c, F = s.frame(), v = 1 - c.who, A = F[c.who], B = F[v], PA = anatPose(A), PB = anatPose(B), lookB = { ...figLook(s.look[v]), mo: B.Q.mo }, [l, end, lost] = hitLimb(s, c.who, c.tech), side = BV.side(A, l), o = { limb: side, end, lost: !!lost && !c.tap, hurt: {} };
  if (c.tap) { if (HIT_CHOKE.includes(c.tech)) { o.key = "목"; o.hurt = { "목": 1 }; o.name = "조인 곳: 목"; } else if (c.tech === "암바") { const k = BV.side(B, s.pair && s.pair.C.fb ? "l" : "r"); o.key = k + " 아래팔"; o.hurt = { [k + " 아래팔"]: 1, [k + " 위팔 뒤"]: .7 }; o.name = `꺾인 곳: ${k} 팔꿈치`; } else { const k = BV.side(B, s.pair && s.pair.C.fb ? "r" : "l"); o.key = k + " 무릎"; o.hurt = { [o.key]: 1 }; o.name = `비틀린 곳: ${k} 무릎`; } }
  else {
    const tip = end === "He" ? V.lerp(PA.nek, PA.top, .7) : PA[(side === "왼" ? "l" : "r") + end], kn = PA[(side === "왼" ? "l" : "r") + "Kn"], pts = end === "An" ? [tip, PA[(side === "왼" ? "l" : "r") + "To"], V.lerp(kn, tip, .7)] : [tip], L = c.area === "머리" ? ["머리"] : (HIT_NEAR[baseT(c.tech)] || (c.area === "몸통" ? ["배", "갈비"] : ["앞허벅지", "종아리"])).flatMap(k => k === "배" ? [k] : ["왼 " + k, "오른 " + k]);
    let best = null; for (const k of L) { const q = BV.spot(PB, lookB, k === "머리" || k === "배" ? "오른 " + k : k); if (!q) continue; const d = Math.min(...pts.map(p => V.len(V.sub(p, k === "머리" || k === "배" ? [q.p[0], q.p[1], PB.che[2]] : q.p)))); if (!best || d < best[0]) best = [d, k]; } o.key = best ? best[1] : L[0]; o.hurt = { [o.key]: clamp(.62 + (c.dmg || 0) / 22, .62, 1) }; o.name = `맞은 곳: ${o.key}`;
  }
  /* 다가갈 자리와, 그 자리가 카메라 쪽을 보게 돌릴 각도 */
  const q = BV.spot(PB, lookB, /^(왼|오른) /.test(o.key) ? o.key : "오른 " + o.key), nz = r => q.n[2] * Math.cos(r) - q.n[0] * Math.sin(r); o.p = o.key === "머리" || o.key === "목" ? V.lerp(PB.nek, PB.top, o.key === "목" ? .1 : .45) : q.p; const flat = /^(머리|목|배)$/.test(o.key), can = [0, .3, -.3, .6, -.6, .9, -.9, 1.2, -1.2, 1.5, -1.5, 1.8, -1.8].map(r => [r, flat ? .5 : nz(r), hitHid(PA, PB, o.p, r, c.tap ? "" : end === "He" ? "nek" : (side === "왼" ? "l" : "r") + end, flat ? 0 : .6)]); o.hid = 0; o.r = o.key === "목" ? 0 : (can.find(x => x[1] >= .35 && x[2] < .01) || can.slice().sort((a, b) => Math.min(b[1], .35) - b[2] - Math.abs(b[0]) * .05 - Math.min(a[1], .35) + a[2] + Math.abs(a[0]) * .05)[0])[0];
  o.hid = hitHid(PA, PB, o.p, o.r, "", 1) > 0; const T = [PA, PB].map(P => hitTurn(P, o.p, o.r)), X = [], Y = []; for (const k in T[0]) if (k !== "face") { X.push(T[0][k][0]); Y.push(T[0][k][1]); } X.push(o.p[0] + .16, o.p[0] - .16); Y.push(o.p[1] + .16, o.p[1] - .12); o.box = [Math.min(...X) - .12, Math.max(...X) + .12, Math.min(...Y) - .1, Math.max(...Y) + .14]; return o;
}
/* r 만큼 돌렸을 때 팔다리나 몸이 그 자리를 얼마나 가리나 (m). 때린 손발은 원래 닿아 있으니 tk 만큼만 친다 */
function hitHid(PA, PB, o, r, tip, tk = 0) {
  let m = 0; [PA, PB].forEach((P0, i) => { const P = hitTurn(P0, o, r), Y = p => p[1] - p[2] * .1, G = [["pel", "che", .13], ["nek", "top", .09]]; for (const k of ["l", "r"]) G.push([k + "Sh", k + "El", .055], [k + "El", k + "Wr", .045], [k + "Wr", k + "Hd", .05], [k + "Hp", k + "Kn", .085], [k + "Kn", k + "An", .055], [k + "An", k + "To", .045]);
    for (const [a, b, w] of G) { let u = 1; if (!i && tip && a[0] === tip[0] && (a.slice(1) === tip.slice(1) || b.slice(1) === tip.slice(1) || tip.slice(1) === "Hd" && a.slice(1) === "El")) { if (!tk) continue; u = tk; } const p = P[a], q = P[b], X = q[0] - p[0], Z = Y(q) - Y(p), t = clamp(((o[0] - p[0]) * X + (Y(o) - Y(p)) * Z) / (X * X + Z * Z + 1e-6), 0, 1), d = Math.hypot(p[0] + X * t - o[0], Y(p) + Z * t - Y(o)); if (p[2] + (q[2] - p[2]) * t - o[2] > w + .03) m = Math.max(m, (w + .02 - d) * u); } }); return m;
}
/* 세로축으로 돌리기 */
const hitTurn = (P, o, r) => { if (!r) return P; const c = Math.cos(r), s = Math.sin(r), q = {}; for (const k in P) { const p = P[k], z = k === "face" ? [0, 0, 0] : o; q[k] = [z[0] + (p[0] - z[0]) * c + (p[2] - z[2]) * s, p[1], z[2] - (p[0] - z[0]) * s + (p[2] - z[2]) * c]; } return q; };

/* ── 멈춘 동안의 순서: 다가가기 → 발부터 팔까지 → 맞은 곳 → 물러나기 ── */
const HIT_T = 4.6, HIT_IN = .5, HIT_STEP = .27, HIT_RED = 1.95, HIT_PUSH = 2.4, HIT_STILL = 2.38, hitUp = (t, a, d) => ease(clamp((t - a) / d, 0, 1));
let HK = null; /* 이번 한 장을 그릴 때 몸을 어떻게 그릴지. 다시 보기가 그리는 동안에만 있다 */
const hitLen = () => RV.hv ? HIT_T : 0;
/* 화면에 나올 그림 종류. 고르지 않았으면 멈춘 동안만 근육 */
const hitKind = () => { const k = RV.pick || (RV.hv && RV.bt > 0 && RV.bt < HIT_T ? "muscle" : "skin"); return k === "skin" || BV.ok(k) ? k : "skin"; };
function hitReady() { if (RV.rec || !BV.ok("muscle")) return; RV.rec = hitRecord(); }
/* 길의 단계마다 가장 센 힘 */
function hitChain(o) {
  hitReady(); if (!RV.rec || o.lost) return null; const c = RV.c, top = {}, sub = !!c.tap; if (sub) Object.assign(top, hitTable(hitSub(c.tech))); else for (let i = Math.round((c.T - .34 - RV.rec.t0) * HREC / 2) * 2, e = (c.T + .02 - RV.rec.t0) * HREC; i <= e; i += 2) { const f = hitForce(RV.rec, c.who, i); for (const k in f) top[k] = Math.max(top[k] || 0, f[k]); }
  const L = hitPath(o.limb, o.end, sub).map(([n, g]) => { const f = {}; let m = 0; for (const k of g) { f[k] = hitTone(top[k] || 0); m = Math.max(m, f[k]); } return { n, f, m }; }).filter(x => x.m >= .16); return L.length ? L : null;
}
/* 그리기 바로 전에 부른다 */
function hitFrame() {
  if (!RV.hv && !RV.pick || typeof BV === "undefined" || figOn !== 1) return null; const c = RV.c, t = RV.bt, on = RV.hv && t > 0 && t < HIT_T, kind = hitKind(), per = [{}, {}], K = { kind, per, mix: 1, dim: 0, r: 0 };
  if (on) {
    const o = RV.sc ||= hitScene(), z = hitUp(t, 0, HIT_IN) * (1 - hitUp(t, HIT_T - .45, .45)), L = RV.ch === undefined && BV.ok("muscle") ? RV.ch = hitChain(o) : RV.ch, f = {}; K.z = z; K.dim = (.55 + Math.min(.3, Math.abs(o.r) * .25)) * z; K.r = o.r * z; K.o = o.p; if (!RV.pick) K.mix = z;
    if (L) L.forEach((x, i) => { const k = hitUp(t, HIT_IN + i * HIT_STEP, .36); for (const n in x.f) f[n] = x.f[n] * k; }); per[c.who].force = f; const h = hitUp(t, HIT_RED, .35), u = {}; for (const n in o.hurt) u[n] = o.hurt[n] * h; per[1 - c.who].hurt = u;
  } else {
    if (kind === "muscle") { hitReady(); if (RV.rec) [0, 1].forEach(i => per[i].force = hitAt(RV.rec, i, RV.rp.s)); }
    /* 지나간 뒤에도 맞은 곳은 잠깐 남는다 */ if (RV.hv && t >= HIT_T && RV.sc) { const k = RV.pick === "muscle" || RV.pick === "bone" ? .85 : .7 * (1 - hitUp(RV.rp.s - c.T, .1, .6)), u = {}; for (const n in RV.sc.hurt) u[n] = RV.sc.hurt[n] * k; per[1 - c.who].hurt = u; }
  }
  return K;
}
/* 다시 보기의 그리기. 멈춘 동안 달라진 것이 없으면 다시 그리지 않는다 */
function hitDraw(dt) {
  const s = RV.s; if (RV.hv && RV.bt >= HIT_T && !RV.sc) { hitReady(); RV.sc = RV.rec && RV.rec.sc; } HK = hitFrame(); const on = HK && HK.z != null; if (on) { const cv = s.c, key = [HK.kind, HK.z, HK.r, hitUp(RV.bt, HIT_PUSH, .7), RV.ch ? 1 : 0, cv.clientWidth, cv.clientHeight, ...HK.per.flatMap(p => Object.values({ ...p.force, ...p.hurt }).map(v => Math.round(v * 100)))].join(); if (key === RV.key) { HK = null; hitNote(); return; } RV.key = key; } else RV.key = "";
  try { s.draw(dt); } finally { HK = null; } hitNote();
}
/* 다가가는 카메라: 때린 선수 온몸 → 맞은 곳 */
function hitCam(st, F, W, H, S, cam, gy) {
  const x = st.xray, o = RV.sc ||= hitScene(), z = hitUp(x.t, 0, HIT_IN) * (1 - hitUp(x.t, HIT_T - .45, .45)), p = hitUp(x.t, HIT_PUSH, .7); x.z = z; const d = Math.min(devicePixelRatio || 1, 2), [x0, x1, y0, y1] = o.box, top = 42 * d, bot = 40 * d, h = H - top - bot, SA = Math.min(h / (y1 - y0), W * .94 / (x1 - x0), S * 2.2), SB = Math.max(SA * 1.25, Math.min(h, W) / 1.05), mid = (bot - top) / 2;
  const cx0 = cam, cy0 = (gy - H / 2) / S + .02, ax = (x0 + x1) / 2, ay = (y0 + y1) / 2 - mid / SA * -1, bx = o.p[0], by = o.p[1] - o.p[2] * .1, q = (a, b, k) => a + (b - a) * k, s1 = Math.exp(q(Math.log(SA), Math.log(SB), p)), S2 = Math.exp(q(Math.log(S), Math.log(s1), z)), cx = q(cx0, q(ax, bx, p), z), cy = q(cy0, q(ay, by, p), z); return { S: S2, cam: cx, gy: H / 2 + (cy - .02) * S2 };
}
/* 맞은 곳이 몸에 가려도 알아보게 붉은 빛을 얹는다 */
function hitHalo(c, W, fx, x) {
  const o = RV && RV.sc; if (!o || !x.z) return; const k = hitUp(x.t, HIT_RED, .35) * x.z * (o.hid ? .8 : .35), p = figPj(W, fx)(o.p), r = fx.S * (o.key === "머리" ? .17 : .13), g = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); g.addColorStop(0, `rgba(235,20,26,${k})`); g.addColorStop(.45, `rgba(225,18,24,${.5 * k})`); g.addColorStop(1, "rgba(220,10,20,0)"); c.fillStyle = g; c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fill();
}
/* 몸 그리기를 가로챈다. 다른 화면은 그대로 지나간다 */
if (typeof figDraw === "function") { const body0 = figDraw; figDraw = function (c, F, fx, pj) {
  const K = HK; if (!K || figOn !== 1) return body0(c, F, fx, pj); if (K.dim) { c.fillStyle = `rgba(5,9,18,${K.dim})`; c.fillRect(-9999, -9999, 29999, 29999); }
  const P = F.map(J => hitTurn(anatPose(J), K.o || [0, 0, 0], K.r)), L = F.map(J => { const k = figLook(fx.look[J.i]); return { ...k, mo: J.Q.mo, wd: figWounds(J, fx.wound?.[J.i], k.beard) }; }), view = { S: fx.S, pj }, per = F.map(J => K.per[J.i] || {}), D = (kind, p) => BV.draw(c, P, L, view, { kind, per: p });
  if (K.mix < 1 && K.kind !== "skin") { D("skin", per.map(p => ({ hurt: p.hurt }))); if (K.mix > .01) { c.save(); c.globalAlpha = K.mix; D(K.kind, per); c.restore(); } } else if (!D(K.kind, per)) body0(c, F, fx, pj);
}; }

/* ── 화면: 살 · 근육 · 뼈 단추, 그림 위의 길과 맞은 곳, 코치 말 ── */
const HIT_KIND = [["살", "skin"], ["근육", "muscle"], ["뼈", "bone"]], HIT_ST = { muscle: 0, bone: 0 }; /* 0 아직 · 1 받는 중 · 2 받음 · 못 받을 때마다 -1 씩 */
function hitLoad(k) { if (HIT_ST[k] > 0) return; const was = HIT_ST[k]; HIT_ST[k] = 1; BV.load(k).then(ok => { HIT_ST[k] = ok ? 2 : was - 1; if (!RV) return; if (!ok && RV.pick === k) RV.pick = "skin"; RV.key = ""; hitBar(); if (!RV.play || RV.bt > 0) hitDraw(0); }); }
/* 장면을 열 때 */
function hitOpen(c) { RV.sc = RV.rec = null; RV.ch = undefined; RV.key = ""; RV.hv = typeof BV !== "undefined" && figOn === 1 && hitAble(c); if (RV.hv) hitLoad("muscle"); if (RV.pick && RV.pick !== "skin") hitLoad(RV.pick); }
/* 부딪친 순간에 근육 그림을 아직 받는 중이면 3초까지 기다린다 */
const hitWait = () => RV.hv && !RV.bt && (RV.pick || "muscle") !== "skin" && HIT_ST[RV.pick || "muscle"] === 1;
const hitHead = () => `<div class="hvo" aria-hidden="true"><p class="hvc"></p><p class="hvn"></p></div>`;
const hitSeg = () => typeof BV === "undefined" ? "" : `<div class="hvk"><div class="seg" role="group" aria-label="몸 속 비춰 보기">${HIT_KIND.map(([n, k]) => `<button data-act="rvkind" data-v="${k}">${n}</button>`).join("")}</div><p class="hvs" role="status"></p></div>`;
function hitCard(c) { if (!hitAble(c)) return ""; const q = hitRead(c); return `<div class="hva">${q.say.length ? `<p class="coach"><b>코치</b> ${esc(q.say.join(" "))}</p>` : ""}${q.facts.length ? `<dl>${q.facts.map(f => `<div><dt>${esc(f[0])}</dt><dd>${esc(String(f[1]))}</dd></div>`).join("")}</dl>` : ""}</div>`; }
const hitCredit = c => c.bone || hitAble(c) || RV.pick && RV.pick !== "skin" ? BV.credit : "";
function hitBar() {
  if (!RV || typeof BV === "undefined") return; const box = RV.el.querySelector(".hvk"); if (!box) return; const now = hitKind(), want = RV.pick && RV.pick !== "skin" && !BV.ok(RV.pick) ? RV.pick : now, off = figOn === 2;
  box.querySelectorAll("button").forEach(b => { const k = b.dataset.v, bad = k !== "skin" && (off || HIT_ST[k] <= -2); b.setAttribute("aria-pressed", k === want); b.toggleAttribute("aria-busy", HIT_ST[k] === 1 && want === k); if (b.disabled !== !!bad) b.disabled = !!bad; });
  const ld = RV.pick && HIT_ST[RV.pick] === 1 ? RV.pick : hitWait() && RV.rp && RV.rp.s >= RV.c.T ? "muscle" : "", bad = ["muscle", "bone"].filter(k => HIT_ST[k] < 0), nm = k => k === "bone" ? "뼈" : "근육", say = off ? "이 기기에서는 근육과 뼈를 볼 수 없어요." : ld ? `${nm(ld)} 그림을 불러오고 있어요.` : bad.length ? `${bad.map(nm).join("과 ")} 그림을 못 받았어요. ${bad.some(k => HIT_ST[k] > -2) ? "한 번 더 눌러 주세요." : "인터넷을 확인하고 다시 들어와 주세요."}` : now === "muscle" ? "밝은 주황일수록 힘을 세게 쓰는 근육이에요." : "", p = box.querySelector(".hvs"); if (p.textContent !== say) p.textContent = say;
  const cr = RV.el.querySelector(".hvr"), h = hitCredit(RV.c); if (cr && !!h !== !!cr.firstChild) cr.innerHTML = h;
}
/* 그림 위의 글자 */
function hitNote() {
  const el = RV.el.querySelector(".hvo"); if (!el) return; const t = RV.bt, on = RV.hv && t > 0 && t < HIT_T, k = hitKind(); if (RV.shown !== k + on) { RV.shown = k + on; hitBar(); }
  const L = on && k === "muscle" && RV.ch || null, a = L ? L.map((x, i) => t >= HIT_IN + i * HIT_STEP ? 1 : 0).join("") : "", red = on && t >= HIT_RED || RV.hv && t >= HIT_T && RV.rp.s < RV.c.T + .7 ? RV.sc && RV.sc.name : "", key = a + "|" + (red || "") + "|" + (L ? L.length : 0); if (el.dataset.k === key) return; el.dataset.k = key; const [c, n] = el.children;
  c.innerHTML = L ? L.map((x, i) => `<span class="${a[i] === "1" ? "on" : ""}" style="--w:${Math.round(x.m * 100)}%">${x.n}</span>`).join("") : ""; n.textContent = red || ""; n.className = "hvn" + (red ? " on" : "");
}
ACT.rvkind = k => { if (!RV) return; RV.pick = k; if (k !== "skin") hitLoad(k); RV.key = ""; hitBar(); if (!RV.play || RV.bt > 0) hitDraw(0); };
