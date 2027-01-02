/* 명장면 다시 보기, 경기 포스터, 별명, 판정 항의, 예고 결과 화면 */
/* ── 다시 보기: 화면 맨 위에 따로 뜬다. 닫으면 보던 화면이 그대로 있다 ── */
const RV_SPD = [["4분의 1", .25], ["2분의 1", .5], ["보통", 1]], RV_PRE = 1.25, RV_POST = 1.55;
let RV = null;
function clipShow(L, after) {
  clipStop(); const el = document.createElement("div"); el.className = "rv"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "명장면 다시 보기"); document.body.append(el);
  RV = { L: L.map(clipPure), n: 0, el, after, spd: 0, pick: null, bt: 0, back: document.activeElement }; clipOpen();
}
const clipStop = () => { if (!RV) return; cancelAnimationFrame(RV.raf); RV.el.remove(); RV = null; };
const clipFx = c => c.bone ? `${c.f[c.bone.v].name} 부상` : c.nape ? `${c.f[1 - c.who].name} 뒤통수 충격 +${c.dmg}` : c.tap ? "탭을 받아 냈어요" : c.dmg ? `${c.area} 충격 +${c.dmg}` : c.quit ? "항복을 받아 냈어요" : c.end ? c.yc != null ? "싸움을 끝냈어요" : "경기를 끝냈어요" : "";
function clipOpen() {
  const c = RV.c = RV.L[RV.n], more = RV.n < RV.L.length - 1, w = c.f[c.who];
  RV.el.innerHTML = `<div class="rvt"><b>다시 보기</b><span>${RV_SPD[RV.spd][0]} 속도</span>${RV.L.length > 1 ? `<small>${RV.n + 1} / ${RV.L.length}</small>` : ""}</div><div class="rvw"><canvas aria-label="${esc(clipName(c))} 장면"></canvas>${hitHead()}</div>
  <div class="rvb"><div>${hitSeg()}<p class="big">${esc(clipName(c))}</p><p>${c.bone ? "" : esc(w.name)}${clipFx(c) ? `${c.bone ? "" : ", "}${esc(clipFx(c))}` : ""}</p>${hitCard(c)}</div>
  <div><input type="range" id="rvr" min="0" max="1000" value="0" aria-label="장면 시간"><div class="rvc">${seg("rvspd", RV_SPD.map(s => s[0]), RV.spd)}<button data-act="rvplay" id="rvp">멈춤</button><button class="go" data-act="rvnext">${more ? "다음 장면" : RV.after ? "건너뛰기" : "닫기"}</button></div></div><div class="hvr">${hitCredit(c)}</div></div>`;
  RV.wt = 0; RV.bt = 0; hitOpen(c); if (c.bone && !anatOk) anatLoad().then(() => { if (RV && RV.c === c && !RV.play && anatOk) clipSeek(RV.rp.s + RV.bt); });
  RV.s = new Stage(RV.el.querySelector("canvas"), c.f[0], c.f[1]); if (c.yc != null) ycDress(RV.s, c.yc); { const k = RV.s.c; RV.s.zf = k.clientWidth < k.clientHeight * 1.2 ? 1.18 : 1; } RV.a = Math.max(c.s0 + .1, c.T - RV_PRE); RV.z = c.T + RV_POST; RV.play = !still; hitBar(); clipSeek(still ? c.T + (c.bone ? 1.6 : RV.hv ? HIT_STILL : 0) : RV.a); RV.el.querySelector(".go").focus({ preventScroll: true });
  cancelAnimationFrame(RV.raf); let last = performance.now(); const go = t => { if (!RV) return; const dt = Math.min(.05, (t - last) / 1000); last = t; clipRun(dt); RV.raf = requestAnimationFrame(go); }; RV.raf = requestAnimationFrame(go);
}
/* 원하는 순간으로: 장면 처음부터 빠르게 다시 돌린다 */
/* 뼈가 나간 장면은 부딪친 순간에 멈춰 BONE_T 초 동안 속을 비춘다. t 는 그 시간까지 더한 시각 */
const boneLen = () => RV.c.bone ? BONE_T : hitLen();
function clipSeek(t) {
  const c = RV.c, s = RV.s; RV.bt = clamp(t - c.T, 0, boneLen()); t -= RV.bt; RV.sc = null; RV.real = anatOk; s.xray = RV.bt > 0 && RV.bt < boneLen() ? c.bone ? { ...c.bone, t: RV.bt, real: RV.real } : { hv: 1, t: RV.bt } : null; s.snapd = null; s.drops = []; s.fx = null; s.tired = c.snap.map(tiredOf); s.dmg = c.snap.map(h => h.leg / 110); s.cut = c.snap.map(h => (h.cut || 0) / 100); s.hurt = c.snap.map(h => [h.head / 100, h.body / 100]); s.eye = c.eye;
  RV.rp = new Replay(s, c.acts, c.tr); RV.rp.s = c.s0; if (s.yc) { s.ycr = RV.rp; s.yc.m = s.yc.w = null; s.yc.x = 0; s.yc.cut = 1; } if (c.tr.length) s.place(RV.rp.at(c.s0), 0); if (c.g0) s.play(c.g0.n || GLOOP[c.g0.pos || 0], c.g0.top, {});
  while (RV.rp.s < t - .001) { const h = Math.min(t - RV.rp.s, t - RV.rp.s > 1.5 ? .034 : .017); RV.rp.step(h); s.frame(); } s.vw = null; clipBar(); RV.key = ""; hitDraw(1);
}
/* 다시 보기에서도 부딪친 순간부터 정강이가 꺾여 있다 */
const clipSnap = () => { const c = RV.c, b = c.bone; RV.s.snapd = b && b.part === "정강이" && b.g > 1 && RV.rp.s >= c.T - .18 ? { v: b.v, side: b.side, t: RV.rp.s - c.T } : null; };
const clipBar = () => { if (RV) clipSnap(); const r = $("#rvr"); if (r) { const v = clamp((RV.rp.s + RV.bt - RV.a) / (RV.z + boneLen() - RV.a), 0, 1); r.value = Math.round(v * 1000); r.style.setProperty("--p", v * 100 + "%"); } const p = $("#rvp"); if (p) p.textContent = RV.play ? "멈춤" : RV.rp.s >= RV.z - .01 ? "한 번 더" : "재생"; };
function clipRun(dt) {
  if (!RV.play) return; const c = RV.c; if (RV.hv && RV.rp.s >= c.T - .001 && RV.bt < HIT_T) { if (hitWait() && RV.wt < 3) { if (!RV.wt) { RV.wt = .001; hitBar(); } RV.wt += dt; return; } RV.bt = Math.min(HIT_T, RV.bt + dt); RV.s.xray = RV.bt < HIT_T ? { hv: 1, t: RV.bt } : null; hitDraw(dt); clipBar(); return; }
  if (c.bone && RV.rp.s >= c.T && RV.bt < BONE_T) { /* 뼈 그림을 아직 받는 중이면 부딪친 순간에서 3초까지 기다린다 */ if (!RV.bt) { if (!anatOk && anatWait && RV.wt < 3) { RV.wt += dt; return; } RV.real = anatOk; } const b0 = RV.bt; RV.bt = Math.min(BONE_T, RV.bt + dt); RV.s.xray = RV.bt < BONE_T ? { ...c.bone, t: RV.bt, real: RV.real } : null; if (b0 < BONE_HIT && RV.bt >= BONE_HIT && sndOn()) feelHit("머리", 1); hitDraw(dt); clipBar(); return; }
  const t0 = RV.rp.s, h = Math.min(dt * RV_SPD[RV.spd][1], (boneLen() && t0 < c.T ? c.T : RV.z) - t0); if (h > 0) RV.rp.step(h);
  if (t0 < c.T && RV.rp.s >= c.T && !c.tap && c.dmg && typeof sndOn === "function" && sndOn()) feelHit(c.area, 1, c.end ? 2 : 0);
  hitDraw(h); if (RV.rp.s >= RV.z - .001) RV.play = false; clipBar();
}
const clipEnd = () => { const f = RV.after, b = RV.back; clipStop(); if (f) f(); else if (b && b.isConnected) b.focus({ preventScroll: true }); };
document.addEventListener("input", e => { if (e.target.id === "rvr" && RV) { RV.play = false; clipSeek(RV.a + (RV.z + boneLen() - RV.a) * e.target.value / 1000); } });
document.addEventListener("keydown", e => { if (!RV) return; if (e.key === "Escape") { e.preventDefault(); clipEnd(); } if (e.key === "Tab") { const L = [...RV.el.querySelectorAll("button,input,a")], i = L.indexOf(document.activeElement); e.preventDefault(); L[(i + (e.shiftKey ? L.length - 1 : 1)) % L.length].focus(); } }, true);
/* 라운드가 끝났을 때: 이번 라운드의 다운과 마무리를 느리게 보여 주고 넘어간다 */
function clipRound(next) { clipKeep(R); const L = (R.clips || []).filter(c => c.rd === R.round).slice(-2); if (!L.length || opt.view === 2) return next(); clipShow(L, next); }
const clipBtn = (c, i) => `<button data-act="clip" data-v="${i}"><span class="ply" aria-hidden="true"></span><span><b>${esc(clipName(c))}</b><small>${c.bone ? "" : esc(c.f[c.who].name)}${clipFx(c) ? `${c.bone ? "" : ", "}${esc(clipFx(c))}` : ""}</small></span></button>`;
let CLIPS = [];
const clipRow = () => { CLIPS = clipsOf(R); return CLIPS.length ? `<h3>명장면</h3><div class="clips">${CLIPS.map(clipBtn).join("")}</div>` : ""; };

