/* 선수 몸 만들기: 키 · 리치 · 주먹 · 몸무게 · 체지방 · 흉통 · 겉모습. 그림은 숫자에서 바로 나온다 */
const HS = [["short", "짧은 머리"], ["buzz", "반삭"], ["bald", "민머리"]], HCN = ["짙은 갈색", "검정", "갈색", "밝은 갈색", "금발", "회색", "붉은색"], SKN = ["중간", "밝은", "구릿빛", "어두운", "아주 밝은", "짙은 구릿빛"], SKO = [4, 1, 0, 2, 5, 3];
const buildLim = wc => { const W = WC[wc ?? 1], m = 174 + W.cm; return { cm: [m - 16, m + 16], base: W.big ? [95, 118] : [Math.ceil(W.kg + 2), Math.floor(W.kg + 10)], bf: [6, 30], chest: [89, 113], fist: [Math.round(fistAvg(wc) - 4), Math.round(fistAvg(wc) + 4)] }; };
const buildNew = wc => { const W = WC[wc], cm = 174 + W.cm; return { cm, reach: cm + 2, chest: 101, fist: Math.round(fistAvg(wc)), base: W.big ? 106 : Math.round(W.kg + 6), bf: W.big ? 18 : 12, look: { skin: 1, hair: 1, beard: false, hs: "short" } }; };
/* 싸움에 이로운 몸은 점수가 든다. 리치 2cm 에 1점, 흉통 4cm 에 1점, 주먹 둘레 2cm 에 1점 */
const fistPt = d => Math.round((d.fist - fistAvg(d.wc)) / 2) || 0;
const bodyPt = d => d.cm ? Math.max(-3, Math.round((d.reach - d.cm - 2) / 2)) + Math.max(-3, Math.round((d.chest - 101) / 4)) + fistPt(d) : 0;
const buildPut = (f, d) => { for (const k of ["cm", "reach", "chest", "base", "bf", "fist"]) f[k] = d[k]; f.kg = d.base; f.look = { ...d.look }; if (d === draft) f.pic = draftPic(); };
const SHAPES = [["마른", 9, .1, 8], ["보통", 0, .5, 12], ["탄탄한", -4, .75, 11], ["근육질", -9, 1, 8], ["살집 있는", -3, 1, 25]];
const shapeVal = v => { const [, dc, w, bf] = SHAPES[v], W = WC[draft.wc ?? 1], b = buildLim(draft.wc).base; return { cm: 174 + W.cm + dc, base: Math.round(b[0] + (b[1] - b[0]) * w), bf: bf + (W.big ? 4 : 0) }; };
const plusS = n => (n > 0 ? "+" : "") + n;
const BUILD_ROW = {
  cm: ["키", "cm", () => { const a = 174 + WC[draft.wc ?? 1].cm, n = draft.cm - a; return n ? `체급 평균보다 ${Math.abs(n)}cm ${n > 0 ? "커요" : "작아요"}` : "체급 평균이에요"; }],
  reach: ["리치", "cm", () => { const n = Math.max(-3, Math.round((draft.reach - draft.cm - 2) / 2)); return `${n ? `점수 ${plusS(-n)}. ` : ""}길수록 멀리서 잘 맞혀요`; }],
  fist: ["주먹 크기", "cm", () => { const n = fistPt(draft); return `${n ? `점수 ${plusS(-n)}. ` : ""}주먹 둘레예요. 펀치 데미지 ${plusS(fistPc(draftMan()))}%`; }],
  base: ["평소 몸무게", "kg", () => { const W = WC[draft.wc ?? 1], m = W.big ? 106 : Math.round(W.kg + 6), p = Math.round((draft.base - m) * 1.2); return `타격 힘 ${plusS(p)}%${W.big ? "" : `, 경기마다 ${(draft.base - W.kg).toFixed(1)}kg 감량`}`; }],
  bf: ["체지방률", "%", () => `${shapeOf(draftMan())}, 근육 지수 ${leanOf(draftMan()).toFixed(1)}. 겉모습만 바뀌어요`],
  chest: ["흉통", "cm", () => { const n = Math.max(-3, Math.round((draft.chest - 101) / 4)), s = Math.round((101 - draft.chest) * .8); return `${n ? `점수 ${plusS(-n)}. ` : ""}체력 소모 ${plusS(s)}%`; }]
};
const draftMan = () => ({ id: 0, st: draft.st, disc: draft.disc || "종합격투기", wc: draft.wc ?? 1, cm: draft.cm, reach: draft.reach, chest: draft.chest, fist: draft.fist, base: draft.base, bf: draft.bf, look: draft.look, at: draft.at, tm: [] });
const rangeOf = k => k === "reach" ? [draft.cm - 6, draft.cm + 14] : buildLim(draft.wc)[k];
const pctOf = (k, [a, b]) => ((draft[k] - a) / (b - a) * 100).toFixed(1) + "%";
const figHtml = who => `<div class="figv"><canvas data-fig="${who}" aria-label="선수 몸. 옆으로 밀면 돌아가요"></canvas><div class="seg" role="group" aria-label="보는 쪽">${[["앞", -1.45], ["옆", 0], ["뒤", 1.5]].map(([n, y]) => `<button data-act="figyaw" data-v="${y}" aria-pressed="${Math.abs(figYaw - y) < .05}">${n}</button>`).join("")}</div></div>`;
/* 고른 피부, 머리, 수염에 가까운 얼굴 사진. 「다른 얼굴」을 누를 때마다 다음으로 비슷한 사진 */
const draftPic = () => draft.ph ?? facePick({ id: 0, town: "", age: 21, wc: draft.wc ?? 1, look: draft.look }, faceUsed(G), true, draft.fi || 0);
const lookRows = L => `<div class="fcr">${face({ look: L, pic: draftPic(), mine: true }, 1)}<div><p class="fl">얼굴</p><p class="sub">고른 피부, 머리, 수염에 맞춰 나와요. AI로 만든 얼굴이고 실제 사람이 아니에요</p><button data-act="bface">다른 얼굴</button></div></div><div class="lk4"><div><p class="fl">피부 색</p><div class="sw">${SKO.map(i => `<button data-act="blook" data-k="skin" data-v="${i}" style="--c:${SKIN[i][0]}" aria-label="${SKN[i]} 피부" aria-pressed="${L.skin === i}"></button>`).join("")}</div></div><div><p class="fl">머리 모양</p><div class="nb">${HS.map(([k, n]) => `<button data-act="blook" data-k="hs" data-v="${k}" aria-pressed="${(L.hs || "") === k}">${n}</button>`).join("")}</div></div><div><p class="fl">머리 색</p><div class="sw">${HAIR.map((c, i) => `<button data-act="blook" data-k="hair" data-v="${i}" style="--c:${c}" aria-label="${HCN[i]}" aria-pressed="${L.hair === i}"></button>`).join("")}</div></div><div><p class="fl">수염</p><div class="nb">${["없음", "있음"].map((n, i) => `<button data-act="blook" data-k="beard" data-v="${i}" aria-pressed="${!!L.beard === !!i}">${n}</button>`).join("")}</div></div></div>`;
const buildView = () => `<div class="bld one"><div><p class="fl">체형 한 번에 고르기</p><div class="nb">${SHAPES.map(([n], i) => `<button data-act="shape" data-v="${i}" aria-pressed="${Object.entries(shapeVal(i)).every(([k, x]) => draft[k] === x)}">${n}</button>`).join("")}</div>${Object.entries(BUILD_ROW).map(([k, [n, u, t]]) => { const r = rangeOf(k); return `<div class="br"><label for="b-${k}">${n}</label><b id="bv-${k}">${draft[k]}${u}</b><input type="range" id="b-${k}" data-build="${k}" min="${r[0]}" max="${r[1]}" step="1" value="${draft[k]}" style="--p:${pctOf(k, r)}"><small id="bt-${k}">${t()}</small></div>`; }).join("")}</div></div>${lookRows(draft.look)}`;
const lookView = f => `<section><h2>몸</h2>${figHtml(f.id)}<p class="sub" style="margin:8px 0">키 ${f.cm}cm, 평소 ${kgOf(f).toFixed(1)}kg, 체지방 ${fatOf(f)}%. ${shapeOf(f)}이고 근육 지수는 ${leanOf(f).toFixed(1)}이에요.</p></section>`;
/* 줄을 움직이는 동안은 글자와 그림만 바꾸고, 놓으면 화면을 다시 그린다 */
function buildSet(k, v) {
  const o = draft[k], r = rangeOf(k); v = clamp(Math.round(v), ...r); draft[k] = v; if (k === "cm") draft.reach = clamp(draft.reach + v - o, v - 6, v + 14);
  if (k === "reach" || k === "chest" || k === "fist") while (used() > POOL && draft[k] > r[0] && draft[k] > o) draft[k]--;
  for (const [n, [, u, t]] of Object.entries(BUILD_ROW)) { const e = $("#b-" + n); if (!e) continue; const q = rangeOf(n); e.min = q[0]; e.max = q[1]; e.value = draft[n]; e.style.setProperty("--p", pctOf(n, q)); $("#bv-" + n).textContent = draft[n] + u; $("#bt-" + n).textContent = t(); } const l = $("#dleft"); if (l) l.textContent = POOL - used(); figRefit();
}
document.addEventListener("input", e => { const k = e.target.dataset && e.target.dataset.build; if (k && draft) buildSet(k, +e.target.value); });
document.addEventListener("change", e => { if (e.target.dataset && e.target.dataset.build && draft) render(1); });

