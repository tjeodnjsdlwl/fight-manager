/* 관절 계산: 두 선수의 자세를 핵심 값으로 적고, 팔꿈치와 무릎은 자동으로 구한다.
   좌표(m): x 옆, y 위, z 카메라 쪽. 선수 기준 값은 [앞, 위, 왼쪽] */
const V={add:(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len:a=>Math.hypot(...a),nor:a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]},lerp:(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)};
const LEN={spine:.46,ua:.29,fa:.27,th:.42,sh:.43,sw:.185,hw:.1};
/* p 골반, a 앞으로 숙임, b 옆 기울기, y 어깨 돌림, t 몸 방향, h 머리 밀림, kp 무릎이 향하는 쪽 */
const ST={x:0,p:[-.02,.85,0],a:.14,b:0,y:.5,t:0,h:[0,0],lh:[.33,.12,.05],rh:[.2,.1,-.1],lf:[.25,.07,.12],rf:[-.27,.08,-.15],kp:[1,0,.15],pv:0,ep:[-.2,-1,.5],c:0,v:0};
const T=(t,o=[0,0,0])=>({t,o});
const MOUNT={x:1.56,p:[0,.45,0],a:.35,y:0,lh:[.3,.02,.16],rh:[.3,.02,-.16],lf:[-.36,.1,.27],rf:[-.36,.1,-.27],kp:[.7,-1,.3]};
const DOWN={x:-.35,p:[0,.13,0],a:-1.5,y:0,h:[.05,0],lh:[.2,.17,.07],rh:[.2,.17,-.07],lf:[.52,.07,.17],rf:[.46,.07,-.17],kp:[0,1,.25],ep:[.3,-1,.7]};
const LIMP={...DOWN,h:[-.02,.05],lh:[-.02,-.1,.5],rh:[-.03,.1,-.48],lf:[.72,.07,.24],rf:[.78,.07,-.2]};
const GUIL_A={x:-.1,p:[0,.15,0],a:-1.2,y:0,h:[.08,0],lh:T("neck",[0,.02,.06]),rh:T("neck",[-.02,-.04,-.02]),lf:T("pelvis",[.2,.12,.1]),rf:T("pelvis",[.24,.16,-.06]),kp:[0,1,1.1],ep:[-.2,-.6,1]};
const GUIL_B={x:.62,p:[0,.4,0],a:1.32,y:0,lh:{g:[.5,.08,.36]},rh:{g:[.46,.08,-.36]},lf:[-.42,.09,.16],rf:[-.42,.09,-.16],kp:[.6,-1,.2],ep:[-.6,.2,1]};
/* 동작 = 이름, 길이, 두 선수의 [시각, 바탕, 바꿀 값], 맞는 순간 [시각, 맞는 쪽, 부위, 세기, 글자] */
const MOVES={
step:{n:"스텝",d:2.4,loop:1,
 a:[[0,ST],[.35,ST,{x:.1,lf:[.32,.1,.12]}],[.6,ST,{x:.2}],[1.2,ST,{x:.2,y:.6}],[1.5,ST,{x:.1,rf:[-.34,.11,-.15]}],[1.8,ST],[2.4,ST]],
 b:[[0,ST],[.4,ST,{x:-.12,rf:[-.36,.12,-.15]}],[.65,ST,{x:-.22}],[1.2,ST,{x:-.22}],[1.55,ST,{x:-.08,lf:[.36,.12,.12]}],[1.85,ST],[2.4,ST]],hit:[]},
combo:{n:"원투 훅",d:2.3,
 a:[[0,ST],[.2,ST,{x:.03,p:[-.04,.83,0]}],[.34,ST,{x:.13,y:.95,a:.22,lh:T("head",[-.07,0,0])}],[.52,ST,{x:.12}],[.7,ST,{x:.18,y:-.5,a:.28,rh:T("head",[-.07,0,0]),rf:[-.3,.12,-.12]}],[.95,ST,{x:.28,y:.75,a:.2,b:.1,lh:[.12,.02,.36],ep:[-.2,-.2,1]}],[1.1,ST,{x:.42,y:-.35,a:.18,lh:T("head",[-.02,.02,.09]),ep:[-.1,.15,1]}],[1.35,ST,{x:.3,y:-.1}],[2,ST],[2.3,ST]],
 b:[[0,ST],[.34,ST],[.42,ST,{h:[-.1,0],a:0}],[.7,ST,{x:-.02}],[.8,ST,{x:-.1,h:[-.13,0],a:-.12,lh:[.25,-.05,.1]}],[1.1,ST,{x:-.1}],[1.2,ST,{x:-.16,h:[-.05,-.15],b:-.2,y:-.2,lh:[.2,-.15,.16],p:[-.05,.8,0]}],[1.6,ST,{x:-.16,p:[-.05,.8,0]}],[2.1,ST],[2.3,ST]],
 hit:[[.34,1,"head",.4,"잽"],[.7,1,"head",.7,"스트레이트"],[1.1,1,"head",1,"훅"]]},
calf:{n:"카프킥",d:2.1,
 a:[[0,ST],[.26,ST,{x:.08,p:[.05,.81,.03],y:.7,a:.1,lf:[.3,.07,.24]}],[.42,ST,{x:.1,t:.55,y:.5,p:[.02,.82,.02],a:-.06,b:.16,lf:[.2,.07,.12],pv:.4,rf:{g:[.06,.3,-.4]},rh:[.16,-.12,-.16]}],[.54,ST,{x:.12,t:1.05,y:.62,p:[0,.83,0],a:-.16,b:.42,lf:[.08,.07,.05],pv:.8,rf:T("lcalf",[-.03,-.05,-.1]),rh:[-.02,-.42,-.26],lh:[.27,.12,.04]}],[.64,ST,{x:.12,t:1.12,y:.6,p:[0,.83,0],a:-.14,b:.38,lf:[.08,.07,.05],pv:.8,rf:T("lcalf",[-.03,-.07,-.08]),rh:[-.02,-.42,-.26],lh:[.27,.12,.04]}],[.86,ST,{x:.08,t:.5,y:.5,p:[0,.83,0],a:-.02,b:.14,lf:[.18,.07,.1],pv:.4,rf:{g:[.1,.3,-.36]},rh:[.12,-.2,-.18]}],[1.14,ST,{x:.03}],[1.6,ST],[2.1,ST]],
 b:[[0,ST],[.54,ST],[.64,ST,{lf:[.1,.12,-.06],p:[-.05,.8,0],b:.16,a:.3,lh:[.3,-.05,.12]}],[.95,ST,{lf:[.2,.11,.08],p:[-.1,.8,0],b:-.08,a:.24}],[1.3,ST,{x:-.12,lf:[.24,.07,.1],p:[-.1,.81,0]}],[2.1,ST]],hit:[[.54,1,"lcalf",.9,"카프킥"]]},
high:{n:"하이킥 KO",d:3,
 a:[[0,ST],[.27,ST,{x:.14,p:[.05,.8,.04],y:.75,a:.12,lf:[.3,.07,.26]}],[.44,ST,{x:.22,t:.7,y:.55,p:[.03,.88,.02],a:-.08,b:.2,lf:[.16,.08,.1],pv:.6,rf:{g:[.04,.52,-.44]},rh:[.14,-.12,-.18],lh:[.3,.12,.04],kp:[1,.5,-.1]}],[.58,ST,{x:.27,t:1.3,y:.75,p:[.02,.93,0],a:-.2,b:.62,lf:[.05,.09,.02],pv:1.1,rf:T("head",[-.05,.07,-.09]),rh:[-.08,-.44,-.24],lh:[.27,.12,.05],kp:[1,.4,0]}],[.68,ST,{x:.27,t:1.45,y:.7,p:[.02,.93,0],a:-.2,b:.58,lf:[.05,.09,.02],pv:1.1,rf:{g:[.1,1.42,-.66]},rh:[-.08,-.44,-.24],lh:[.27,.12,.05],kp:[1,.4,0]}],[.9,ST,{x:.2,t:.75,y:.55,p:[.02,.87,0],a:-.05,b:.2,lf:[.14,.08,.08],pv:.6,rf:{g:[.06,.5,-.42]},rh:[.1,-.2,-.2],kp:[1,.5,-.1]}],[1.2,ST,{x:.1}],[1.8,ST,{x:.08}],[2.2,ST,{x:.05,a:0,y:0,lh:[.1,.5,.25],rh:[.1,.5,-.25]}],[3,ST,{x:.05,a:0,y:0,lh:[.1,.52,.25],rh:[.1,.52,-.25]}]],
 b:[[0,ST],[.58,ST],[.68,ST,{h:[-.03,-.17],b:-.28,lh:[.2,-.2,.15],rh:[.12,-.2,-.15]}],[.95,ST,{x:-.1,p:[-.06,.62,0],a:-.3,b:-.3,h:[.04,-.08],lh:[.1,-.42,.12],rh:[.1,-.42,-.12]}],[1.25,LIMP,{x:-.3,p:[0,.2,0],a:-1.2,lf:[.4,.07,.2],rf:[.5,.07,-.2],h:[.05,0]}],[1.42,LIMP,{x:-.32}],[1.5,LIMP,{x:-.32,a:-1.42,h:[.04,.03]}],[1.62,LIMP,{x:-.32}],[3,LIMP,{x:-.32}]],hit:[[.58,1,"head",1.4,"하이킥"]]},
knee:{n:"클린치 니킥",d:2.5,
 a:[[0,ST],[.32,ST,{x:.34,y:.1,a:.15,lh:T("neck",[.08,.04,.05]),rh:T("neck",[.08,.02,-.05])}],[.55,ST,{x:.36,y:.3,a:.28,rf:[-.45,.12,-.14],lh:T("neck",[.08,.04,.05]),rh:T("neck",[.08,.02,-.05])}],[.72,ST,{x:.36,y:-.2,a:-.2,p:[.1,.93,0],rf:{g:[.06,.5,-.1]},lf:[.08,.08,.08],lh:T("neck",[.08,.04,.05]),rh:T("neck",[.08,.02,-.05]),kp:[1,.7,.1]}],[1.05,ST,{x:.34,y:.3,a:.28,rf:[-.45,.12,-.14],lh:T("neck",[.08,.04,.05]),rh:T("neck",[.08,.02,-.05])}],[1.22,ST,{x:.36,y:-.2,a:-.22,p:[.12,.94,0],rf:{g:[.08,.54,-.1]},lf:[.08,.08,.08],lh:T("neck",[.08,.04,.05]),rh:T("neck",[.08,.02,-.05]),kp:[1,.7,.1]}],[1.55,ST,{x:.25}],[2.1,ST],[2.5,ST]],
 b:[[0,ST],[.32,ST,{x:.02,a:.4,p:[-.06,.83,0],lh:T("chest",[-.1,-.1,.12]),rh:T("chest",[-.1,-.1,-.12])}],[.72,ST,{x:0,a:.6,p:[-.08,.82,0],lh:T("chest",[-.1,-.12,.12]),rh:T("chest",[-.1,-.12,-.12])}],[.9,ST,{x:-.05,a:.72,p:[-.14,.86,0],lh:[.2,-.2,.12],rh:[.2,-.2,-.12]}],[1.05,ST,{x:0,a:.6,p:[-.08,.82,0],lh:[.2,-.25,.1],rh:[.2,-.25,-.1]}],[1.22,ST,{x:0,a:.66,p:[-.08,.82,0],lh:[.2,-.25,.1],rh:[.2,-.25,-.1]}],[1.32,ST,{x:-.1,a:.8,p:[-.16,.86,0],lh:[.15,-.3,.05],rh:[.15,-.3,-.05]}],[1.7,ST,{x:-.16,a:.5,p:[-.1,.78,0],lh:[.2,-.25,.05]}],[2.5,ST]],hit:[[.72,1,"belly",.9,"니킥"],[1.22,1,"belly",1.1,"니킥"]]},
tackle:{n:"태클",d:2.3,
 a:[[0,ST],[.22,ST,{x:.12,p:[0,.6,0],a:.65,y:.2}],[.45,ST,{x:.52,p:[0,.5,0],a:1.02,y:0,lh:T("rknee",[.06,.02,0]),rh:T("lknee",[.06,.02,0]),lf:[.26,.07,.14],rf:[-.52,.1,-.14]}],[.75,ST,{x:.78,p:[0,.58,0],a:.95,y:0,lh:T("rknee",[.05,.03,0]),rh:T("lknee",[.05,.03,0]),lf:[-.4,.1,.14],rf:[.22,.07,-.14]}],[1.08,MOUNT,{x:1.1,p:[0,.42,0],a:1.05,lh:T("rknee",[0,0,0]),rh:T("lknee",[0,0,0])}],[1.4,MOUNT,{x:1.35,p:[0,.44,0],a:.8,lh:T("chest",[0,.1,.1]),rh:T("chest",[0,.1,-.1])}],[1.75,MOUNT],[2.3,MOUNT]],
 b:[[0,ST],[.3,ST],[.45,ST,{p:[-.06,.8,0],a:.45,lh:T("chest",[0,.1,.1]),rh:T("chest",[0,.1,-.1])}],[.75,ST,{x:-.12,p:[0,.78,0],a:-.35,lf:[.34,.42,.16],rf:[.3,.34,-.16],lh:T("chest",[0,.1,.15]),rh:[.2,-.1,-.4]}],[1.05,DOWN,{p:[0,.16,0],a:-1.3,h:[.12,0],lf:[.5,.4,.2],rf:[.48,.32,-.2],lh:[.2,-.1,.4],rh:[.1,-.1,-.45]}],[1.18,DOWN,{a:-1.45,lf:[.52,.3,.2],rf:[.5,.24,-.2],lh:[.25,-.05,.2],rh:[.2,-.1,-.3]}],[1.6,DOWN,{lh:T("chest",[0,-.05,.1]),rh:T("chest",[0,-.05,-.1])}],[2.3,DOWN]],hit:[[1.06,1,"chest",.9,"테이크다운"]]},
pound:{n:"파운딩",d:3.6,
 a:[[0,MOUNT],[.3,MOUNT,{a:.1,y:.75,rh:[-.08,.26,-.32],lh:T("chest",[0,.12,.05]),ep:[-.6,.1,1]}],[.45,MOUNT,{a:.98,y:-.45,rh:T("head",[-.03,.09,0]),lh:[.2,.05,.1]}],[.78,MOUNT,{a:.12,y:-.75,lh:[-.08,.26,.32],rh:T("chest",[0,.12,-.05]),ep:[-.6,.1,1]}],[.93,MOUNT,{a:.98,y:.45,lh:T("head",[-.03,.09,0]),rh:[.2,.05,-.1]}],[1.25,MOUNT,{a:.05,y:.85,rh:[-.05,.34,-.24],lh:T("chest",[0,.12,.05]),ep:[-.6,.3,1]}],[1.4,MOUNT,{a:1.08,y:-.7,rh:[.16,.02,.12],ep:[1.6,-.5,.1],lh:T("chest",[0,.12,.05])}],[1.8,MOUNT,{a:0,y:.85,p:[0,.5,0],rh:[-.12,.36,-.28],lh:[.3,.1,.1],ep:[-.6,.3,1]}],[1.98,MOUNT,{a:1.02,y:-.5,rh:T("head",[-.03,.09,0]),lh:[.2,.05,.1]}],[2.45,MOUNT],[2.9,MOUNT,{a:.02,p:[0,.5,0],lh:[.1,.52,.26],rh:[.1,.52,-.26]}],[3.6,MOUNT,{a:.02,p:[0,.5,0],lh:[.1,.52,.26],rh:[.1,.52,-.26]}]],
 b:[[0,DOWN],[.3,DOWN,{lh:[.24,.2,.05],rh:[.24,.2,-.05]}],[.45,DOWN,{lh:[.18,.24,.14],rh:[.18,.2,-.14]}],[.53,DOWN,{h:[-.03,.09],lh:[.2,.12,.16],rh:[.2,.14,-.1]}],[.93,DOWN,{lh:[.18,.2,.13],rh:[.18,.24,-.14]}],[1.01,DOWN,{h:[-.03,-.09],lh:[.2,.14,.1],rh:[.2,.1,-.18]}],[1.4,DOWN,{lh:[.16,.18,.15],rh:[.16,.18,-.15]}],[1.48,DOWN,{h:[-.03,.1],lh:[.12,.02,.25],rh:[.12,.05,-.22]}],[1.98,DOWN,{h:[0,.05],lh:[.1,0,.3],rh:[.1,0,-.3]}],[2.08,LIMP,{h:[-.04,-.1],lh:[.06,-.1,.4],rh:[.06,.1,-.4]}],[2.4,LIMP],[3.6,LIMP]],hit:[[.45,1,"head",.7,"파운딩"],[.93,1,"head",.7,"파운딩"],[1.4,1,"head",1,"팔꿈치"],[1.98,1,"head",1.4,"TKO"]]},
guil:{n:"길로틴",top:1,d:4,
 a:[[0,ST],[.45,ST,{p:[-.1,.78,0],a:.4,lf:[-.05,.07,.18],rf:[-.4,.08,-.18],lh:T("neck",[.02,.1,.1]),rh:T("neck",[.02,0,-.1])}],[.85,ST,{x:-.06,p:[-.1,.74,0],a:.1,lf:[.12,.07,.2],rf:[-.36,.08,-.18],lh:T("neck",[0,.02,.06]),rh:T("neck",[-.02,-.04,-.02])}],[1.3,GUIL_A,{p:[0,.3,0],a:-.7,lf:[.45,.4,.26],rf:[.4,.36,-.26]}],[1.7,GUIL_A],[2.2,GUIL_A,{a:-1.34}],[2.8,GUIL_A,{a:-1.3}],[3.3,GUIL_A,{a:-1.36}],[4,GUIL_A,{a:-1.3}]],
 b:[[0,ST],[.22,ST,{x:.12,p:[0,.6,0],a:.65}],[.45,ST,{x:.36,p:[0,.55,0],a:1.05,y:0,lh:T("rknee",[.04,.05,0]),rh:T("lknee",[.04,.05,0]),lf:[.2,.07,.14],rf:[-.52,.1,-.14]}],[.85,ST,{x:.36,p:[0,.56,0],a:1.1,y:0,lh:T("pelvis",[.05,-.1,.12]),rh:T("pelvis",[.05,-.1,-.12]),lf:[.12,.07,.14],rf:[-.5,.1,-.14]}],[1.3,GUIL_B,{x:.55,p:[0,.46,0],a:1.25}],[1.7,GUIL_B],[2.3,GUIL_B,{p:[0,.44,0],a:1.4}],[2.7,GUIL_B],[2.85,GUIL_B,{rh:T("belly",[-.02,.22,-.16])}],[2.97,GUIL_B,{rh:T("belly",[-.02,.08,-.16])}],[3.1,GUIL_B,{rh:T("belly",[-.02,.22,-.16])}],[3.22,GUIL_B,{rh:T("belly",[-.02,.08,-.16])}],[3.35,GUIL_B,{rh:T("belly",[-.02,.22,-.16])}],[3.47,GUIL_B,{rh:T("belly",[-.02,.08,-.16])}],[4,GUIL_B,{rh:T("belly",[-.02,.08,-.16])}]],hit:[[1.35,1,"neck",.4,"길로틴"],[2.97,0,"belly",.3,"탭"],[3.22,0,"belly",.3,"탭"],[3.47,0,"belly",.3,"탭"]]}};