/* ── 별명 ── */
const nickQ = f => { const n = nickOf(f); return n ? `“${n}”` : ""; };
const nickTag = f => { const n = nickQ(f); return n ? `<span class="nk">${n}</span> ` : ""; };
const nickInfo = f => f.nick ? `<p style="margin-top:4px">별명 <b>${nickQ(f)}</b> <span class="sub">${NICK_WHY[f.nick.k]} 팬들이 붙였어요</span></p>` : "";
const nickRow = n => n ? `<div class="nkb"><p class="big">새 별명 “${n.n}”</p><p>${n.why} 팬들이 이렇게 부르기 시작했어요.</p><p class="coach">${esc(me0().name)}: ${n.say}</p>${kv("인기", "+5", "up")}${kv("사기", plus(n.mo), n.mo > 0 ? "up" : "dn")}</div>` : "";

/* ── 예고 ── */
const callRow = b => b.call && b.callFx !== undefined ? `<div class="callr ${b.callOk ? "ok" : ""}"><p class="big">${b.callOk ? "예고 성공!" : "예고가 빗나갔어요"}</p><p>${b.call}라운드 안에 끝낸다고 했고, ${R.win === 0 && R.how === "실격" ? "상대가 실격했어요" : R.win === 0 && R.how !== "판정" ? `${R.round}라운드에 끝냈어요` : R.win === 0 ? "판정까지 가서 이겼어요" : R.win < 0 ? "비겼어요" : "졌어요"}.</p>${kv("인기", plus(b.callFx), b.callFx >= 0 ? "up" : "dn")}</div>` : "";

