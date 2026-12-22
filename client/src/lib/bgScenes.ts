// @ts-nocheck
/**
 * Canvas renderers for the animated 3D background.
 *
 * Each renderer takes the <canvas>, starts its own animation loop and returns a cleanup
 * function. All colours come from the CSS variables --teal-500 / --amber-400, so every colour
 * palette and light/dark mode is followed automatically. The code is plain canvas-2D maths
 * (hand-tuned, loosely typed), hence the @ts-nocheck above.
 */

/* ---------- shared helpers (Floating Shapes) ---------- */
const PHI = (1 + Math.sqrt(5)) / 2
const CUBE = {
  v: [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],
  e: [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]],
}
const OCTA = {
  v: [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],
  e: [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]],
}
const ICOSA = (() => {
  const v = [[-1,PHI,0],[1,PHI,0],[-1,-PHI,0],[1,-PHI,0],[0,-1,PHI],[0,1,PHI],[0,-1,-PHI],[0,1,-PHI],[PHI,0,-1],[PHI,0,1],[-PHI,0,-1],[-PHI,0,1]]
  const e = []
  for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) {
    const d = Math.hypot(v[i][0]-v[j][0], v[i][1]-v[j][1], v[i][2]-v[j][2])
    if (Math.abs(d - 2) < 0.01) e.push([i, j])
  }
  return { v, e }
})()
const SHAPES = [CUBE, OCTA, ICOSA]

function parseColor(str) {
  const s = str.trim()
  if (s.startsWith('#')) {
    const h = s.length === 4 ? s.slice(1).split('').map(c => c + c).join('') : s.slice(1)
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
  }
  const m = s.match(/\d+(\.\d+)?/g)
  return m ? [+m[0], +m[1], +m[2]] : [20, 184, 166]
}

