/* 관절 검사: node 동작검사.js [경기 수]. 실제 경기를 초당 60장으로 돌려서 팔다리 길이, 튀는 속도, 발 미끄러짐, 꺾임을 잰다 */
const fs = require("fs"), vm = require("vm"), path = require("path"), C = vm.createContext({ console, Math, process });
vm.runInContext((l => l.slice(0, l.indexOf("build.js")).filter(f => f !== "body.js"))([...fs.readFileSync(path.join(__dirname, "index.html"), "utf8").matchAll(/src="([a-z0-9]+\.js)"/g)].map(m => m[1])) /* 페이지가 읽는 차례 그대로 */.map(f => fs.readFileSync(path.join(__dirname, f), "utf8")).join("\n") + ";globalThis.__run=" + run.toString(), C);
function run(N) {
  const G = newGame(+process.argv[3] || 5), bad = {}, uses = {}, note = (k, n, v) => { const q = bad[k + " " + n] = bad[k + " " + n] || [0, 0]; q[0]++; q[1] = Math.max(q[1], v); }; let frames = 0, slide = 0, sf = 0, short = [], gaps = [];
  const B = [["ls", "le", "ua", "arm"], ["le", "lh", "fa", "arm"], ["rs", "re", "ua", "arm"], ["re", "rh", "fa", "arm"], ["lhip", "lk", "th", "leg"], ["lk", "lf", "sh", "leg"], ["rhip", "rk", "th", "leg"], ["rk", "rf", "sh", "leg"]];
  for (let n = 0; n < N; n++) {
    const a = makeFighter(G, { sum: 420 }), b = makeFighter(G, { sum: 420 }), R = newFight(G, a, b, {}); R.rec = true; const g = new Stage({}, a, b);
    while (!R.over && R.round < 3) {
      simRound(G, R); const p = new Replay(g, R.acts, R.track), dt = 1 / 60; R.acts.forEach(x => uses[x.c] = (uses[x.c] || 0) + 1); let last = null, lw = null; g._w = {}; if (n === 0 && R.round === 1) console.log(JSON.stringify(g.need[0], (k, v) => typeof v === "number" ? +v.toFixed(2) : v));
      const end = R.over ? R.s + 2.5 : RS; for (let s = 0; s < end; s += dt) {
        p.step(dt); const F = g.frame(), A = g.A, nm = i => g.pair ? g.pair.n : g.S[i].n; frames++;
        F.forEach((J, i) => {
          for (const [x, y, l, q] of B) { const L = V.len(V.sub(J[x], J[y])), w = LEN[l] * J.Q[q]; if (Math.abs(L - w) > .004) note("길이", nm(i) + " " + x + y, Math.abs(L - w)); }
          for (const k in J) if (Array.isArray(J[k]) && J[k].some && J[k].some(v => typeof v === "number" && !isFinite(v))) note("NaN", nm(i) + " " + k, 1);
          if (last) for (const k of ["pel", "che", "hed", "le", "re", "lh", "rh", "lk", "rk", "lf", "rf"]) { const v = V.len(V.sub(J[k], last[i][k])) / dt, lim = { pel: 4.5, che: 6, hed: 8, le: 15, re: 15, lh: 17, rh: 17, lk: 13, rk: 13, lf: 17, rf: 17 }[k]; if (v > lim) note("튐", nm(i) + " " + k, v); }
          for (const c of ["l", "r"]) { if (J[c + "f"][1] < .03 || J[c + "k"][1] < .0) note("바닥 아래", nm(i) + " " + c, .1); if (J.pel[1] > .7 && !g.pair) { const kv = V.sub(J[c + "k"], V.lerp(J[c + "hip"], J[c + "f"], .5)); if (V.dot(kv, J.Fw) < -.1) note("무릎 거꾸로", nm(i) + " " + c, -V.dot(kv, J.Fw)); } }
          if (J.pel[1] < .06 || J.che[1] < .05) note("몸이 바닥에 박힘", nm(i), .1 - J.pel[1]);
          /* 디딘 발 미끄러짐 (케이지 좌표) */
          if (lw) for (const c of "lr") delete g._w[i + c]; if (!g.pair && g.S[i].n === "idle" && g.S[i].age > .3 && g.S[i].feet) for (const c of ["l", "r"]) { const f = J[c + "f"], w = [A.m[0] + A.x[0] * f[0] + A.z[0] * f[2], A.m[1] + A.x[1] * f[0] + A.z[1] * f[2]]; if (lw && lw[i + c] && !g.S[i].feet[c].sw && f[1] < .1) { slide += Math.hypot(w[0] - lw[i + c][0], w[1] - lw[i + c][1]); sf++; } (g._w = g._w || {})[i + c] = w; }
        }); lw = { ...g._w };
        /* 맞는 순간 주먹과 과녁 사이 */
        [0, 1].forEach(i => { const s = g.S[i], c = CL[s.n]; if (!g.pair && c && c.kind === "hit" && !s.o.miss && s.t >= c.h && s.t - dt < c.h) { const k = { cross: "rh", over: "rh", upper: "rh", spin: "rh", jab: "lh", bjab: "lh", hook: "lh", bhook: "lh", low: "lf", teep: "lf" }[s.n] || "rf", d = V.len(V.sub(F[i][k], F[i][k + "T"])); short.push([d, s.n]); } }); gaps.push(A.g);
        last = F.map(J => { const o = {}; for (const k of ["pel", "che", "hed", "le", "re", "lh", "rh", "lk", "rk", "lf", "rf"]) o[k] = J[k]; return o; });
      }
      if (!R.over) R.S.forEach((q, k) => q.tac = autoTactic(R.S, k, 0));
    }
  }
  console.log("그림", frames, "장. 디딘 발이 미끄러진 거리 평균", (slide / sf * 6000).toFixed(2), "cm/초"); const L = Object.entries(bad).sort((a, b) => b[1][0] - a[1][0]); const sum = {}; L.forEach(([k, v]) => { const t = k.split(" ")[0]; sum[t] = (sum[t] || 0) + v[0]; }); console.log("걸린 것", JSON.stringify(sum)); L.slice(0, 40).forEach(([k, v]) => console.log(k.padEnd(28), v[0], v[1].toFixed(2)));
  const by = {}; short.forEach(([d, n]) => { const q = by[n] = by[n] || [0, 0, 0]; q[0]++; q[1] += d; if (d > .06) q[2]++; }); console.log("과녁에 모자란 cm 평균 / 6cm 넘는 비율", Object.entries(by).map(([n, q]) => `${n} ${(q[1] / q[0] * 100).toFixed(1)}/${Math.round(q[2] / q[0] * 100)}%`).join(", ")); console.log("쓴 동작", Object.keys(uses).length, JSON.stringify(uses));
}
C.__run(+(process.argv[2] || 6));