/* 체형: 다리 · 몸통 · 팔 길이, 어깨너비, 팔다리 굵기, 흉통 (1 = 보통) */
const BODY={
"보통":{leg:1,tor:1,arm:1,sho:1,g:1,rib:1,cm:178,reach:180,kg:76,chest:100},
"장신 리치형":{leg:1.1,tor:1.04,arm:1.15,sho:1,g:.88,rib:.9,cm:190,reach:203,kg:74,chest:94},
"단단한 단신":{leg:.9,tor:.95,arm:.92,sho:1.08,g:1.2,rib:1.12,cm:167,reach:166,kg:78,chest:106},
"큰 흉통형":{leg:.97,tor:1.04,arm:1.02,sho:1.14,g:1.08,rib:1.3,cm:177,reach:184,kg:80,chest:114}};
/* opt: body [강태산, 실바], dmg 실바 앞다리 손상 0~1, south 강태산 사우스포 */
const ease=t=>t*t*(3-2*t),fast=t=>t*t;
/* sk 어깨와 고개가 처진 정도: 0 평소, 1 완전히 지침 */
/* 자세를 네 때로 나눠 읽는 만큼 늦다 s: 골반이 먼저, 어깨, 허리 · 머리 · 손, 발 */
const TRAIL=[.05,.12,.08];
const PNUM=["x","a","b","y","t","pv","c","v","sk"],PVEC=["p","h","kpl","kpr","epl","epr"];
/* 네 점을 지나는 곡선. 자세마다 멈칫하지 않고 이어 가고, 정해 둔 값을 넘어가지 않는다. 맞는 순간에는 속도를 줄이지 않고 들어간다 */
const curve=(v0,v1,v2,v3,h0,h1,h2,r,hit,out,cr,wp)=>{const d=(v2-v1)/h1,a=h0?(v1-v0)/h0:d*.4,b=h2?(v3-v2)/h2:0,mk=cr?(p,q)=>(p+q)/2:(p,q)=>p*q<=0?0:2*p*q/(p+q);let m1=out?0:mk(a,d),m2=hit?d*(wp||1.5):mk(d,b);/* 채찍처럼: 처음은 느리게, 닿기 직전에 가장 빠르게 */if(hit&&wp&&Math.abs(m1)>Math.abs(d)*.55)m1=Math.sign(m1)*Math.abs(d)*.55;const r2=r*r,r3=r2*r;return(2*r3-3*r2+1)*v1+(r3-2*r2+r)*h1*m1+(3*r2-2*r3)*v2+(r3-r2)*h1*m2};
/* 1) 한 선수의 동작 줄에서 지금 자세 값을 읽는다 */
/* 몸통은 앞뒤 0.05초를 고르게 평균 낸 값이라 시작과 끝이 뚝 끊기지 않는다. 손발은 그대로여서 맞는 순간은 정확하다 */
const EVENS=[[-.05,1],[-.025,2],[.025,2],[.05,1]],EVENN=["x","a","b","y","t","pv","c","v"];
const evenPose=(tr,time,hits,i)=>{const o=poseAt(tr,time,hits,i);for(const n of EVENN)o[n]*=3;for(const n of["p","h"])o[n]=o[n].map(v=>v*3);for(const[d,w]of EVENS){const q=poseAt(tr,Math.max(0,time+d),hits,i);for(const n of EVENN)o[n]+=q[n]*w;for(const n of["p","h"])o[n]=o[n].map((v,k)=>v+q[n][k]*w)}for(const n of EVENN)o[n]/=9;for(const n of["p","h"])o[n]=o[n].map(v=>v/9);return o};
function pose(tr,time,hits,i){if(!tr.lag)return tr.calm?evenPose(tr,time,hits,i):poseAt(tr,time,hits,i);
 const D=tr.lp,at=l=>poseAt(tr,D?((time-l)%D+D)%D:Math.max(0,time-l),hits,i),o=at(0),q=at(TRAIL[0]),w=at(TRAIL[1]),f=at(TRAIL[2]);for(const n of["a","b","y"])o[n]=q[n];for(const n of["c","v","h"])o[n]=w[n];o.K=w.K;o.L=w.L;o.Kf=f.K;o.Lf=f.L;return o}
