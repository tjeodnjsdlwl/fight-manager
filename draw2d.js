/* 1번: 캔버스에 관절마다 살을 붙여 그림 */
const LOOK=[{skin:"#e7aa7e",shade:"#bb7750",short:"#d42433",short2:"#8f1420",glove:"#d42433",hair:"#2b1a15",line:"#23130f"},{skin:"#a9683f",shade:"#774425",short:"#2f6be8",short2:"#1b439e",glove:"#2f6be8",hair:"#120d0c",line:"#1c0f0a",beard:1}];
function hull(c,a,b){const d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<=Math.abs(a[2]-b[2])+.01){const m=a[2]>b[2]?a:b;c.moveTo(m[0]+m[2],m[1]);c.arc(m[0],m[1],m[2],0,7);return}
 const g=Math.atan2(b[1]-a[1],b[0]-a[0]),q=Math.acos((a[2]-b[2])/d);c.moveTo(a[0]+a[2]*Math.cos(g+q),a[1]+a[2]*Math.sin(g+q));c.arc(a[0],a[1],a[2],g+q,g-q+Math.PI*2);c.arc(b[0],b[1],b[2],g-q,g+q);c.closePath()}
const midX=F=>(F[0].pel[0]+F[0].che[0]+F[1].pel[0]+F[1].che[0])/4;
function drawArena(c,W,H,cam,S,gy){
 const g=c.createLinearGradient(0,0,0,gy);g.addColorStop(0,"#0b0c13");g.addColorStop(1,"#1d202d");c.fillStyle=g;c.fillRect(0,0,W,H);
 /* 관중 · 조명 */
 for(let r=0;r<4;r++)for(let n=Math.ceil(W/S/.264)+16,i=-n;i<n;i++){const x=W/2+((i*.24+r*.11)-cam*.35)*S*.55,y=gy-S*(1.75-r*.17)+Math.sin(i*7.3+r)*S*.02;c.fillStyle=["#1a1c29","#1e2130","#222538","#282b40"][r];c.beginPath();c.arc(x,y,S*.05,0,7);c.fill();c.fillRect(x-S*.075,y+S*.04,S*.15,S*.16)}
 for(const lx of[-1.6,0,1.6]){const x=W/2+(lx-cam*.3)*S*.8,l=c.createRadialGradient(x,0,0,x,0,S*1.9);l.addColorStop(0,"rgba(255,240,205,.15)");l.addColorStop(1,"rgba(255,244,214,0)");c.fillStyle=l;c.fillRect(0,0,W,gy)}
 /* 철망 */
 const top=gy-S*1.62,st=S*.15,off=((-cam*S*.8)%st+st)%st;c.strokeStyle="rgba(170,178,205,.3)";c.lineWidth=Math.max(1,S*.007);c.save();c.beginPath();c.rect(0,top,W,gy-top);c.clip();c.beginPath();for(let x=-H*1.5;x<W+H*1.5;x+=st){c.moveTo(x+off,top);c.lineTo(x+off+(gy-top)*.8,gy);c.moveTo(x+off,top);c.lineTo(x+off-(gy-top)*.8,gy)}c.stroke();c.restore();
 c.fillStyle="#101119";c.fillRect(0,top-S*.09,W,S*.1);for(const k of[-5.6,-4,-2.4,-.8,.8,2.4,4,5.6]){const x=W/2+(k-cam*.8)*S;c.fillRect(x-S*.05,top-S*.09,S*.1,gy-top+S*.1);c.fillStyle="#c8202c";c.fillRect(x-S*.05,top+S*.2,S*.1,S*.34);c.fillStyle="#101119"}
 const f=c.createLinearGradient(0,gy,0,H);f.addColorStop(0,"#b9bcc9");f.addColorStop(1,"#e4e5ec");c.fillStyle=f;c.fillRect(0,gy-S*.12,W,H);c.fillStyle="#8f93a3";c.fillRect(0,gy-S*.12,W,S*.02);
 c.strokeStyle="rgba(200,32,44,.55)";c.lineWidth=S*.03;c.beginPath();c.ellipse(W/2-cam*S,gy+S*.06,S*1.25,S*.17,0,0,7);c.stroke()}
