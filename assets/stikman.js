/* Stikman: the drawing code shared by every live figure on the site.
   Right-handed, seen face-on, target to the right.
   Works in the browser (window.Stikman) and in Node (tools/render-poses.js). */
(function (root) {
let ST = 'B'; // look: A classic, B signature (cap and smile), C pure line
const COL = { s: 'var(--sh)', a: 'var(--arm)', c: 'var(--club)', r: 'var(--rt)' };
const col = k => COL[k];
const rad=d=>d*Math.PI/180,dir=d=>[-Math.sin(rad(d)),Math.cos(rad(d))],r1=n=>Math.round(n*10)/10;
const L=(a,b,c,w,x='')=>`<line x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${x}/>`;
const T=(x,y,s,o={})=>`<text x="${r1(x)}" y="${r1(y)}" text-anchor="${o.a||'middle'}" font-family="Kalam,cursive" font-size="${o.f||24}" fill="${o.c||'var(--ink)'}">${s}</text>`;
const dot=(q,r=7)=>`<circle cx="${r1(q[0])}" cy="${r1(q[1])}" r="${r}" fill="var(--bg)" stroke="var(--ink)" stroke-width="4"/>`;
const arrow=(a,b,c,w=5)=>{const ang=Math.atan2(b[1]-a[1],b[0]-a[0]),h=16;return L(a,b,c,w)+`<path d="M${r1(b[0]-h*Math.cos(ang-.5))} ${r1(b[1]-h*Math.sin(ang-.5))} L${r1(b[0])} ${r1(b[1])} L${r1(b[0]-h*Math.cos(ang+.5))} ${r1(b[1]-h*Math.sin(ang+.5))}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`};

// pose library: a = left arm (0 hanging, + toward backswing), b = wrist hinge, r = shoulder turn 0..1
const P={address:{a:14,b:-8,r:0},takeaway:{a:62,b:58,r:.45},top:{a:118,b:96,r:.85},lap:{a:90,b:92,r:.5,dn:1},late:{a:40,b:60,r:.3,dn:1},impact:{a:-6,b:0,r:.15,dn:1},ext:{a:-48,b:-26,r:.5,dn:1},finish:{a:-128,b:-96,r:.9,dn:1}};
const ease=u=>u<.5?2*u*u:1-2*(1-u)*(1-u);
function geo(p,o={}){
 const La=o.La||130,Lc=o.Lc||172,H=[300+(p.hub||0),250];const th=rad(p.th??(p.a>=0?-p.r*105:p.r*120)),hw=58,vx=hw*Math.cos(th),vy=-.62*hw*Math.sin(th),al=-rad(6+12*(+p.dn||0));
 const sx=vx*Math.cos(al)-vy*Math.sin(al),sy=vx*Math.sin(al)+vy*Math.cos(al),S=[H[0]+sx,H[1]+sy],R=[H[0]-sx,H[1]-sy];
 const da=dir(p.a),Pp=[S[0]+da[0]*La,S[1]+da[1]*La],dc=dir(p.a+p.b),C=[Pp[0]+dc[0]*Lc,Pp[1]+dc[1]*Lc];
 const Lu=68,Lf=64,dx=Pp[0]-R[0],dy=Pp[1]-R[1],d=Math.hypot(dx,dy);
 // the elbow always folds to the same side, so it never jumps
 const a1=Math.acos(Math.max(-1,Math.min(1,(Lu*Lu+d*d-Lf*Lf)/(2*Lu*d)))),bb=Math.atan2(dy,dx);let E=[R[0]+Math.cos(bb-a1)*Lu,R[1]+Math.sin(bb-a1)*Lu];
 // near the top of the backswing the right elbow folds down under the left arm, so the right arm stays visible (blended so animations don't jump)
 const tu=(1-Math.min(1,+p.dn||0))*Math.min(1,Math.max(0,(p.a-80)/30));if(tu>0){const Et=[(R[0]+Pp[0])/2+14,Math.max(R[1],Pp[1])+58];E=[E[0]+(Et[0]-E[0])*tu,E[1]+(Et[1]-E[1])*tu]}
 return {H,S,R,P:Pp,C,E,p};
}
function head(g){
 const x=g.H[0]-4,y=g.H[1]-62,ink='var(--ink)';
 if(ST==='C')return `<circle cx="${x}" cy="${y}" r="30" fill="${ink}"/>`;
 let s=`<circle cx="${x}" cy="${y}" r="34" fill="var(--bg)" stroke="${ink}" stroke-width="${ST==='B'?8:7}"/><circle cx="${x-10}" cy="${y-4}" r="3.5" fill="${ink}"/><circle cx="${x+10}" cy="${y-4}" r="3.5" fill="${ink}"/>`;
 if(ST==='B')s+=`<path d="M${x-36} ${y-10} A36 36 0 0 1 ${x+36} ${y-10} Z" fill="${ink}"/><path d="M${x+30} ${y-11} q22 -2 36 6" stroke="${ink}" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M${x-9} ${y+12} q9 7 18 0" stroke="${ink}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
 return s;
}
// one Stikman. on = levers in color ('sacr'), pads = [trail, lead] darkness
function man(g,o={}){
 const on=o.on??'sacr',ink='var(--ink)',w=ST==='C'?5:7,p=g.p,lb=o.lb===false?null:(o.lb||lbAuto(p)),hip=lb?[300+lb.hx,365]:[300,365],hw=70*(1-.4*(lb?lb.h:p.r)),hl=[hip[0]+hw/2,hip[1]],hr=[hip[0]-hw/2,hip[1]];
 const kl=lb?lb.kl:[350,465],kt=lb?lb.kt:[252,465],hu=lb?lb.heel:0,at=[242+10*hu,558-26*hu],tt=hu?[232+12*hu,561]:[218,560];
 let s=`<ellipse cx="300" cy="568" rx="190" ry="10" fill="var(--line)"/>`;
 if(o.pads)s+=`<ellipse cx="236" cy="562" rx="34" ry="9" fill="${ink}" fill-opacity="${o.pads[0]}"/><ellipse cx="366" cy="562" rx="34" ry="9" fill="${ink}" fill-opacity="${o.pads[1]}"/>`;
 s+=L(hl,kl,ink,w)+L(kl,[358,558],ink,w)+L(hr,kt,ink,w)+L(kt,at,ink,w)+L([358,558],[382,560],ink,w)+L(at,tt,ink,w)+L(hr,hl,ink,w)+L(g.H,hip,ink,w);
 s+=`<circle cx="${o.bx??300}" cy="551" r="8" fill="var(--bg)" stroke="var(--soft)" stroke-width="2.5"/>`;
 const hi=k=>on.includes(k),W=o.w||10,da=k=>'';
 const seg=(k,a,b,ww)=>hi(k)?L(a,b,col(k),ww,da(k)):L(a,b,ink,k==='c'?4:w);
 s+=seg('r',g.R,g.E,W)+seg('r',g.E,g.P,W)+seg('s',g.R,g.S,W)+seg('a',g.S,g.P,W)+seg('c',g.P,g.C,W*.7);
 // the toe of the club stands square to the shaft: toe up going back, foreshortened at the ball, toe up going through
 const ux=g.C[0]-g.P[0],uy=g.C[1]-g.P[1],ul=Math.hypot(ux,uy)/16/(o.toe??-1),tk=`${r1(uy/ul)} ${r1(-ux/ul)}`;
 s+=`<path d="M${r1(g.C[0])} ${r1(g.C[1])} l${tk}" stroke="${hi('c')?col('c'):ink}" stroke-width="${hi('c')?W:6}" stroke-linecap="round"/>`;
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
 top:{hx:-4,h:.45,kl:[328,470],kt:[254,463],heel:0,pads:[.8,.15],hips:-1},
 lap:{hx:8,h:.3,kl:[352,464],kt:[262,467],heel:.05,pads:[.3,.7],hips:1},
 impact:{hx:16,h:.6,kl:[360,460],kt:[302,472],heel:.35,pads:[.2,.8],hips:1},
 after:{hx:22,h:.85,kl:[362,458],kt:[318,476],heel:.8,pads:[.08,.9],hips:1}};
// after the strike: right arm extended, both arms reaching toward the target, club rising
const AFTER={a:-50,b:-88,r:.45,dn:1};
const BALL=()=>r1(geo(P.address).C[0]+4);
LB.finish={hx:26,h:1,kl:[364,456],kt:[330,470],heel:1,pads:[.04,.95],hips:1};
// lower body for any pose: backswing blends address to top by the shoulder turn; downswing follows the left arm from top to finish
function lbAuto(p){const lr=(A,B,t)=>{t=Math.min(1,Math.max(0,t));const m=(a,b)=>a+(b-a)*t;return {hx:m(A.hx,B.hx),h:m(A.h,B.h),kl:[m(A.kl[0],B.kl[0]),m(A.kl[1],B.kl[1])],kt:[m(A.kt[0],B.kt[0]),m(A.kt[1],B.kt[1])],heel:m(A.heel,B.heel)}};
 if(!p.dn)return lr(LB.address,LB.top,p.r/.85);
 const K=[[118,LB.top],[90,LB.lap],[-6,LB.impact],[-52,LB.after],[-128,LB.finish]];
 for(let i=0;i<K.length-1;i++){const [a0,A]=K[i],[a1,B]=K[i+1];if(p.a>=a1)return lr(A,B,(a0-p.a)/(a0-a1))}
 return lr(LB.finish,LB.finish,0)}
function hipTurn(g,lb){if(!lb.hips)return '';const c=[300+lb.hx,402],w=40,dd=lb.hips;
 const a=[c[0]-w*dd,c[1]],b=[c[0]+w*dd,c[1]],m=[c[0],c[1]+16];
 return `<path d="M${r1(a[0])} ${r1(a[1])} Q${r1(m[0])} ${r1(m[1]+12)} ${r1(b[0])} ${r1(b[1])}" fill="none" stroke="var(--soft)" stroke-width="4"/>`+arrow([b[0]-dd*14,b[1]+6],[b[0],b[1]],'var(--soft)',4)}
// One full swing. swing(t), t 0..1, runs address to finish through the book's own positions,
// joined by a monotone curve so nothing jumps or stops on the way.
const ANG={address:90,takeaway:62,top:40,lap:62,impact:90,after:135,finish:150};
const STOPS=[[0,'address'],[.17,'takeaway'],[.36,'top'],[.42,'top'],[.56,'lap'],[.68,'impact'],[.79,'after'],[1,'finish']];
const TH={address:0,takeaway:-47,top:-89,lap:-82,impact:18,after:54,finish:108};
const POSE={address:P.address,takeaway:P.takeaway,top:P.top,lap:P.lap,impact:P.impact,after:AFTER,finish:P.finish};
const chan=k=>{const p=POSE[k],b=LB[k];return [p.a,p.b,TH[k],p.dn?1:0,b.hx,b.h,b.kl[0],b.kl[1],b.kt[0],b.kt[1],b.heel,b.pads[0],b.pads[1],ANG[k],{after:6,finish:26}[k]||0]};
const XS=STOPS.map(s=>s[0]),YS=STOPS.map(s=>chan(s[1]));
const SLOPE=YS[0].map((_,c)=>{const d=[];for(let i=0;i<XS.length-1;i++)d.push((YS[i+1][c]-YS[i][c])/(XS[i+1]-XS[i]));
 return XS.map((_,i)=>i===0||i===XS.length-1||d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]))});
function swing(t){t=Math.min(1,Math.max(0,t));let i=0;while(i<XS.length-2&&t>XS[i+1])i++;const h=XS[i+1]-XS[i],u=(t-XS[i])/h,u2=u*u,u3=u2*u;
 const v=YS[0].map((_,c)=>(2*u3-3*u2+1)*YS[i][c]+(u3-2*u2+u)*h*SLOPE[c][i]+(3*u2-2*u3)*YS[i+1][c]+(u3-u2)*h*SLOPE[c][i+1]);
 return {p:{a:v[0],b:v[1],r:0,th:v[2],dn:v[3],hub:v[14]},lb:{hx:v[4],h:v[5],kl:[v[6],v[7]],kt:[v[8],v[9]],heel:v[10],pads:[v[11],v[12]],hips:t<.02||t>.9?0:t<.42?-1:1},ang:v[13],toe:Math.min(1,Math.max(-1,(t-.693)/.025))}}
const AT={address:0,takeaway:.17,top:.39,lap:.56,impact:.68,after:.79,finish:1};
// the body at time t; the club reaches a touch farther around the strike, so it meets the ball
const at=t=>geo(swing(t).p,{Lc:172+18*Math.exp(-(((t-.668)/.04)**2))});
// the moment the clubhead reaches the ball
const HIT=(()=>{let t=AT.lap;while(at(t).C[0]<geo(P.address).C[0]&&t<1)t+=.001;return t})();
// Stikman at time t of the swing, as SVG inner markup; once struck, the ball flies off toward the target
function figure(t,o={}){const s=swing(t),g=at(t),f=(t-HIT)/.045,gone=f>0;
 return man(g,{on:o.on||'',lb:s.lb,pads:o.pads===false?null:s.lb.pads,bx:gone?9999:BALL(),toe:s.toe})+(o.turn?hipTurn(g,s.lb):'')
 +(gone&&f<1.5?`<circle cx="${r1(BALL()+300*f)}" cy="${r1(551-190*f)}" r="8" fill="var(--bg)" stroke="var(--soft)" stroke-width="2.5"/>`:'')}
// the clubhead's path between two times, as points
function path(t0,t1,n=120){const out=[];for(let i=0;i<=n;i++)out.push(at(t0+(t1-t0)*i/n).C);return out}
// pendulum swing: u runs -1 (through) .. 1 (back); size 0 = waist high, 1 = three-quarter
function pendulum(u, size) {
  const back = size ? { a: 88, b: 78, r: .62 } : { a: 44, b: 46, r: .32 };
  const thru = size ? { a: -88, b: -66, r: .7 } : { a: -50, b: -38, r: .42 };
  const at = P.address, m = (x, y, t) => x + (y - x) * t;
  const p = u >= 0 ? { a: m(at.a, back.a, u), b: m(at.b, back.b, u), r: 0, th: -105 * back.r * u }
                   : { a: m(at.a, thru.a, -u), b: m(at.b, thru.b, -u), r: 0, th: 120 * thru.r * -u };
  const x = Math.min(1, Math.max(0, (at.a - p.a) / 40)); p.dn = x * x * (3 - 2 * x);
  const A = LB.address, B = u >= 0 ? LB.top : LB.after, t = Math.abs(u) * (size ? .8 : .5);
  const mv = (i, j) => [m(i[0], j[0], t), m(i[1], j[1], t)];
  const lb = { hx: m(A.hx, B.hx, t), h: m(A.h, B.h, t), kl: mv(A.kl, B.kl), kt: mv(A.kt, B.kt), heel: m(A.heel, B.heel, t), pads: mv(A.pads, B.pads), hips: 0 };
  return { p, lb, toe: Math.min(1, Math.max(-1, -1 - u / .15)) };
}
const api = { P, LB, AFTER, BALL, geo, man, hinge, hipTurn, lbAuto, swing, AT, HIT, figure, path, pendulum, L, T, dot, arrow, r1, rad, dir, ease,
  get look() { return ST; }, set look(v) { ST = v; } };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Stikman = api;
})(typeof window !== 'undefined' ? window : globalThis);
