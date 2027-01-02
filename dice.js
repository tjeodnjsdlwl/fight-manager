/* 직접 만들기의 주사위: 한 번 굴리면 이름, 몸, 얼굴, 능력치가 다 정해진다. 마음에 안 드는 줄만 다시 굴릴 수도 있다.
   어떻게 굴려도 쓴 점수는 꼭 POOL 이라 손으로 만든 선수와 세기가 같다 */
const DC_BASE = { "올라운더": ["종합격투기", "종합격투기", "킥복싱", "레슬링"], "타격가": ["복싱", "무에타이", "킥복싱", "태권도"], "그래플러": ["레슬링", "주짓수", "종합격투기"], "외골수 타격가": ["복싱", "무에타이", "킥복싱", "태권도"], "외골수 그래플러": ["레슬링", "주짓수"] };
let dcOpen = false, dcHit = "";
const draftKind = () => { if (draft.sp) return SPECIALTY[draft.sp][0] === "타격" ? "외골수 타격가" : "외골수 그래플러"; const s = GROUPS["타격"].reduce((a, k) => a + draft.at[k], 0), g = GROUPS["그래플링"].reduce((a, k) => a + draft.at[k], 0); return s - g > 8 ? "타격가" : g - s > 8 ? "그래플러" : "올라운더"; };
/* 타고난 것: 잠재력은 14, 나머지는 10 이 기본. 부상 위험만 낮을수록 좋아서 거꾸로 센다 */
const HID = { "잠재력": [14, 8, 20, 2, v => `자랄 수 있는 총합 ${416 + v * 9}, 지금 ${sumAt(draft)}`], "꾸준함": [10, 4, 16, 1, () => "높을수록 경기 날 컨디션이 덜 흔들려요"], "부상 위험": [10, 4, 16, -1, () => "낮을수록 덜 다쳐요. 내리는 데 점수가 들어요"], "스타성": [10, 4, 16, 1, () => "이겼을 때 인기가 더 올라요"], "충성심": [10, 4, 16, 1, () => "재계약이 쉽고 다른 체육관에 덜 흔들려요"], "프로 의식": [10, 4, 16, 1, () => "훈련이 더 잘되고 사고를 덜 쳐요"] };
const hidPt = d => d.hid ? HIDDEN.reduce((s, k) => s + (d.hid[k] - HID[k][0]) * HID[k][3], 0) : 0;
const bornNew = () => ({ hid: Object.fromEntries(HIDDEN.map(k => [k, HID[k][0]])), gr: "대기만성", tm: ["임기응변", ""] });
/* 만든 선수는 다 알고 시작한다(open). 타고난 덤도 여기서 준다 */
function bornPut(f, d) {
  f.hid = { ...d.hid }; f.gr = d.gr; f.tm = d.tm.filter((t, i) => t && d.tm.indexOf(t) === i); f.open = 1; if (d.gr === "초지일관") f.hid["꾸준함"] = Math.min(20, f.hid["꾸준함"] + 5);
  if (d.gr === "외길인생") { const k = GROUPS["타격"].concat(GROUPS["그래플링"]).sort((a, b) => f.at[b] - f.at[a])[0]; f.at[k] = Math.min(20, f.at[k] + 2); }
}
const bornView = () => { const sel = (id, chg, L, v, none) => `<select id="${id}" data-chg="${chg}">${none ? `<option value="">없음</option>` : ""}${L.map(k => `<option ${k === v ? "selected" : ""}>${k}</option>`).join("")}</select>`, T = Object.keys(TRAITS); return `<div class="born"><h3>타고난 것</h3><div class="bng">${HIDDEN.map(k => { const [, lo, hi, c, t] = HID[k], v = draft.hid[k], can = d => v + d >= lo && v + d <= hi && used() + d * c <= POOL; return `<div><div class="step"><span>${k}</span><button data-act="hid" data-k="${k}" data-v="-1" aria-label="${k} 내리기" ${can(-1) ? "" : "disabled"}>-</button><b>${v}</b><button data-act="hid" data-k="${k}" data-v="1" aria-label="${k} 올리기" ${can(1) ? "" : "disabled"}>+</button></div><small>${t(v)}${c === 2 ? ". 한 칸에 2점" : ""}</small></div>`; }).join("")}</div><div class="bns"><div><label for="bgr">성장 방식</label>${sel("bgr", "dgr", Object.keys(GROWTH), draft.gr)}<small>${GROWTH[draft.gr]}</small></div>${[0, 1].map(i => `<div><label for="btm${i}">기질 ${i + 1}</label>${sel("btm" + i, "dtm" + i, T.filter(k => k !== draft.tm[1 - i]), draft.tm[i], i)}<small>${draft.tm[i] ? TRAITS[draft.tm[i]].t : "하나만 가져요"}</small></div>`).join("")}</div></div>`; };
const DC = {
  name() { draft.name = randomName(G, pick(G, TOWN)); },
  /* 체급 평균을 가운데 두고 퍼지게 */
  body() {
    const look = draft.look; draft.wc = pick(G, WCO); Object.assign(draft, buildNew(draft.wc), { look }); const r = buildLim(draft.wc), at = (k, m, s) => draft[k] = clamp(Math.round(m + gauss(G) * s), ...r[k]), mid = (r.base[0] + r.base[1]) / 2;
    at("cm", 174 + WC[draft.wc].cm, 9); at("base", mid, (r.base[1] - r.base[0]) * .55); at("bf", WC[draft.wc].big ? 18 : 12, 7); at("chest", 101, 7); at("fist", fistAvg(draft.wc), 2.5); draft.reach = clamp(Math.round(draft.cm + 2 + gauss(G) * 5), ...rangeOf("reach")); dcFit();
  },
  /* 얼굴 사진을 먼저 뽑고, 피부와 머리와 수염을 그 사진에 맞춘다. 남이 안 쓰는 사진, 비슷한 몸집부터 */
  look() {
    const U = faceUsed(G), W = WC[draft.wc], w = W.big || W.kg > 90 ? 2 : W.kg < 62 ? 0 : 1, I = FACE_SET.map((p, i) => i).filter(i => FACE_SET[i].g === "k" && FACE_SET[i].age < 2 && !(U.get(i) >= 40) && i !== draft.ph), N = I.filter(i => Math.abs(FACE_SET[i].bd - w) < 2), L = N.length > 4 ? N : I;
    if (L.length) { const p = FACE_SET[draft.ph = pick(G, L)]; draft.look = { skin: p.skin, hair: p.hair, beard: p.beard, hs: p.hs }; } else { draft.ph = undefined; draft.fi = ri(G, 1, 40); }
  },
  at() {
    const kind = pick(G, ["올라운더", "타격가", "그래플러", "외골수 타격가", "외골수 그래플러"]), one = kind.startsWith("외골수"), v = STYLES[kind].v; draft.sp = one ? pick(G, Object.keys(SPECIALTY).filter(k => (SPECIALTY[k][0] === "타격") === (kind === "외골수 타격가"))) : ""; draft.disc = pick(G, DC_BASE[kind]); draft.st = rnd(G) < .27 ? "사우스포" : "오소독스";
    ATTRS.forEach((k, i) => draft.at[k] = clamp(Math.round(v[i] + gauss(G) * 2.6), 4, 16));
    /* 남보다 뛰어난 능력치 하나는 꼭 갖고 태어난다 */ const top = ATTRS.filter(k => !GROUPS["손발"].includes(k)).sort((a, b) => v[ATTRS.indexOf(b)] - v[ATTRS.indexOf(a)]).slice(0, 9); draft.at[pick(G, top)] = pick(G, [16, 17, 17, 18, 18, 19, 20]); dcFit();
  },
  born() {
    HIDDEN.forEach(k => draft.hid[k] = ri(G, 4, 16)); draft.hid["잠재력"] = pick(G, [10, 11, 12, 13, 13, 14, 14, 15, 15, 16, 17, 18, 19, 20]); draft.gr = pick(G, Object.keys(GROWTH)); const T = Object.keys(TRAITS); draft.tm = [pick(G, T), ""]; if (rnd(G) < .45) { const t = pick(G, T); if (t !== draft.tm[0]) draft.tm[1] = t; } dcFit();
  }
};
/* 남는 점수는 쓰고 넘친 점수는 뺀다 */
function dcFit() { for (let g = 0; g < 6000 && used() !== POOL; g++) { const k = pick(G, ATTRS), d = used() < POOL ? 1 : -1, n = draft.at[k] + d; if (n >= 4 && n <= (d > 0 ? 16 : 15)) draft.at[k] = n; } }
const dcAll = () => { DC.name(); DC.body(); DC.look(); DC.born(); DC.at(); };
const DIE = `<svg class="die" viewBox="0 0 28 28" aria-hidden="true"><rect x="3" y="3" width="22" height="22" rx="5" fill="currentColor"/><g fill="var(--pip,#fff)"><circle cx="9" cy="9" r="2.100"/><circle cx="19" cy="9" r="2.100"/><circle cx="14" cy="14" r="2.100"/><circle cx="9" cy="19" r="2.100"/><circle cx="19" cy="19" r="2.100"/></g></svg>`;
const dcBtn = (k, n) => `<button class="dcb${dcHit === k || dcHit === "all" ? " on" : ""}" data-act="dice" data-v="${k}" aria-label="${n}만 다시 굴리기">${DIE}</button>`;
function diceView() {
  const d = draftMan(), T = [...ATTRS].filter(k => !GROUPS["손발"].includes(k)).sort((a, b) => draft.at[b] - draft.at[a]), at = (L, c) => L.map(k => `<span class="${c}">${k} <b>${draft.at[k]}</b></span>`).join(""), W = WC[draft.wc ?? 1], r = (k, n, v, s) => `<div class="dcr"><div><small>${n}</small><b>${v}</b>${s ? `<p>${s}</p>` : ""}</div>${dcBtn(k, n)}</div>`;
  return `<button class="go dca${dcHit === "all" ? " on" : ""}" data-act="dice" data-v="all">${DIE}전부 다시 굴리기</button>
  <div class="dc"><div class="dcf">${face({ look: draft.look, pic: draftPic(), mine: true }, 1)}${figHtml("draft")}</div><div class="dcl">${r("name", "이름", esc(draft.name || "이름 없음"))}${r("look", "얼굴", `${SKN[draft.look.skin]} 피부, ${(HS.find(h => h[0] === (draft.look.hs || "short")) || HS[0])[1]}${draft.look.beard ? ", 수염" : ""}`)}${r("body", "몸", `${W.n}, ${shapeOf(d)}`, `키 ${draft.cm}cm, 리치 ${draft.reach}cm, 평소 ${draft.base}kg`)}${r("at", "싸움 방식", `${draftKind()}${draft.sp ? `, ${draft.sp} 18` : ""}`, `${draft.disc || "종합격투기"} 출신, ${draft.st}`)}<div class="dct">${at(T.slice(0, 5), "up")}${at(T.slice(-3), "dn")}</div>${r("born", "타고난 것", `잠재력 ${draft.hid["잠재력"]} ${stars(clamp(Math.round(draft.hid["잠재력"] / 4), 1, 5))}`, `성장 「${draft.gr}」 ${GROWTH[draft.gr]}${draft.tm.filter(Boolean).map(t => `<br>기질 「${t}」 ${TRAITS[t].t}`).join("")}`)}</div></div>
  <button data-act="dcopen" aria-expanded="${dcOpen}">${dcOpen ? "직접 고치기 접기" : "하나씩 직접 고치기"}</button>`;
}
ACT.dice = k => { if (k === "all") dcAll(); else DC[k](); dcHit = k; render(1); dcHit = ""; };
ACT.hid = (v, e) => { draft.hid[e.dataset.k] += +v; render(1); };
Object.assign(CHG, { dgr(v) { draft.gr = v; render(1); }, dtm0(v) { draft.tm[0] = v; render(1); }, dtm1(v) { draft.tm[1] = v; render(1); } });
ACT.dcopen = () => { dcOpen = !dcOpen; render(1); };
ACT.make = () => { if (draft) draft = null; else { draft = { name: "", st: "오소독스", sp: "", at: Object.fromEntries(ATTRS.map(k => [k, 9])), ...buildNew(1), ...bornNew() }; dcOpen = false; dcAll(); dcHit = "all"; } render(1); dcHit = ""; const m = document.querySelector(".make"); if (m) m.scrollIntoView({ block: "start" }); };
