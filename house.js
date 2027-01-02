/* 체육관 살림: 방 키우기, 은퇴한 제자 코치, 다른 체육관의 감독 제안. 화면 없이도 돈다 */

/* ── 방 ── */
const ROOMS = {
  rest: { n: "회복실", d: "다친 곳이 빨리 나아요", fx: l => `낫는 기간 -${l * 5}%` },
  mat: { n: "레슬링장", d: "레슬링과 주짓수가 빨리 커요", fx: l => `레슬링, 주짓수 성장 +${l * 5}%` },
  lab: { n: "분석실", d: "상대 보고서가 빨리 쌓여요", fx: l => `상대 정보 +${l * 10}%` },
  body: { n: "체력실", d: "체력이 빨리 크고 덜 지쳐요", fx: l => `체력 성장 +${l * 5}%, 피로 -${l * 2}%` }
};
const ROOM_MAX = 5, ROOM_COST = [150, 300, 600, 1200, 2400], ROOM_PAY = 3, ROOM_CAP = [1, 3, 5, 5];
const roomLv = (G, k) => (G.rooms && G.rooms[k]) || 0, roomSum = G => Object.keys(ROOMS).reduce((a, k) => a + roomLv(G, k), 0);
const roomNo = (G, k) => { const l = roomLv(G, k); return l >= ROOM_MAX ? "끝" : l >= ROOM_CAP[G.lv] ? "좁음" : G.money < ROOM_COST[l] ? "돈" : ""; };
function roomUp(G, k) { if (roomNo(G, k)) return false; const l = roomLv(G, k); G.money -= ROOM_COST[l]; G.rooms = { ...(G.rooms || {}), [k]: l + 1 }; news(G, `${ROOMS[k].n}을 ${l + 1}단계로 키웠습니다. ${ROOMS[k].fx(l + 1)}`, "체육관"); return true; }
const roomHeal = G => roomLv(G, "rest") * .05, roomGrow = (G, d) => 1 + (d === "레슬링" || d === "주짓수" ? roomLv(G, "mat") : d === "체력" ? roomLv(G, "body") : 0) * .05;

/* ── 은퇴한 제자를 코치로 ── 선수 때의 기술은 후배의 성장으로, 투지는 후배의 사기로 */
const PUP_MIN = 10;
function pupRole(f) { if (f.style.includes("그래플러")) return baseOf(f) === "레슬링" ? "레슬링 코치" : "주짓수 코치"; if (f.style.includes("타격가")) return "타격 코치"; return attr(f, "체력", {}) >= 14 ? "체력 코치" : attr(f, "경기 운영", {}) >= 14 ? "분석관" : attr(f, "테이크다운", {}) > attr(f, "펀치 정확도", {}) ? "레슬링 코치" : "타격 코치"; }
/* 가장 잘하던 능력치 둘 */
const pupSkill = f => CAN_GROW.map(k => [k, Math.floor(f.at[k])]).filter(x => x[1] >= PUP_MIN).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, v]) => [k, v, (v - 7) * 3]);
function pupCoach(G, f) {
  const a = k => attr(f, k, {}), v = (x, n) => clamp(Math.round(x + (hash(f.id + n) - .5) * 4), 4, 20), c = { id: 0, name: f.name, role: pupRole(f), age: f.age, teach: v(4 + (power(f) - 8) * 1.1 + a("침착함") * .25, "t"), eye: v(a("경기 운영") * .8, "e"), plan: v(a("작전 수행") * .9, "p"), pup: { f: f.id, sk: pupSkill(f), heart: clamp(Math.floor((a("투지") - 7) / 3), 0, 4) } };
  c.pay = Math.round((2 + (c.teach ** 2 + c.eye ** 2 + c.plan ** 2) * .035) * .7); return c;
}
/* 아직 코치가 아닌 우리 제자들 */
const pupils = G => G.hall.map(h => F(G, h.f)).filter((f, i, L) => f && f.retired && L.indexOf(f) === i && !(G.staff || []).some(c => c.pup && c.pup.f === f.id)).map(f => pupCoach(G, f)).sort((a, b) => b.teach - a.teach);
function pupHire(G, id) {
  const c = pupils(G).find(c => c.pup.f === id); if (!c || !coachOf(G, c.role) && G.staff.length >= STAFF_MAX[G.lv]) return false;
  c.id = G.nid++; c.w = G.week; c.hit = [0, 0]; G.staff = G.staff.filter(x => x.role !== c.role); G.staff.push(c); news(G, `${j(c.name, "이/가")} 이번에는 ${j(c.role, "으로/로")} 체육관에 돌아왔습니다.`, "코치", id); return true;
}
const pupUp = (G, k) => 1 + (G.staff || []).reduce((a, c) => a + (c.pup ? (c.pup.sk.find(s => s[0] === k) || [0, 0, 0])[2] : 0), 0) / 100;
const pupHeart = G => (G.staff || []).reduce((a, c) => a + (c.pup ? c.pup.heart : 0), 0);

