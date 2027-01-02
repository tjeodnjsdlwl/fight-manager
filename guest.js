/* 경기 중 케이지로 들어오는 사람들: 링 닥터, 라이벌전 난투의 양쪽 코너. 선수와 같은 몸 그림을 쓴다 */
const gLook = (skin, hair, top, pants, beard = 0) => ({ skin: SKIN[skin][0], shade: SKIN[skin][1], hair, beard, line: "#1c0f0a", top, top2: top, short: pants, short2: pants, pants, pants2: pants, shoe: "#e9e9ee", bare: 1 });
const G_DOC = { ...gLook(0, "#8b8b91", "#eef1f4", "#27466b"), hand: "#a9c3d6" }, G_TEAM = [[gLook(0, "#17120f", "#b3202b", "#17171c"), gLook(1, "#241a14", "#8f1a24", "#26262c", 1)], [gLook(1, "#17120f", "#2459d6", "#17171c", 1), gLook(0, "#3a2a1c", "#1b479f", "#26262c")]];
/* 자세를 관절로 바꾸어 x, z 자리에 세운다. face 1 이면 오른쪽, -1 이면 왼쪽을 본다 */
function gMan(ps, look, x, z, face) { const P = SHOW.joints(ps, BODY["보통"], face > 0 ? 0 : Math.PI); for (const k in P) if (k !== "face" && Array.isArray(P[k])) P[k] = [P[k][0] + x, P[k][1], P[k][2] + z]; return { P, look: { ...figLook(look), mo: BODY["보통"].mo, wd: [] } }; }
const gGo = (t, a, b) => ease(clamp((t - a) / (b - a), 0, 1));
/* 닥터: 다친 선수 뒤쪽에서 걸어 들어와 앞에 서서 얼굴을 살피고 나간다 */
function docGuest(F, t, w) {
  const b = F[w.i].pel, o = F[1 - w.i].pel, d = Math.sign(o[0] - b[0]) || 1, u = t - w.a, v = w.out ? 99 : w.b - t, k = gGo(u, 0, 1.9), q = w.out ? 1 : gGo(v, -1.1, .1), m = Math.min(k, q); if (u < 0 || v < -1.15) return [];
  const x = b[0] - d * 2.9 + d * 3.5 * m, z = b[2] + .62 * Math.sin(Math.min(1, m * 1.1) * Math.PI) + .1, on = k > .97 && q > .97, ph = m * 2.9;
  if (!on) return [gMan(SHOW.walkPose(ph, { arm: .9 }), G_DOC, x, z, k < .97 ? d : -d)];
  const s = Math.sin(t * 2.3), chk = gGo(u, 1.9, 2.4); return [gMan(SHOW.standPose({ t, a: .09 * chk, lh: V.lerp([.05, -.53, .2], [.4, .13 + .03 * s, .07], chk), rh: V.lerp([.05, -.53, -.2], [.36, .06 - .03 * s, -.1], chk) }), G_DOC, x, z, -d)];
}
/* 쓰러져 못 움직이는 선수: 발 쪽에서 뛰어와 몸 뒤편에 한쪽 무릎을 꿇고 목과 등을 살핀다 */
function docKneel(F, t, w) {
  const b = F[w.i], h = Math.sign(b.hed[0] - b.pel[0]) || 1, u = t - w.a, k = gGo(u, 0, 1.6), x = b.pel[0] - h * (2.9 - 2.82 * k), z = b.pel[2] - .5; if (k < .98) return [gMan(SHOW.walkPose(k * 2.7, { a: .12, arm: 1.2 }), G_DOC, x, z, h)];
  const d = gGo(u, 1.55, 2.3), s = Math.sin(t * 2.6) * .03, S = SHOW.standPose({ t, a: .1 }); return [gMan({ ...S, p: [0, V.lerp([0, .895, 0], [0, .47, 0], d)[1], 0], a: .1 + .62 * d, h: [.16 * d, 0], lh: V.lerp([.05, -.53, .2], [.34, -.36 + s, .2], d), rh: V.lerp([.05, -.53, -.2], [.28, -.38 - s, .05], d), ...(d > .05 ? { lf: { g: [.1 + .2 * d, .07, .13] }, rf: d > .6 ? { k: [-.1, -.12] } : [-.02 - .3 * d, .07, -.15] } : {}) }, G_DOC, x, z, h)];
}
/* 난투: 두 명씩 뛰어들어 짝을 지어 밀치고 주먹을 휘두르다가 떨어져 나온다 */
function meleeGuest(F, t) {
  const u = t - P.mel, out = []; if (u < 0) return out; const A = F[0].pel, B = F[1].pel, d = Math.sign(B[0] - A[0]) || 1, c = (A[0] + B[0]) / 2;
  for (let n = 0; n < 2; n++) for (const i of [0, 1]) {
    const late = n * .35 + (i ? 0 : .3), k = gGo(u, late, late + 1.35), off = gGo(u, MEL.T - 2.1 + n * .2, MEL.T - .4), sd = (i ? 1 : -1) * d, cx = c + (n ? -.62 : .55) * d, z = n ? .62 : -.62, w = u * (5.2 + n) + n * 2, sh = Math.sin(w * .5) * .16;
    const near = cx + sd * (.36 + .05 * Math.sin(w + i)) + sh, far = c + sd * 3.7, x = far + (near - far) * k * (1 - off), run = k < .98 || off > .02, face = off > .02 ? sd : -sd;
    if (run) { const ph = (k * 2.6 + off * 2.2) + n * .3; out.push(gMan(SHOW.walkPose(ph, { a: off > .02 ? .05 : .2, arm: 1.5 }), G_TEAM[i][n], x, z * (.5 + .5 * k), face)); continue; }
    const hit = Math.max(0, Math.sin(w * 1.15 + i * Math.PI)) ** 3, push = Math.max(0, Math.sin(w * .6 + i * 2 + n)) ** 2;
    out.push(gMan(SHOW.standPose({ t, a: .12 + .1 * hit - .14 * Math.max(0, Math.sin(w * 1.15 + i * Math.PI + Math.PI)) ** 3, y: -.5 * hit + .25, lh: V.lerp([.27, -.04, .12], [.47, .0, .1], push), rh: V.lerp([.2, .02, -.16], [.55, .1, -.02], hit) }), G_TEAM[i][n], x, z, face));
  }
  return out;
}
/* Stage 가 그릴 때마다 부른다 */
function guests(F) { if (!P || !P.E) return []; const t = P.time, w = (P.docs || []).find(w => t >= w.a && t < (w.out ? 1e9 : w.b + 1.2)); return w ? (w.down ? docKneel : docGuest)(F, t, w) : P.mel != null ? meleeGuest(F, t) : []; }
/* 정강이가 부러지는 순간: 몸 그림의 정강이가 꺾이고, 화면이 다리 쪽으로 당겨지며 느려진다. 돌려주는 값 = 시간이 흐르는 빠르기 */
function snapRun(s, t) {
  const e = P.snaps.find(e => t >= e.at - .18), u = e ? t - e.at : -9; s.snapd = e ? { v: e.bone.v, side: e.bone.side, t: u } : null; const on = e && u < 2.1;
  s.shinAt = on && u < 1.5 ? e.bone.v : null; s.nside = e && e.bone.side; s.zf = P.mel != null && t > P.mel - .6 ? .8 : undefined; return on ? u < .4 ? .2 : .6 : 1;
}
/* 라운드를 틀 준비: 닥터가 들어올 때와 난투 */
function meleeSet() {
  P.snaps = P.E.filter(e => e.bone && e.bone.part === "정강이" && e.bone.g > 1);
  P.docs = P.E.filter(e => e.doc != null && e.mv === "doc").map(e => { const end = P.E.find(x => x.s > e.s && (x.docOk != null || x.mv === "docko")); return { i: e.doc, a: e.s + (e.docF ? .5 : .1), b: end ? end.s : e.s + 4.6, out: !!end && end.mv === "docko" }; });
  /* 후두부 가격으로 쓰러진 선수에게는 링 닥터가 바로 들어온다 */ if (!R.yc) P.E.filter(e => e.nape && e.stop && e.nape.g > 0).forEach(e => { P.docs.push({ i: e.nape.v, a: e.s + 1.5, b: e.s + 9, out: true, down: 1 }); P.len = Math.max(P.len, e.s + 6); });
  P.mel = null; const f = me0(), o = op0(); if (!R.over || R.yc) return; R.mel = meleeOn(G, B, f, o, R); if (!R.mel) return;
  const last = P.E[P.E.length - 1], at = Math.max(R.s, last ? last.s : 0) + 1.5, ko = R.how !== "판정", w = R.win === 1 ? 1 : 0, A = (s, who, c, x = {}) => R.acts.push({ s: at + s, who, c, ...x }), say = (s, txt) => P.E.push({ s: at + s, t: last ? last.t : 300, who: 1, mv: "melee", txt, big: true, snap: last.snap, pos: last.pos, ground: null });
  P.mel = at; if (ko) { A(1.7, w, "lean"); A(2.9, w, "cross", { miss: 1 }); A(4.1, w, "duck"); A(5, w, "hook", { miss: 1 }); } else { A(.9, 1, "cross", { miss: 1 }); A(.95, 0, "lean"); A(2, 0, "hook", { miss: 1 }); A(2.1, 1, "duck"); A(3.1, 1, "jab", { miss: 1 }); A(3.15, 0, "slipL"); A(4.2, 0, "cross", { miss: 1 }); A(4.25, 1, "lean"); }
  say(0, `${o.name} 쪽 코너가 케이지로 뛰어듭니다!`); say(1.1, "우리 코너도 가만있지 않습니다! 양쪽 팀이 뒤엉켰습니다! 난투입니다!"); say(3.9, "주먹이 오갑니다! 안전 요원들이 달려옵니다!"); say(MEL.T - 2, "겨우 떼어 놓습니다. 협회가 가만있지 않을 것 같습니다."); P.big.push(at, at + 3, at + 5.5, at + 7); P.len = at + MEL.T;
}
const meleeLine = () => { const L = meleeWhy(G, B, me0(), op0()); return L.length ? `<details class="mel"><summary>경기 뒤 난투가 날 확률 ${meleeP(L)}%</summary>${L.map(l => kv(esc(l[0]), `+${l[1]}%`, "dn")).join("")}<p class="sub">난투가 나면 벌금을 물고 출전이 정지될 수 있어요.</p></details>` : ""; };
ASKS.mel = (a, f) => { const o = F(G, a.o); if (!f || !f.mine || !o) return false; const fx = ["신뢰 -3, 명성 +1, 앙금이 풀림", "신뢰 +6, 사기 +8", "인기 +5, 재대결 대전료 1.3배"]; modal(`${askHead(f, "난투를 어떻게 수습할까요?", `${nameB(f)} 대 ${nameB(o)}, 경기 뒤`)}<p style="margin-top:12px">양쪽 코너가 케이지 안에서 뒤엉켰어요. 협회가 감독의 대답을 기다려요.</p>${opts("mel", MEL_DO.map((m, i) => [m[0], m[1], `벌금 ${won(a.fine[i])}${m[3] && !a.tn ? `, 출전 정지 ${m[3]}주` : ""}, ${fx[i]}`]))}`); return true; };
ACT.mel = v => { const a = G.ask.shift(); toast(meleeDo(G, a, +v)); done(); };
