/* 소리. 파일 없이 그 자리에서 만든다: 타격, 공, 관중, 등장 음악 */
const SND = { c: null, out: null, last: 0, lvl: 0 }, SND_N = ["끔", "작게", "크게"], SND_V = [0, .3, .75];
const sndLv = () => opt.snd ?? 2;
function sndInit(c) {
  SND.c = c; const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; k.attack.value = .003; k.release.value = .18; SND.out = c.createGain(); SND.out.gain.value = SND_V[sndLv()]; SND.out.connect(k); k.connect(c.destination);
  const n = c.sampleRate, W = SND.noise = c.createBuffer(1, n, n), w = W.getChannelData(0); for (let i = 0; i < n; i++) w[i] = Math.random() * 2 - 1;
  /* 관중: 웅성거리는 목소리처럼 크기가 천천히 흔들리는 소음. 앞뒤를 이어 붙여 끊기지 않게 */
  const L = n * 6, X = n, C = SND.mob = c.createBuffer(1, L, n), d = C.getChannelData(0), raw = new Float32Array(L + X); let p = 0, q = 0; const M = Array.from({ length: 7 }, () => [.4 + Math.random() * 3.2, Math.random() * 7]);
  for (let i = 0; i < L + X; i++) { p += (Math.random() * 2 - 1 - p) * .16; q += (p - q) * .02; const t = i / n; let a = 1; for (const m of M) a += Math.sin(t * m[0] * 2 + m[1]) * .11; raw[i] = (p - q) * a * 1.5; }
  for (let i = 0; i < L; i++) d[i] = i < X ? raw[i] * Math.sqrt(i / X) + raw[L + i] * Math.sqrt(1 - i / X) : raw[i];
}
function sndOn() { if (!sndLv()) return null; try { if (!SND.c) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; sndInit(new A()); } if (SND.c.state === "suspended" && !document.hidden) SND.c.resume(); return SND.c; } catch (e) { return null; } }
/* 재료 두 가지: 소음 한 토막, 음 하나 */
function nz(t, len, vol, type, f0, f1, q = 1, to = SND.out) { const c = SND.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = SND.noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(vol * .4, t + len * .5); g.gain.exponentialRampToValueAtTime(.0008, t + len * 1.5); s.connect(f); f.connect(g); g.connect(to); s.start(t, Math.random() * .4, len * 1.5 + .02); }
function tn(t, len, vol, type, f0, f1 = f0, to = SND.out, atk = .002) { const c = SND.c, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); g.gain.setValueAtTime(.0008, t); g.gain.exponentialRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(vol * .3, t + atk + (len - atk) * .45); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g); g.connect(to); o.start(t); o.stop(t + len + .02); }
/* 타격음. 머리는 딱, 몸통은 퍽, 다리는 짝 */
function sndHit(part, f) {
  const t = SND.c.currentTime, r = .88 + Math.random() * .24, v = clamp(.25 + f * .5, .2, .95);
  if (part === "다리") { nz(t, .08, v * 3.4, "bandpass", 1700 * r, 800, .8); tn(t, .09, v * .5, "sine", 280 * r, 120); }
  else if (part === "몸통") { nz(t, .13, v * 3, "lowpass", 1300 * r, 260, .7); tn(t, .16, v * .7, "sine", 190 * r, 70); }
  else { nz(t, .06, v * 3, "bandpass", 2300 * r, 1100, .9); nz(t, .11, v * 1.8, "lowpass", 1700, 300); tn(t, .13, v * .65, "sine", 240 * r, 80); }
  if (f > 1) { tn(t, .3, .5, "sine", 110, 40); nz(t + .01, .16, 1.2, "lowpass", 900, 200); }
}
const sndSlam = () => { const t = SND.c.currentTime; tn(t, .38, .7, "sine", 120, 40); nz(t, .26, 2.2, "lowpass", 900, 160); nz(t + .03, .1, .9, "bandpass", 1400, 600); };
/* 공: 어긋난 배음 여섯 개 */
function sndBell(n = 1) { if (!sndOn()) return; for (let i = 0; i < n; i++) { const t = SND.c.currentTime + .02 + i * .27; [[620, .34, 1.9], [1246, .22, 1.5], [1710, .16, 1.1], [2480, .12, .8], [3320, .07, .5], [310, .1, 2.2]].forEach(([f, v, l]) => tn(t, l, v, "sine", f)); nz(t, .03, .3, "highpass", 3000, 5000); } }
/* 10초 남았을 때 나무토막 */
const sndClap = () => { const t = SND.c.currentTime; [0, .16, .32].forEach(d => { nz(t + d, .035, .5, "bandpass", 1900, 1500, 3); tn(t + d, .05, .25, "triangle", 980, 700); }); };
/* 관중석. lv = 바닥 소리, 함성은 crowdUp */
function crowdOn(lv = .1) {
  const c = sndOn(); if (!c) return; SND.lvl = lv; if (!SND.crowd) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = SND.mob; s.loop = true; f.type = "bandpass"; f.frequency.value = 620; f.Q.value = .5; g.gain.value = .0001; s.connect(f); f.connect(g); g.connect(SND.out); s.start(); SND.crowd = { s, f, g }; }
  const g = SND.crowd.g.gain, t = c.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(lv, t, .5); SND.crowd.f.frequency.setTargetAtTime(620, t, .6);
}
function crowdUp(k, len = 1.6) {
  if (!SND.crowd || !sndOn()) return; const c = SND.c, t = c.currentTime, g = SND.crowd.g.gain, f = SND.crowd.f.frequency; g.cancelScheduledValues(t); f.cancelScheduledValues(t); g.setTargetAtTime(SND.lvl + k * .55, t, .09); f.setTargetAtTime(620 + k * 620, t, .12); g.setTargetAtTime(SND.lvl, t + len * .5, len * .5); f.setTargetAtTime(620, t + len * .5, len * .5);
  if (k > .5) for (let i = 0; i < 3; i++) { const a = t + .2 + Math.random() * len, h = 1700 + Math.random() * 900; tn(a, .3, .035, "sine", h, h * 1.35, SND.out, .04); }
}
function crowdOff(sec = 1) { const C = SND.crowd; if (!C) return; SND.crowd = null; const t = SND.c.currentTime; C.g.gain.cancelScheduledValues(t); C.g.gain.setTargetAtTime(.0001, t, sec / 3); C.s.stop(t + sec * 1.6); }
/* ── 등장 음악. 선수 말투를 따라간다: 독설 록, 예의 비장한 합창, 장난 장단, 분석 전자음, 허세 힙합 ──
   k 큰북, s 작은북, h 심벌, b 낮은 음, l 가락. 한 줄 = 16칸(한 마디). 숫자는 으뜸음에서 몇 반음, . 은 쉼 */
