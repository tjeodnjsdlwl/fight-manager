/* 「작전」 쪽: 콤비네이션을 만들고, 우리 선수의 그림으로 본다 */
const kbClip = (f, t) => t === "페인트" ? "feint" : t === "태클" ? "tackle" : tOf(f, t).c;
/* 연습 상대: 우리 선수와 몸집이 같고 색만 다르다 */
const kbFoe = f => ({ ...f, id: 3, mine: false, st: "오소독스", look: { skin: (f.look.skin + 3) % SKIN.length, hair: 1, hs: "buzz" } });
/* 그 기술이 닿는 순간의 그림. 한 번 그린 것은 다시 쓴다 */
const kbPics = new Map();
function kbPic(f, t) {
  const key = [f.id, t, f.st, f.look.skin, f.look.hair, f.look.hs, f.reach, ...bodyMo(f), figOn].join(), o = kbPics.get(key); if (o) return o;
  const leg = t !== "페인트" && t !== "태클" && TECH[t].a === "다리", c = document.createElement("canvas"), H = leg ? 150 : 200, y = t === "태클" ? 78 : leg ? 56 : t === "페인트" || TECH[t].a === "머리" ? baseT(t) === "하이킥" ? 22 : 34 : 50; Object.defineProperties(c, { clientWidth: { value: 200 }, clientHeight: { value: H } });
  const st = new Stage(c, f, kbFoe(f)), n = kbClip(f, t), T = t === "페인트" ? .2 : t === "태클" ? .56 : CL[n].h; st.place([[-.65, 0], [.65, 0]], 0); for (let i = 0; i < 24; i++) { st.step(.03); st.frame(); } st.play(n, 0, t === "태클" ? { pair: 1 } : {}); for (let s = 0; s < T; s += .012) { st.step(.012); st.frame(); } st.draw(); st.draw();
  const p = { c, k: c.width / 200, y }; if (kbPics.size > 60) kbPics.clear(); kbPics.set(key, p); return p;
}
/* 보이는 그림 칸을 한 장씩 채운다. 몸 그림을 아직 받는 중이면 기다린다 */
function kbPaint() {
  const L = [...document.querySelectorAll("canvas[data-tech]")].filter(c => c._k !== figOn); if (!L.length) return; if (!figOn) return void figLoad().then(kbPaint, kbPaint);
  const c = L[0], f = F(G, +c.dataset.f); c._k = figOn; if (f) { const p = kbPic(f, c.dataset.tech); c.width = 118 * p.k; c.height = 94 * p.k; c.getContext("2d").drawImage(p.c, 41 * p.k, p.y * p.k, c.width, c.height, 0, 0, c.width, c.height); } if (L.length > 1) requestAnimationFrame(kbPaint);
}
const kbPicRow = (f, C) => `<div class="kbps" style="--n:${C.length}">${C.map((t, n) => `${n ? chev : ""}<figure><canvas data-tech="${t}" data-f="${f.id}" aria-hidden="true"></canvas><figcaption>${sayT(f, t)}</figcaption></figure>`).join("")}</div>`;
const pctS = v => v >= 9.5 || !v ? Math.round(v) + "%" : (Math.round(v * 10) / 10) + "%";
const kbStat = (f, c, g) => `<div class="kbst">${kv("익힘", Math.round(c.fam) + "%")}${kv("다 들어갈 확률", pctS(g.all))}${kv("마지막 한 방 힘", `+${g.last}%`, "up")}${kv("상대가 읽을 확률", g.read + "%", g.read >= 25 ? "dn" : "")}</div>`;
const KB_SEG = [[0, "작전 줄에서만"], [2, "자주"], [3, "주력"]], KB_SAY = { 0: "평소에는 안 써요. 작전 줄에서 부를 때만 나와요.", 2: "공격 10번 중 2번쯤 이걸로 해요.", 3: "공격 10번 중 3번쯤 이걸로 해요. 그만큼 빨리 읽혀요." };
const kbCard = (f, c, i) => { const g = kbGuess(G, f, c.C, c.fam, c.old, c.use); return `<div class="kbx"><h3>「${esc(c.n)}」</h3>${kbPicRow(f, c.C)}${kbStat(f, c, g)}
  <div class="seg" role="group" aria-label="${esc(c.n)}, 얼마나 쓸까">${KB_SEG.map(([v, n]) => `<button data-act="kbuse" data-v="${v}" data-i="${i}" aria-pressed="${c.use === v}">${n}</button>`).join("")}</div><p class="sub">${KB_SAY[c.use] || KB_SAY[2]}</p>
  ${c.last ? `<p class="sub">지난 경기에서 ${c.last[0]}번 꺼내 ${c.last[1]}번 다 들어갔고, ${c.last[2]}번 읽혔어요.</p>` : ""}<div class="nb"><button data-act="kbrest" data-v="${i}">${c.rest ? "다시 연습하기" : "연습 쉬기"}</button><button data-act="kbedit" data-v="${i}">고치기</button><button data-act="kbdel" data-v="${i}">지우기</button></div></div>`; };