/* 실제 케이지: 지름 9.1m 팔각형을 원근으로. A = 두 선수의 가운데와 방향 */
const CAM={D:6.5,CH:1.35,yaw:.3};
function drawCage(c,W,H,cam,S,gy,A,clock=0,drops=[],bend=null){
 const{D,CH,yaw}=CAM,R=4.62,to=(X,Y)=>{const r=[X-A.m[0],Y-A.m[1]];return[r[0]*A.x[0]+r[1]*A.x[1],r[0]*A.z[0]+r[1]*A.z[1]]},pr=(x,y,z)=>{const k=D/Math.max(1.2,D-z);return[W/2+(x+z*yaw-cam)*S*k,gy+CH*S*(k-1)-y*S*k,k]};
 const g=c.createLinearGradient(0,0,0,gy);g.addColorStop(0,"#0b0c13");g.addColorStop(1,"#20232f");c.fillStyle=g;c.fillRect(0,0,W,H);
 /* 관중: 카메라가 도는 만큼 옆으로 흐름 */
 const th=A.th??Math.atan2(A.x[1],A.x[0]),sh=(th*5.2+cam*.25)*S*.55;for(let r=0;r<5;r++){const st=S*.15,o=((sh+r*st*.45)%st+st)%st,i0=Math.floor((sh+r*st*.45)/st);for(let i=-1;i<W/st+1;i++){const x=i*st+o,n=i-i0,y=gy-S*(1.75-r*.13)+Math.sin(n*7.3+r)*S*.02+(Math.sin(n*3.7+clock*4)>.9?-S*.02:0);c.fillStyle=["#171924","#1b1e2b","#202332","#252939","#2b2f41"][r];c.beginPath();c.arc(x,y,S*.05,0,7);c.fill();c.fillRect(x-S*.07,y+S*.04,S*.14,S*.2)}}
 for(const lx of[-1.4,0,1.4]){const x=W/2+lx*S*.9,l=c.createRadialGradient(x,0,0,x,0,S*1.8);l.addColorStop(0,"rgba(255,240,205,.16)");l.addColorStop(1,"rgba(255,244,214,0)");c.fillStyle=l;c.fillRect(0,0,W,gy)}
 const O=[];for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;O.push(to(Math.cos(a)*R,Math.sin(a)*R))}
 const ZN=3.4,clipZ=poly=>{const o=[];poly.forEach((p,i)=>{const q=poly[(i+1)%poly.length],a=p[1]<=ZN,b=q[1]<=ZN;if(a)o.push(p);if(a!==b){const t=(ZN-p[1])/(q[1]-p[1]);o.push([p[0]+(q[0]-p[0])*t,ZN])}});return o};
 /* 바닥 */
 const path=P=>{c.beginPath();P.forEach((p,i)=>{const q=pr(p[0],0,p[1]);i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])});c.closePath()};
 c.fillStyle="#14151d";c.fillRect(0,pr(0,0,-8)[1],W,H);const FL=clipZ(O);path(FL);const f=c.createLinearGradient(0,gy-S*.6,0,H);f.addColorStop(0,"#a9adbb");f.addColorStop(1,"#e4e5ec");c.fillStyle=f;c.fill();
 c.save();path(FL);c.clip();const ring=(r,col,w)=>{const P=[];for(let i=0;i<48;i++){const a=i*Math.PI/24;P.push(to(Math.cos(a)*r,Math.sin(a)*r))}const Q=clipZ(P);if(Q.length>2){path(Q);c.strokeStyle=col;c.lineWidth=w*S;c.stroke()}};ring(1.25,"rgba(200,32,44,.6)",.04);ring(3.55,"rgba(60,66,90,.25)",.025);
 for(const a of[0,Math.PI]){const P=[[.95,-.12],[.95,.12],[.55,.12],[.55,-.12]].map(([r,s])=>to(Math.cos(a)*r-Math.sin(a)*s,Math.sin(a)*r+Math.cos(a)*s));path(P);c.fillStyle=a?"rgba(36,89,214,.55)":"rgba(200,32,44,.55)";c.fill()}
 /* 바닥에 떨어진 피 */
 c.fillStyle="rgba(138,14,24,.8)";for(const b of drops){const p=to(b[0],b[1]);if(p[1]>ZN)continue;const q=pr(p[0],0,p[1]),r=b[2]*S*q[2];c.beginPath();c.ellipse(q[0],q[1],r,r*.36,0,0,7);c.fill()}
 c.restore();
 /* 철망과 기둥: 뒤쪽 면부터. 두 선수 앞(카메라 쪽)을 지나는 철망은 그리지 않는다. 옆으로 비켜 있으면 기둥까지 다 그린다.
    gx = 선수들이 서 있는 폭의 절반. bend = 등을 기댄 자리가 휜다 */
 const FH=1.72,gx=A.gx??1,see=(x,z,lim)=>Math.max(Math.min(1,(.25-z)/.2),Math.min(1,(Math.abs(x)-gx)/.18,(lim-z)/.2));let BN=null;if(bend){const q=to(bend.p[0],bend.p[1]),o=to(A.m[0]+bend.n[0],A.m[1]+bend.n[1]);BN={q,n:o}}const held=new Set();
 /* 맨 뒤 기둥에서 양옆으로 이어 그리다가, 가려져 끊긴 면을 만나면 거기서 멈춘다. 떨어진 조각이 허공에 뜨지 않는다 */
 const bk=O.reduce((b,p,i)=>p[1]<O[b][1]?i:b,0),PN=[],reach=new Set([O[bk]]);
 for(const st of[1,-1]){let on=true;for(let k=0;k<4;k++){const p=O[(bk+st*k+16)%8],q=O[(bk+st*(k+1)+16)%8],dx=q[0]-p[0],dz=q[1]-p[1],LN=Math.hypot(dx,dz);
  /* p = 뒤쪽 끝, u = 이 면에서 보이는 만큼. 휜 자리: 이 면에서 등이 닿은 곳. 기댄 면은 기둥까지 다 그린다 */
  let tc=0,bd=0;if(BN){tc=((BN.q[0]-p[0])*dx+(BN.q[1]-p[1])*dz)/LN/LN;const ds=Math.abs((BN.q[0]-p[0])*dz-(BN.q[1]-p[1])*dx)/LN;if(tc>0&&tc<1&&ds<.5){bd=bend.d;held.add(p).add(q)}}
  if(!on&&!bd)continue;const M=25,ok=e=>(bd?((BN.q[0]>0?2.6:.7)-p[1]-dz*e/M)/.35:see(p[0]+dx*e/M,p[1]+dz*e/M,1.7))>0;if(!ok(0)){on=false;continue}let e=0;while(e<M&&ok(e+1))e++;on=e===M;reach.add(p);if(on)reach.add(q);PN.push({p,q,dx,dz,LN,tc,bd,u:e/M,cut:!on})}}
 PN.sort((a,b)=>a.p[1]+a.q[1]-b.p[1]-b.q[1]).forEach(({p,q,dx,dz,LN,tc,bd,u,cut})=>{const u0=0,u1=u;
  const pt=(t,y)=>{let x=p[0]+dx*t,z=p[1]+dz*t;if(bd){const k=bd*Math.exp(-(((t-tc)*LN/.42)**2)-((y-bend.y)/.5)**2);x+=BN.n[0]*k;z+=BN.n[1]*k}return pr(x,y,z)},at=(t,y)=>pt(u0+(u1-u0)*t,y),X=[at(0,0)[0],at(1,0)[0]];if(Math.max(...X)<-S||Math.min(...X)>W+S)return;
  /* 잘린 끝은 흐려지며 사라진다 */
  const ink=(rgb,a)=>{const E=pt(u1,0)[0],B=pt(Math.max(0,u1-.16),0)[0];if(!cut||Math.abs(E-B)<4)return`rgba(${rgb},${a})`;const g=c.createLinearGradient(B,0,E,0);g.addColorStop(0,`rgba(${rgb},${a})`);g.addColorStop(1,`rgba(${rgb},0)`);return g},N=21,rows=10;
  c.strokeStyle=ink("178,186,212",.3);c.lineWidth=Math.max(1,S*.0065);c.beginPath();const seg=(t0,y0,t1,y1)=>{const f=t=>y0+(y1-y0)*(t-t0)/(t1-t0),v0=Math.max(t0,u0),v1=Math.min(t1,u1);if(v1<=v0)return;const K=bd?8:1;for(let k=0;k<=K;k++){const v=v0+(v1-v0)*k/K,s=pt(v,f(v));k?c.lineTo(s[0],s[1]):c.moveTo(s[0],s[1])}};for(let i=-rows;i<N;i++){seg(i/N,0,(i+rows)/N,FH);seg(i/N,FH,(i+rows)/N,0)}c.stroke();
  const quad=(y0,y1,rgb)=>{const A0=at(0,y0),A1=at(0,y1),B0=at(1,y0),B1=at(1,y1);c.fillStyle=ink(rgb,1);c.beginPath();c.moveTo(A0[0],A0[1]);c.lineTo(A1[0],A1[1]);c.lineTo(B1[0],B1[1]);c.lineTo(B0[0],B0[1]);c.fill()};quad(FH-.03,FH+.09,"16,17,25");quad(0,.1,"34,36,47")});
 O.map(p=>[p,!reach.has(p)?0:Math.max(0,held.has(p)?Math.min(1,((p[0]>0?2.6:.15)-p[1])/.15):see(p[0],p[1],1.5))]).filter(p=>p[1]>0).sort((a,b)=>a[0][1]-b[0][1]).forEach(([p,v])=>{const a=pr(p[0],0,p[1]),b=pr(p[0],FH+.1,p[1]),w=.075*S*a[2];c.globalAlpha=v;c.fillStyle="#101119";c.fillRect(a[0]-w,b[1],w*2,a[1]-b[1]);c.fillStyle="#c8202c";c.fillRect(a[0]-w,b[1]+S*.16*a[2],w*2,S*.42*a[2]);c.globalAlpha=1})}
