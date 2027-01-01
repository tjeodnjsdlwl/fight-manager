/* 웹 주소에서만: 인터넷 저장과 홈 화면 앱. 저장 한 개 = 24글자 비밀 코드 한 개, 링크 끝의 #s=코드 로 다른 기기에서 이어 한다 */
const CLOUD_URL = "https://firestore.googleapis.com/v1/", CLOUD_DB = "projects/fight-manager-save/databases/(default)/documents", CLOUD_GAP = 25e3, CODE_RE = /^[a-z2-9]{24}$/;
const cloudOn = !inFrame && (location.protocol === "https:" && location.hostname.endsWith(".github.io") || location.hostname === "127.0.0.1" && /[?&]cloud/.test(location.search));
let clMy = null, clT = 0, clAt = 0, clBusy = false, clDirty = false, clNew = null, clBad = ""; /* clMy = { code, ut: 마지막으로 맞춘 판, at }, clNew = 다른 기기에서 더 한 저장 */
try { clMy = JSON.parse(localStorage.getItem(KEY + "-cloud")); if (!clMy || !CODE_RE.test(clMy.code)) clMy = null; } catch (e) { clMy = null; }
const clHas = () => !!(G && G.gym);
const clKeep = () => { try { localStorage.setItem(KEY + "-cloud", JSON.stringify(clMy)); } catch (e) { } bigCl(clMy); };
const codeNew = () => { const A = "abcdefghijklmnopqrstuvwxyz23456789"; let s = ""; while (s.length < 24) for (const v of crypto.getRandomValues(new Uint8Array(32))) if (v < 238 && s.length < 24) s += A[v % 34]; return s; };
const cloudLink = () => `${location.origin}${location.pathname}#s=${clMy.code}`;
async function cloudGet(code, light) {
  const r = await fetch(`${CLOUD_URL}${CLOUD_DB}/saves/${code}${light ? "?mask.fieldPaths=gym&mask.fieldPaths=week&mask.fieldPaths=at" : ""}`, { cache: "no-store" }); if (r.status === 404) return null; if (!r.ok) throw new Error(r.status);
  const d = await r.json(), f = d.fields || {}; return { code, ut: d.updateTime, gym: f.gym ? f.gym.stringValue : "", week: +(f.week || {}).integerValue || 1, at: Date.parse((f.at || {}).timestampValue) || 0, v: +(f.v || {}).integerValue || 0, d: f.d && f.d.bytesValue };
}
/* 저장할 때마다 부르지만 몇 초 모았다가 한 번만 보낸다 */
function cloudSoon() { if (!cloudOn || !clHas()) return; clDirty = true; if (clMy && !clMy.d) { clMy.d = 1; clKeep(); } if (clNew || clBusy) return; clearTimeout(clT); clT = setTimeout(cloudPush, Math.max(4000, clAt + CLOUD_GAP - Date.now())); }
async function cloudPush() {
  if (clBusy || !clDirty || clNew || !clHas()) return; clBusy = true; clDirty = false; clAt = Date.now(); if (!clMy) { clMy = { code: codeNew() }; clKeep(); }
  try {
    const gym = G.gym.slice(0, 30), week = G.week, raw = new TextEncoder().encode(gameText()); let u = raw, v = 0; try { u = await through(raw, new CompressionStream("deflate-raw")); v = 1; } catch (e) { }
    const name = `${CLOUD_DB}/saves/${clMy.code}`, r = await fetch(`${CLOUD_URL}${CLOUD_DB}:commit`, { method: "POST", body: JSON.stringify({ writes: [{ update: { name, fields: { v: { integerValue: v }, gym: { stringValue: gym }, week: { integerValue: week }, d: { bytesValue: b64(u) } } }, updateTransforms: [{ fieldPath: "at", setToServerValue: "REQUEST_TIME" }], currentDocument: clMy.ut ? { updateTime: clMy.ut } : { exists: false } }] }) });
    if (r.ok) { const d = await r.json(); clMy.ut = d.writeResults[0].updateTime; clMy.at = Date.now(); clBad = ""; if (!clDirty) delete clMy.d; clKeep(); cloudMark(); }
    else if (r.status === 400 || r.status === 409 || r.status === 404) { clDirty = true; const x = await cloudGet(clMy.code, 1); if (!x) { delete clMy.ut; clKeep(); } else if (x.ut !== clMy.ut) { clNew = x; clBad = ""; cloudAsk(); } else throw new Error("저장 거절"); }
    else throw new Error(r.status);
  } catch (e) { clDirty = true; clBad = "인터넷에 저장하지 못했어요. 이 기기에는 저장돼 있고, 연결되면 다시 보내요."; cloudMark(); }
  clBusy = false; if (clDirty && !clNew) { clearTimeout(clT); clT = setTimeout(cloudPush, clBad ? 60e3 : CLOUD_GAP); }
}
/* 이 기기에서 마지막으로 맞춘 뒤 다른 기기가 더 했는지 */
let clLook = 0;
async function cloudCheck() { if (!clMy || !clMy.ut || clNew || clBusy || clDirty || Date.now() - clLook < 30e3) return; clLook = Date.now(); try { const x = await cloudGet(clMy.code, 1); /* 이 기기의 저장이 사라졌거나 더 옛것이면 인터넷 것으로 */ const now = clHas() ? G : load(); if (x && !clBusy && (x.ut !== clMy.ut || !now || !clDirty && now.week < x.week)) { clNew = x; cloudAsk(); } } catch (e) { } }
/* 이 기기에서 안 보낸 것이 없으면 그냥 이어받고, 있으면 묻는다. 경기 중이거나 다른 창이 열려 있으면 기다렸다가 묻는다 */
function cloudAsk() {
  if (!clNew) return; if (layer.innerHTML || document.querySelector(".fight")) { setTimeout(cloudAsk, 3000); return; } const now = clHas() ? G : load(), x = clNew; if (!now || !clDirty && !clMy.d) { cloudTake(x.code, "인터넷에 저장된 곳부터 이어요"); return; }
  modal(`<h2>인터넷에 더 나중 저장이 있어요</h2><p>어느 쪽으로 이어 할까요? 고르지 않은 쪽은 지워져요.</p><div class="pick"><button data-act="cltake"><span><b>인터넷에 저장된 것</b><small>${esc(x.gym)}, ${dateStr(x.week)}</small></span><small>${atStr(x.at)}</small></button><button data-act="clmine"><span><b>이 기기에서 하던 것</b><small>${esc(now.gym)}, ${dateStr(now.week)}</small></span>${savedAt ? `<small>${atStr(savedAt)}</small>` : ""}</button></div>`);
}
/* 코드로 저장을 받아 온다 */
async function cloudTake(code, say) {
  toast(say || "불러오는 중이에요"); let x; try { x = await cloudGet(code); if (!x) { toast("이 링크의 저장을 찾지 못했어요"); return false; } loadG = await saveOpen((x.v ? "FM1." : "") + x.d); } catch (e) { toast("저장을 불러오지 못했어요. 인터넷 연결을 확인해 주세요."); return false; }
  clearTimeout(clT); clMy = { code, ut: x.ut, at: x.at }; clKeep(); clNew = null; loadDone(); clearTimeout(clT); clDirty = false; delete clMy.d; clKeep(); return true;
}
/* tell = 사람이 직접 붙여 넣음: 같은 저장이어도 조용히 끝내지 않고 꼭 결과를 보인다 */
async function cloudOpen(code, tell) {
  const now = clHas() ? G : load(), same = !!clMy && clMy.code === code; if (!now) return cloudTake(code);
  /* 이 기기에 그 저장이 그대로 있으면 첫 화면에 세워 두지 않고 바로 게임으로 들어간다. 인터넷이 끊겨도 */
  const here = () => { if (!clHas()) { loadG = now; loadDone(); } else if (tell) { close(); toast("지금 하고 있는 게임이 그 저장이에요"); } };
  let x; try { x = await cloudGet(code, 1); } catch (e) { if (same) here(); else toast("저장을 불러오지 못했어요. 인터넷 연결을 확인해 주세요."); return; } if (!x) { if (same) here(); else toast("이 링크의 저장을 찾지 못했어요"); return; }
  toast(""); if (same) { if (x.ut === clMy.ut && now.week >= x.week) { here(); return; } if (x.ut !== clMy.ut && !clDirty && !clMy.d) return cloudTake(code); }
  modal(`<h2>${esc(x.gym)}, ${dateStr(x.week)}</h2><p>이 저장으로 이어 할까요? 지금 이 기기에 있는 ${esc(now.gym)}, ${dateStr(now.week)} 기록은 여기서 지워져요.</p><div class="act"><button class="go" data-act="clopen" data-v="${code}">이어 하기</button><button data-act="close">그만두기</button></div>`);
}
const codeIn = t => { const m = /#s=([a-z2-9]{24})/.exec(t) || /^\s*([a-z2-9]{24})\s*$/.exec(t); return m && m[1]; };
const cloudLine = () => clBad && noSave() ? "인터넷에도 이 기기에도 저장하지 못했어요. 저장 글자를 복사해 두세요." : clBad || (clMy && clMy.at ? `인터넷에도 저장됐어요. 마지막 ${atStr(clMy.at)}` : "곧 인터넷에도 저장돼요.");
const cloudMark = () => { const e = $("#clline"); if (e) e.textContent = cloudLine(); document.querySelectorAll("[data-act=cllink]").forEach(b => b.disabled = !(clMy && clMy.ut)); };
const cloudView = () => !cloudOn ? "" : `<p id="clline">${cloudLine()}</p><p class="sub">이어 하기 링크를 다른 기기에서 열면 하던 게임이 그대로 나와요. 링크를 아는 사람은 이 저장을 열고 바꿀 수 있으니 나만 쓰세요.</p><div class="row" style="margin:12px 0 16px"><button class="go" data-act="cllink" ${clMy && clMy.ut ? "" : "disabled"}>이어 하기 링크 복사</button>${appDone() ? "" : `<button data-act="appadd">홈 화면에 앱으로 두기</button>`}</div>`;
const clCopy = t => { const old = () => { const a = document.createElement("textarea"); a.value = t; a.readOnly = true; a.style.cssText = "position:fixed;top:0;left:0;opacity:0"; document.body.append(a); a.select(); a.setSelectionRange(0, t.length); let ok = false; try { ok = document.execCommand("copy"); } catch (e) { } a.remove(); toast(ok ? "링크를 복사했어요" : "복사하지 못했어요"); }; try { navigator.clipboard.writeText(t).then(() => toast("링크를 복사했어요"), old); } catch (e) { old(); } };

/* ── 홈 화면 앱 ── 아이폰은 지금 주소를 그대로 들고 가므로 안내하는 동안 주소 끝에 코드를 붙여 둔다 */
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1, appDone = () => navigator.standalone === true || matchMedia("(display-mode:standalone)").matches;
let appAsk = null; addEventListener("beforeinstallprompt", e => { e.preventDefault(); appAsk = e; });
if (cloudOn && !isIOS) { const l = document.createElement("link"); l.rel = "manifest"; l.href = "app.webmanifest"; document.head.append(l); }
const hashOff = () => { if (/^#s=/.test(location.hash) && !appDone()) history.replaceState(null, "", location.pathname + location.search); };
const SHARE_I = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" style="vertical-align:-5px"><path d="M12 15V3M8 6.500L12 2.500L16 6.500M8 10H5.500V21H18.500V10H16" fill="none" stroke="#2459d6" stroke-width="2"/></svg>`;
function appGuide() {
  const inApp = /KAKAOTALK|Instagram|NAVER|Line\//i.test(navigator.userAgent), S = isIOS ? inApp ? ["이 창에서는 앱으로 둘 수 없어요. 「이어 하기 링크 복사」를 누르고", "사파리를 열어 주소 칸에 붙여 넣어 주세요", "사파리에서 이 단추를 다시 눌러 주세요"] : [`사파리의 공유 단추를 눌러요 ${SHARE_I}`, "목록을 내려 「홈 화면에 추가」를 눌러요", "오른쪽 위 「추가」를 누르면 끝이에요"] : ["브라우저의 메뉴(점 세 개)를 눌러요", "「홈 화면에 추가」나 「앱 설치」를 눌러요"];
  if (isIOS && clMy && clMy.ut) history.replaceState(null, "", "#s=" + clMy.code);
  modal(`<h2>홈 화면에 앱으로 두기</h2><div class="appi"><img src="icon-180.png" width="72" height="72" alt=""><p>주소창 없이 꽉 찬 화면으로 열려요. 하던 게임도 그대로 이어져요.</p></div><ol class="appl">${S.map(s => `<li><span>${s}</span></li>`).join("")}</ol><div class="act"><button class="go" data-act="append">알겠어요</button></div>`);
}
Object.assign(ACT, {
  cllink() { if (clMy && clMy.ut) clCopy(cloudLink()); }, cltake() { const c = clNew.code; close(); cloudTake(c); }, clmine() { clMy.ut = clNew.ut; clNew = null; clKeep(); close(); if (clHas()) { clDirty = true; clAt = 0; cloudSoon(); } toast("이 기기 것으로 이어 해요"); }, clopen(v) { close(); cloudTake(v); },
  async appadd() { if (isIOS && !clBusy && clDirty) await cloudPush(); if (appAsk) { const a = appAsk; appAsk = null; a.prompt(); return; } appGuide(); }, append() { hashOff(); close(); }
});
if (cloudOn) {
  document.addEventListener("visibilitychange", () => { if (document.hidden) { if (clDirty && !clBusy) { clearTimeout(clT); cloudPush(); } } else cloudCheck(); });
  addEventListener("hashchange", () => { const c = codeIn(location.hash); if (c && !(clMy && clMy.code === c)) cloudOpen(c).then(hashOff); });
  addEventListener("online", () => { if (clBad && clDirty) { clearTimeout(clT); cloudPush(); } });
  /* 큰 칸을 읽은 뒤에 시작: 코드와 마지막 저장이 거기에만 있을 수 있다 */ bigReady.then(v => { if (!clMy && v && v.cl && CODE_RE.test(v.cl.code)) clMy = v.cl; const c = codeIn(location.hash); if (c) Promise.resolve(cloudOpen(c)).then(hashOff); else cloudCheck(); }); try { if (load() && navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { }
}