function poseAt(tr,time,hits,i){let k=0;while(k<tr.length-2&&time>=tr[k+1][0])k++;
 const A=tr[k],B=tr[k+1]||A,fx=q=>{q.epl=q.epl||q.ep;q.epr=q.epr||q.ep;q.kpl=q.kpl||q.kp;q.kpr=q.kpr||q.kp;return q},full=q=>q._f||(q._f=fx({...ST,...q[1],...q[2]})),a=full(A),b=full(B),is=q=>!tr.warp&&hits.some(h=>h[0]===q[0]),hitKey=is(B),/* 돌고 도는 동작은 끝에서도 멈칫하지 않는다 */ Z=tr[k-1]||(tr.lp?[tr.at(-2)[0]-tr.lp,tr.at(-2)[1],tr.at(-2)[2]]:0),N=tr[k+2]||(tr.lp?[tr[1][0]+tr.lp,tr[1][1],tr[1][2]]:0),r=B===A?0:Math.min(1,Math.max(0,(time-A[0])/(B[0]-A[0]))),e=hitKey?fast(r):ease(r),h1=B[0]-A[0]||1,h0=Z?A[0]-Z[0]:0,h2=N?N[0]-B[0]:0,z=Z?full(Z):a,n4=N?full(N):b,out=is(A),L=(v0,v1,v2,v3)=>B===A?v1:curve(v0,v1,v2,v3,h0,h1,h2,r,hitKey,out,tr.warp,tr.whip),/* 치는 순서: 골반이 먼저 끝나고 어깨, 마지막에 주먹 */LB=f=>hitKey?(v0,v1,v2,v3)=>curve(v0,v1,v2,v3,h0,h1,h2,Math.min(1,r*f),false,out):L,/* 넘어질 때: 바닥에 닿는 순간까지 빨라지다가 거기서 멎는다 */land=(T,f)=>T&&(B[0]===T||A[0]===T)?(v0,v1,v2,v3)=>B===A?v1:curve(v0,v1,v2,v3,h0,h1,h2,r,B[0]===T,A[0]===T,false):f,LP=land(tr.landP,LB(1.4)),LS=land(tr.landA,LB(1.3)),o={from:a,to:b,e,K:[z,a,b,n4],L,sk:0};
 if(tr.warp){/* 기록 속 주먹을 상대 머리로 당겨 가는 정도 */const W=tr.warp,q=time<W.h?(time/W.h-.3)/.7:time<W.h+.004?1:1-(time-W.h-.004)/(W.d-W.h)/.4,c=Math.min(1,Math.max(0,q));o.warp={...W,w:c*c*(3-2*c)}}
 if(tr.foot){const W=tr.foot,q=time<(W.up+W.dn)/2?1-(time-W.up)/.15:(time-W.dn+.15)/.15,c=Math.min(1,Math.max(0,q));o.foot={k:W.k,w:c*c*c*(c*(c*6-15)+10)}}
 for(const n of PNUM)o[n]=(n==="x"||n==="t"||n==="pv"?LP:LS)(z[n],a[n],b[n],n4[n]);for(const n of PVEC){const l=n==="p"?LP:n==="h"?LS:L;o[n]=a[n].map((v,i)=>l(z[n][i],v,b[n][i],n4[n][i]))}return o}
/* 2) 자세 값 두 개 → 관절. 동작이 바뀔 때는 관절이 아니라 자세 값의 차이를 줄여 간다 → 팔다리 길이가 언제나 그대로
   opt: body, souths, dmgs, gap 두 선수 사이 m, feet[i] 디딘 발 {l,r} (있으면 바닥에 고정), soft[i] {need,k,off}, bob */
