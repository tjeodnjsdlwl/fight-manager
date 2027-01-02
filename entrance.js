/* 입장: 네 장면(entshow.js) 가운데 하나를 틀고, 아나운서 소개와 후원사 세 자리를 보여 준다 */
let EN = null;
/* 고르게 흩어지는 무작위 (이름이 같으면 늘 같은 값) */
const speck = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; h = Math.imul(h, 3266489917); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const canv = (w, h) => { const k = document.createElement("canvas"); k.width = Math.max(1, Math.round(w)); k.height = Math.max(1, Math.round(h)); return k; };
const MOOD = [[255, 142, 46], [236, 34, 52], [255, 184, 56]];
function entrance(f, b) {
  /* 한 경기의 장면은 하나로 정해 둔다: 나갔다 들어와도 같다 */ const n = b.scene ??= SHOW.next(G), d = SLOTS.map((_, s) => dealsOf(f).find(d => d.s === s)), say = d[2] ? `이 등장은 ${j(BRAND[d[2].b][0], "과/와")} 함께합니다! ` : "";
  fightEl(`<div class="live ent"><canvas id="ent" aria-label="${esc(f.name)} ${SHOW.SAY[n]} 입장 장면"></canvas><div class="ann"><p class="sub">장내 아나운서. 등장 음악은 ${songOf(f).n}</p><p class="big">“${say}${f.town} 출신, ${rec(f)}! ${esc(G.gym)} 소속, ${nickOf(f) ? `${nickQ(f)} ` : ""}${esc(f.name)} 선수 입장합니다!”</p></div>
  <div class="credits">${SLOTS.map((s, i) => `<div><small>${s}</small>${d[i] ? logo(d[i].b) : `<span class="logo2 none">없음</span>`}</div>`).join("")}</div>${sndSeg()}<button class="go" data-act="tacgo">작전 짜기</button></div>`); musicOn(f); crowdOn(b.org ? .16 : .08);
  EN = new SHOW.Show($("#ent"), f, b, n); let last = performance.now(), cnt = 0; /* 움직임 줄이기를 켠 기기에서는 다 나온 한 장면 */ if (still) EN.t = 5; EN.draw(0); document.fonts && document.fonts.load('900 20px "Pretendard Variable"', f.name + "격투 매니저0123456789").then(() => EN && EN.draw(0)).catch(() => 0); const me = EN, go = t => { if (EN !== me || !EN.c.isConnected) return; const raw = (t - last) / 1000, dt = Math.min(.05, raw); last = t; /* 1초에 스무 장도 못 그리는 기기에서만 딱 한 번 조금 낮춘다. 네모가 보일 만큼은 낮추지 않는다. 처음 1초는 그림을 준비하느라 느려서 세지 않는다 */ if (!EN.q && EN.t > 1 && raw < 1) { EN.sec = (EN.sec || 0) + raw; EN.n = (EN.n || 0) + 1; if (EN.n === 20) { if (EN.sec > 1) EN.q = 1.5; EN.sec = EN.n = 0; } } if (!still) EN.draw(dt); else if (++cnt < 300 && cnt % 20 === 0) EN.draw(0); requestAnimationFrame(go); }; requestAnimationFrame(go);
}
ACT.tacgo = () => { EN = null; musicOff(); crowdOn(.06); tacView(true); };