/* ── 판정 항의 ── */
let PRO = null;
const proView = pre => { const f = me0(), o = op0(); if (!proCan(R) || !f.mine || f.retired || B.bow || f.bow) return ""; PRO = pre; return `<div class="pro" id="pro"><p><b>아깝게 졌어요.</b> 협회에 판정을 다시 봐 달라고 할 수 있어요.</p>${kv("받아들여질 확률", PRO_P + "%")}${kv("받아들여지면", "무효 경기, 패배 기록 지움", "up")}${kv("기각되면", "벌금 " + won(PRO_FINE), "dn")}${kv("항의만 해도", `${nameB(f)} 신뢰 +3`, "up")}<button data-act="protest">판정에 항의한다</button></div>`; };
ACT.protest = () => { if (!PRO || !R || R.pro) return; const f = me0(), o = op0(), t = proDo(G, f, o, B, R, PRO), ok = R.pro === 1; PRO = null; save(); $("#pro").className = "pro " + (ok ? "ok" : "no"); $("#pro").innerHTML = `<p class="big">${ok ? "항의가 받아들여졌어요!" : "항의가 기각됐어요"}</p><p>${ok ? "무효 경기가 됐어요. 패배가 기록에서 지워지고 랭킹도 돌아와요." : `벌금 ${won(PRO_FINE)}을 냈어요. 선수는 감독님이 편을 들어 줘서 고마워해요.`}</p>`; if (ok) { const r = document.querySelector(".res .big"); if (r) r.textContent = "무효 경기"; } toast(t); };

