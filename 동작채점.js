/* 동작 채점표: node 동작채점.js [코드 폴더] [경기 수] [씨앗]. 실제 경기를 초당 120장으로 돌려 동작마다 100점 만점으로 매긴다
   닿음 40점(주먹과 과녁 사이) · 매끄러움 30점(순간 튐) · 발 15점(디딘 발 미끄러짐) · 순서 15점(골반 → 어깨 → 주먹) */
const fs = require("fs"), vm = require("vm"), path = require("path"), C = vm.createContext({ console, Math, process }), D = path.resolve(process.argv[2] || __dirname);
vm.runInContext((l => l.slice(0, l.indexOf("build.js")).filter(f => f !== "body.js"))([...fs.readFileSync(path.join(D, "index.html"), "utf8").matchAll(/src="([a-z0-9]+\.js)"/g)].map(m => m[1])) /* 페이지가 읽는 차례 그대로 */.filter(f => fs.existsSync(path.join(D, f))).map(f => fs.readFileSync(path.join(D, f), "utf8")).join("\n") + ";globalThis.__run=" + run.toString(), C);
function run(N, seed) {
  const G = newGame(seed), M = {}, dt = 1 / 120, KEY = ["pel", "che", "hed", "le", "re", "lh", "rh", "lk", "rk", "lf", "rf"], hk = { cross: "rh", over: "rh", upper: "rh", spin: "rh", jab: "lh", bjab: "lh", hook: "lh", bhook: "lh", low: "lf", teep: "lf" }, get = n => M[n] = M[n] || { use: 0, f: 0, jump: 0, con: [], sl: 0, sf: 0, ord: [0, 0] };
  for (let n = 0; n < N; n++) {
    const a = makeFighter(G, { sum: 420 }), b = makeFighter(G, { sum: 420 }), R = newFight(G, a, b, {}), g = new Stage({}, a, b); R.rec = true;
    while (!R.over && R.round < 3) {
      simRound(G, R); const p = new Replay(g, R.acts, R.track); let l1 = null, l2 = null, lw = {}, tr = [null, null], ln = ["", ""];
      for (let s = 0; s < (R.over ? R.s + 2.5 : RS); s += dt) {
        p.step(dt); const F = g.frame(), A = g.A;
        F.forEach((J, i) => {
          const raw = g.pair ? g.pair.n : g.S[i].n, nm = raw.replace(/([a-z])2$/, "$1"), m = get(nm), key = raw + (g.pair ? g.pair.t < dt * 1.5 : g.S[i].t < dt * 1.5); m.f++; if (nm !== ln[i]) m.use++; ln[i] = nm;
          /* 한 장 사이 속도가 갑자기 바뀜 (초당 m/s 변화) */
          if (l1 && l2) { let j = 0; const X = g.pair ? g.pair.C.hit[0] && [g.pair.t, g.pair.C.hit[0][0]] : CL[raw] && CL[raw].kind === "hit" && [g.S[i].t, CL[raw].h], imp = X && Math.abs(X[1] - X[0]) < .025; for (const k of KEY) { if (imp && k !== "pel" && k !== "che") continue; /* 부딪치는 순간 주먹이 서는 건 당연 */ const v1 = V.sub(J[k], l1[i][k]), v0 = V.sub(l1[i][k], l2[i][k]), d = V.len(V.sub(v1, v0)) / dt; j = Math.max(j, d / (k === "pel" || k === "che" ? 1.5 : 3.5)); } if (j > 1) m.jump++; }
          if (!g.pair && g.S[i].feet) for (const c of ["l", "r"]) { const ft = g.S[i].feet[c], f = J[c + "f"], w = [A.m[0] + A.x[0] * f[0] + A.z[0] * f[2], A.m[1] + A.x[1] * f[0] + A.z[1] * f[2]], cl = g.clip(i); if (!ft.sw && f[1] < .095 && !(cl && (cl.kf || "").includes(c))) { const o = lw[i + c]; if (o) { m.sl += Math.hypot(w[0] - o[0], w[1] - o[1]); m.sf++; } lw[i + c] = w; } else delete lw[i + c]; }
          const q = g.S[i], cl = !g.pair && CL[q.n]; if (cl && cl.kind === "hit") {
            const k = cl.hk || hk[q.n] || "rf"; if (q.t < dt * 1.5 || !tr[i]) tr[i] = []; const yh = Math.atan2(J.Fw[2], J.Fw[0]), sy = J.raw.y; tr[i].push([q.t, l1 ? V.len(V.sub(J.pel, l1[i].pel)) : 0, l1 ? V.len(V.sub(J.che, l1[i].che)) + Math.abs(sy - (tr[i].y ?? sy)) * .12 : 0, l1 ? V.len(V.sub(J[k], l1[i][k])) : 0]); tr[i].y = sy;
            if (q.t >= cl.h && q.t - dt < cl.h) { if (!q.o.miss) m.con.push(V.len(V.sub(J[k], J[k + "T"]))); const X = tr[i].filter(z => z[0] < cl.h + .02), pk = c => X.reduce((s, z) => z[c] > s[0] ? [z[c], z[0]] : s, [0, 0])[1]; if (X.length > 4) { m.ord[1]++; if (pk(2) <= pk(3) + .03 && pk(1) <= pk(3) + .03) m.ord[0]++; } }
          }
        }); l2 = l1; l1 = F.map(J => Object.fromEntries(KEY.map(k => [k, J[k]])));
      }
      if (!R.over) R.S.forEach((q, k) => q.tac = autoTactic(R.S, k, 0));
    }
  }
  const out = Object.entries(M).filter(([, m]) => m.use > 1).map(([n, m]) => { const con = m.con.length ? m.con.reduce((s, x) => s + x, 0) / m.con.length * 100 : null, jr = m.jump / m.f * 100, sl = m.sf ? m.sl / m.sf / dt * 100 : 0, od = m.ord[1] ? m.ord[0] / m.ord[1] : null, c = con == null ? 1 : clamp(1 - (con - 1.5) / 12, 0, 1), j = clamp(1 - jr / 8, 0, 1), f = clamp(1 - (sl - 2) / 28, 0, 1), o = od == null ? 1 : od; return { n, use: m.use, s: Math.round(c * 40 + j * 30 + f * 15 + o * 15), con, jr, sl, od }; });
  const W = out.reduce((s, q) => s + Math.sqrt(q.use), 0); console.log("총점", (out.reduce((s, q) => s + q.s * Math.sqrt(q.use), 0) / W).toFixed(1), "동작", out.length);
  out.sort((x, y) => x.s - y.s).slice(0, 34).forEach(q => console.log(q.n.padEnd(12), q.s, "쓴 횟수", q.use, "| 닿음", q.con == null ? "-" : q.con.toFixed(1) + "cm", "튐", q.jr.toFixed(1) + "%", "발", q.sl.toFixed(1), "순서", q.od == null ? "-" : Math.round(q.od * 100) + "%"));
}
C.__run(+(process.argv[3] || 3), +(process.argv[4] || 5));
