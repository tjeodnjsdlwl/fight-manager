/* 예전 상처 노리기: 몸에 남은 상처를 찾아 그쪽 공격을 늘린다. 상대도 우리 상처를 노린다. 화면 없이도 돈다 */
const SCAR_AT = { "눈가": "머리", "머리": "머리", "갈비": "몸통", "무릎": "다리", "종아리": "다리", "정강이": "다리" };
const SCAR_V = { "눈가": [50, 25, 130], "머리": [9, 6, 26], "갈비": [11, 7, 32], "무릎": [12, 8, 34], "종아리": [10, 7, 30], "정강이": [9, 6, 26] }; /* 처음, 심할수록, 가장 클 때 % */
const SCAR_USE = 1.45, SCAR_SEEN = 1; /* 노리는 쪽 공격을 꺼내는 배수, 눈치채여 줄어드는 적중 % */
/* [{ k, part, side, v, n, w, by, t }] 큰 것부터 셋 */
function scarsOf(G, f) {
  const M = {}, old = (f.old || []).filter(o => SCAR_AT[o.part]), put = (part, side, g, w, by, t, n = 1) => { const m = M[part + side] = M[part + side] || { k: part + side, part, side, g: 0, n: 0, w: -999 }; m.g = Math.max(m.g, g); m.n += n; if (w >= m.w) { m.w = w; m.by = by; m.t = t; } };
  old.forEach(o => put(o.part, o.side || o.eye || "", o.g || 0, o.end || o.w, o.by, o.n));
  for (const k in f.mk || {}) { const [n, w, by] = f.mk[k], [side, what] = k.split(" "); if (what !== "눈썹") continue; const has = M["눈가" + side]; put("눈가", side, 0, w, by, "눈 위 찢어짐", has ? Math.max(0, n - has.n) : n); }
  /* 다른 선수는 진 경기에서 어디가 상했는지로 안다. 같은 경기는 언제 봐도 같은 상처다 */
  fightsOf(f).forEach(h => {
    if (h.r !== "패" || f.mine && h.w >= f.joined || old.some(o => Math.abs(o.w - h.w) < 2)) return; const q = hash(f.id + "scar" + h.w), side = hash(f.id + "side" + h.w) < .5 ? "왼" : "오른", a = h.by === "파운딩" ? "머리" : (TECH[h.by] || {}).a;
    if (h.how === "판정") { if (q < .1) put("눈가", side, 0, h.w, h.n, "눈 위 찢어짐"); else if (q < .18) put("갈비", "", 0, h.w, h.n, "몸통을 많이 맞음"); else if (q < .28) put("종아리", side, 0, h.w, h.n, "다리를 많이 맞음"); else if (q < .34) put("무릎", side, 0, h.w, h.n, "넘어지며 꺾임"); }
    else if (h.how === "서브미션") { if (JOINT[h.by] === "무릎") put("무릎", side, q < .4 ? 1 : 0, h.w, h.n, "무릎 꺾임"); }
    else if (a === "다리") put(q < .5 ? "무릎" : "종아리", side, q < .25 ? 1 : 0, h.w, h.n, "다리를 많이 맞음"); else if (a === "몸통") put("갈비", "", q < .4 ? 1 : 0, h.w, h.n, "몸통을 맞고 쓰러짐");
    else if (a === "머리") q < .3 ? put("눈가", side, 1, h.w, h.n, "눈 위 찢어짐") : put("머리", "", 0, h.w, h.n, "머리를 맞고 쓰러짐");
  });
  return Object.values(M).map(m => { const [b, s, x] = SCAR_V[m.part], fade = clamp(1 - Math.max(0, G.week - m.w) / 208, .4, 1); m.v = Math.min(x, Math.round((b + m.g * s + Math.min(3, m.n - 1) * s * .5) * fade + ((f.weak || {})[m.part] || 0) * .15)); return m; }).filter(m => m.v > 2).sort((a, b) => b.v / SCAR_V[b.part][2] - a.v / SCAR_V[a.part][2]).slice(0, 3);
}
const scarName = m => m.part === "눈가" ? `${m.side ? m.side + "쪽 " : ""}눈 위` : m.part === "갈비" ? "몸통" : `${m.side ? m.side + " " : ""}${m.part}`;
const scarFx = m => m.part === "눈가" ? `다시 찢어질 확률 +${m.v}%` : `${SCAR_AT[m.part]} 공격에 받는 충격 +${m.v}%`;
/* 경기를 시작할 때. 상대는 머리가 좋을수록 우리 상처를 놓치지 않는다 */
function scarPlan(G, S, o, a, b) {
  const s = o.aim && scarsOf(G, b).find(m => m.k === o.aim); if (s) S[0].aimS = s;
  const L = scarsOf(G, a); if (L.length && rnd(G) * 22 < S[1].s["경기 운영"]) S[1].aimS = L[0];
}
const scarOn = (s, area) => !!s.aimS && SCAR_AT[s.aimS.part] === area;
/* 맞은 충격 배수 · 찢어질 확률 배수 */
const scarDmg = (a, area) => scarOn(a, area) ? (a.aimN = (a.aimN || 0) + 1, a.aimS.part === "눈가" ? 1 : 1 + a.aimS.v / 100) : 1;
const scarCut = a => a.aimS && a.aimS.part === "눈가" ? 1 + a.aimS.v / 100 : 1;
