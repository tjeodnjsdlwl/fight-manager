/* 저장 옮기기: 줄인 글자나 파일로 내보내고, 첫 화면과 체육관에서 불러온다.
   글자 = "FM1." + 줄인 저장. 예전에 복사해 둔 긴 글자도 그대로 읽는다 */
const inFrame = (() => { try { return self !== top; } catch (e) { return true; } })(); /* 다른 화면 안에 끼워진 곳에서는 파일을 내려받을 수 없다 */
const b64 = u => { let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
const unb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
const through = (u, x) => new Response(new Blob([u]).stream().pipeThrough(x)).arrayBuffer().then(b => new Uint8Array(b));
/* 누른 바로 그때 복사해야 하는 기기가 있어서, 단추가 보일 때 미리 만들어 둔다 */
let packTxt = null, packN = 0;
async function savePack() {
  const n = ++packN, raw = new TextEncoder().encode(gameText()); packTxt = null; let t;
  try { t = "FM1." + b64(await through(raw, new CompressionStream("deflate-raw"))); } catch (e) { t = b64(raw); }
  if (n === packN) packTxt = t; return t;
}
/* 밖에서 온 저장의 글자에 섞인 꺾쇠와 따옴표는 화면을 그리는 말로 읽히지 않게 바꾼다 */
function saveClean(x) { const fix = s => /[<>"]/.test(s) ? s.replace(/</g, "‹").replace(/>/g, "›").replace(/"/g, "”") : s; if (typeof x === "string") return fix(x); if (x && typeof x === "object") for (const k of Object.keys(x)) { const v = saveClean(x[k]), q = fix(k); if (q !== k) delete x[k]; x[q] = v; } return x; }
async function saveOpen(t) {
  t = t.replace(/\s+/g, ""); const u = t.startsWith("FM1.") ? await through(unb64(t.slice(4)), new DecompressionStream("deflate-raw")) : unb64(t);
  const g = JSON.parse(new TextDecoder().decode(u)); if (!g.fs || !g.gym) throw 0; return saveClean(g);
}
const atStr = t => { const d = new Date(t); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${d.getHours()}시 ${String(d.getMinutes()).padStart(2, "0")}분`; };
const loadBox = () => `<div class="row" style="margin:12px 0"><button data-act="loadclip">복사한 글자로 불러오기</button><button data-act="loadfile">파일로 불러오기</button></div><label for="paste">안 되면 이 칸을 길게 눌러 붙여 넣기</label><textarea id="paste" rows="2" autocomplete="off" spellcheck="false"></textarea>`;
const saveView = () => `${cloudView()}<p class="sub">${noSave() ? "이 기기에는 저장할 자리가 없어요. 저장 글자를 복사해 두세요." : "이 기기의 이 주소에 자동으로 저장돼요."}${savedAt && !noSave() ? ` 마지막 저장: ${atStr(savedAt)}` : ""}</p><div class="row" style="margin:12px 0"><button data-act="copy">저장 글자 복사</button>${inFrame ? "" : `<button data-act="savefile">저장 파일 받기</button>`}<button data-act="newgame">처음부터 다시</button></div><h3 style="margin-top:18px">불러오기</h3>${loadBox()}`;

let loadG = null;
const loadDone = () => { G = faceFix(tnInit(bossFix(koFix(staffFix(buzzFix(loadG)))))); loadG = null; mine(G).forEach(f => fitOffers(G, f)); done(false); toast("불러왔어요"); };
async function loadText(t) {
  const c = cloudOn && t && codeIn(t); if (c) { toast("불러오는 중이에요"); return cloudOpen(c, 1); } if (!t || !t.trim()) { toast("복사한 저장 글자가 없어요"); return; }
  toast("불러오는 중이에요"); try { loadG = await saveOpen(t); } catch (e) { toast("저장 글자가 맞지 않아요. 글자 전체를 다시 복사해 주세요."); return; }
  const now = G && G.gym ? G : load(); if (!now) { loadDone(); return; }
  toast(""); modal(`<h2>${esc(loadG.gym)}, ${dateStr(loadG.week)}</h2><p>이 저장을 불러올까요? 지금 이 기기에 있는 ${esc(now.gym)}, ${dateStr(now.week)} 기록은 지워져요.</p><div class="act"><button class="go" data-act="loadok">불러오기</button><button data-act="close">그만두기</button></div>`);
}
Object.assign(ACT, {
  copy() {
    const t = packTxt; if (!t) { savePack(); toast("저장 글자를 만드는 중이에요. 한 번 더 눌러 주세요."); return; }
    const old = () => { const a = document.createElement("textarea"); a.value = t; a.readOnly = true; a.style.cssText = "position:fixed;top:0;left:0;opacity:0"; document.body.append(a); a.select(); a.setSelectionRange(0, t.length); let ok = false; try { ok = document.execCommand("copy"); } catch (e) { } a.remove(); toast(ok ? "복사했어요" : inFrame ? "복사하지 못했어요" : "복사하지 못했어요. 저장 파일 받기를 눌러 주세요."); };
    try { navigator.clipboard.writeText(t).then(() => toast("복사했어요"), old); } catch (e) { old(); }
  },
  async savefile() {
    const t = packTxt || await savePack(), a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([t], { type: "text/plain" })); a.download = `격투매니저_${G.gym}_${dateStr(G.week)}.txt`.replace(/[\s\\/:*?"<>|]+/g, "_"); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  },
  loadopen() { modal(`<h2>하던 게임 불러오기</h2><p>하던 게임의 체육관 화면에서 「저장 글자 복사」를 누른 다음, 여기서 「복사한 글자로 불러오기」를 눌러 주세요. 저장은 기기와 주소마다 따로라 한 번 옮겨야 해요.${cloudOn ? " 「이어 하기 링크」를 복사했어도 똑같이 누르면 돼요." : ""}</p>${loadBox()}<div class="act"><button data-act="close">닫기</button></div>`); },
  loadclip() {
    const no = () => { toast("아래 칸을 길게 눌러 붙여 넣어 주세요."); const e = $("#paste"); e && e.focus(); };
    try { navigator.clipboard.readText().then(t => t.trim() ? loadText(t) : no(), no); } catch (e) { no(); }
  },
  loadfile() {
    const i = document.createElement("input"); i.type = "file"; i.accept = ".txt,text/plain"; i.hidden = true; document.body.append(i);
    i.onchange = async () => { const f = i.files[0]; i.remove(); if (f) loadText(await f.text()); }; i.oncancel = () => i.remove(); i.click();
  },
  loadok() { if (loadG) loadDone(); }
});
/* 긴 글자를 칸에 그리면 휴대폰이 멈추므로, 붙여 넣는 순간 바로 읽는다 */
document.addEventListener("paste", e => { if (e.target.id !== "paste") return; /* 아이폰은 주소를 글자가 아니라 주소 꼴로만 줄 때가 있다 */ const c = e.clipboardData, t = c && (c.getData("text/plain") || c.getData("text/uri-list") || c.getData("URL")); if (t) { e.preventDefault(); loadText(t); } });
document.addEventListener("input", e => { if (e.target.id !== "paste") return; const t = e.target.value; if (codeIn(t) || t.length > 1000) { e.target.value = ""; loadText(t); } });