/* 연습 날수 고르기 (캠프 쪽도 함께 쓴다). 감량이나 쉬는 날 때문에 고른 만큼 못 하면 까닭을 적는다 */
const pracSeg = f => {
  const b = bookOf(f), n = Math.min(4, practiceDays(f)), want = f.auto && b && drillList(f).length ? Math.min(4, f.prac ?? 2) : n, left = b ? b.week - G.week : 99, cut = b && f.auto ? cutDays(f, left) : 0;
  return `<p class="fl" style="font-weight:700;margin:16px 0 6px">일주일에 며칠 연습할까요</p>${seg("pdays", ["안 함", "1일", "2일", "3일", "4일"], want)}${n >= want || f.inj.length ? "" : `<p class="sub" style="margin-top:8px"><b>${left <= 1 ? "경기 주라서" : cut ? `이번 주는 감량이 ${cut}일이라` : "쉬는 날이 많아서"} 연습을 ${n ? n + "일만 해요" : "쉬어요"}.</b></p>`}`;
};
const kbDays = f => { return `${bookOf(f) || practiceDays(f) ? pracSeg(f) : `<p class="sub" style="margin-top:14px">경기가 잡히면 캠프에서 연습해요. 그때까지는 익힘이 <span class="nw">한 주에 2%씩</span> 줄어요.</p>`}<p class="sub" style="margin-top:8px">확률은 실력이 비슷한 상대를 만났을 때예요.</p>`; };
const kbListView = f => { const S = f.sets || [], n = kbMax(G); return `<section><div class="hd"><h2>내 콤비네이션</h2><span class="sub">${S.length} / ${n}개</span></div><p class="sub">기술 2~4개를 이어 이름을 지어요. 연습할수록 잘 들어가고, 자주 쓰면 상대가 읽어요.</p>${S.map((c, i) => kbCard(f, c, i)).join("")}${S.length < n ? `<button class="${S.length ? "" : "go"}" style="margin-top:14px" data-act="kbnew">${S.length ? "하나 더 만들기" : "첫 콤비네이션 만들기"}</button>` : ""}${S.length ? kbDays(f) : ""}</section>`; };
VIEW.plan = () => { const f = me(); if (!f) return none; f.lines = f.lines || []; const b = bookOf(f), d = b ? b.week - G.week : 0; return `${who()}${b ? `<p class="camph"><b>${d ? `${d}주 뒤` : "오늘"}</b> ${nameB(f)} 대 ${nameB(F(G, b.b))}</p>` : ""}<div class="cols">${kbListView(f)}${lineView(f)}</div>`; };
/* 캠프 쪽에는 짧게 */
const planBox = f => { const S = f.sets || [], L = (f.lines || []).slice(0, lineMax(G)); return `<section><div class="hd"><h2>감독의 작전</h2><button data-act="tab" data-v="plan">작전 짜기</button></div>${S.map(c => kv(`「${esc(c.n)}」 ${c.C.map(t => sayT(f, t)).join(", ")}`, `익힘 ${Math.round(c.fam)}%`)).join("")}${L.map(l => { const [a, b] = lineText(f, l); return kv(a, esc(b)); }).join("")}${S.length + L.length ? "" : `<p class="sub">콤비네이션을 만들고, 언제 무엇을 할지 미리 적어 둘 수 있어요.</p>`}</section>`; };