const pinch=(v,a,b)=>v<a?a:v>b?b:v;
/* 발가락 뿌리가 바닥에 닿는 높이 y, 발목에서 거기까지 l (m), 힘 뺀 발의 각과 끝까지 펴고 젖힌 각 (rad), 디디고 버틸 때 더 젖혀지는 만큼 */
const KNE=[.066,.09] /* 꿇은 무릎과 발목의 높이 */;
const TOE={y:.036,l:.147,rest:.92,lo:.44,hi:1.72,bear:.3};
const HEEL=[.09,.063],heelOf=(b,l)=>{const v=Math.min(1,Math.max(0,(b/l-.27)/.39));return v*v*(3-2*v)};
/* 정강이가 앞으로 a(rad) 기울었을 때 뒤꿈치가 들려야 하는 각: 28도까지는 발바닥을 붙이고, 그 뒤로는 발목이 38도를 넘지 않게 */
const LIFT=a=>{const e=a-.49;return e>0?e*e/(e+.17):0},PIT0=Math.asin((ST.lf[1]-TOE.y)/TOE.l);
const wrapPi=v=>v-Math.round(v/(Math.PI*2))*Math.PI*2;
/* 발끝이 저절로 향하는 쪽 */
const toeWay=(J,c)=>{const q0=.25*(c==="l"?1:-1)*J.m+(c==="l"?Math.tan(Math.max(-1.45,Math.min(1.45,J.pv*.9)))*J.m:0);return V.nor([J.Fw[0]+J.Sw[0]*q0,0,J.Fw[2]+J.Sw[2]*q0])};
/* 디딘 발은 발볼이 바닥에 박혀 있다: 발바닥을 붙였을 때 발목에서 발볼까지 m, 발목이 y 높이일 때 발볼에서 뒤로 물러난 거리, 자세가 발을 이만큼 안에서 옮기면 디딘 채로 본다 */
const BALL=TOE.l*Math.cos(PIT0),backOf=y=>{const v=Math.max(-.2,Math.min(.862,(y-TOE.y)/TOE.l));return TOE.l*Math.sqrt(1-v*v)},STAY=.13;
/* 2-1) 두 몸은 서로 통과하지 못한다. 굵기는 실제 몸에서 잰 반지름 m: 몸통(양옆 두 줄), 목, 머리, 위팔, 아래팔, 허벅지, 정강이 */
const SOL={tor:.106,tw:.068,neck:.055,hed:.098,ua:.046,fa:.042,th:.078,sh:.05,skin:.008},C01=v=>v<0?0:v>1?1:v,NR=[0,0,0,0,0,1];
/* 두 선분에서 가장 가까운 곳: NR = [앞 선분의 자리, 뒤 선분의 자리, 떨어진 방향 x y z, 거리] */
const nearSeg=(a,b,c,d)=>{const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-c[0],vy=d[1]-c[1],vz=d[2]-c[2],wx=a[0]-c[0],wy=a[1]-c[1],wz=a[2]-c[2],A=ux*ux+uy*uy+uz*uz+1e-9,E=vx*vx+vy*vy+vz*vz+1e-9,B=ux*vx+uy*vy+uz*vz,q=ux*wx+uy*wy+uz*wz,f=vx*wx+vy*wy+vz*wz,D=A*E-B*B;
 let s=D>1e-7?C01((B*f-q*E)/D):.5,t=(B*s+f)/E;if(t<0){t=0;s=C01(-q/A)}else if(t>1){t=1;s=C01((B-q)/A)}
 const x=wx+ux*s-vx*t,y=wy+uy*s-vy*t,z=wz+uz*s-vz*t;NR[0]=s;NR[1]=t;NR[2]=x;NR[3]=y;NR[4]=z;return NR[5]=Math.sqrt(x*x+y*y+z*z)};
const torOf=J=>{const w=SOL.tw*(.5+.5*J.Q.rib),r=SOL.tor*(.45+.55*J.Q.rib),a=V.add(J.pel,J.u,-.02),b=V.add(J.che,J.u,-.03);return[[V.add(a,J.s,w),V.add(b,J.s,w),r],[V.add(a,J.s,-w),V.add(b,J.s,-w),r]]};
/* 밀린 만큼은 한 번에 튀지 않게, 빠르기까지 이어서 따라간다 */
const holdTo=(H,k,v,T)=>{if(!H)return v;const o=H[k];if(!o||H.dt==null){H[k]={x:[...v],v:[0,0,0]};return v}const w=2/T,x=w*H.dt,e=1/(1+x+.48*x*x+.235*x*x*x);for(let i=0;i<3;i++){const c=o.x[i]-v[i],m=(o.v[i]+w*c)*H.dt;o.v[i]=(o.v[i]-w*m)*e;o.x[i]=v[i]+(c+m)*e}return[...o.x]};
/* 팔꿈치 · 무릎이 향하는 쪽은 한 장 사이에 휙 뒤집히지 않는다. 팔다리가 도는 만큼은 같이 따라 돌고, 바닥에 막힌 쪽으로는 가지 않고 위로 돌아 넘어간다 */
const stay=(H,k,ik,R,E0,l1,l2,pole,lo,save,fw)=>{const r=ik(R,E0,l1,l2,pole,lo,fw);if(!H)return r;const[M,E]=r,d=V.nor(V.sub(E,R)),w=V.sub(M,R),c=V.dot(w,d),p=V.add(w,d,-c),h=V.len(p),o=H[k],flat=v=>V.nor(V.add(v,d,-V.dot(v,d))),turn=(u,v)=>Math.atan2(V.dot(V.cross(u,v),d),V.dot(u,v));let b=null;if(o){const x=V.cross(o.d,d),n=V.len(x);b=flat(n>1e-5?spin(o.q,V.mul(x,1/n),Math.atan2(n,V.dot(o.d,d))):o.q)}
 let q=h>.004?V.mul(p,1/h):b||flat(pole);if(b&&H.dt!=null){let a=turn(b,q);const U=V.add([0,1,0],d,-d[1]),y=V.len(U);if(y>.1&&R[1]+d[1]*c-h*y<lo){const u=V.mul(U,1/y);a=turn(u,q)-turn(u,b)}const m=13*H.dt;q=spin(b,d,Math.max(-m,Math.min(m,a*(1-Math.exp(-H.dt/.05)))))}
 const z=ik(R,E,l1,l2,q,lo,fw);if(save){const e=V.sub(z[0],R),f=V.add(e,d,-V.dot(e,d)),n=V.len(f);H[k]={q:n>.004?V.mul(f,1/n):q,d}}return z};
/* 몸통끼리: 위에 있는 쪽이 밀려 올라간다 */
function torsoApart(F,H,time){if(H){H.dt=H.on?Math.max(0,Math.min(.1,time-H.t)):null;H.t=time;H.on=1}
 const[A,B]=F,a=torOf(A),b=torOf(B),sum=[0,0,0];for(let it=0;it<3;it++){let big=0,v=null;for(const p of a)for(const q of b){const d=nearSeg(V.add(p[0],sum),V.add(p[1],sum),q[0],q[1]),pen=p[2]+q[2]-SOL.skin-d;if(pen>big){big=pen;const y=NR[3]+(A.che[1]+A.pel[1]>=B.che[1]+B.pel[1]?.03:-.03),l=Math.hypot(NR[2],y,NR[4])||1;v=[NR[2]/l,y/l,NR[4]/l]}}if(!v)break;for(let k=0;k<3;k++)sum[k]+=v[k]*big}
 const up=C01((A.che[1]+A.pel[1]-B.che[1]-B.pel[1])/.5+.5),L=V.len(sum),k=L>.24?.24/L:1;[[A,up*k],[B,-(1-up)*k]].forEach(([J,w],i)=>{const v=holdTo(H,"t"+i,V.mul(sum,w),.09);if(V.len(v)<1e-4)return;if(v[1]<0&&J.pel[1]+v[1]<.11)v[1]=Math.min(0,.11-J.pel[1]);for(const n of["pel","che","hed","neck","chest","belly","ls","rs","lhip","rhip"])J[n]=V.add(J[n],v);J.pelvis=J.pel;J.head=J.hed})}
/* 목: 그림에 나오는 머리와 목뼈의 각도를 가슴에서 재서 사람 범위 안에 둔다 (건강한 어른: 앞뒤 합쳐 130도, 옆으로 40도, 한쪽으로 돌림 78도).
   목뼈는 마디마다 고르게 휘므로 목은 머리가 기운 각의 절반쯤 기운다. 머리가 기울지 않은 채 목만 밀리는 것은 뒤로 3cm, 앞으로 5cm 남짓까지이고,
   그보다 더 밀리면 머리가 어깨에서 미끄러지는 대신 턱이 들린다. 많이 기운 고개는 덜 돌아간다 */
const NECK={back:1.15,fwd:1.02,side:.7,turn:1.3,low:.74,mid:.087,pull:.26,push:.47,slide:.29,nk:.075,hh:.2,hk:-.1034,len:.12};
const softTo=(x,m,a=.75)=>x<m*a?x:m*(a+(1-a)*Math.tanh((x/m-a)/(1-a)));
function neckFit(F){F.forEach(J=>{
  const N=NECK,D=V.dot,nor=V.nor,cu=J.cu,A=V.sub(J.rs,J.ls),s=nor(V.add(A,cu,-D(A,cu)));let f=V.cross(cu,s);if(D(f,J.cn)<0)f=V.mul(f,-1);
  const nb=V.add(V.add(V.lerp(J.ls,J.rs,.5),cu,.09),J.cn,-.012),hu=J.hu||nor(V.add(nor(V.sub(J.hed,nb)),J.u,.35)),d=nor(V.sub(V.add(J.hed,hu,-.05),nb)),f0=nor(V.add(J.hn,hu,-D(J.hn,hu)*.5)),u0=nor(V.add(hu,f0,-D(hu,f0)));
  const tip=v=>{const x=D(v,f),y=D(v,s),h=Math.hypot(x,y),a=Math.atan2(h,D(v,cu));return h<1e-6?[0,0]:[a*x/h,a*y/h]},bend=(v,[x,y])=>{const a=Math.hypot(x,y);return a<1e-6?v:spin(v,nor(V.cross(cu,V.add(V.mul(f,x),s,y))),a)};
  /* 그림에 나오는 머리 가운데 */ const base=(d,h,u)=>V.add(V.add(V.mul(d,N.nk),h,N.hh),u,N.hk),mid=(b,u)=>{const l=V.len(b);return V.add(V.add(nb,b,N.len*(.855+.16*Math.tanh((l/N.len-1.24)/.35))/l),u,.09)};
  const b0=base(d,hu,u0),h0=mid(b0,u0),off=V.sub(J.hed,h0),ol=V.len(off),put=c=>{J.hed=J.head=V.add(c,off,ol>1e-6?softTo(ol,.07,.6)/ol:1)},T=tip(u0),B=tip(b0),t0=Math.atan2(D(f0,bend(s,T)),D(f0,bend(f,T)));
  /* 목만 밀린 만큼 */ const q=[B[0]-T[0]*.5-N.mid,B[1]-T[1]*.5],e0=Math.hypot(q[0]/(q[0]<0?N.pull:N.push),q[1]/N.slide),k=e0>1e-6?softTo(e0,1,.7)/e0:1,T1=[T[0]+q[0]*(1-k)*.5,T[1]+q[1]*(1-k)*.5];
  const g0=Math.hypot(T1[0]/(T1[0]<0?N.back:N.fwd),T1[1]/N.side),g=softTo(g0,1),z=g0>1e-6?g/g0:1;T1[0]*=z;T1[1]*=z;
  const B1=[T1[0]*.5+q[0]*k+N.mid,T1[1]*.5+q[1]*k],lm=N.low+(N.turn-N.low)*Math.sqrt(1-g*g),t=Math.sign(t0)*softTo(Math.abs(t0),lm,.88),x=(Math.hypot(T1[0]-T[0],T1[1]-T[1])+Math.hypot(B1[0]-B[0],B1[1]-B[1])+Math.abs(t-t0))/.12;J.hu=hu;J.nd=d;if(x<1e-3)return put(h0);
  const m=x<1?x*x*(3-2*x):1,U=bend(cu,T1),H=nor(V.add(V.mul(bend(f,T1),Math.cos(t)),bend(s,T1),Math.sin(t))),c=bend(cu,B1),K=N.hh+N.hk,cU=D(c,U),l=K*cU+Math.sqrt(Math.max(0,K*K*(cU*cU-1)+N.nk*N.nk)),d1=nor(V.add(V.mul(c,l),U,-K));
  J.hu=nor(V.lerp(hu,U,m));J.hn=nor(V.lerp(J.hn,H,m));J.nd=nor(V.lerp(d,d1,m));{const f2=nor(V.add(J.hn,J.hu,-D(J.hn,J.hu)*.5)),u2=nor(V.add(J.hu,f2,-D(J.hu,f2)));put(mid(base(J.nd,J.hu,u2),u2))}})}
