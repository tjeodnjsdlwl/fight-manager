/* KO 뒤 회복, 심판과 주심, 막판 30초의 화면 */
/* ── KO로 진 뒤 ── */
const koTag = f => koBan(G, f) ? `<span class="tag r">KO 회복 ${koBan(G, f)}주</span>` : "";
const koRows = f => { const b = koBan(G, f), m = koMore(f, G.week); if (!m) return ""; return `<div class="kor"><p class="fl">${G.week - f.koW < 1 ? "이번 주에" : `${G.week - f.koW}주 전에`} KO로 졌어요</p>${b ? kv("의사가 막은 기간", `앞으로 ${b}주`, "dn") + kv("스파링", "금지, 영상 분석으로 바꿔요", "dn") : ""}${kv("또 맞으면", `KO 확률 +${m}%`, "dn")}${kv("원래대로 돌아오는 때", `${f.koW + KO_YEAR - G.week}주 뒤`)}</div>`; };
const koAsk = f => koBan(G, f) ? `<p>의사가 막은 동안에는 <b>${koBan(G, f)}주 뒤</b> 경기부터 제안이 와요.</p><button data-act="kogo" data-v="${f.id}">의사 말을 어기고 더 빨리 나가기</button><p class="sub">또 쓰러질 확률 +${koMore(f, G.week)}%인 채로 나가요.</p>` : "";
ACT.kogo = v => { koGo(G, F(G, +v)); save(); render(); toast("제안을 새로 받았어요. 머리는 아직 덜 나았어요"); };
/* 제안 카드: 그 경기 날의 값 */
const koOffer = (f, wk) => { const m = koMore(f, wk); return m ? `<p class="dn">KO로 진 지 ${wk - f.koW}주째 경기예요. KO 확률 +${m}%</p>` : ""; };
/* ── 경기 전: 심판 세 명과 주심 ── */
const crewSay = c => { const n = k => c.j.filter(x => x === k).length; return n(0) >= 2 ? "셋 중 둘은 때리는 쪽을 봐요. 눕혀만 두면 판정에서 질 수 있어요." : n(1) >= 2 ? "셋 중 둘은 눌러 둔 시간을 봐요. 넘어뜨리고 오래 눌러 두면 유리해요." : n(2) >= 2 ? "셋 중 둘은 앞으로 나가는 쪽을 좋아해요. 뒤로 빠지기만 하면 점수를 잃어요." : "셋이 저마다 달라요. 골고루 잘해야 판정에서 이겨요."; };
const crewView = () => { const c = R.crew, m = R.S.map(s => s.chin); return `<div class="crew"><p class="fl">오늘의 심판</p>${c.j.map((k, i) => kv(`심판 ${i + 1}`, JUDGE[k].n)).join("")}${kv(REF[c.r].n, REF[c.r].d)}<p class="coach">코치: ${crewSay(c)}${m[0] ? ` 우리는 KO 뒤라 또 쓰러질 확률이 +${m[0]}%예요.` : ""}${m[1] ? ` 상대는 KO로 진 지 1년이 안 됐어요. 쓰러질 확률 +${m[1]}%, 머리를 노려요.` : ""}</p></div>`; };
/* ── 막판 30초 ── */
const lateSay = v => v === 1 ? `라운드 끝마다 몰아쳐요. 체력 -${LATE_STA}, 그 라운드 점수에 유리해요.` : v === 2 ? "끝까지 하던 대로 싸우고 체력을 아껴요." : `선수가 성격대로 정해요. 지금 몰아칠 확률 ${Math.round(lateP({ ...R.S[0], late: 0 }) * 100)}%`;
const lateView = () => { const v = R.S[0].late || 0; return `<div class="tl"><p class="fl">막판 30초</p>${seg("late", LATE, v)}<p class="sub" id="latesay">${lateSay(v)}</p></div>`; };
ACT.late = v => { R.S[0].late = +v; marks("late", +v); $("#latesay").textContent = lateSay(+v); };
/* ── 결과: 심판마다 본 것 ── */
const cardRow = (c, i) => kv(`심판 ${i + 1} (${JUDGE[R.crew.j[i]].s})`, `${c.reduce((s, x) => s + x[0], 0)} 대 ${c.reduce((s, x) => s + x[1], 0)}`);