/* ── 만들기 창 ── */
let kbN = null;
const kbName = f => { const used = (f.sets || []).map(c => c.n), L = KB_NAME.filter(n => !used.includes(n) && n !== (kbN && kbN.n)); return L[Math.floor(Math.random() * L.length)]; };
/* 경기와 같은 박자로 이어서 되풀이해 보여 준다 */
function kbActs(f, C) {
  const H = t => t === "태클" ? .5 : t === "페인트" ? .35 : tOf(f, t).h, L = []; let s = .75;
  C.forEach((t, n) => { if (n) { const p = TECH[C[n - 1]]; s += Math.max(p && p.use[0] === "발" ? .62 : .29, H(t) + .07); } if (t === "페인트") return L.push({ s: s - .35, who: 0, c: "feint" }, { s: s - .12, who: 1, c: "drop" }); if (t === "태클") return L.push({ s: s - .5, who: 0, c: "tackle", pair: 1 }, { s: s + 2, who: 0, c: "up" });
    const T = tOf(f, t), c = kbClip(f, t); L.push({ s: s - T.h, who: 0, c, at: s, part: T.a, f: .6 }, { s, who: 1, c: T.a === "머리" ? n === C.length - 1 ? "reelL" : "snap" : T.a === "몸통" ? "foldS" : "buckleS" }); });
  return [L, s + (C.includes("태클") ? 4.2 : 1.5)];
}
function kbPlay() { const c = $("canvas[data-kbv]"), f = F(G, kbN.f); if (!c) return; const st = c._s || (c._s = new Stage(c, f, kbFoe(f))), [L, len] = kbActs(f, kbN.C), mkr = () => { st.place([[-.65, 0], [.65, 0]], 0); return new Replay(st, L, []); }; st.zf = 1.12; let r = mkr(); st.rp = { s: 0, i: 0, step(dt) { r.step(dt); if (r.s > len) r = mkr(); } }; if (!stages.includes(c)) stages.push(c); }
function kbView() {
  const f = F(G, kbN.f); modal(`<h2>${kbN.i === undefined ? "콤비네이션 만들기" : "콤비네이션 고치기"}</h2><p class="sub">기술을 순서대로 누르면 이어져요. 2개부터 4개까지예요.</p><div class="kbv"><canvas data-kbv="1" aria-label="${esc(f.name)}, 고른 순서대로 치는 모습"></canvas></div><div id="kbch" aria-live="polite"></div><div id="kbtk"></div><div class="kbn"><label for="kbname">이름</label><div><input id="kbname" data-chg="kbname" maxlength="8" value="${esc(kbN.n)}" autocomplete="off"><button data-act="kbdice">다른 이름</button></div></div><div class="act"><button class="go" id="kbgo" data-act="kbgo">${kbN.i === undefined ? "만들기" : "바꾸기"}</button><button data-act="close">그만두기</button></div>`); kbDraw();
}
function kbDraw() {
  const f = F(G, kbN.f), C = kbN.C, ok = kbOk(C), old = kbN.i !== undefined && f.sets[kbN.i], same = kbSame(f, old, C), fam = same ? old.fam : C.some(t => TECH[t]) ? kbFam0(f, C) : 0, g = C.some(t => TECH[t]) ? kbGuess(G, f, C, fam, same ? old.old : 0, old ? old.use : 2) : null;
  $("#kbch").innerHTML = `<div class="kbc" style="--c:${C.length === 4 ? 2 : Math.max(2, C.length)}">${C.map((t, n) => `<div>${n ? chev : ""}<button data-act="kbcut" data-v="${n}" aria-label="${sayT(f, t)} 빼기"><b>${sayT(f, t)}</b><em>${t === "페인트" ? "속임" : g ? Math.round(g.P[n]) + "%" : ""}</em>${n ? `<small class="${flowOf(C[n - 1], t, f) > 0 ? "up" : flowOf(C[n - 1], t, f) <= -3 ? "dn" : ""}">${flowN(flowOf(C[n - 1], t, f))}</small>` : ""}</button></div>`).join("")}</div>${C.length ? `<p class="sub">기술마다 맞을 확률이에요. 누르면 빠져요.</p>` : `<p class="sub">첫 기술을 골라 주세요.</p>`}${ok ? kbStat(f, { fam }, g) + `<p class="sub">${old && !same ? "순서를 바꾸면 익힘이 처음으로 돌아가요. " : ""}익힘이 100%가 되면 <span class="nw">다 들어갈 확률 ${pctS(kbGuess(G, f, C, 100, 0).all)}</span>, <span class="nw">마지막 한 방 힘 +30%예요.</span></p>` : C.length ? `<p class="sub">${C.some(t => TECH[t]) ? "하나 더 이어 주세요." : "속임 뒤에 칠 기술을 골라 주세요."}</p>` : ""}`;
  const btn = (t, n) => `<button data-act="kbadd" data-v="${t}" aria-label="${sayT(f, t)}" ${kbCan(C, t) ? "" : "disabled"}><b>${n || t}</b><small>${t === "페인트" ? "맨 앞에만" : t === "태클" ? "맨 뒤에만" : `익힘 ${Math.round(famOf(f, t))}%`}</small></button>`;
  $("#kbtk").innerHTML = kbRows(f).map(([n, w, R]) => `<div class="k2" role="group" aria-label="${n}"><p>왼${w}</p><p>오른${w}</p>${R.map(r => r.map(t => btn(t, t.replace(/^(왼|오른)(손|발) /, ""))).join("")).join("")}</div>`).join("") + `<p class="ug">큰 기술과 속임</p><div class="ul">${KB_MORE.map(t => btn(t)).join("")}</div>`; $("#kbgo").disabled = !ok; kbPlay();
}
const kbSt = v => { const y = $(".sheet").scrollTop; kbN.C = v; kbDraw(); $(".sheet").scrollTop = y; };
Object.assign(ACT, {
  kbnew() { const f = me(); if ((f.sets || []).length >= kbMax(G)) return; kbN = null; kbN = { f: f.id, C: [], n: kbName(f) }; kbView(); }, kbedit(v) { const f = me(), c = f.sets[+v]; kbN = { f: f.id, i: +v, C: [...c.C], n: c.n }; kbView(); },
  kbadd(t) { if (!kbCan(kbN.C, t)) return; kbSt([...kbN.C, t]); const e = document.querySelector(`[data-act=kbadd][data-v="${t}"]`); if (e && !e.disabled) e.focus({ preventScroll: true }); }, kbcut(v) { kbSt(kbN.C.filter((_, n) => n !== +v)); const e = document.querySelector("#kbch button") || document.querySelector("#kbtk button:not([disabled])"); if (e) e.focus({ preventScroll: true }); }, kbdice() { kbN.n = kbName(F(G, kbN.f)); $("#kbname").value = kbN.n; },
  kbgo() { const f = F(G, kbN.f), n = kbN.n.trim() || kbName(f), was = practiceDays(f); if ((f.sets || []).some((c, i) => i !== kbN.i && c.n === n)) return toast("같은 이름이 벌써 있어요"); const c = kbMake(G, f, kbN.C, n, kbN.i); if (!c) return; autoDays(f); kbN = null; close(); done(); toast(`「${n}」, 익힘 ${Math.round(c.fam)}%에서 시작해요${!was && practiceDays(f) ? `. 일주일에 ${practiceDays(f)}일 연습해요` : ""}`); },
  kbuse(v, e) { me().sets[+e.dataset.i].use = +v; done(); }, kbrest(v) { const c = me().sets[+v]; c.rest = !c.rest; done(); },
  kbdel(v) { const f = me(), c = f.sets[+v], n = (f.lines || []).filter(l => l.a === "c" + v).length; modal(`<h2>「${esc(c.n)}」 지울까요?</h2><p>익힘 ${Math.round(c.fam)}%가 사라져요.${n ? ` 이 콤비네이션을 부르던 작전 ${n}줄도 함께 지워져요.` : ""}</p><div class="act"><button class="go" data-act="kbdel2" data-v="${v}">지우기</button><button data-act="close">그대로 두기</button></div>`); }, kbdel2(v) { kbDrop(me(), +v); close(); done(); }
});
CHG.kbname = v => { kbN.n = v; };
document.addEventListener("input", e => { if (e.target.id === "kbname" && kbN) kbN.n = e.target.value; });

/* 경기 뒤: 꺼낸 콤비네이션마다 얼마나 들어갔나 */
const kbRep = rp => (rp.sets || []).length ? `<section style="margin-top:18px"><h2>내 콤비네이션</h2>${rp.sets.map(([n, c, u, r]) => kv(`「${esc(n)}」 ${c}번 꺼냄`, `${u}번 다 들어감${r ? `, <span class="dn">${r}번 읽힘</span>` : ""}`, u ? "up" : "")).join("")}</section>` : "";