/* 땀과 피: 맞은 자리에서 튀는 물방울. 뒤로 튄 것은 몸보다 먼저 그린다. 밝은 바닥에서도 보이게 둘레에 옅은 그늘을 깐다 */
const DROP=[.005,.0072,.0098];
function drawWet(c,G,P,S,bk){if(!G)return;c.save();c.lineCap="round";for(const g of G){if(g.bk!==bk)continue;const w=Math.max(1,S*DROP[g.z]);c.beginPath();for(const[a,b]of g.L){const p=P(a),q=P(b);c.moveTo(p[0],p[1]);c.lineTo(q[0]+.01,q[1])}if(!g.red){c.strokeStyle=`rgba(48,66,104,${.42*g.a})`;c.lineWidth=w*1.8;c.stroke()}c.strokeStyle=g.red?`rgba(158,14,26,${g.a})`:`rgba(247,251,255,${g.a})`;c.lineWidth=g.red?w*1.3:w;c.stroke()}c.restore()}
function draw2d(c,W,H,F,fx={}){
 const cam=fx.cam??midX(F),S=fx.S||Math.min(H/2.35,W/2.7),gy=fx.gy||H-S*.3;c.save();if(!fx.fig){c.clearRect(0,0,W,H);(fx.bg||drawArena)(c,W,H,cam,S,gy)}if(fx.shake)c.translate(fx.shake[0]*S,fx.shake[1]*S);
 const nw=typeof figOn!=="undefined"&&figOn<2,P=nw?figPj(W,{cam,S,gy}):(p,r=0)=>[W/2+(p[0]-cam+p[2]*.3)*S,gy-(p[1]-.02)*S+p[2]*.2*S,r*S],lw=S*.02;
 if(!fx.fig)for(const J of F)for(const[q,r]of[[J.pel,.3],[J.lf,.13],[J.rf,.13],[J.che,.24]]){const g=P([q[0],0,q[2]]),k=Math.max(.25,1-q[1]*.35);c.fillStyle=`rgba(20,22,40,${.17*k})`;c.beginPath();c.ellipse(g[0],g[1],r*S,r*S*.24,0,0,7);c.fill()}
 /* 오픈핑거 글러브 주먹: 손목띠 + 감아쥔 손가락 + 엄지. 뻗을수록 손등이 위로 돌아간다 */
 const hand=(J,L,sh,e,h)=>{const a=P(h),b=P(e),l=Math.hypot(a[0]-b[0],a[1]-b[1])||1,ux=(a[0]-b[0])/l,uy=(a[1]-b[1])/l,ext=V.len(V.sub(h,sh))/((LEN.ua+LEN.fa)*J.Q.arm),s=Math.max(-1,Math.min(1,(.84-ext)/.1))*J.d,vx=uy,vy=-ux,q=(x,y,r=0)=>[a[0]+(ux*x+vx*y*s)*S,a[1]+(uy*x+vy*y*s)*S,r*S];
  const blob=(A,B,f)=>{c.beginPath();hull(c,A,B);c.lineWidth=lw*1.1;c.strokeStyle=L.line;c.stroke();c.fillStyle=f;c.fill()};
  const w=(x,y)=>[a[0]+(ux*x+vx*y)*S,a[1]+(uy*x+vy*y)*S];c.beginPath();for(const[x,y]of[[-.055,-.041],[-.012,-.047],[-.012,.047],[-.055,.041]])c.lineTo(...w(x,y));c.closePath();c.fillStyle="#f1f1f4";c.fill();c.strokeStyle=L.line;c.lineWidth=lw*.9;c.stroke();
  blob(q(.074,.004,.019),q(.05,.036,.017),L.skin);c.strokeStyle=L.shade;c.lineWidth=lw*.6;c.beginPath();for(const y of[.006,.022]){c.moveTo(...q(.09,y).slice(0,2));c.lineTo(...q(.062,y+.004).slice(0,2))}c.stroke();
  blob(q(.014,.032,.014),q(.044,.03,.012),L.skin)};
 drawWet(c,fx.wet,P,S,1);
 if(nw){if(figOn)figDraw(c,F,{look:fx.look||LOOK,wound:fx.wound,S,ext:fx.ext,brk:fx.brk},P)}
 const parts=[];
 const piece=(z,L,segs,fill,shade,extra)=>parts.push({z,f(){const pr=segs.map(s=>[P(s[0],s[1]),P(s[2],s[3])]);c.beginPath();pr.forEach(s=>hull(c,s[0],s[1]));c.lineJoin="round";c.lineWidth=lw*2;c.strokeStyle=L.line;c.stroke();c.fillStyle=fill;c.fill("nonzero");
  if(shade){c.save();c.beginPath();pr.forEach(s=>hull(c,s[0],s[1]));c.clip();c.fillStyle=shade;for(const s of pr){const o=Math.max(s[0][2],s[1][2]);c.beginPath();hull(c,[s[0][0]-o*.5,s[0][1]+o*.95,s[0][2]*.95],[s[1][0]-o*.5,s[1][1]+o*.95,s[1][2]*.95]);c.fill()}c.restore()}extra&&extra()}});
 if(!nw)for(const J of F){const L=(fx.look||LOOK)[J.i],g=J.Q.g,rb=J.Q.rib,A=(p,v,k)=>V.add(p,v,k),top=(F.top||0)===J.i?1:0;
  /* 앞뒤 순서는 고정: 먼 팔다리 0 → 몸통 1 → 먼 쪽 손 2 → 가까운 팔다리 3. 프레임마다 깊이를 재지 않아서 뒤집히지 않는다 */
  const lay=(slot,sub,atk)=>slot*10+(atk??top)*4+sub,hold=q=>q&&q.t&&/knee|pelvis|belly/.test(q.t),aim=q=>q&&q.t&&!/pelvis/.test(q.t),
   /* 껴안기: 목을 감거나 몸통 옆을 파고든 먼 쪽 손은 상대 몸 뒤로 간다 (가까운 손은 앞). 옮겨 가는 중에는 절반을 지날 때 바뀐다 */
   hug=k=>{if(!J.raw||Math.abs(J.raw.t)>1.5||J.soft&&J.soft.k>.5)return false;const q=(J.e<.5?J.a:J.b)[k+"h"];return!!(q&&q.t&&(q.t==="neck"||/^che/.test(q.t)&&Math.abs(q.o[2])>.12))};
  for(const k of["l","r"]){const sh=J[k+"s"],e=J[k+"e"],h=J[k+"h"],hp=J[k+"hip"],kn=J[k+"k"],f=J[k+"f"],t=J[k+"t"],up=V.lerp(sh,e,.42),fa=V.lerp(e,h,.3),near=((k==="r")===(J.d*J.m>0))!==(J.raw&&Math.cos(J.raw.t)<0),at=J.at??(J.i===0?1:0),arm=near?3:0,fore=near?3:hug(k)||hold(J.a[k+"h"])||hold(J.b[k+"h"])?0:2,leg=near?3:0,shin=!near&&(aim(J.a[k+"f"])||aim(J.b[k+"f"]))?2:leg;
   piece(lay(arm,2.5,at),L,[[sh,.08*g,up,.064*g],[up,.064*g,e,.047*g]],L.top||L.skin,L.top2||L.shade);
   const fist=V.add(h,V.nor(V.sub(h,e)),.035);
   piece(lay(fore,2.6,at),L,[[e,.048*g,fa,.053*g],[fa,.053*g,h,.034]],L.skin,L.shade);
   piece(lay(fore,2.7,at),L,[[h,.044,fist,.058]],L.bare?L.skin:L.glove,L.bare?L.shade:L.short2,L.bare?0:()=>hand(J,L,sh,e,h));
   const cf=V.lerp(kn,f,.32);
   piece(lay(shin,1.2,at),L,[[kn,.06*g,cf,.066*g],[cf,.066*g,f,L.pants?.055:.036]],L.pants||L.skin,L.pants2||L.shade,k==="l"&&J.dm>.05?()=>{const q=P(V.lerp(kn,f,.55));c.fillStyle=`rgba(178,20,34,${.25+.6*J.dm})`;c.beginPath();c.ellipse(q[0],q[1],S*.045,S*.08*(.5+J.dm*.5),.1,0,7);c.fill()}:0);
   piece(lay(shin,1.1,at),L,[[A(f,[0,1,0],-.02),.043,t,.03]],L.shoe||L.skin,L.shoe||L.shade);
   piece(lay(leg,1.3,at),L,[[hp,.1*g,kn,.062*g]],L.pants||L.skin,L.pants2||L.shade);
   const hem=V.lerp(hp,kn,.62);piece(lay(leg,1.4,at),L,[[hp,.112*g,hem,.098*g]],L.short,L.short2)}
  const wa=A(J.pel,J.u,.17),ch=A(J.che,J.u,-.1);
  piece(lay(1,1.5),L,[[J.ls,.07,J.rs,.07],[ch,.145*rb,wa,.112*(g+rb)/2],[J.ls,.07,wa,.1],[J.rs,.07,wa,.1],[J.pel,.118,wa,.108]],L.top||L.skin,L.top2||L.shade,L.top?0:()=>{
   const q=(n,u,s)=>P(V.add(V.add(V.add(J.pel,J.n,n),J.u,u),J.s,s)),vis=J.n[2]*.8+Math.abs(J.n[0])*.6;c.strokeStyle=L.shade;c.lineWidth=lw*1.1;c.lineCap="round";c.beginPath();for(const s of[-1,1]){const a=q(.12,.33,.13*s),m=q(.16,.29,.06*s),b=q(.15,.31,.01*s);c.moveTo(a[0],a[1]);c.quadraticCurveTo(m[0],m[1],b[0],b[1])}const a=q(.14,.27,0),b=q(.12,.1,0);c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);if(vis>0)c.stroke();
   /* 몸통 멍과 가슴에 흐른 피 */const wd=fx.wound?.[J.i];if(wd&&wd.body>.25&&vis>0){const b=q(.12,.16,.06);c.fillStyle=`rgba(165,24,38,${Math.min(.4,(wd.body-.2)*.6)})`;c.beginPath();c.ellipse(b[0],b[1],S*.07,S*.05,0,0,7);c.fill()}if(wd&&wd.cut>.55&&vis>0){c.strokeStyle="rgba(158,12,24,.85)";c.lineWidth=S*.014;c.beginPath();const e=q(.15,.42,.02),f=q(.17,.42-.2*wd.cut,.03);c.moveTo(e[0],e[1]);c.lineTo(f[0],f[1]);c.stroke()}});
  piece(lay(1,1.55),L,[[J.lhip,.112,J.rhip,.112],[J.pel,.118,A(J.pel,J.u,.055),.112]],L.short,L.short2,L.top?0:()=>{const a=P(V.add(V.add(J.pel,J.u,.1),J.n,.1)),b=P(V.add(V.add(J.pel,J.u,.1),J.n,-.1));c.strokeStyle="#f3f3f5";c.lineWidth=S*.03;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()});
  piece(lay(1,1.45),L,[[J.che,.062*g,J.hed,.055*g]],L.skin,L.shade);
  const hd=J.hed,fr=J.hn,up=V.nor(V.sub(hd,J.che)),jaw=V.add(V.add(hd,fr,.035),up,-.055);
  piece(lay(1,1.7),L,[[A(hd,up,.025),.098,jaw,.066]],L.skin,L.shade,()=>{
   const q=(f,u,r=0)=>P(V.add(V.add(hd,fr,f),up,u),r),sideOn=Math.hypot(fr[0],fr[1]);
   if(L.beard){c.fillStyle=L.hair;c.beginPath();const a=q(.075,-.075,.045),b=q(-.01,-.07,.035);hull(c,a,b);c.fill()}
   c.fillStyle=L.hair;c.beginPath();const a=q(-.035,.06,.085),b=q(.04,.095,.05),d=q(-.07,.0,.045);hull(c,a,b);hull(c,a,d);c.fill();
   /* 얼굴: 카메라를 향한 쪽 눈 · 귀만 그림. 등을 돌리면 뒤통수 */
   const sd=V.cross(up,fr),n3=(f,x)=>V.add(V.mul(fr,f),sd,x)[2],p3=(f,u,x,r=0)=>P(V.add(V.add(V.add(hd,fr,f),up,u),sd,x),r),cs=sd[2]>0?1:-1;
   if(fr[2]<-.55){c.fillStyle=L.hair;c.beginPath();hull(c,q(-.03,.04,.092),q(-.05,-.025,.066));c.fill()}
   if(Math.abs(sd[2])>.35){const er=p3(-.02,-.005,.05*cs,.021);c.fillStyle=L.skin;c.strokeStyle=L.shade;c.lineWidth=lw*.8;c.beginPath();c.arc(er[0],er[1],er[2],0,7);c.fill();c.stroke()}
   c.lineCap="round";if(fr[2]>-.6){const ns=q(.106,-.012,.018),an=Math.atan2(P(V.add(hd,fr,.1))[1]-P(hd)[1],P(V.add(hd,fr,.1))[0]-P(hd)[0]);c.fillStyle=L.skin;c.beginPath();c.arc(ns[0],ns[1],ns[2],0,7);c.fill();c.strokeStyle=L.line;c.lineWidth=lw*.7;c.beginPath();c.arc(ns[0],ns[1],ns[2],an-1.2,an+1.2);c.stroke()}
   for(const x of[-1,1])if(n3(.8,.6*x)>.12){const e=p3(.078,.012,.034*x,.012),w=p3(.092,.036,.02*x),w2=p3(.062,.04,.055*x);c.fillStyle=L.line;c.beginPath();c.arc(e[0],e[1],e[2],0,7);c.fill();c.strokeStyle=L.line;c.lineWidth=lw;c.beginPath();c.moveTo(w[0],w[1]);c.lineTo(w2[0],w2[1]);c.stroke()}
   if(fr[2]>-.5){const m=p3(.088,-.05,.004*cs),m2=p3(.062,-.052,.03*cs);c.strokeStyle=L.line;c.lineWidth=lw;c.beginPath();c.moveTo(m[0],m[1]);c.lineTo(m2[0],m2[1]);c.stroke()}
   /* 멍과 출혈: 눈썹이 찢어져 볼을 타고 흐른다 */
   const wd=fx.wound?.[J.i];if(wd&&fr[2]>-.55){if(wd.head>.25){const b=p3(.07,.0,.04*cs,.026);c.fillStyle=`rgba(120,22,60,${Math.min(.5,(wd.head-.2)*.75)})`;c.beginPath();c.ellipse(b[0],b[1],b[2]*1.1,b[2]*.8,0,0,7);c.fill()}
    if(wd.cut>.01){const k=Math.min(1,.3+wd.cut),o=p3(.082,.038,.03*cs),m=p3(.09,.0,.045*cs),e=p3(.075,.03-.13*k,.04*cs);c.strokeStyle="#a10d1b";c.lineWidth=S*(.013+.02*wd.cut);c.beginPath();c.moveTo(o[0],o[1]);c.quadraticCurveTo(m[0],m[1],e[0],e[1]);c.stroke();if(wd.cut>.3){const a=p3(.1,.03,.008*cs),b=p3(.1,-.07,.012*cs);c.lineWidth=S*.016;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}if(wd.cut>.55){c.fillStyle="rgba(161,13,27,.55)";c.beginPath();hull(c,p3(.06,.01,.04*cs,.032),p3(.05,-.06,.03*cs,.03));c.fill()}}}})}
 parts.sort((a,b)=>a.z-b.z).forEach(p=>p.f());
 drawWet(c,fx.wet,P,S,0);
 c.restore()}