/* ── 포스터 ── */
function posterDraw(c, a, b, gold) {
  const d = Math.min(devicePixelRatio || 1, 2), W = Math.round(c.clientWidth * d), H = Math.round(c.clientHeight * d); if (!W || !H) return; c.width = W; c.height = H; const x = c.getContext("2d"), rgb = gold ? "226,160,24" : "196,24,38", rgb2 = gold ? "120,72,8" : "24,58,150", hi = gold ? "255,236,170" : "255,214,208";
  x.fillStyle = "#0b0a10"; x.fillRect(0, 0, W, H);
  /* 두 빛이 가운데서 부딪친다 */ for (const [px, col, k] of [[.12, rgb, .95], [.88, rgb2, .95]]) { const g = x.createRadialGradient(W * px, H * .46, 0, W * px, H * .46, W * .72); g.addColorStop(0, `rgba(${col},${k})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  x.save(); x.globalCompositeOperation = "lighter"; for (let i = 0; i < 26; i++) { const n = i / 26 * Math.PI * 2 + .07, w = .025 + hash("ray" + i) * .05, L = H * 1.2, g = x.createRadialGradient(W / 2, H * .42, 0, W / 2, H * .42, L * .7); g.addColorStop(0, `rgba(${hi},.26)`); g.addColorStop(1, `rgba(${hi},0)`); x.fillStyle = g; x.beginPath(); x.moveTo(W / 2, H * .42); x.lineTo(W / 2 + Math.cos(n - w) * L, H * .42 + Math.sin(n - w) * L); x.lineTo(W / 2 + Math.cos(n + w) * L, H * .42 + Math.sin(n + w) * L); x.fill(); } x.restore();
  /* 관중 불빛 */ for (let i = 0; i < 90; i++) { const r = hash("pt" + i), q = hash("pu" + i); x.fillStyle = `rgba(255,255,255,${.12 + hash("pv" + i) * .5})`; x.beginPath(); x.arc(r * W, H * (.03 + q * .3), W * (.0012 + hash("pw" + i) * .003), 0, 7); x.fill(); }
  /* 선수: 허리 위로 크게, 가까이 마주 봄 */ const S = H * .86, st = new Stage({}, a, b), G2 = .82; st.place([[-G2 / 2, 0], [G2 / 2, 0]], 0); const F = st.frame(), cam = midX(F), gy = H * 1.36, cv = () => { const k = document.createElement("canvas"); k.width = W; k.height = H; return k; }, fig = cv(), rim = cv(), q = fig.getContext("2d"), r = rim.getContext("2d");
  const SS = Math.min(S, W / 1.55); draw2d(q, W, H, F, { fig: 1, cam, S: SS, gy: Math.min(gy, H * .2 + SS * 1.62), look: st.look });
  r.drawImage(fig, 0, 0); r.globalCompositeOperation = "source-in"; const rg = r.createLinearGradient(0, 0, W, 0); rg.addColorStop(0, `rgb(${gold ? "255,214,90" : "255,96,96"})`); rg.addColorStop(.5, "#fff"); rg.addColorStop(1, `rgb(${gold ? "255,214,90" : "110,160,255"})`); r.fillStyle = rg; r.fillRect(0, 0, W, H);
  q.globalCompositeOperation = "source-atop"; const sh = q.createLinearGradient(0, 0, W, 0); sh.addColorStop(0, "rgba(8,5,14,.55)"); sh.addColorStop(.42, "rgba(8,5,14,0)"); sh.addColorStop(.58, "rgba(8,5,14,0)"); sh.addColorStop(1, "rgba(8,5,14,.55)"); q.fillStyle = sh; q.fillRect(0, 0, W, H);
  const o = SS * .014; for (const [dx, dy] of [[-o, -o * .6], [o, -o * .6]]) x.drawImage(rim, dx, dy); x.drawImage(fig, 0, 0);
  const v = x.createLinearGradient(0, H * .5, 0, H); v.addColorStop(0, "rgba(9,8,14,0)"); v.addColorStop(.62, "rgba(9,8,14,.88)"); v.addColorStop(1, "#09080e"); x.fillStyle = v; x.fillRect(0, 0, W, H); const u = x.createLinearGradient(0, 0, 0, H * .26); u.addColorStop(0, "rgba(9,8,14,.8)"); u.addColorStop(1, "rgba(9,8,14,0)"); x.fillStyle = u; x.fillRect(0, 0, W, H * .26);
}
const pstName = (f, side) => `<div class="${side}"><small>${nickQ(f) || "&nbsp;"}</small><b>${nameB(f)}</b><span>${rec(f)}</span><span>${rankStr(G, f)}</span></div>`;
const posterHtml = b => { const f = F(G, b.a), o = F(G, b.b); return `<div class="pst ${b.title ? "gold" : ""}"><canvas data-poster="${f.id},${o.id},${b.title ? 1 : 0}" aria-label="${esc(f.name)}과 ${esc(o.name)}이 마주 선 경기 포스터"></canvas><div class="pt"><b>${b.org === 2 ? evName(b.week) : ORG[b.org]}</b><span>${dateStr(b.week)}${b.far !== undefined ? `, ${CITY[b.far][0]}` : ""}</span></div><div class="pb"><p class="pk">${b.title ? `${wcName(f)} 타이틀전` : b.tn ? `${wcName(f)} ${b.tag}` : `${wcName(f)} ${ROUNDS_OF(b)}라운드`}</p><div class="pn">${pstName(f, "l")}<i>대</i>${pstName(o, "r")}</div></div></div>`; };
const ROUNDS_OF = b => b.title ? 5 : 3;
const posterAsk = () => { const b = G.books[G.books.length - 1]; if (b && !G.ask.some(a => a.k === "post" && a.b === b.id)) G.ask.push({ k: "post", b: b.id }); };
const posterPaint = () => document.querySelectorAll("canvas[data-poster]").forEach(c => { if (c._w === c.clientWidth) return; c._w = c.clientWidth; const [a, b, g] = c.dataset.poster.split(",").map(Number), f = F(G, a), o = F(G, b); if (f && o) posterDraw(c, f, o, g); });
addEventListener("resize", posterPaint);
const posterModal = (b, act) => { modal(`<h2 class="pth">${act === "okask" ? "포스터가 나왔어요" : "경기 포스터"}</h2>${posterHtml(b)}<div class="act"><button class="go" data-act="${act}">${act === "okask" ? "캠프 시작" : "닫기"}</button></div>`); layer.querySelector(".sheet").classList.add("pstw"); posterPaint(); };
ASKS.post = a => { const b = G.books.find(b => b.id === a.b); if (!b || !F(G, b.a) || !F(G, b.b)) return false; posterModal(b, "okask"); return true; };
Object.assign(ACT, {
  rvspd(v) { RV.spd = +v; RV.el.querySelectorAll("[data-act=rvspd]").forEach((b, i) => b.setAttribute("aria-pressed", i === +v)); RV.el.querySelector(".rvt span").textContent = RV_SPD[+v][0] + " 속도"; },
  rvplay() { if (RV.play) { RV.play = false; clipBar(); return; } if (RV.rp.s >= RV.z - .01) clipSeek(RV.a); RV.play = true; clipBar(); },
  rvnext() { if (RV.n < RV.L.length - 1) { RV.n++; clipOpen(); } else clipEnd(); },
  clip(v) { const c = +v < 0 ? G.ask[0] && G.ask[0].our : CLIPS[+v]; if (c) clipShow([c]); }, galaclip(v) { const a = G.ask[0], x = a && a.k === "gala" && a.L[+v]; if (x && x.clip) clipShow([x.clip]); },
  poster(v) { const b = G.books.find(b => b.id === +v); if (b) posterModal(b, "close"); }
});