/* 돌려 보는 몸 그림 */
let figYaw = -.75;
class FigView {
  constructor(c, f) { this.c = c; this.fit(f); }
  fit(f) { const o = this.st; this.f = f; this.st = new Stage(this.c, f, f); if (o) { this.st.clock = o.clock; this.st.S[0].t = o.S[0].t; } this.st.step(.001); }
  step(dt) { this.st.step(dt); }
  draw() {
    const c = this.c, d = Math.min(devicePixelRatio || 1, 2), W = Math.round(c.clientWidth * d), H = Math.round(c.clientHeight * d); if (!W || !H) return; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const x = c.getContext("2d"), F = Object.assign([], this.st.frame()) /* 아래에서 한 명만 남기므로 무대의 것은 그대로 둔다 */, J = F[0], S = Math.min(H / 2.12, W / 1.1), gy = H - S * .14, look = this.st.look, g = x.createRadialGradient(W / 2, H * .4, 0, W / 2, H * .4, H * .7); g.addColorStop(0, "#474b5c"); g.addColorStop(1, "#1a1b23"); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = "rgba(0,0,0,.35)"; x.beginPath(); x.ellipse(W / 2, gy + S * .02, S * .48, S * .07, 0, 0, 7); x.fill();
    F.length = 1; if (figOn !== 1) { if (figOn === 2) draw2d(x, W, H, F, { fig: 1, cam: J.pel[0], S, gy, look }); return; }
    const P0 = anatPose(J), o = J.pel, co = Math.cos(figYaw), si = Math.sin(figYaw), P = {}; for (const k in P0) { const p = P0[k], a = k === "face" ? p[0] : p[0] - o[0], z = k === "face" ? p[2] : p[2] - o[2]; P[k] = [a * co + z * si, p[1], z * co - a * si]; }
    ANATKIT.BODY.draw(x, [{ P, look: { ...figLook(look[0]), mo: J.Q.mo } }], { S, pj: p => [W / 2 + p[0] * S, gy - (p[1] - .02) * S + p[2] * .1 * S], k: 2 });
  }
}
const figOf = c => c.dataset.fig === "draft" ? draft && draftMan() : F(G, +c.dataset.fig);
const figMount = () => document.querySelectorAll("canvas[data-fig]").forEach(c => { const f = figOf(c); if (c._s || !f) return; c._s = new FigView(c, f); stages.push(c); });
const figRefit = () => document.querySelectorAll("canvas[data-fig]").forEach(c => c._s && c._s.fit(figOf(c)));
let figDrag = null;
document.addEventListener("pointerdown", e => { if (e.target.matches && e.target.matches("canvas[data-fig]")) { figDrag = [e.clientX, figYaw]; e.target.setPointerCapture(e.pointerId); } });
document.addEventListener("pointermove", e => { if (!figDrag) return; figYaw = figDrag[1] - (e.clientX - figDrag[0]) * .012; document.querySelectorAll("[data-act=figyaw]").forEach(b => b.setAttribute("aria-pressed", Math.abs(figYaw - b.dataset.v) < .05)); });
for (const n of ["pointerup", "pointercancel"]) document.addEventListener(n, () => figDrag = null);
/* ui.js 의 ACT 로 들어간다 */
const BUILD_ACT = {
  figyaw(v, e) { figYaw = +v; e.parentNode.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b === e)); },
  shape(v) { const ext = draft.reach - draft.cm; Object.assign(draft, shapeVal(v)); draft.reach = draft.cm + ext; render(1); },
  blook(v, e) { const k = e.dataset.k; draft.look[k] = k === "hs" ? v : k === "beard" ? !!+v : +v; draft.fi = 0; draft.ph = undefined; render(1); },
  bface() { draft.fi = (draft.fi || 0) + 1; draft.ph = undefined; render(1); }
};