/* 고개: 목이 돌아가는 만큼 상대 얼굴을 본다. 등 뒤에 있으면 억지로 돌리지 않는다 */
const spin=(v,k,a)=>{const c=Math.cos(a),s=Math.sin(a),d=V.dot(k,v)*(1-c),x=V.cross(k,v);return[v[0]*c+x[0]*s+k[0]*d,v[1]*c+x[1]*s+k[1]*d,v[2]*c+x[2]*s+k[2]*d]};
function lookAt(F,W){const E=F.map(J=>V.add(J.hed,J.hn,.04));F.forEach((J,i)=>{const w=W[i];if(!w||w<.01)return;const nek=V.add(V.add(J.che,J.u,.07),J.n,-.012),up=V.nor(V.add(V.nor(V.sub(J.hed,nek)),J.u,.35)),g=V.nor(V.sub(E[1-i],J.hed)),c=Math.max(-1,Math.min(1,V.dot(J.hn,g))),th=Math.acos(c),ax=V.cross(J.hn,g),l=V.len(ax);if(l<1e-4)return;
  const far=C01((2.55-th)/.75),a=Math.min(th,1.05+.12*C01(th-1.05))*far*far*(3-2*far)*w,k=V.mul(ax,1/l);J.hu=spin(up,k,a*.82);J.hn=spin(J.hn,k,a);J.hed=J.head=V.add(nek,spin(V.sub(J.hed,nek),k,a*.5))})}
/* 팔다리와 머리: 닿으면 겉에서 멈춘다. 허리와 어깨는 그대로 두고 무릎 · 팔꿈치 · 손발이 비켜 간다 */
function limbApart(F,ik,H,time,toe){
 const L=[],Z=()=>[0,0,0];F.forEach((J,i)=>{const g=.4+.6*J.Q.g;for(const c of["l","r"]){const sd=V.mul(J.s,(c==="l"?1:-1)*J.m);L.push({J,i,c,arm:1,R:J[c+"s"],M:J[c+"e"],E:J[c+"h"],l1:LEN.ua*J.Q.arm,l2:LEN.fa*J.Q.arm,r1:SOL.ua*g,r2:SOL.fa*g,lo:.055,x:.075,sd,w:J[c+"hw"]||0},{J,i,c,arm:0,R:J[c+"hip"],M:J[c+"k"],E:J[c+"f"],l1:LEN.th*J.Q.leg,l2:LEN.sh*J.Q.leg,r1:SOL.th*g,r2:SOL.sh*g,lo:.065,x:.05,sd})}});
 /* 앞 장에서 비켜난 만큼에서 이어 시작한다. 닿는 데가 없으면 제자리로 풀린다 */
 for(const l of L){l.M0=l.M;l.E0=l.E;l.dm=Z();l.de=Z();l.k=l.i+l.c+(l.arm?"a":"f");const o=l.o=H&&H.dt!=null&&H[l.k];if(o){const f=Math.exp(-H.dt/.13);[l.M,l.E]=bend(ik,l,V.add(l.M,o.m,f),V.add(l.E,o.e,f))}}
 const T=F.map(torOf),hd=F.map(J=>[...J.hed]),h0=hd.map(h=>[...h]);
 const tip=l=>{const d=V.nor(V.sub(l.E,l.M));return V.add(l.E,d,l.x)},put=(o,x,y,z,k)=>{o[0]+=x*k;o[1]+=y*k;o[2]+=z*k},
  /* 한 마디(root→mid, mid→end)를 v 쪽으로 k 만큼 */
  shove=(l,seg,s,x,y,z,k)=>{if(seg){const e=C01(s*(1+l.x/l.l2)),m=1-e,q=k/(m*m+e*e);put(l.dm,x,y,z,q*m);put(l.de,x,y,z,q*e)}else if(s>.12)put(l.dm,x,y,z,Math.min(2.2,1/s)*k)};
 for(let it=0;it<5;it++){
  for(const l of L){const o=1-l.i,tp=tip(l);for(const sg of[0,1]){const a=sg?l.M:l.R,b=sg?tp:l.M,r=sg?l.r2:l.r1;
    /* 상대 몸통 · 목 · 머리 */const hit=(p,q,rr,k)=>{const d=nearSeg(a,b,p,q),pen=r+rr-SOL.skin-d;if(pen<=0)return;/* 몸 한가운데를 지나면 제 쪽 옆으로 비킨다 */const bs=.05*C01(pen/.08),x=NR[2]+l.sd[0]*bs,y=NR[3]+l.sd[1]*bs+(l.arm?.01:.02)*C01(pen/.08),z=NR[4]+l.sd[2]*bs,n=Math.hypot(x,y,z)||1;shove(l,sg,NR[0],x/n,y/n,z/n,pen*k)};
    for(const t of T[o])hit(t[0],t[1],t[2],.8);hit(V.add(F[o].che,F[o].u,.08),hd[o],SOL.neck,.8);hit(hd[o],hd[o],SOL.hed,.8)}}
  /* 팔다리끼리는 반씩 */
  for(const l of L)if(!l.i)for(const m of L)if(m.i){const lt=tip(l),mt=tip(m);for(const s1 of[0,1])for(const s2 of[0,1]){const d=nearSeg(s1?l.M:l.R,s1?lt:l.M,s2?m.M:m.R,s2?mt:m.M),pen=(s1?l.r2:l.r1)+(s2?m.r2:m.r1)-SOL.skin-d;if(pen<=0)continue;const n=d||1,x=NR[2]/n,y=NR[3]/n,z=NR[4]/n,w=l.arm===m.arm?.5:l.arm?.8:.2,s=NR[0],t=NR[1];shove(l,s1,s,x,y,z,pen*w*.8);shove(m,s2,t,-x,-y,-z,pen*(1-w)*.8)}}
  /* 머리끼리, 머리와 몸통 */
  const hh=V.sub(hd[0],hd[1]),D=V.len(hh)||1,pn=SOL.hed*2-.02-D;if(pn>0){hd[0]=V.add(hd[0],hh,pn*.5/D);hd[1]=V.add(hd[1],hh,-pn*.5/D)}for(const i of[0,1])for(const t of T[1-i]){const d=nearSeg(hd[i],hd[i],t[0],t[1]),p=SOL.hed+t[2]-.015-d;if(p>0){const n=d||1;hd[i]=V.add(hd[i],[NR[2]/n,NR[3]/n,NR[4]/n],p*.8)}}
  for(const l of L){if(!l.dm[0]&&!l.de[0]&&!l.dm[1]&&!l.de[1]&&!l.dm[2]&&!l.de[2])continue;const E=V.add(l.E,l.de),M=V.add(l.M,l.dm);E[1]=Math.max(.06,E[1]);l.dm=Z();l.de=Z();[l.M,l.E]=bend(ik,l,M,E)}}
 for(const l of L){const o=l.o,mx=H&&H.dt!=null?3.2*H.dt:9,go=(v,p,m)=>{const n=V.len(v);if(n>m)v=V.mul(v,m/n);if(!o)return v;const d=V.sub(v,p),q=V.len(d);return q>mx?V.add(p,d,mx/q):v},e=go(V.sub(l.E,l.E0),o&&o.e,.3),m=go(V.sub(l.M,l.M0),o&&o.m,.34);if(H)H[l.k]={e,m};const E=V.add(l.E0,e),M=V.add(l.M0,m);E[1]=Math.max(.06,E[1]);const d=V.nor(V.sub(E,l.R)),w=V.sub(M,l.R),p=V.add(w,d,-V.dot(w,d));[l.M,l.E]=stay(H,l.k+"q",ik,l.R,E,l.l1,l.l2,V.len(p)>.004?V.nor(p):l.sd,l.lo,1,l.w);const[x,y]=l.arm?["e","h"]:["k","f"];l.J[l.c+x]=l.M;l.J[l.c+y]=l.E;if(!l.arm)toe(l.J,l.c)}
 F.forEach((J,i)=>{const v=holdTo(H,"h"+i,V.sub(hd[i],h0[i]),.07),n=V.len(v),k=n>.1?.1/n:1;J.hed=J.head=V.add(J.hed,v,k)})}