/* ═══════════ 1 · Server Network ═══════════ */
function bgScene0(el){const g=el.getContext("2d"),still=window.matchMedia("(prefers-reduced-motion: reduce)").matches,dpr=Math.min(window.devicePixelRatio||1,2);
let W=0,H=0,sc=1,tx=0,ty=0,mx=0,my=0,sy=0,raf=0;
const rd=()=>{const k=getComputedStyle(document.documentElement);return{teal:parseColor(k.getPropertyValue("--teal-500")),amber:parseColor(k.getPropertyValue("--amber-400")),dark:document.documentElement.classList.contains("dark")}};
let col=rd();const mo=new MutationObserver(()=>{col=rd()});mo.observe(document.documentElement,{attributes:!0,attributeFilter:["class","data-theme","data-palette"]});
const resize=()=>{W=window.innerWidth;H=window.innerHeight;sc=Math.max(.5,Math.min(1.1,W/1400));el.width=W*dpr;el.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)};resize();
const small=W<700,FY=330,FD=1100;
const LABELS=[["{{ product }}","Shopify","Liquid","{% section %}"],["WordPress","WooCommerce","functions.php","wp-json"],["Django","def api():","Flask","REST API"],["SQL","PostgreSQL","MySQL","Redis"]];
const N=small?16:30,nodes=[];
for(let i=0;i<N;i++){const ty2=i%4;nodes.push({x:(Math.random()-.5)*1500,y:(Math.random()-.5)*560-20,z:(Math.random()-.5)*1100,type:ty2,label:LABELS[ty2][(Math.random()*4)|0],ph:Math.random()*6.28,showLabel:Math.random()<.65})}
const edges=[],seen={};
nodes.forEach((a,i)=>{const d=nodes.map((o,j)=>({j,d:(a.x-o.x)**2+(a.y-o.y)**2+(a.z-o.z)**2})).filter(o=>o.j!==i).sort((p,q)=>p.d-q.d).slice(0,2);for(const o of d){const key=i<o.j?i+"-"+o.j:o.j+"-"+i;if(!seen[key]){seen[key]=1;edges.push({a:i,b:o.j,t:Math.random(),sp:.0018+Math.random()*.003,dir:Math.random()<.5?1:-1,amber:Math.random()<.35})}}});
const racks=(small?[[-520,0,-120],[540,0,160]]:[[-760,0,-80],[760,0,120],[60,0,-560]]).map((p,i)=>({x:p[0],z:p[2],w:62,d:54,h:190+i*30,ph:i*1.7}));
const rot=(x,y,z,ay,ax)=>{const c1=Math.cos(ay),s1=Math.sin(ay),x1=x*c1+z*s1,z1=-x*s1+z*c1,c2=Math.cos(ax),s2=Math.sin(ax);return[x1,y*c2-z1*s2,y*s2+z1*c2]};
let AY=0,AX=0;
const P=(x,y,z)=>{const q=rot(x,y,z,AY,AX),d=FD+q[2];if(d<220)return null;const p=FD/d*sc;return{x:W/2+q[0]*p,y:H*.46+q[1]*p,p,z:q[2],d}};
const fade=z=>Math.max(.12,Math.min(1,1-(z+500)/1700));
const onMove=e=>{tx=e.clientX/W-.5;ty=e.clientY/H-.5},onScroll=()=>{sy=window.scrollY};
window.addEventListener("pointermove",onMove,{passive:!0});window.addEventListener("scroll",onScroll,{passive:!0});window.addEventListener("resize",resize);
const rgba=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${Math.max(0,a)})`;
const line=(a,b2,c,al,lw)=>{g.strokeStyle=rgba(c,al);g.lineWidth=lw||1;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b2.x,b2.y);g.stroke()};
const frame=ms=>{const t=ms/1000,S=col.dark?1:.75,T=col.teal,A=col.amber;
mx+=(tx-mx)*.05;my+=(ty-my)*.05;AY=t*.045+mx*.5+sy*.0004;AX=.2+my*.12;
g.clearRect(0,0,W,H);
// perspective grid floor
const gs=150,off=(t*22)%gs;g.lineCap="round";
for(let k=-9;k<=9;k++){const xx=k*gs;let prev=null;for(let zz=-1200;zz<=1200;zz+=200){const pt=P(xx,FY,zz),dist=Math.hypot(xx,zz);if(prev&&pt){line(prev,pt,T,.2*S*Math.max(0,1-dist/1350),1)}prev=pt}}
for(let k=-9;k<=9;k++){const zz=k*gs-off+gs/2;let prev=null;for(let xx=-1350;xx<=1350;xx+=225){const pt=P(xx,FY,zz),dist=Math.hypot(xx,zz);if(prev&&pt){line(prev,pt,T,.2*S*Math.max(0,1-dist/1350),1)}prev=pt}}
// edges
const pn=nodes.map(n=>P(n.x,n.y+Math.sin(t*.8+n.ph)*10,n.z));
for(const e of edges){const a=pn[e.a],b2=pn[e.b];if(!a||!b2)continue;const c=e.amber?A:T,f=fade((a.z+b2.z)/2);line(a,b2,c,(.1+.16*f)*S,1)}
// data packets
for(const e of edges){const a=pn[e.a],b2=pn[e.b];if(!a||!b2)continue;e.t+=e.sp*e.dir;if(e.t>1)e.t-=1;if(e.t<0)e.t+=1;const c=e.amber?A:T,f=fade((a.z+b2.z)/2);
const px=a.x+(b2.x-a.x)*e.t,py2=a.y+(b2.y-a.y)*e.t,tr=e.t-.07*e.dir,qx=a.x+(b2.x-a.x)*tr,qy=a.y+(b2.y-a.y)*tr;
g.strokeStyle=rgba(c,.5*f*S);g.lineWidth=1.6;g.beginPath();g.moveTo(qx,qy);g.lineTo(px,py2);g.stroke();
g.fillStyle=rgba(c,.12*f*S);g.beginPath();g.arc(px,py2,7*sc+3,0,6.283);g.fill();g.fillStyle=rgba(c,.9*f*S);g.beginPath();g.arc(px,py2,2.2,0,6.283);g.fill()}
// server racks
for(const rk of racks){const hw=rk.w,hd=rk.d,y0=FY,y1=FY-rk.h,cs=[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]];
const bot=cs.map(c=>P(rk.x+c[0],y0,rk.z+c[1])),top=cs.map(c=>P(rk.x+c[0],y1,rk.z+c[1]));if(bot.some(v=>!v)||top.some(v=>!v))continue;
const f=fade(bot[0].z),al=.34*f*S;
for(let i=0;i<4;i++){const j=(i+1)%4;line(bot[i],bot[j],T,al);line(top[i],top[j],T,al);line(bot[i],top[i],T,al)}
const slots=7;for(let s=1;s<slots;s++){const h=y0-rk.h*s/slots,rg=cs.map(c=>P(rk.x+c[0],h,rk.z+c[1]));for(let i=0;i<4;i++)line(rg[i],rg[(i+1)%4],T,al*.45,.8);
const led=P(rk.x-hw+8,h+rk.h/slots*.5,rk.z-hd),on=Math.sin(t*3+rk.ph+s*1.3)>-.2,lc=s%3===0?A:T;if(led){g.fillStyle=rgba(lc,(on?.9:.2)*f*S);g.beginPath();g.arc(led.x,led.y,1.8,0,6.283);g.fill()}}}
// nodes + labels
const ord=nodes.map((n,i)=>i).filter(i=>pn[i]).sort((a,b2)=>pn[b2].z-pn[a].z);
for(const i of ord){const n=nodes[i],q=pn[i],f=fade(q.z),c=n.type%2?A:T,r=(8+4*Math.sin(t*1.5+n.ph))*q.p*.9+4*q.p;
g.fillStyle=rgba(c,.09*f*S);g.beginPath();g.arc(q.x,q.y,r*2.6,0,6.283);g.fill();
g.strokeStyle=rgba(c,.75*f*S);g.fillStyle=rgba(c,.22*f*S);g.lineWidth=1.3;g.beginPath();
if(n.type===0){for(let k=0;k<6;k++){const an=k*1.0472+.5236;g[k?"lineTo":"moveTo"](q.x+Math.cos(an)*r*1.2,q.y+Math.sin(an)*r*1.2)}g.closePath()}
else if(n.type===1){g.arc(q.x,q.y,r*1.1,0,6.283)}
else if(n.type===2){g.moveTo(q.x,q.y-r*1.3);g.lineTo(q.x+r*1.3,q.y);g.lineTo(q.x,q.y+r*1.3);g.lineTo(q.x-r*1.3,q.y);g.closePath()}
else{g.ellipse(q.x,q.y-r*.5,r*1.1,r*.45,0,0,6.283);g.moveTo(q.x-r*1.1,q.y-r*.5);g.lineTo(q.x-r*1.1,q.y+r*.5);g.moveTo(q.x+r*1.1,q.y-r*.5);g.lineTo(q.x+r*1.1,q.y+r*.5);g.moveTo(q.x+r*1.1,q.y+r*.5);g.ellipse(q.x,q.y+r*.5,r*1.1,r*.45,0,0,Math.PI)}
g.fill();g.stroke();
if(n.type===1){g.beginPath();g.arc(q.x,q.y,r*.55,0,6.283);g.stroke()}
else if(n.type===0||n.type===2){g.fillStyle=rgba(c,.8*f*S);g.beginPath();g.arc(q.x,q.y,r*.22,0,6.283);g.fill()}
if(n.showLabel){const fs=Math.max(9,Math.min(15,11*q.p*1.35));g.font=`${fs}px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace`;g.fillStyle=rgba(c,.62*f*S);g.fillText(n.label,q.x+r*1.5,q.y+fs*.35)}}
if(!still)raf=requestAnimationFrame(frame)};
raf=requestAnimationFrame(frame);
return()=>{cancelAnimationFrame(raf);mo.disconnect();window.removeEventListener("pointermove",onMove);window.removeEventListener("scroll",onScroll);window.removeEventListener("resize",resize)}}

/* ═══════════ 2 · Code Globe ═══════════ */
function bgScene1(el){const g=el.getContext("2d"),still=window.matchMedia("(prefers-reduced-motion: reduce)").matches,dpr=Math.min(window.devicePixelRatio||1,2);
let W=0,H=0,sc=1,tx=0,ty=0,mx=0,my=0,sy=0,raf=0,last=0;
const rd=()=>{const k=getComputedStyle(document.documentElement);return{teal:parseColor(k.getPropertyValue("--teal-500")),amber:parseColor(k.getPropertyValue("--amber-400")),dark:document.documentElement.classList.contains("dark")}};
let col=rd();const mo=new MutationObserver(()=>{col=rd()});mo.observe(document.documentElement,{attributes:!0,attributeFilter:["class","data-theme","data-palette"]});
const resize=()=>{W=window.innerWidth;H=window.innerHeight;sc=Math.max(.5,Math.min(1.15,Math.min(W,H*1.5)/1000));el.width=W*dpr;el.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)};resize();
const small=W<700,TAU=6.2832,FD=1000,R=230;
const rgba=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${Math.max(0,Math.min(1,a))})`;
const TOK=["{{ product }}","Shopify","Liquid","{% for %}","WordPress","WooCommerce","wp-json","Django","def api():","Flask","REST","SQL","</>","import os","git push","JSON","Redis","ORM"];
// streaming code tokens (flying toward camera)
const parts=Array.from({length:small?45:90},()=>({x:(Math.random()-.5)*2200,y:(Math.random()-.5)*1400,z:Math.random()*2000+100,v:.6+Math.random()*1.2,tok:Math.random()<.4?TOK[(Math.random()*TOK.length)|0]:null,amber:Math.random()<.3}));
// globe surface points
const pts=Array.from({length:small?60:110},()=>{const u=Math.random()*2-1,a=Math.random()*TAU,s=Math.sqrt(1-u*u);return[s*Math.cos(a),u,s*Math.sin(a),Math.random()*6.28]});
const arcs=Array.from({length:small?5:9},()=>({a:pts[(Math.random()*pts.length)|0],b:pts[(Math.random()*pts.length)|0],t:Math.random(),sp:.002+Math.random()*.003,amber:Math.random()<.4}));
const rings=[{r:1.4,tilt:.5,sp:.35,kind:0,label:"Shopify"},{r:1.65,tilt:-.7,sp:-.28,kind:1,label:"WordPress"},{r:1.9,tilt:1.05,sp:.22,kind:2,label:"Python"}];
let AY=0,AX=0,cx=0,cy=0;
const rot=(x,y,z,ay,ax)=>{const c1=Math.cos(ay),s1=Math.sin(ay),x1=x*c1+z*s1,z1=-x*s1+z*c1,c2=Math.cos(ax),s2=Math.sin(ax);return[x1,y*c2-z1*s2,y*s2+z1*c2]};
const Pj=(x,y,z)=>{const q=rot(x,y,z,AY,AX),p=FD/(FD+q[2]);return{x:cx+q[0]*p*sc,y:cy+q[1]*p*sc,z:q[2],p:p*sc}};
const onMove=e=>{tx=e.clientX/W-.5;ty=e.clientY/H-.5},onScroll=()=>{sy=window.scrollY};
window.addEventListener("pointermove",onMove,{passive:!0});window.addEventListener("scroll",onScroll,{passive:!0});window.addEventListener("resize",resize);
const seg=(a,b2,c,al,lw)=>{g.strokeStyle=rgba(c,al);g.lineWidth=lw||1;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b2.x,b2.y);g.stroke()};
const badge=(q,kind,c,al,r)=>{g.strokeStyle=rgba(c,al);g.fillStyle=rgba(c,al*.25);g.lineWidth=1.4;g.beginPath();
if(kind===0){for(let k=0;k<6;k++){const an=k*1.0472+.5236;g[k?"lineTo":"moveTo"](q.x+Math.cos(an)*r,q.y+Math.sin(an)*r)}g.closePath()}
else if(kind===1){g.arc(q.x,q.y,r,0,TAU)}
else{g.moveTo(q.x,q.y-r*1.2);g.lineTo(q.x+r*1.2,q.y);g.lineTo(q.x,q.y+r*1.2);g.lineTo(q.x-r*1.2,q.y);g.closePath()}
g.fill();g.stroke()};
const frame=ms=>{const t=ms/1000,dt=Math.min(.05,(ms-last)/1000||.016);last=ms;const S=col.dark?1:.75,T=col.teal,A=col.amber;
mx+=(tx-mx)*.05;my+=(ty-my)*.05;AY=t*.15+mx*.6;AX=.4+my*.2;
cx=W*(small?.5:.56)+mx*-30;cy=H*.5-sy*.05%200+my*-20;
g.clearRect(0,0,W,H);g.lineCap="round";
// code stream
const cam=FD*.7;g.font=`${Math.round(11*sc+2)}px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace`;
for(const p of parts){if(!still)p.z-=p.v*dt*60;if(p.z<80){p.z=2100;p.x=(Math.random()-.5)*2200;p.y=(Math.random()-.5)*1400}
const k=cam/p.z,x=W/2+(p.x+mx*-120)*k*sc,y=H/2+(p.y+my*-80)*k*sc;if(x<-60||x>W+60||y<-30||y>H+30)continue;
const f=Math.min(1,(2100-p.z)/500)*Math.min(1,p.z/500),c=p.amber?A:T,k2=cam/(p.z+90),x2=W/2+(p.x+mx*-120)*k2*sc,y2=H/2+(p.y+my*-80)*k2*sc;
seg({x,y},{x:x2,y:y2},c,.35*f*S,Math.max(.6,k*1.4));
if(p.tok&&k>.35){g.fillStyle=rgba(c,.55*f*S);g.fillText(p.tok,x+6,y)}else{g.fillStyle=rgba(c,.7*f*S);g.beginPath();g.arc(x,y,Math.max(.8,k*1.3),0,TAU);g.fill()}}
// globe glow
const gc=Pj(0,0,0),gr=R*gc.p;const gd=g.createRadialGradient(gc.x,gc.y,gr*.2,gc.x,gc.y,gr*1.5);gd.addColorStop(0,rgba(T,.1*S));gd.addColorStop(1,rgba(T,0));g.fillStyle=gd;g.beginPath();g.arc(gc.x,gc.y,gr*1.5,0,TAU);g.fill();
// latitude / longitude lines
const N=28;
for(let la=-3;la<=3;la++){const y=la/4*R,rr=Math.sqrt(R*R-y*y);let prev=null;for(let i=0;i<=N;i++){const a=i/N*TAU,q=Pj(Math.cos(a)*rr,y,Math.sin(a)*rr);if(prev)seg(prev,q,T,(.1+.14*((1-(q.z)/R)/2))*S);prev=q}}
for(let lo=0;lo<8;lo++){const b0=lo/8*Math.PI;let prev=null;for(let i=0;i<=N;i++){const a=i/N*TAU,q=Pj(Math.cos(a)*R*Math.cos(b0),Math.sin(a)*R,Math.cos(a)*R*Math.sin(b0)*0+Math.cos(a)*0+Math.sin(b0)*Math.cos(a)*R*0+Math.cos(a)*0+Math.cos(a)*R*0+Math.sin(b0)*R*Math.cos(a));
// proper meridian: circle in plane rotated by b0 around Y
const mxp=Math.cos(a)*R,myp=Math.sin(a)*R,q2=Pj(mxp*Math.cos(b0),myp,mxp*Math.sin(b0));if(prev)seg(prev,q2,T,(.08+.14*((1-q2.z/R)/2))*S);prev=q2}}
// surface dots + arcs with packets
const sp=pts.map(p=>Pj(p[0]*R,p[1]*R,p[2]*R));
sp.forEach((q,i)=>{const f=(1-q.z/R)/2,pl=.5+.5*Math.sin(t*2+pts[i][3]);g.fillStyle=rgba(i%3?T:A,(.25+.5*f)*(.6+.4*pl)*S);g.beginPath();g.arc(q.x,q.y,1.2+1.6*f*pl,0,TAU);g.fill()});
for(const ar of arcs){ar.t+=ar.sp;if(ar.t>1){ar.t=0;ar.a=pts[(Math.random()*pts.length)|0];ar.b=pts[(Math.random()*pts.length)|0]}
const c=ar.amber?A:T,pos=u=>{let x=ar.a[0]+(ar.b[0]-ar.a[0])*u,y=ar.a[1]+(ar.b[1]-ar.a[1])*u,z=ar.a[2]+(ar.b[2]-ar.a[2])*u;const l=Math.hypot(x,y,z)||1,h=1+.3*Math.sin(Math.PI*u);return Pj(x/l*R*h,y/l*R*h,z/l*R*h)};
let prev=pos(0);for(let i=1;i<=12;i++){const q=pos(i/12);seg(prev,q,c,.22*S);prev=q}
const h=pos(ar.t);g.fillStyle=rgba(c,.15*S);g.beginPath();g.arc(h.x,h.y,7,0,TAU);g.fill();g.fillStyle=rgba(c,.95*S);g.beginPath();g.arc(h.x,h.y,2.3,0,TAU);g.fill()}
// orbit rings + badges
g.font=`${Math.round(11*sc+3)}px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace`;
for(const rg of rings){const rr=R*rg.r;let prev=null;const c=rg.kind===2?A:T;
const ringPt=a=>{const x=Math.cos(a)*rr,z=Math.sin(a)*rr;const y2=z*Math.sin(rg.tilt),z2=z*Math.cos(rg.tilt);return Pj(x,y2,z2)};
for(let i=0;i<=48;i++){const q=ringPt(i/48*TAU);if(prev)seg(prev,q,c,.14*S,1);prev=q}
const q=ringPt(t*rg.sp+rg.kind*2),f=.6+.4*(1-q.z/(rr))/2*2;
g.fillStyle=rgba(c,.1*S);g.beginPath();g.arc(q.x,q.y,26*q.p,0,TAU);g.fill();
badge(q,rg.kind,c,.85*S*Math.min(1,f),11*q.p+4);g.fillStyle=rgba(c,.75*S*Math.min(1,f));g.fillText(rg.label,q.x+18*q.p+6,q.y+4)}
if(!still)raf=requestAnimationFrame(frame)};
raf=requestAnimationFrame(frame);
return()=>{cancelAnimationFrame(raf);mo.disconnect();window.removeEventListener("pointermove",onMove);window.removeEventListener("scroll",onScroll);window.removeEventListener("resize",resize)}}

