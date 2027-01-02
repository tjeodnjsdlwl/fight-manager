/* 후두부 가격 화면: 경기 결과의 알림, 선수 생활이 끝났을 때의 창. 계산은 nape.js */
const injWk = i => i.part === "후두부" && i.g > 1 ? "회복 불가" : `${i.weeks}주 진단`;
function napeRes(N, f, o) {
  if (!N) return ""; const me = esc(f.name), you = esc(o.name), out = [];
  if (N.got) out.push(N.got > 1 ? `<div class="tnres"><b>다시 링에 설 수 없어요</b><p>${j(me, "이/가")} 뒤통수를 맞아 척수를 다쳤어요. 영구 장애가 남아요. 체육관에 돌아가면 앞으로의 일을 정해 주세요.</p></div>` : `<div class="tnres"><b>뒤통수를 크게 맞았어요</b><p>${me}에게 소뇌 출혈이 왔어요. 손 떨림과 어지럼이 평생 남아요.</p></div>`);
  if (N.did != null) { const fx = [N.ban ? `출전 정지 ${N.ban}주` : "", N.fame ? `명성 -${N.fame}` : "", N.pay ? `합의금 ${won(N.pay)}` : "", `${me} 사기 -${N.sad}`].filter(Boolean).join(", "); out.push(`<div class="tnres"><b>${["후두부 가격으로 실격했어요", "상대에게 평생 남을 부상을 입혔어요", "상대에게 영구 장애를 입혔어요"][N.did]}</b><p>${N.did > 1 ? `${j(you, "은/는")} 혼자 걷기 어려워졌고 선수 생활이 끝났어요. ` : N.did ? `${you}에게 손 떨림과 어지럼이 평생 남아요. ` : ""}${fx}.</p></div>`); } return out.join("");
}
ASKS.nape = (a, f) => {
  if (!f || !f.mine) return false; const o = F(G, a.o);
  modal(`${askHead(f, "다시 링에 설 수 없어요", `${o ? `${nameB(o)}전, ` : ""}후두부 가격으로 척수 손상`)}
  <p style="margin-top:12px">뒤통수를 맞아 척수를 다쳤어요. 수술은 잘 끝났지만 영구 장애가 남아 혼자 걷기 어려워요. ${esc(f.name)}, ${f.age}세, ${rec(f)}에서 선수 생활을 마쳐요.</p>
  <p class="sub" style="margin:10px 0 14px">체육관 사람들이 감독을 보고 있어요.</p>
  ${opts("napedo", NAPE_DO.map(d => [d[0], d[1] ? `비용 ${won(d[1])}` : "비용 없음", [d[2] ? `명성 ${d[2] > 0 ? "+" : ""}${d[2]}` : "", d[3] ? `다른 선수들 신뢰 ${d[3] > 0 ? "+" : ""}${d[3]}` : ""].filter(Boolean).join(", ") || "명성, 신뢰 그대로"]))}`); return true;
};
ACT.napedo = v => { const a = G.ask.find(a => a.k === "nape"); if (!a) return; napeDo(G, a, +v); done(); };
