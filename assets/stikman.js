/* Stikman: the drawing code shared by every live figure on the site.
   Right-handed, seen face-on, target to the right.
   Works in the browser (window.Stikman) and in Node (tools/render-poses.js). */
(function (root) {
let ST = 'B'; // look: A classic, B signature (cap and smile), C pure line
const COL = { s: 'var(--sh)', a: 'var(--arm)', c: 'var(--club)', r: 'var(--rt)' };
const col = k => COL[k];
const rad=d=>d*Math.PI/180,dir=d=>[-Math.sin(rad(d)),Math.cos(rad(d))],r1=n=>Math.round(n*10)/10;
const L=(a,b,c,w,x='')=>`<line x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${x}/>`;
const T=(x,y,s,o={})=>`<text x="${r1(x)}" y="${r1(y)}" text-anchor="${o.a||'middle'}" font-family="var(--head)" font-size="${o.f||24}" fill="${o.c||'var(--ink)'}">${s}</text>`;
const dot=(q,r=7)=>`<circle cx="${r1(q[0])}" cy="${r1(q[1])}" r="${r}" fill="var(--bg)" stroke="var(--ink)" stroke-width="4"/>`;
const arrow=(a,b,c,w=5)=>{const ang=Math.atan2(b[1]-a[1],b[0]-a[0]),h=16;return L(a,b,c,w)+`<path d="M${r1(b[0]-h*Math.cos(ang-.5))} ${r1(b[1]-h*Math.sin(ang-.5))} L${r1(b[0])} ${r1(b[1])} L${r1(b[0]-h*Math.cos(ang+.5))} ${r1(b[1]-h*Math.sin(ang+.5))}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`};

// pose library: a = left arm (0 hanging, + toward backswing), b = wrist hinge, r = shoulder turn 0..1
const P={address:{a:14,b:-8,r:0},takeaway:{a:62,b:58,r:.45},top:{a:132,b:98,r:.85},lap:{a:88,b:92,r:.5,dn:1},late:{a:40,b:60,r:.3,dn:1},impact:{a:-6,b:0,r:.15,dn:1},ext:{a:-48,b:-26,r:.5,dn:1},finish:{a:-128,b:-96,r:.9,dn:1}};
const ease=u=>u<.5?2*u*u:1-2*(1-u)*(1-u);
function geo(p,o={}){
 // fin = 0 through extension, 1 at the finish: the body stands tall over the left foot, the shoulders level out and the arms stay long
 const fin=p.fin??(p.dn?Math.min(1,Math.max(0,(-62-p.a)/38)):0),La=(o.La||130)+34*fin,Lc=o.Lc||172,H=[300+(p.hub||0)+40*fin,250-7*fin];
 const th=rad((p.th??(p.a>=0?-p.r*105:p.r*120))+18*fin),hw=58,vx=hw*Math.cos(th),vy=-.62*hw*Math.sin(th)*(1-.85*fin),al=-rad(6+12*(+p.dn||0))*(1-fin);
 const sx=vx*Math.cos(al)-vy*Math.sin(al),sy=vx*Math.sin(al)+vy*Math.cos(al),S=[H[0]+sx,H[1]+sy],R=[H[0]-sx,H[1]-sy];
 const da=dir(p.a),Pp=[S[0]+da[0]*La,S[1]+da[1]*La],dc=dir(p.a+p.b),C=[Pp[0]+dc[0]*Lc,Pp[1]+dc[1]*Lc];
 // the right elbow always points down toward the right hip: folded at the top, close to the side coming down, long after the strike.
 // hi = near the top, where it makes about a right angle under the left arm. Seen face on, the part of the fold that points at you is hidden, so the elbow can cross the arm line without a jump
 const dx=Pp[0]-R[0],dy=Pp[1]-R[1],d=Math.max(1,Math.hypot(dx,dy)),u0=Math.min(1,Math.max(0,(p.a-60)/45)),hi=u0*u0*(3-2*u0),x0=Math.max(0,66*66-d*d/4),h0=x0?Math.sqrt(x0)*x0/(x0+400*Math.max(0,fin)):0,fold=h0+Math.max(0,56-h0)*hi,q=[-.1+.55*hi,1],along=(q[0]*dx+q[1]*dy)/d;
 const E=[(R[0]+Pp[0])/2+fold*(q[0]-along*dx/d),(R[1]+Pp[1])/2+fold*(q[1]-along*dy/d)];
 return {H,S,R,P:Pp,C,E,p};
}
// where the head faces: eyes on the ball from address through extension, then round to the target at the finish.
// t = tilt in degrees (+ leans the crown toward the target), d = face shift, k = 0 facing out of the page, 1 facing the target
const TILT=[[132,10],[90,-6],[40,-10],[0,-16],[-50,-28],[-62,-28],[-100,0]];
function look(p){
 const dn=Math.min(1,Math.max(0,+p.dn||0)),r=p.th===undefined?(p.r||0)/.85:-p.th/89;let t=p.a>=132?10:0;
 for(let i=0;i<TILT.length-1;i++){const [a0,t0]=TILT[i],[a1,t1]=TILT[i+1];if(p.a<=a0&&p.a>=a1){const u=(a0-p.a)/(a0-a1);t=t0+(t1-t0)*u*u*(3-2*u);break}}
 t=10*Math.min(1,Math.max(0,r))*(1-dn)+t*dn;const u=dn*Math.min(1,Math.max(0,(-62-p.a)/50)),k=u*u*(3-2*u),d=t>0?-.4*t:-t/14;
 return {t:r1(t),d:d+(8-d)*k,k}}
function head(g){
 const x=r1(g.H[0]-4),y=r1(g.H[1]-62),ink='var(--ink)';
 if(ST==='C')return `<circle cx="${x}" cy="${y}" r="30" fill="${ink}"/>`;
 const {t,d,k}=look(g.p||{}),m=(a,b)=>r1(a+(b-a)*k),ey=ST==='B'?m(10,-3):m(4,-4),eye=n=>`<circle cx="${r1(n+d)}" cy="${ey}" r="3.5" fill="${ink}"/>`;
 let s=`<circle r="34" fill="var(--bg)" stroke="${ink}" stroke-width="${ST==='B'?8:7}"/>`+eye(-10)+eye(10);
 if(ST==='B'){const l=m(-32+d,20),q=m(32+d,58),lo=m(-38+d,16),ro=m(38+d,64); // the brim slides around with the face
  s+=`<path d="M-35 -14.8 A38 38 0 0 1 35 -14.8 L35 -9 L-35 -9 Z" fill="${ink}"/><path d="M${l} -12 L${q} -12 Q${r1(ro+5)} -4 ${ro} -1 Q${r1((lo+ro)/2)} ${m(6,-3)} ${lo} -1 Q${r1(lo-5)} -4 ${l} -12 Z" fill="${ink}"/>`
  +`<path d="M${r1(d-8)} ${m(19,12)} q8 7 16 0" stroke="${ink}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`}
 return `<g transform="translate(${x},${y}) rotate(${t})">${s}</g>`;
}
// clubhead = the small line, the same rule as the book's figures (visuals/chN pages): angled so it never reads as an open face.
// ph = club angle, 0 hanging down, + toward the backswing. At the ball the line is the face edge, straight up and down behind the ball;
// as the club rises it opens to a wide angle with the shaft, clockwise going back and coming down, the other way past the ball
function clubhead(g,c,w){const [P,C]=[g.P,g.C],u=Math.atan2(C[1]-P[1],C[0]-P[0]),near=g.p.a+g.p.b;let ph=u*180/Math.PI-90;ph+=360*Math.round((near-ph)/360);
 const m=Math.abs(ph),o=m<=15?-m:m<60?-15+(m-15)*70/45:m<=180?55:ph>0?Math.max(42,55-(m-180)*13/50):55,d=u+Math.sign(ph)*rad(o),l=m<=15?15:Math.min(17,15+(m-15)/10);
 return L(C,[C[0]+Math.cos(d)*l,C[1]+Math.sin(d)*l],c,w)}
// one Stikman. on = levers in color ('sacr'), pads = [trail, lead] darkness
function man(g,o={}){
 const on=o.on??'sacr',ink='var(--ink)',w=ST==='C'?5:7,p=g.p,lb=o.lb===false?null:(o.lb||lbAuto(p)),hip=lb?[300+lb.hx,365]:[300,365],hw=70*(1-.4*(lb?lb.h:p.r)),hl=[hip[0]+hw/2,hip[1]],hr=[hip[0]-hw/2,hip[1]];
 const kl=lb?lb.kl:[350,465],kt=lb?lb.kt:[252,465],hu=lb?lb.heel:0,at=[242+10*hu,558-26*hu],tt=[241+3*hu,562],fl=1-Math.min(1,hu*2.5); // right foot nearly square to the target line: face on you see the front of the shoe, with a very small flare; it fades into the toe as the heel comes up
 let s=`<ellipse cx="300" cy="568" rx="190" ry="10" fill="var(--line)"/>`;
 if(o.pads)s+=`<ellipse cx="240" cy="566" rx="28" ry="10" fill="${ink}" fill-opacity="${o.pads[0]}"/><ellipse cx="366" cy="562" rx="34" ry="9" fill="${ink}" fill-opacity="${o.pads[1]}"/>`;
 s+=L(hl,kl,ink,w)+L(kl,[358,558],ink,w)+L(hr,kt,ink,w)+L(kt,at,ink,w)+L([358,558],[382,560],ink,w)+L(at,tt,ink,w)+(fl>.25?`<g opacity="${r1(Math.min(1,(fl-.25)/.35))}" transform="translate(${r1(tt[0])} 569) scale(${r1(70+fl*30)/100})"><path d="M-20 0 C-24 -12 -18 -21 -9 -21 C-3 -21 0 -24 6 -24 C13 -24 17 -18 16 0 Z" fill="var(--bg)" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/><path d="M-18 -8 Q-9 -16 1 -7" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/></g>`:'')+L(hr,hl,ink,w)+L(g.H,hip,ink,w);
 s+=`<circle cx="${o.bx??300}" cy="551" r="8" fill="var(--bg)" stroke="var(--soft)" stroke-width="2.5"/>`;
 const hi=k=>on.includes(k),W=o.w||10,da=k=>'';
 const seg=(k,a,b,ww)=>hi(k)?L(a,b,col(k),ww,da(k)):L(a,b,ink,k==='c'?4:w);
 s+=seg('r',g.R,g.E,W)+seg('r',g.E,g.P,W)+seg('s',g.R,g.S,W)+seg('a',g.S,g.P,W)+seg('c',g.P,g.C,W*.7);
 s+=clubhead(g,hi('c')?col('c'):ink,hi('c')?W:6);
 s+=head(g);
 if(hi('s'))s+=dot(g.H,6);
 if(hi('s')||hi('a'))s+=dot(g.S);
 if(hi('a')||hi('c'))s+=dot(g.P,6);
 if(hi('r'))s+=dot(g.R,6)+dot(g.E,6);
 return s;
}
function hinge(g,word='hinge',f=24){
 const r=38,a1=Math.atan2(g.P[1]-g.S[1],g.P[0]-g.S[0]),a2=Math.atan2(g.C[1]-g.P[1],g.C[0]-g.P[0]);
 let d=a2-a1;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;if(Math.abs(d)<.3)return '';
 const q1=[g.P[0]+Math.cos(a1)*r,g.P[1]+Math.sin(a1)*r],q2=[g.P[0]+Math.cos(a2)*r,g.P[1]+Math.sin(a2)*r],m=a1+d/2;
 return `<path d="M${r1(q1[0])} ${r1(q1[1])} A${r} ${r} 0 0 ${d>0?1:0} ${r1(q2[0])} ${r1(q2[1])}" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-dasharray="5 5"/>`+T(g.P[0]+Math.cos(m)*(70+f),g.P[1]+Math.sin(m)*(70+f)+8,word,{f});
}
// lower body keyframes (Stikman's own coordinates): hx = pelvis shift toward target, h = hip turn 0..1,
// kl / kt = lead / trail knee, heel = trail heel lift 0..1, pads = [trail, lead] pressure, hips = turn arrow (-1 back, +1 through)
const LB={address:{hx:0,h:0,kl:[350,465],kt:[252,465],heel:0,pads:[.35,.35],hips:0},
 takeaway:{hx:-2,h:.22,kl:[340,467],kt:[253,464],heel:0,pads:[.6,.25],hips:-1},
 top:{hx:0,h:.45,kl:[320,472],kt:[254,463],heel:0,pads:[.8,.15],hips:-1},
 lap:{hx:8,h:.3,kl:[352,464],kt:[262,467],heel:.05,pads:[.3,.7],hips:1},
 impact:{hx:16,h:.6,kl:[360,460],kt:[302,472],heel:.35,pads:[.2,.8],hips:1},
 after:{hx:30,h:.85,kl:[364,459],kt:[308,470],heel:.8,pads:[.08,.9],hips:1}};
// after the strike: right arm extended, both arms and the club reaching toward the target, club level
const AFTER={a:-54,b:-35,r:.45,dn:1};
const BALL=()=>r1(geo(P.address).C[0]+16);
LB.finish={hx:46,h:1,kl:[363,460],kt:[312,466],heel:1,pads:[.04,.95],hips:1};
// lower body for any pose: backswing blends address to top by the shoulder turn; downswing follows the left arm from top to finish
function lbAuto(p){const lr=(A,B,t)=>{t=Math.min(1,Math.max(0,t));const m=(a,b)=>a+(b-a)*t;return {hx:m(A.hx,B.hx),h:m(A.h,B.h),kl:[m(A.kl[0],B.kl[0]),m(A.kl[1],B.kl[1])],kt:[m(A.kt[0],B.kt[0]),m(A.kt[1],B.kt[1])],heel:m(A.heel,B.heel)}};
 if(!p.dn)return lr(LB.address,LB.top,p.r/.85);
 const K=[[118,LB.top],[90,LB.lap],[-6,LB.impact],[-52,LB.after],[-128,LB.finish]];
 for(let i=0;i<K.length-1;i++){const [a0,A]=K[i],[a1,B]=K[i+1];if(p.a>=a1)return lr(A,B,(a0-p.a)/(a0-a1))}
 return lr(LB.finish,LB.finish,0)}
function hipTurn(g,lb){if(!lb.hips)return '';const c=[300+lb.hx,402],w=40,dd=lb.hips;
 const a=[c[0]-w*dd,c[1]],b=[c[0]+w*dd,c[1]],m=[c[0],c[1]+16];
 return `<path d="M${r1(a[0])} ${r1(a[1])} Q${r1(m[0])} ${r1(m[1]+12)} ${r1(b[0])} ${r1(b[1])}" fill="none" stroke="var(--soft)" stroke-width="4"/>`+arrow([b[0]-dd*14,b[1]+6],[b[0],b[1]],'var(--soft)',4)}
// One full swing. swing(t), t 0..1, runs address to finish through the book's own positions. They are joined by the smoothest
// motion that passes through them: the least total jerk, starting and ending at rest, so nothing stops, jumps or doubles back.
const AT={address:0,takeaway:.205,top:.43,lap:.565,impact:.665,after:.745,finish:1};
function motion(keys,N=160){ // keys = [[time, [numbers]]]; gives back a function of time
 const n=N+1,w=keys[0][1].length,A=Array.from({length:n},()=>new Float64Array(n)),B=Array.from({length:n},()=>new Float64Array(w)),D=[-1,3,-3,1];
 for(let i=0;i+3<n;i++)D.forEach((p,r)=>D.forEach((q,c)=>{A[i+r][i+c]+=p*q*1e3}));
 const pin=(x,v)=>{const i=Math.min(N-1,Math.floor(x*N)),u=[i+1-x*N,x*N-i];for(let r=0;r<2;r++){for(let c=0;c<2;c++)A[i+r][i+c]+=1e5*u[r]*u[c];v.forEach((y,c)=>{B[i+r][c]+=1e5*u[r]*y})}};
 keys.forEach(([x,v])=>pin(x,v));[1,2].forEach(i=>{pin(i/N,keys[0][1]);pin(1-i/N,keys[keys.length-1][1])});
 for(let k=0;k<n;k++)for(let r=k+1;r<Math.min(n,k+4);r++){const f=A[r][k]/A[k][k];for(let c=k;c<Math.min(n,k+4);c++)A[r][c]-=f*A[k][c];for(let c=0;c<w;c++)B[r][c]-=f*B[k][c]}
 for(let k=n-1;k>=0;k--)for(let c=0;c<w;c++){for(let q=k+1;q<Math.min(n,k+4);q++)B[k][c]-=A[k][q]*B[q][c];B[k][c]/=A[k][k]}
 return t=>{const g=Math.min(1,Math.max(0,t))*N,i=Math.min(N-1,Math.floor(g)),u=g-i,[a,b,c,d]=[-1,0,1,2].map(k=>B[Math.min(N,Math.max(0,i+k))]);
  return Array.from(b,(y,q)=>y+.5*u*(c[q]-a[q]+u*(2*a[q]-5*y+4*c[q]-d[q]+u*(3*(y-c[q])+d[q]-a[q]))))}}
const TH={address:0,takeaway:-47,top:-89,lap:-70,impact:18,after:54,finish:108};
const POSE={address:P.address,takeaway:P.takeaway,top:P.top,lap:P.lap,impact:P.impact,after:AFTER,finish:P.finish};
const chan=k=>{const p=POSE[k],b=LB[k];return [p.a,p.b,TH[k],p.dn?1:0,b.hx,b.h,b.kl[0],b.kl[1],b.kt[0],b.kt[1],b.heel,b.pads[0],b.pads[1],{top:-20}[k]||0,k==='finish'?1:0]};
const track=motion(Object.keys(AT).map(k=>[AT[k],chan(k)]));
function swing(t){const v=track(t),one=x=>Math.min(1,Math.max(0,x));
 return {p:{a:v[0],b:v[1],r:0,th:v[2],dn:one(v[3]),hub:v[13],fin:v[14]},lb:{hx:v[4],h:v[5],kl:[v[6],v[7]],kt:[v[8],v[9]],heel:one(v[10]),pads:[one(v[11]),one(v[12])],hips:t<.02||t>.92?0:t<.44?-1:1}}}
// the body at time t; the club reaches a touch farther around the strike, so it meets the ball
const reach=t=>172+18*Math.exp(-(((t-AT.impact+.012)/.04)**2)),at=t=>geo(swing(t).p,{Lc:reach(t)});
// the moment the clubhead reaches the ball
const HIT=(()=>{let t=AT.lap;while(at(t).C[0]<geo(P.address).C[0]&&t<1)t+=.001;return t})();
// Stikman at time t of the swing, as SVG inner markup; once struck, the ball flies off toward the target
function figure(t,o={}){const s=swing(t),g=at(t),f=(t-HIT)/.045,gone=f>0;
 return man(g,{on:o.on||'',lb:s.lb,pads:o.pads===false?null:o.pads||s.lb.pads,bx:gone||o.dry?9999:BALL()})+(o.turn?hipTurn(g,s.lb):'')
 +(gone&&!o.dry&&f<1.5?`<circle cx="${r1(BALL()+300*f)}" cy="${r1(551-190*f)}" r="8" fill="var(--bg)" stroke="var(--soft)" stroke-width="2.5"/>`:'')}
// the clubhead's path between two times, as points
function path(t0,t1,n=120){const out=[];for(let i=0;i<=n;i++)out.push(at(t0+(t1-t0)*i/n).C);return out}
// pendulum swing: u runs -1 (through) .. 1 (back); size 0 = waist high, 1 = three-quarter
function pendulum(u, size) {
  const back = size ? { a: 88, b: 78, r: .62 } : { a: 44, b: 46, r: .32 };
  const thru = size ? { a: -88, b: -66, r: .7 } : { a: -50, b: -38, r: .42 };
  const at = P.address, m = (x, y, t) => x + (y - x) * t;
  const p = u >= 0 ? { fin: 0, a: m(at.a, back.a, u), b: m(at.b, back.b, u), r: 0, th: -105 * back.r * u }
                   : { fin: 0, a: m(at.a, thru.a, -u), b: m(at.b, thru.b, -u), r: 0, th: 120 * thru.r * -u };
  const x = Math.min(1, Math.max(0, (at.a - p.a) / 40)); p.dn = x * x * (3 - 2 * x);
  const A = LB.address, B = u >= 0 ? LB.top : LB.after, t = Math.abs(u) * (size ? .8 : .5);
  const mv = (i, j) => [m(i[0], j[0], t), m(i[1], j[1], t)];
  const lb = { hx: m(A.hx, B.hx, t), h: m(A.h, B.h, t), kl: mv(A.kl, B.kl), kt: mv(A.kt, B.kt), heel: m(A.heel, B.heel, t), pads: mv(A.pads, B.pads), hips: 0 };
  return { p, lb };
}
const api = { P, LB, AFTER, BALL, geo, man, hinge, hipTurn, lbAuto, motion, reach, swing, AT, HIT, figure, path, pendulum, L, T, dot, arrow, r1, rad, dir, ease,
  get look() { return ST; }, set look(v) { ST = v; } };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Stikman = api;
})(typeof window !== 'undefined' ? window : globalThis);