/* ═══════════ 3 · Floating Windows ═══════════ */
function bgScene2(el){const g=el.getContext("2d"),still=window.matchMedia("(prefers-reduced-motion: reduce)").matches,dpr=Math.min(window.devicePixelRatio||1,2);
let W=0,H=0,sc=1,tx=0,ty=0,mx=0,my=0,sy=0,raf=0;
const rd=()=>{const k=getComputedStyle(document.documentElement);return{teal:parseColor(k.getPropertyValue("--teal-500")),amber:parseColor(k.getPropertyValue("--amber-400")),dark:document.documentElement.classList.contains("dark")}};
let col=rd();const mo=new MutationObserver(()=>{col=rd()});mo.observe(document.documentElement,{attributes:!0,attributeFilter:["class","data-theme","data-palette"]});
const resize=()=>{W=window.innerWidth;H=window.innerHeight;sc=Math.max(.5,Math.min(1.15,W/1400));el.width=W*dpr;el.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)};resize();
const small=W<700,TAU=6.2832,FD=1100,FY=340;
const rgba=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${Math.max(0,Math.min(1,a))})`;
const wins=[{x:-520,y:-120,z:120,w:210,h:148,k:0,ph:0},{x:430,y:-170,z:-60,w:225,h:155,k:1,ph:1.6},{x:-120,y:140,z:-260,w:205,h:142,k:2,ph:3.1},{x:620,y:130,z:260,w:185,h:128,k:2,ph:4.4},{x:-640,y:170,z:-200,w:178,h:120,k:1,ph:2.2},{x:60,y:-250,z:-420,w:196,h:134,k:0,ph:5}].slice(0,small?3:6);
const dots=Array.from({length:small?30:70},()=>({x:(Math.random()-.5)*1800,y:(Math.random()-.5)*900,z:(Math.random()-.5)*1200,ph:Math.random()*6.28,a:Math.random()<.3}));
const links=[];for(let i=0;i<wins.length;i++)links.push({a:i,b:(i+1)%wins.length,t:Math.random(),sp:.003+Math.random()*.003});if(wins.length>4){links.push({a:0,b:2,t:.3,sp:.004},{a:1,b:3,t:.6,sp:.0035})}
let AY=0,AX=0;
const rot=(x,y,z)=>{const c1=Math.cos(AY),s1=Math.sin(AY),x1=x*c1+z*s1,z1=-x*s1+z*c1,c2=Math.cos(AX),s2=Math.sin(AX);return[x1,y*c2-z1*s2,y*s2+z1*c2]};
const Pj=(x,y,z)=>{const q=rot(x,y,z),d=FD+q[2];if(d<250)return null;const p=FD/d*sc;return{x:W/2+q[0]*p,y:H*.46+q[1]*p,z:q[2],p}};
const fade=z=>Math.max(.15,Math.min(1,1-(z+500)/1800));
const onMove=e=>{tx=e.clientX/W-.5;ty=e.clientY/H-.5},onScroll=()=>{sy=window.scrollY};
window.addEventListener("pointermove",onMove,{passive:!0});window.addEventListener("scroll",onScroll,{passive:!0});window.addEventListener("resize",resize);
const seg=(a,b2,c,al,lw)=>{g.strokeStyle=rgba(c,al);g.lineWidth=lw||1;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b2.x,b2.y);g.stroke()};
const frame=ms=>{const t=ms/1000,S=col.dark?1:.75,T=col.teal,A=col.amber;
mx+=(tx-mx)*.05;my+=(ty-my)*.05;AY=Math.sin(t*.12)*.35+mx*.45+sy*.0002;AX=.14+my*.1;
g.clearRect(0,0,W,H);g.lineCap="round";g.lineJoin="round";
// floor grid
const gs=160,off=(t*18)%gs;
for(let k=-8;k<=8;k++){let pv=null;for(let z=-1100;z<=1100;z+=220){const p=Pj(k*gs,FY,z);if(pv&&p)seg(pv,p,T,.16*S*Math.max(0,1-Math.hypot(k*gs,z)/1300));pv=p}}
for(let k=-8;k<=8;k++){const z=k*gs-off+gs/2;let pv=null;for(let x=-1300;x<=1300;x+=260){const p=Pj(x,FY,z);if(pv&&p)seg(pv,p,T,.16*S*Math.max(0,1-Math.hypot(x,z)/1300));pv=p}}
// dots
for(const d of dots){const p=Pj(d.x,d.y+Math.sin(t*.7+d.ph)*14,d.z);if(!p)continue;g.fillStyle=rgba(d.a?A:T,.4*fade(p.z)*S);g.beginPath();g.arc(p.x,p.y,1.3+p.p,0,TAU);g.fill()}
// window geometry
const info=wins.map(w=>{const ry=Math.sin(t*.3+w.ph)*.35+(w.x>0?-.45:.45),cy2=w.y+Math.sin(t*.6+w.ph)*16,cr=Math.cos(ry),sr=Math.sin(ry);
const at=(u,v)=>Pj(w.x+(u-.5)*w.w*cr,cy2+(v-.5)*w.h,w.z+(u-.5)*w.w*sr);return{w,at,c:at(.5,.5)}});
// links
for(const l of links){const a=info[l.a].c,b2=info[l.b].c;if(!a||!b2)continue;const f=fade((a.z+b2.z)/2);seg(a,b2,T,.14*f*S);l.t=(l.t+l.sp)%1;const px=a.x+(b2.x-a.x)*l.t,py2=a.y+(b2.y-a.y)*l.t;g.fillStyle=rgba(A,.15*f*S);g.beginPath();g.arc(px,py2,7,0,TAU);g.fill();g.fillStyle=rgba(A,.95*f*S);g.beginPath();g.arc(px,py2,2.2,0,TAU);g.fill()}
// windows, far to near
info.sort((a,b2)=>(b2.c?b2.c.z:0)-(a.c?a.c.z:0));
for(const {w,at,c} of info){if(!c)continue;const q=[at(0,0),at(1,0),at(1,1),at(0,1)];if(q.some(v=>!v))continue;const f=fade(c.z),col2=w.k===1?A:T;
const poly=pts=>{g.beginPath();pts.forEach((p,i)=>g[i?"lineTo":"moveTo"](p.x,p.y));g.closePath()};
g.fillStyle=rgba(col.dark?[12,18,28]:[255,255,255],.35*f);poly(q);g.fill();
g.strokeStyle=rgba(col2,.55*f*S);g.lineWidth=1.3;poly(q);g.stroke();
// title bar
const tb=[at(0,0),at(1,0),at(1,.12),at(0,.12)];g.fillStyle=rgba(col2,.16*f*S);poly(tb);g.fill();
[.05,.1,.15].forEach((u,i)=>{const p=at(u,.06);g.fillStyle=rgba(i===0?A:T,.8*f*S);g.beginPath();g.arc(p.x,p.y,1.8*c.p+.6,0,TAU);g.fill()});
const bar=(u1,v1,u2,v2,al0,fill)=>{const al=al0*.55;const pp=[at(u1,v1),at(u2,v1),at(u2,v2),at(u1,v2)];g.fillStyle=rgba(col2,al*f*S);poly(pp);fill?g.fill():(g.strokeStyle=rgba(col2,al*f*S),g.lineWidth=1,g.stroke())};
if(w.k===0){bar(.08,.2,.42,.62,.5,0);const a1=at(.08,.2),a2=at(.42,.62),a3=at(.42,.2),a4=at(.08,.62);seg(a1,a2,col2,.25*f*S);seg(a3,a4,col2,.25*f*S);
bar(.5,.24,.9,.3,.35,1);bar(.5,.38,.8,.43,.25,1);bar(.5,.5,.7,.55,.25,1);bar(.08,.72,.4,.86,.6,1);bar(.5,.72,.9,.86,.3,0)}
else if(w.k===1){bar(.08,.2,.92,.3,.3,1);for(let i=0;i<3;i++)bar(.08,.38+i*.17,.92,.5+i*.17,.3,0);bar(.12,.42,.5,.46,.5,1);bar(.12,.59,.7,.63,.5,1);bar(.12,.76,.4,.8,.5,1)}
else{const ls=[.5,.8,.6,.35,.7,.45,.65];ls.forEach((L,i)=>{const v=.2+i*.1,ind=(i===1||i===2||i===5)?.14:.06;bar(.08+ind,v,.08+ind+L*.6,v+.035,i%3===0?.65:.35,1)})}}
if(!still)raf=requestAnimationFrame(frame)};
raf=requestAnimationFrame(frame);
return()=>{cancelAnimationFrame(raf);mo.disconnect();window.removeEventListener("pointermove",onMove);window.removeEventListener("scroll",onScroll);window.removeEventListener("resize",resize)}}

/* ═══════════ 4 · Floating Shapes ═══════════ */
function bgSceneShapes(el){const g=el.getContext("2d"),reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches,dpr=Math.min(window.devicePixelRatio||1,2);let W=0,H=0,raf=0,mx=0,my=0,sy=0;const rdc=()=>{const k=getComputedStyle(document.documentElement);return{teal:parseColor(k.getPropertyValue("--teal-500")),amber:parseColor(k.getPropertyValue("--amber-400")),dark:document.documentElement.classList.contains("dark")}};let colors=rdc();const mo=new MutationObserver(()=>{colors=rdc()});mo.observe(document.documentElement,{attributes:!0,attributeFilter:["class","data-theme","data-palette"]});const resize=()=>{W=window.innerWidth;H=window.innerHeight;el.width=W*dpr;el.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)};resize();const count=W<700?6:12,objs=Array.from({length:count},(_,i)=>({shape:SHAPES[i%3],amber:i%4===3,x:Math.random(),y:Math.random(),z:.4+Math.random()*.6,size:26+Math.random()*56,ax:Math.random()*6,ay:Math.random()*6,vx:(Math.random()-.5)*.012,vy:(Math.random()-.5)*.012,ph:Math.random()*6}));const onMove=e=>{mx=e.clientX/W-.5;my=e.clientY/H-.5},onScroll=()=>{sy=window.scrollY};window.addEventListener("pointermove",onMove,{passive:!0});window.addEventListener("scroll",onScroll,{passive:!0});window.addEventListener("resize",resize);const rot=(q,ax,ay)=>{const cx=Math.cos(ax),sx=Math.sin(ax),cy=Math.cos(ay),sn=Math.sin(ay),y1=q[1]*cx-q[2]*sx,z1=q[1]*sx+q[2]*cx;return[q[0]*cy+z1*sn,y1,-q[0]*sn+z1*cy]};const draw=time=>{g.clearRect(0,0,W,H);const base=colors.dark?1:.7;for(const o of objs){o.ax+=o.vx+my*.004;o.ay+=o.vy+mx*.004;const cl=o.amber?colors.amber:colors.teal,rgba=a=>`rgba(${cl[0]},${cl[1]},${cl[2]},${a*base})`,px=o.x*W+mx*60*o.z,span=H+160,py2=((o.y*H-sy*.12*o.z)%span+span)%span-80+Math.sin(time/1500+o.ph)*14,sc=o.size*o.z,pts=o.shape.v.map(q=>{const r=rot(q,o.ax,o.ay),k=1/(1-r[2]*.12);return[px+r[0]*sc*k,py2+r[1]*sc*k,r[2]]});g.lineWidth=1;for(const[a2,b2]of o.shape.e){g.strokeStyle=rgba(.16+.12*o.z+(pts[a2][2]+pts[b2][2])/2*.04);g.beginPath();g.moveTo(pts[a2][0],pts[a2][1]);g.lineTo(pts[b2][0],pts[b2][1]);g.stroke()}g.fillStyle=rgba(.4);for(const q of pts){g.beginPath();g.arc(q[0],q[1],1.6,0,6.283);g.fill()}}reduce||(raf=requestAnimationFrame(draw))};raf=requestAnimationFrame(draw);return()=>{cancelAnimationFrame(raf);mo.disconnect();window.removeEventListener("pointermove",onMove);window.removeEventListener("scroll",onScroll);window.removeEventListener("resize",resize)}}

export type SceneRenderer = (canvas: HTMLCanvasElement) => () => void

/** Order matches SCENES[].id in lib/scene.ts (0..3). */
export const SCENE_RENDERERS: SceneRenderer[] = [bgScene0, bgScene1, bgScene2, bgSceneShapes]