/* ── 다른 체육관의 감독 제안 ── 그곳 선수와 돈과 빚을 물려받고, 관장의 바람을 이뤄야 한다 */
const topRank = (G, org) => Math.min(99, ...mine(G).filter(f => f.org === org).map(f => rankOf(G, f)));
const WISH = {
  belt: { w: 56, t: () => "1년 안에 벨트를 가져와 주세요", ok: G => mine(G).some(f => isChamp(G, f)), now: G => { const r = topRank(G, 1); return r < 99 ? (r => r > 90 ? "아직 순위에 든 선수가 없어요" : r ? `지금 가장 높은 순위 ${r}위` : "지금 챔피언이 있어요")(r) : "아직 순위 밖"; } },
  top3: { w: 104, t: () => "2년 안에 국내 3위 안에 들게 해 주세요", ok: G => topRank(G, 1) <= 3 || mine(G).some(f => f.org === 2), now: G => { const r = topRank(G, 1); return r < 99 ? (r => r > 90 ? "아직 순위에 든 선수가 없어요" : r ? `지금 가장 높은 순위 ${r}위` : "지금 챔피언이 있어요")(r) : "아직 순위 밖"; } },
  up: { w: 56, t: () => "1년 안에 국내 단체 선수를 만들어 주세요", ok: G => mine(G).some(f => f.org > 0), now: G => `지금 가장 좋은 전적 ${Math.max(0, ...mine(G).map(f => f.w))}승` },
  young: { w: 104, t: x => `2년 안에 25세 이하 선수를 오버롤 ${x.n}까지 키워 주세요`, ok: (G, x) => mine(G).some(f => f.age <= 25 && ovr(f) >= x.n), now: G => { const L = mine(G).filter(f => f.age <= 25).map(ovr); return L.length ? `지금 가장 높은 오버롤 ${Math.max(...L)}` : "25세 이하 선수가 없음"; } }
};
const JOB_WAIT = 52, JOB_FAME = 30;
/* n 곳의 제안을 만든다. 명성이 높을수록 큰 체육관에서 부른다 */
function jobList(G, n) {
  const pool = [...G.gyms].sort((a, b) => Math.abs(a.fame - G.fame - 15) - Math.abs(b.fame - G.fame - 15)), out = [];
  for (const g of pool) {
    if (out.length >= n) break; const L = G.fs.filter(f => f.gym === g.id && !f.mine && !f.retired && f.org < 2 && !isChamp(G, f) && !busy(G, f.id) && f.age <= 32).sort((a, b) => b.elo - a.elo); if (!L.length) continue;
    const lv = g.fame >= 72 ? 2 : g.fame >= 48 ? 1 : 0, top = pick(G, L.slice(0, 5)), men = [top, ...L.filter(f => f !== top).sort((a, b) => potStar(b) - potStar(a) || a.age - b.age)].slice(0, GYM[lv].slot), kid = men.filter(f => f.age <= 23).sort((a, b) => ovr(b) - ovr(a))[0];
    const r = top.org ? rankOf(G, top) : 99, W = [...(r <= 5 ? ["belt"] : r <= 15 ? ["top3"] : top.org ? [] : ["up"]), ...(kid ? ["young"] : [])], k = W.length ? pick(G, W) : "top3", r10 = v => Math.round(v / 10) * 10;
    out.push({ g: g.id, lv, men: men.map(f => f.id), money: r10([300, 900, 2400][lv] * (.7 + rnd(G) * .7)), loan: rnd(G) < .5 ? r10([300, 900, 2200][lv] * (.5 + rnd(G) * .7)) : 0, wish: { k, ...(k === "young" ? { n: Math.min(95, ovr(kid) + 8) } : {}) } });
  }
  return out;
}
/* 문을 닫았을 때 부르는 곳의 수 */
const jobCount = G => G.total.w < 3 ? 0 : 1 + (G.fame >= 18) + (G.fame >= 42);
function jobClose(G) { if (!G.jobs) G.jobs = jobList(G, jobCount(G)); return G.jobs; }
const jobOk = (G, x) => x.men.some(id => { const f = F(G, id); return f && !f.retired && !f.mine; });
/* 자리를 옮긴 새 게임을 돌려준다. 우리가 있던 체육관은 새 주인이 이어받아 상대가 된다 */
function jobTake(G0, x) {
  const O = structuredClone(G0), g = O.gyms.find(g => g.id === x.g), name = g.n, { N, men } = lifeBase(O, { to: name, ...(O.fired ? { fired: 1 } : {}) }), take = x.men.map(id => F(N, id)).filter(f => f && !f.retired && !men.includes(f));
  N.fs.filter(f => f.gym === g.id && !take.includes(f) && !f.retired).forEach(f => { f.gym = 0; N.gyms = O.gyms.filter(q => q !== g); joinGym(N, f); }); N.gyms = O.gyms;
  Object.assign(g, { n: O.gym, boss: randomName(N), q: clamp(9 + O.lv * 2, 8, 17), fame: clamp(Math.round(O.fame), 15, 90), heat: 45, w: 0, l: 0, t: 0 }); men.forEach(f => { f.gym = g.id; });
  Object.assign(N, { gym: name, lv: x.lv, money: x.money, loan: x.loan, fame: Math.round(Math.max(O.fame * .7, [10, 25, 40][x.lv])), cand: [], jobW: N.week, wish: { ...x.wish, by: N.week + WISH[x.wish.k].w, g: name } });
  worldFix(N); take.forEach(f => { f.deals = []; f.rival = false; sign(N, f, 30, ri(N, 3, 5)); });
  staffFix(N); news(N, `${name}의 새 감독이 되었습니다. 관장의 바람: ${WISH[x.wish.k].t(x.wish)}`, "체육관"); news(N, `${O.gym}, 새 주인이 이어받았습니다. 이제 상대로 만납니다.`, "라이벌"); makeOffers(N); return N;
}
/* 매주: 관장의 바람을 이뤘는지, 다른 체육관이 부르는지 */
function jobWeek(G) {
  const x = G.wish; if (x) { const q = WISH[x.k]; if (q.ok(G, x)) { const m = [300, 800, 2000, 4000][G.lv]; G.wish = null; G.money += m; G.fame = clamp(G.fame + 6, 0, 100); G.ask.push({ k: "wish", t: q.t(x), m }); news(G, `관장의 바람을 이뤘습니다. 지원금 ${won(m)}, 명성 +6`, "체육관"); } else if (G.week > x.by) { G.over = true; G.fired = 1; news(G, `관장의 바람을 이루지 못해 ${G.gym}에서 물러납니다.`, "끝"); } else if (SHUT.boss.includes(x.by - G.week + 1)) G.ask.push({ k: "shutb" }); if (G.wish && !G.over && x.by - G.week === 12) news(G, `관장이 지켜보고 있습니다. 12주 남았어요. ${q.t(x)}`, "체육관"); return; }
  if (G.over || G.fame < JOB_FAME || G.week - Math.max(G.w0 || 1, G.jobW || 0) < JOB_WAIT || !mine(G).length || rnd(G) >= .04) return;
  G.jobW = G.week; const L = jobList(G, G.fame >= 55 ? 2 : 1).filter(x => x.lv >= Math.min(2, G.lv)); if (L.length) { G.jobs = L; G.ask.push({ k: "job" }); }
}