const SONG = [
  { n: "거친 록", bpm: 148, k: "x..xx...x..xx...", s: "....x.......x...", h: "x.x.x.x.x.x.x.x.", b: ["0 . 0 0 . 0 0 0 3 . 3 3 . 5 5 5","0 . 0 0 . 0 0 0 -2 . -2 -2 . -2 -2 -2"], l: ["12 . . . 15 . . 17 . . 15 . . . . .","12 . . . 10 . . 7 . . 10 . . . . ."], w: "sawtooth", chord: 1 },
  { n: "비장한 합창", bpm: 84, k: "x.......x..x....", s: "............x...", h: "................", b: ["0 . . . . . . . -4 . . . . . . .","3 . . . . . . . -2 . . . . . . ."], l: ["12 . . . . . . . 15 . . . . . . .","19 . . . . . . . 17 . . . . . . ."], w: "triangle", pad: 1 },
  { n: "신나는 장단", bpm: 116, k: "x..x..x.x..x..x.", s: "..x..x...xx..x..", h: "x.xxx.xxx.xxx.xx", b: ["0 . . . . . 0 . 5 . . . . . 7 .","0 . . . . . 0 . 3 . . . . . -2 ."], l: ["12 . 15 . 17 . 15 . 12 . 10 . . . . .","7 . 10 . 12 . 15 . 12 . 10 . . . . ."], w: "square", drum: 1 },
  { n: "차가운 전자음", bpm: 128, k: "x...x...x...x...", s: "....x.......x...", h: "..x...x...x...x.", b: ["0 . 0 . 0 . 0 . -4 . -4 . -4 . -4 .","3 . 3 . 3 . 3 . -2 . -2 . -2 . -2 ."], l: ["12 . 15 . 19 . 15 . 24 . 19 . 15 . 12 .","12 . 15 . 20 . 15 . 22 . 17 . 14 . 10 ."], w: "sawtooth" },
  { n: "느긋한 힙합", bpm: 90, k: "x..x..x...x.....", s: "....x.......x..x", h: "x.xxx.x.x.xxx.x.", b: ["0 . . . . . 0 . . . 3 . . . . .","-2 . . . . . -2 . . . -4 . . . . ."], l: ["12 . . . . . . . 15 . 12 . . . . .","10 . . . . . . . 7 . . . . . . ."], w: "triangle" }
];
const songSplit = s => s.split(" ").map(x => x === "." ? null : +x);
const songOf = f => SONG[voiceOf(f)] || SONG[0];
function songBar(S, root, bar, t) {
  const st = 60 / S.bpm / 4, hz = n => root * 2 ** (n / 12), to = SND.mus, B = songSplit(S.b[bar % 2]), L = songSplit(S.l[bar % 2]), full = bar > 0;
  for (let i = 0; i < 16; i++) {
    const a = t + i * st; if (S.k[i] === "x") { tn(a, .22, .5, "sine", S.drum ? 200 : 160, S.drum ? 70 : 42, to); if (S.drum) nz(a, .06, 1, "bandpass", 900, 400, 1, to); }
    if (S.s[i] === "x" && full) { nz(a, S.pad ? .4 : .15, .95, "bandpass", 1900, 1100, .6, to); tn(a, .1, .22, "triangle", 230, 150, to); } if (S.h[i] === "x" && full) nz(a, .04, .28, "highpass", 7000, 8000, 1, to);
    if (B[i] != null) { const l = S.pad ? st * 8 : st * 1.7; tn(a, l, .22, S.w === "triangle" ? "triangle" : "sawtooth", hz(B[i]), undefined, SND.low); if (S.chord) { tn(a, l, .17, "sawtooth", hz(B[i] + 12), undefined, SND.low); tn(a, l, .17, "sawtooth", hz(B[i] + 19), undefined, SND.low); } if (S.pad) [12, 15, 19].forEach(k => { tn(a, l, .13, "sawtooth", hz(B[i] + k) * 1.003, undefined, SND.low, .4); tn(a, l, .13, "sawtooth", hz(B[i] + k) * .997, undefined, SND.low, .4); }); }
    if (L[i] != null && bar > 1) tn(a, st * (S.pad ? 7 : 2.4), S.w === "square" ? .16 : S.w === "triangle" ? .34 : .22, S.w, hz(L[i] + 12), undefined, SND.mid, S.pad ? .08 : .006);
  }
  return 16 * st;
}
function musicOn(f) {
  const c = sndOn(); if (!c) return; musicOff(.1); const S = songOf(f), root = 55 * 2 ** ((f.id % 5) / 12); SND.mus = c.createGain(); SND.mus.gain.value = .5; SND.mus.connect(SND.out); const lp = (hz) => { const x = c.createBiquadFilter(); x.type = "lowpass"; x.frequency.value = hz; x.connect(SND.mus); return x; }; SND.low = lp(1800); SND.mid = lp(3200);
  let bar = 0, next = c.currentTime + .15; const go = () => { if (!sndLv()) return; while (next < c.currentTime + .8) next += songBar(S, root, bar++, next); }; go(); SND.tm = setInterval(() => EN ? go() : musicOff(), 250);
}
function musicOff(sec = .8) { clearInterval(SND.tm); const m = SND.mus; if (!m) return; SND.mus = null; const t = SND.c.currentTime; m.gain.setTargetAtTime(.0001, t, sec / 3); setTimeout(() => m.disconnect(), sec * 1600); }
/* ── 경기 재생에 맞추기 ── */
const sndList = R => afterHits(R.acts).flatMap(x => x.at != null && x.part ? [{ t: x.at, k: "hit", p: x.part, f: x.f || .4 }, ...(x.f > .8 ? [{ t: x.at - .1, k: "wind", f: x.f }] : [])] : ["tackle", "single", "trip"].includes(x.c) ? [{ t: x.s + 1.05, k: "slam" }] : x.miss && !x.pair ? [{ t: x.s + .2, k: "miss" }] : []).concat(R.over ? [] : [{ t: 290 / CLK, k: "clap" }]).sort((a, b) => a.t - b.t);
function sndRound() { if (!P) return; P.snd = sndList(R); P.si = 0; while (P.si < P.snd.length && P.snd[P.si].t <= P.time) P.si++; }
/* 보통 빠르기에서는 맞는 소리와 쓰러지는 소리를 그림에서 닿은 순간에 낸다 (feelLive). 빨리 넘길 때는 여기서 */
function sndRun(fast) {
  if (!P.snd) return; while (P.si < P.snd.length && P.snd[P.si].t <= P.time) { const x = P.snd[P.si++]; if (fast ? x.k === "wind" : x.k === "hit" || x.k === "slam") continue; if (!sndOn()) continue; if (!fast && x.k !== "clap") { feelWind(x.k === "wind" ? clamp((x.f - .25) / 1.05, 0, 1) * .8 : .05); continue; } const now = SND.c.currentTime; if (now - SND.last < (fast ? .16 : .045)) continue; SND.last = now; if (x.k === "hit") { sndHit(x.p, x.f); if (x.f > .75) crowdUp(x.f * .3, .9); } else if (x.k === "slam") { sndSlam(); crowdUp(.35, 1.2); } else if (x.k === "clap") sndClap(); }
}
const sndEvent = e => { if (e.ko || e.tap || e.end) crowdUp(1, 4.5); else if (e.big) crowdUp(.55, 2.2); };
const sndSeg = () => seg("snd", SND_N.map((n, i) => i ? n : "소리 끔"), sndLv());
document.addEventListener("visibilitychange", () => { if (SND.c) document.hidden ? SND.c.suspend() : sndLv() && SND.c.resume(); });
