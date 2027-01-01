/* 경기 중 부상 표시, 라운드 사이 1분, 계체 다음 날 화면 */
const hurtTag = (s, i) => { const L = hurtList(s); return `<span class="cut hb" id="hb${i}" ${L.length ? "" : "hidden"}>${L.join(", ")}</span>`; };
const hurtDraw = (s, i) => { const t = $(`#hb${i}`), L = hurtList(s); if (t) { t.hidden = !L.length; t.textContent = L.join(", "); } };

/* 라운드 사이 */
const minuteView = () => { const s = R.S[0]; s.corner = s.corner || cornerAuto(s, cornerMax(G)); return `<div class="minute"><div class="hd"><p class="fl">쉬는 시간 60초</p><b id="mincnt">${s.corner.length} / ${cornerMax(G)}</b></div><p class="sub">${["두", "세"][cornerMax(G) - 2]} 가지만 할 수 있어요. 코치가 권하는 걸 골라 뒀어요.</p><div class="min">${CORNER.map((c, i) => `<button data-act="corner" data-v="${i}" aria-pressed="${s.corner.includes(i)}"><b>${c.n}</b><small>${c.d(s)}</small></button>`).join("")}</div></div>`; };
/* 다 찼는데 또 누르면 먼저 고른 것이 빠진다 */
ACT.corner = v => {
  const s = R.S[0], i = +v, L = s.corner || []; s.corner = L.includes(i) ? L.filter(x => x !== i) : [...L, i].slice(-cornerMax(G));
  document.querySelectorAll("[data-act=corner]").forEach((b, n) => b.setAttribute("aria-pressed", s.corner.includes(n))); $("#mincnt").textContent = `${s.corner.length} / ${cornerMax(G)}`; const d = $("#docsay"); if (d) d.innerHTML = docSay();
};
const docSay = () => doc() ? `<p class="dn" style="margin-top:14px;font-weight:700">링 닥터가 눈을 살펴봅니다. 계속하면 ${doc()}% 확률로 경기를 멈춰요.</p>` : "";

/* 계체 다음 날 */
function waterView() {
  const f = me0(), o = op0(), w = waterFor(G, B);
  fightEl(`<div class="poster" style="margin-bottom:0"><canvas data-stage="${f.id},${o.id}"></canvas>${oddsBar(f, o)}</div><div class="sheet"><h2>계체 다음 날</h2><p class="sub">어제 뺀 물과 밥을 다시 채워요. 무거울수록 세지만, 급하게 먹으면 배탈이 나서 ${fxTxt(SICK)}.</p>
  ${kv("어제 저울", w.a0.toFixed(1) + "kg")}${kv("상대가 불린 몸무게", w.kb.toFixed(1) + "kg")}${kv("감량 능력 (높으면 배탈이 적어요)", attr(f, "감량 능력"))}
  ${w.can ? opts("water", WATER.map((x, i) => { const kg = waterKg(f, w.a0, i), h = kgHit(kg, w.kb), p = sickP(f, i, B.pen); return [`${x.n} (${kg.toFixed(1)}kg)`, `${x.say}. ${p ? `배탈 ${p}%` : "배탈 걱정 없음"}`, `${fxTxt(x.fx)}. 주는 충격 ${h > 0 ? "+" : ""}${h}%`]; })) : `<p style="margin-top:12px">뺀 살이 거의 없어서 더 불릴 것도 없어요.</p><div class="act"><button class="go" data-act="water" data-v="0">입장하기</button></div>`}</div>`); mount(); drawStill();
}
ACT.water = v => { if (!B || R) return; waterDo(G, B, +v); save(); walkIn(); };
const waterLine = () => { const w = B && B.water; if (!w || !w.done) return ""; return `<p class="${w.sick ? "dn" : ""}" style="margin-bottom:12px">오늘 몸무게 <b>${w.ka.toFixed(1)}kg</b>, 상대 <b>${w.kb.toFixed(1)}kg</b>.${w.sick ? ` <b>밤새 배탈이 났어요. ${fxTxt(SICK)}</b>` : ""}${w.os ? ` <span class="up"><b>상대도 배탈이 났대요. ${fxTxt(SICK)}</b></span>` : ""}</p>`; };