/* 무릎(팔꿈치)이 M 쪽으로 오게 두 마디를 다시 접는다 */
const bend=(ik,l,M,E)=>{const d=V.nor(V.sub(E,l.R)),w=V.sub(M,l.R),p=V.add(w,d,-V.dot(w,d));return ik(l.R,E,l.l1,l.l2,V.len(p)>.004?V.nor(p):l.sd,l.lo,l.w)};
function build(PP,time,opt={}){
 const gap=opt.gap??1,F=PP.map((p0,i)=>{
  const Q=opt.body?.[i]||BODY["보통"],m=opt.souths?.[i]?-1:1,d=i?-1:1,dm=opt.dmgs?opt.dmgs[i]||0:0,q={sk:0,...p0},soft=opt.soft?.[i];
  if(soft){if(soft.need){const O=soft.last;soft.off={};for(const n of PNUM)soft.off[n]=n==="t"?wrapPi(O[n]-q[n]):O[n]-q[n];for(const n of PVEC)soft.off[n]=V.sub(O[n],q[n]);soft.off.x+=d*(O.root-d*(-gap*.5));/* 디딘 발에 맞춰 낮춰 둔 골반 높이도 이어받는다: 붙는 순간 몸이 솟지 않게 */if(O.low&&!opt.feet?.[i])soft.off.p=V.add(soft.off.p,[0,-1,0],O.low)}
   if(soft.off){/* 몸통은 손발보다 천천히 이어 붙인다 */const kt=soft.kt??soft.k,kw=soft.kvt??soft.kv;for(const n of PNUM)q[n]+=soft.off[n]*kt;for(const n of PVEC)q[n]=V.add(q[n],soft.off[n],kt);const W=soft.vel;if(W&&kw){for(const n of PNUM)q[n]+=W[n]*kw;for(const n of PVEC)q[n]=V.add(q[n],W[n],kw)}}}
  let{x,a:aa,b:bb,t}=q,p=q.p;const raw={x,a:aa,b:bb,y:q.y,t,pv:q.pv,c:q.c,v:q.v,sk:q.sk,p:[...p],h:q.h,kpl:q.kpl,kpr:q.kpr,epl:q.epl,epr:q.epr,root:d*(-gap*.5)};
  const up=Math.min(1,Math.max(0,(p[1]-.55)/.2));p=[p[0],p[1]*(1+(Q.leg-1)*up),p[2]];x-=(Q.arm-1)*(Q.arm<1?1.2:.42)*up;
  const ai=opt.bob&&opt.bob[i]||opt.bob,[ak,af,ah]=Array.isArray(ai)?ai:[ai??1,5.2,i*1.7],idle=up*Math.sin(time*af+ah)*.012*ak;p=[p[0]-.1*dm*up,p[1]+idle-.045*dm*up,p[2]];
  if(dm&&up){const w=Math.max(0,Math.sin(time*Math.PI*2/1.2+.6));p[1]-=.045*dm*w;aa+=.1*dm*w;bb-=.09*dm*w}
  const f0=[d,0,0],s0=[0,0,-d],tt=t*m,Fw=V.add(V.mul(f0,Math.cos(tt)),s0,Math.sin(tt)),Sw=V.add(V.mul(s0,Math.cos(tt)),f0,-Math.sin(tt)),U=[0,1,0];
  let DN=0;const root=[d*(-gap*.5+x),0,0],g=q=>V.add(V.add(V.add(root,Fw,q[0]),U,q[1]),Sw,q[2]*m);
  const u=V.nor(V.add(V.add(V.mul(U,Math.cos(aa)*Math.cos(bb)),Fw,Math.sin(aa)),Sw,Math.sin(bb)*m)),n=V.nor(V.cross(Sw,u)),s=V.cross(u,n);
  /* 허리는 통짜가 아니다. 숙이면 등이 말리고 젖히면 펴지며, 골반(pu)과 가슴(cu)이 나눠 기울어 그 사이가 활처럼 휜다. 깊이 숙일 때는 허리가 아니라 엉덩이가 접힌다: 골반이 상체를 따라 기울고, 허리가 접히는 양(동작 + 저절로 + 출렁임)은 몸을 세우고 있을 때 24도를 넘지 않는다. 머리는 서 있을 때 그대로, 바닥에서는 가슴을 따라간다 */
  const fl=opt.flex?.[i],wk=Math.max(up,C01((u[1]-.3)/.45)),wl=1.5-1.08*wk,w0=q.c+up*(.1+.5*pinch(aa,-.5,.24)+.12*pinch(aa-.24,0,.7))+(fl?fl.c:0),cf=(w0>0?wl*Math.tanh(w0/wl):Math.max(w0,-.9))/2,hf=w0>0?cf*(1-.36*wk):cf,kf=cf*2-hf,cs=pinch(q.v+bb*.6*up+(fl?fl.s:0),-.8,.8)/2*m,tip=(k,a)=>{const b=cs*k,U1=V.add(V.mul(u,Math.cos(a)),n,Math.sin(a)),N1=V.add(V.mul(n,Math.cos(a)),u,-Math.sin(a)),U2=V.add(V.mul(U1,Math.cos(b)),s,Math.sin(b));return[U2,N1,V.cross(U2,N1)]},[cu,cn,cS]=tip(1,kf),[pu,pn,pS]=tip(-1,-hf),[hu,hb,hS]=tip((1-up)*.75,cf*(1-up)*.75);
  /* 디딘 발에 다리가 닿도록 골반을 낮춤 */
  const FT0=opt.feet?.[i],HL={l:0,r:0};if(FT0&&up){let dn=0;for(const c of["l","r"]){if(FT0[c].free)continue;const wf=v=>v.w?v.w:v,A=wf(p0.from[c+"f"]),B=wf(p0.to[c+"f"]);if(!A.length&&!B.length)continue;const wt=A.length&&B.length?1:A.length?1-p0.e:p0.e,b0=ST[c+"f"],o=V.lerp(A.length?A:B,B.length?B:A,p0.e),P=FT0[c].fix||FT0[c].dir&&!FT0[c].sw&&Math.hypot(o[0]-b0[0],o[2]-b0[2])<STAY?FT0[c]:V.add(V.add(FT0[c],Fw,o[0]-b0[0]),Sw,(o[2]-b0[2])*m),sg=(c==="l"?1:-1)*m,H=V.add(g(p),Sw,LEN.hw*sg*.95),D0=Math.hypot(H[0]-P[0],H[2]-P[2]),hl=HL[c]=wt*heelOf((H[0]-P[0])*d,Q.leg)*(FT0[c].hw??1),D=Math.max(0,D0-HEEL[1]*hl),R=(LEN.th+LEN.sh)*Q.leg*.98,mx=Math.sqrt(Math.max(.04,R*R-D*D))+Math.max(P[1]+o[1]-b0[1],b0[1]+HEEL[0]*hl);dn=Math.max(dn,(g(p)[1]-mx)*wt*(FT0[c].ld??1))}DN=Math.min(.3,dn);{const w=(opt.dn?opt.dn[i]:DN)*up;p=[p[0],p[1]-w,p[2]];raw.low=w}}
  const y=q.y*m,sn=V.add(V.mul(s,Math.cos(y)),n,Math.sin(y)),nn=V.cross(sn,u),/* 골반이 어깨보다 먼저 돈다 */hy=y*.35+(fl?fl.y*m:0),hs=V.add(V.mul(pS,Math.cos(hy)),pn,Math.sin(hy)),sh=V.add(V.mul(cS,Math.cos(y)),cn,Math.sin(y));
  const pel=g(p),che=V.add(pel,u,LEN.spine*Q.tor*(1-(cf*cf+cs*cs)/6)),h=q.h,sk=q.sk||0,hed=V.add(V.add(V.add(che,hu,.245-.055*sk),hb,.035+h[0]+.045*sk),hS,h[1]*m);
  const J={i,d,m,pel,che,hed,hu0:hu,hb,hS,u,n,s,sn,nn,Fw,Sw,neck:V.add(che,u,.1),cu,cn,pu,chest:V.add(V.add(che,cu,-.06),cn,.1),belly:V.add(V.add(pel,u,.2),n,.11-.115*cf),pelvis:pel,head:hed};
  J.ls=V.add(V.add(che,sh,LEN.sw*Q.sho*m),cu,-.02-.035*sk);J.rs=V.add(V.add(che,sh,-LEN.sw*Q.sho*m),cu,-.02-.035*sk);J.lhip=V.add(pel,hs,LEN.hw*m);J.rhip=V.add(pel,hs,-LEN.hw*m);
  const tq=Math.min(1,Math.max(0,(Math.abs(t)-1.2)/1.2)),th=tt*(.25+.75*tq*tq*(3-2*tq)),Sh=V.add(V.mul(s0,Math.cos(th)),f0,-Math.sin(th)),nh=V.nor(V.cross(Sh,hu));/* 몸이 돌아도 눈은 상대를 봄 */J.hn=V.nor(V.add(V.add(nh,hu,-.1-.22*sk),s,h[1]*2*m));
  J.HL=HL;J.g=g;J.a=p0.from;J.b=p0.to;J.e=p0.e;J.kpl=q.kpl;J.kpr=q.kpr;J.epl=q.epl;J.epr=q.epr;J.DN=DN;J.K=p0.K;J.wp=p0.warp;J.fw=p0.foot;J.L=p0.L;J.Kf=p0.KF||p0.Kf||p0.K;J.Lf=p0.LF||p0.Lf||p0.L;J.pv=q.pv;J.dm=dm*up;J.dmg=dm;J.Q=Q;J.raw=raw;J.up=up;J.soft=soft;J.miss=p0.miss;return J});F.top=0;
 const ik=(A,B,l1,l2,pole,lo0,w=0)=>{let D=V.sub(B,A),L=V.len(D)||.001;/* 팔다리는 다 펴지기 직전부터 천천히 펴진다: 무릎과 팔꿈치가 톡 튀지 않게 */const R=(l1+l2)*.995,S1=R*(.95+.048*w);if(L>S1){const n=S1+(R-S1)*(1-Math.exp((S1-L)/(R-S1)));D=V.mul(D,n/L);L=n}const lo=Math.abs(l1-l2)+.12;if(L<lo){D=V.mul(D,lo/L);L=lo}
  const dir=V.mul(D,1/L),c=(l1*l1+L*L-l2*l2)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-c*c)),q=V.nor(V.add(pole,dir,-V.dot(pole,dir)));
  /* 무릎과 팔꿈치가 바닥 아래로 가면 길이는 그대로 두고 꺾이는 쪽을 위로 돌림 */
  let Q=q;const Y=[-dir[0]*dir[1],1-dir[1]*dir[1],-dir[2]*dir[1]],yl=V.len(Y);if(yl>.05&&h>.01){const Yn=V.mul(Y,1/yl),s=Math.min(1,(lo0-A[1]-dir[1]*c)/(h*yl)),k=V.dot(q,Yn);if(k<s){const W=V.nor(V.add(q,Yn,-k));Q=V.add(V.mul(Yn,s),W,Math.sqrt(Math.max(0,1-s*s)))}}
  return[V.add(V.add(A,dir,c),Q,h),V.add(A,D)]};
 if(opt.solid)torsoApart(F,opt.hold,time);if(opt.face)lookAt(F,opt.face);if(opt.turn)F.forEach((J,i)=>{const r=opt.turn[i];/* 맞은 얼굴은 주먹이 간 쪽으로 돌아간다 */if(r&&J.hu&&J.hn)J.hn=spin(J.hn,J.hu,Math.max(-1.15,Math.min(1.15,r)))});
 if(opt.nk)F.forEach((J,i)=>{const q=opt.nk[i];if(!q||!J.hn)return;/* 맞은 고개: [뒤로, 왼쪽으로, 돌아간 각]. 목 뿌리를 축으로 */const cl=(v,m)=>Math.max(-m,Math.min(m,v)),B=V.add(J.che,J.u,.09),R=v=>spin(spin(spin(v,J.u,cl(q[2],1.1)),J.s,-cl(q[0],.95)),J.n,-cl(q[1],.6)),w=V.sub(J.hed,B);J.hu=R(J.hu||V.nor(V.add(V.nor(w),J.u,.35)));J.hn=R(J.hn);J.hed=J.head=V.add(B,R(w))});neckFit(F);
 /* 발: 정강이와 발이 이루는 각 φ (서 있을 때 75도, 발끝을 펴면 작아짐)를 사람이 꺾이는 만큼 안에 둔다. 발등은 언제나 정강이 앞쪽
    공중에서는 힘을 뺀 발, 바닥에 닿으면 발바닥이나 발등이 바닥에 놓이는 쪽으로 돌린다. 무릎을 꿇으면 발등이 바닥에 닿는다 */
 const leanOn=(sh,fl)=>Math.atan2(-(sh[0]*fl[0]+sh[2]*fl[2]),Math.max(.05,-sh[1]));
 const toe=(J,c,FT)=>{const kp=J[c+"kp"],K=J[c+"k"],A=J[c+"f"],sh=V.nor(V.sub(A,K)),flat=(v,l)=>{const m=V.len([v[0],0,v[2]]);return m>.02?[v[0]*l/m,0,v[2]*l/m]:0};
   J[c+"knee"]=K;J[c+"calf"]=V.lerp(K,A,.55);
   const fl=FT&&FT[c].dir&&!FT[c].free?FT[c].dir:toeWay(J,c),low=(A[1]-TOE.y)/TOE.l;
   /* 정강이 앞쪽: 무릎이 접혀 있으면 무릎이 나온 쪽, 펴져 있으면 무릎이 향할 쪽 */
   const y1=V.nor(V.sub(K,J[c+"hip"])),w=V.add(y1,sh,-V.dot(y1,sh)),wl=V.len(w),k0=V.nor(V.add(kp,sh,-V.dot(kp,sh))),bk=C01((wl-.12)/.25),fr=wl>.12?V.nor(V.add(V.lerp(k0,V.mul(w,1/wl),bk),sh,0)):k0;
   let td;if(FT&&!FT[c].free&&(J.up||FT[c].dir)&&A[1]<.3&&(J.on?.[c]??1)>.3){/* 디딘 발은 뒤꿈치가 들려도 발끝이 바닥에 붙어 있다 */const hl=HEEL[0]*(J.HL[c]||0),y=Math.min(.862,Math.max(0,FT[c].dir&&!FT[c].sw&&A[1]<.17?(A[1]-TOE.y)/TOE.l:(ST.lf[1]-TOE.y+hl+(A[1]-ST.lf[1]-hl)*(.8-.6*(FT[c].sk||0)))/TOE.l,Math.sin(Math.min(1.04,PIT0+LIFT(leanOn(sh,fl))))));td=V.add(V.mul(fl,Math.sqrt(1-y*y)),[0,-1,0],y)}
   else{const X=sh[1],Y=fr[1],R=Math.hypot(X,Y);const pr=opt.tuck?C01((K[1]-.15)/.06)*C01((J.pel[1]-.4)/.08):0;let f=J.ft?.[c]??TOE.rest+(1.62-TOE.rest)*pr*C01((.28-A[1])/.06);const lo=TOE.lo,hi=TOE.hi+TOE.bear*C01((.13-A[1])/.05);
    /* 발끝이 바닥 아래로 가는 각의 범위 (m-h ~ m+h) 에 들면 가까운 쪽 끝으로 */
    if(R>.02&&low<R){const m=Math.atan2(-Y,-X),h=Math.acos(Math.max(-1,low/R)),e=wrapPi(f-m);if(Math.abs(e)<h){const a=wrapPi(m-h),b=wrapPi(m+h),far=v=>Math.max(0,lo-v,v-hi);f=far(b)<far(a)-.02+pr*.4||Math.abs(far(b)-far(a))<=.02&&Math.abs(b-f)<Math.abs(a-f)?b:a}}
    f=Math.max(lo,Math.min(hi,f));const H=opt.solid&&opt.hold,k=J.i+c+"toe";if(H){const o=H[k];if(o!=null&&H.dt!=null){const mx=9*H.dt;f=o+Math.max(-mx,Math.min(mx,f-o))}H[k]=f}
    td=V.add(V.mul(sh,Math.cos(f)),fr,Math.sin(f))}
   /* 차는 발: 바닥에 가까울수록 발끝이 디딜 때의 쪽으로 돌아온다 */if(FT&&FT[c].aw!=null&&FT[c].dir&&!opt.solid){const w=FT[c].aw*C01((A[1]-.1)/.34),e=w*w*(3-2*w),y=Math.min(.862,Math.max(0,low)),fl=FT[c].dir;if(e<1)td=V.nor(V.add(V.mul(td,e),V.add(V.mul(fl,Math.sqrt(1-y*y)),[0,-1,0],y),1-e))}
   /* 그래도 바닥에 묻히면 바닥 위로 */
   if(td[1]<-low){const y=Math.max(-.97,Math.min(.6,-low)),h=flat(td,Math.sqrt(1-y*y))||V.mul(fl,Math.sqrt(1-y*y));td=[h[0],y,h[2]]}
   J[c+"t"]=V.add(A,td,.17)};
 /* 무릎 꿇기 {k: [앞, 왼쪽], b: 발이 안쪽으로 모이는 각}. 무릎은 그 자리 바닥에, 정강이는 뒤로 눕고 발등이 바닥에 닿는다. 골반 높이에 맞춰 허벅지 길이만큼 떨어진다 → [발, 무릎] */
 const kneel=(J,c,q)=>{const sg=(c==="l"?1:-1)*J.m,H=J[c+"hip"],l1=LEN.th*J.Q.leg,l2=LEN.sh*J.Q.leg,g=J.g([q.k[0],0,q.k[1]]),dy=Math.min(l1*.97,H[1]-KNE[0]),r=Math.sqrt(l1*l1-dy*dy),x=g[0]-H[0],z=g[2]-H[2],l=Math.hypot(x,z)||.01,K=[H[0]+x*r/l,H[1]-dy,H[2]+z*r/l],b=q.b??.22,up=KNE[1]-K[1],s=Math.sqrt(Math.max(.01,l2*l2-up*up));return[V.add(V.add([K[0],KNE[1],K[2]],J.Fw,-s*Math.cos(b)),J.Sw,-s*Math.sin(b)*sg),K]};
 for(let pass=0;pass<2;pass++)F.forEach((J,i)=>{const O=F[1-i],soft=J.soft,FT=opt.feet?.[i];
  const mixS=(key,v)=>{if(!soft)return v;if(soft.need){soft.off[key]=V.sub(soft.last[key],v)}if(!soft.off?.[key])return v;v=V.add(v,soft.off[key],soft.k);return soft.vel?.[key]&&soft.kv?V.add(v,soft.vel[key],soft.kv):v};
  const res=(q,ch,c)=>{if(q.t){const P=O[q.x&&J.m!==O.m?(q.t[0]==="l"?"r":"l")+q.t.slice(1):q.t]||O.pel,z=J.miss||[0,0,0];return V.add(V.add(V.add(P,J.Fw,q.o[0]+z[0]),[0,1,0],q.o[1]+z[1]),J.Sw,(q.o[2]+z[2])*J.m)}if(q.g)return J.g(q.g);if(q.k)return kneel(J,c,q)[0];if(q.w){const B=ST[c+"f"],P=FT?FT[c]:J.g(B),f0=[J.d,0,0],s0=[0,0,-J.d];return V.add(V.add(V.add(P,f0,q.w[0]-B[0]),[0,1,0],q.w[1]-B[1]),s0,(q.w[2]-B[2])*J.m)}
   if(ch)return V.add(V.add(V.add(J.che,J.nn,q[0]*.6*J.Q.arm),J.n,q[0]*.4*J.Q.arm).map((v,k)=>v+J.u[k]*q[1]),J.s,q[2]*J.m);
   /* 디딘 발이 있으면 그 자리에서, 기본 자세와 다른 만큼만 움직임 */
   if(FT){const B=ST[c+"f"],P=FT[c];if(P.fix)return[P[0],P[1]+q[1]-B[1],P[2]];return V.add(V.add(V.add(P,J.Fw,q[0]-B[0]),[0,1,0],q[1]-B[1]),J.Sw,(q[2]-B[2])*J.m)}return J.g(q)};
  for(const c of["l","r"]){const sg=(c==="l"?1:-1)*J.m;
   const mix4=(n,ch,cc)=>{const K=ch?J.K:J.Kf,L=ch?J.L:J.Lf,R=K.map((q,x)=>x&&q===K[x-1]?0:res(q[n],ch,cc));for(let x=1;x<4;x++)R[x]=R[x]||R[x-1];return R[1].map((v,x)=>L(R[0][x],v,R[2][x],R[3][x]))};let hT=mix4(c+"h",1);if(J.wp&&J.wp.k===c+"h"&&J.wp.w)hT=V.add(hT,V.sub(res(J.wp.at,1),res(J.wp.from,1)),J.wp.w);hT=mixS(c+"h",hT);hT=[hT[0],Math.max(.06,hT[1]),hT[2]];J[c+"hT"]=hT;
   /* 손이 자기 가슴을 뚫지 않게 앞으로 밀어냄 */
   {const w=V.sub(hT,V.add(J.che,J.u,-.12)),f=V.dot(w,J.n),up=V.dot(w,J.u),sd=V.dot(w,J.s),R=.14*J.Q.rib+.04,ss=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)};if(Math.abs(sd)<R){const pen=Math.sqrt(R*R-sd*sd)-f,w=ss((.26-Math.abs(up))/.14)*ss((f+R)/(R*.8))*ss((2-Math.abs(J.raw.t))/.6);if(pen>0)hT=V.add(hT,J.n,pen*w)}}
   /* 바닥에서는 손이 제 어깨를 뚫고 지나가지 않고 바깥으로 돌아간다 */
   if(opt.solid){const S0=J[c+"s"],w=V.sub(hT,S0),l=V.len(w),R=.3*J.Q.arm;if(l<R){const k=1-l/R,o=V.nor(V.add(V.add(V.mul(J.s,sg),J.n,.7),J.u,-.35));hT=V.add(hT,o,R*k*k*(3-2*k))}}
   /* 팔을 뻗으면 어깨뼈가 같이 나간다: 어깨가 목표 쪽으로 5cm 남짓 따라가며 턱을 가린다 */
   if(!opt.solid&&J.up){const S0=J["s0"+c]||(J["s0"+c]=J[c+"s"]),D=V.sub(hT,S0),l=V.len(D)||1,e=C01((l/((LEN.ua+LEN.fa)*J.Q.arm)-.72)/.3),k=e*e*(3-2*e)*.055*J.up;J[c+"s"]=V.add(V.add(S0,D,k/l),J.cu,k*.5)}
   const ad=V.nor(V.sub(hT,J[c+"s"])),EP=J["ep"+c],e0=V.add(V.mul(J.u,EP[1]),J.s,EP[2]*sg),wx=V.cross(J.n,ad),cx=V.cross(wx,e0),ep=V.add(V.add(V.add(e0,cx),V.cross(wx,cx),1/Math.max(.12,1+V.dot(J.n,ad))),J.n,EP[0]);J[c+"eq"]=ep;/* 꺾여서 쭉 펴진 팔 (st) */const hw=J[c+"hw"]=(J.a[c+"h"].st||0)*(1-J.e)+(J.b[c+"h"].st||0)*J.e;[J[c+"e"],J[c+"h"]]=stay(opt.solid&&opt.hold,i+c+"A",ik,J[c+"s"],hT,LEN.ua*J.Q.arm,LEN.fa*J.Q.arm,ep,.055,pass,hw);
   let fT=mix4(c+"f",0,c);if(J.wp&&J.wp.k===c+"f"&&J.wp.w)fT=V.add(fT,V.sub(res(J.wp.at,0,c),res(J.wp.from,0,c)),J.wp.w);if(FT&&J.fw&&J.fw.k===c+"f"&&J.fw.w){/* 떼는 발과 디디는 발은 바닥의 그 자리에서 이어진다 */const P=FT[c],w=J.fw.w;fT=[fT[0]+(P[0]-fT[0])*w,fT[1],fT[2]+(P[2]-fT[2])*w]}const fd=FT&&FT[c].dir||toeWay(J,c);if(J.HL[c]){const h=J.HL[c];fT=[fT[0]+fd[0]*HEEL[1]*h,Math.max(fT[1],ST[c+"f"][1]+HEEL[0]*h),fT[2]+fd[2]*HEEL[1]*h]}
   /* 디딘 발: 뒤꿈치를 들어도 발볼은 그 자리 */
   if(FT&&FT[c].dir&&!FT[c].free){const B=ST[c+"f"],pl=q=>q.w||Array.isArray(q)&&Math.hypot(q[0]-B[0],q[2]-B[2])<STAY?1:0,w=pl(J.a[c+"f"])*(1-J.e)+pl(J.b[c+"f"])*J.e;(J.on||={})[c]=w;if(w){const at=q=>q.w?res(q,0,c):FT[c],P=V.lerp(at(J.a[c+"f"]),at(J.b[c+"f"]),J.e),k=backOf(fT[1]);fT=V.lerp(fT,[P[0]+fd[0]*(BALL-k),fT[1],P[2]+fd[2]*(BALL-k)],w)}}
   /* 붙어 섰을 때 디딘 발: 바닥의 그 자리에 두고, 옮길 때만 떼었다 놓는다 */
   J[c+"f0"]=fT;{const pn=opt.pin?.[i]?.[c];if(pn&&pn.w>.001)fT=V.lerp(fT,[pn.p[0],fT[1]+pn.y,pn.p[2]],pn.w)}
   fT=mixS(c+"f",fT);fT=[fT[0],Math.max(.06,fT[1]),fT[2]];J[c+"fT"]=fT;if(c==="l"&&J.dm)fT[1]+=.035*J.dm;
   const KP=J["kp"+c],ka=J.a[c+"f"],kb=J.b[c+"f"];let kp=V.add(V.add(V.mul(J.Fw,KP[0]),[0,1,0],KP[1]),J.Sw,KP[2]*sg);if(ka.k||kb.k){const o=V.nor(kp),w=q=>q.k?V.nor(V.sub(kneel(J,c,q)[1],J[c+"hip"])):o;kp=V.lerp(w(ka),w(kb),J.e)}J[c+"kp"]=kp;[J[c+"k"],J[c+"f"]]=stay(opt.solid&&opt.hold,i+c+"F",ik,J[c+"hip"],fT,LEN.th*J.Q.leg,LEN.sh*J.Q.leg,kp,.065,pass);
   /* 뒤꿈치 들기: 발끝은 그 자리 바닥에 두고 발목만 올린다 */
   if(FT&&!FT[c].free&&(J.up||FT[c].dir)&&!ka.k&&!kb.k&&fT[1]<.3){const fl=fd;for(let n=0;n<3;n++){const p=PIT0+LIFT(leanOn(V.nor(V.sub(J[c+"f"],J[c+"k"])),fl)),y=TOE.y+TOE.l*Math.sin(Math.min(1.04,p));if(y<=fT[1]+.002)break;const T=V.add([fT[0],y,fT[2]],fl,TOE.l*(Math.cos(PIT0)-Math.cos(Math.min(1.04,p)))*C01((y-fT[1])/.02));[J[c+"k"],J[c+"f"]]=ik(J[c+"hip"],T,LEN.th*J.Q.leg,LEN.sh*J.Q.leg,kp,.065)}}
   toe(J,c,FT)}
 });
 if(opt.solid)limbApart(F,ik,opt.hold,time,(J,c)=>toe(J,c,opt.feet?.[J.i]));
 F.forEach(J=>{if(J.soft)J.soft.need=0;J.keep={...J.raw,lh:J.lhT,rh:J.rhT,lf:J.lfT,rf:J.rfT}});return F}
/* 짝 동작 하나를 그대로 (견본, 걷기) */
function solve(mv,time,opt={}){const M=MOVES[mv],F=build([0,1].map(i=>pose(i?M.b:M.a,time,M.hit.filter(h=>h[1]!==i),i)),time,{...opt,souths:opt.souths||[opt.south,false],dmgs:opt.dmgs||[0,opt.dmg||0]});F.top=M.top||0;return F}
