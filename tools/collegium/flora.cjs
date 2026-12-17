// Planting. Trunks and limbs are tubes that fork towards the pads of the crown; leaves are sprays on
// cards (sprays.cjs: sheets of two by two) that grow out of their twigs. The light of a card comes
// from the pad and the crown it belongs to, so that a tree reads as a few soft masses.
const {random,unit,add,sub,mul,cross,dot,len,lerp,mix,colour,PI,TAU}=require('./core.cjs')
const {sin,cos,abs,max,min,round,floor,hypot,sqrt}=Math
const tone=(c,k,w=0)=>{const q=colour(c);return [q[0]*k*(1+w),q[1]*k,q[2]*k*(1-w)]}
const UP=[0,0,1],tileUV=(t,i,j)=>[((t&1)+.004+i*.992)/2,1-((t>>1)+1-.004-j*.992)/2]
// One spray: grows from `at` along `d`, its face towards `n`; it bows by `droop` of its length.
function spray(b,mat,t,at,d,n,l,w,normal,c0,c1,droop=.12){
 const s=unit(cross(d,n)),m=unit(cross(s,d)),P=(i,u)=>add(add(at,mul(d,l*u)),add(mul(s,i*w),[0,0,-droop*l*u*u])),N=p=>normal?normal(p,m):m
 for(const [u,v] of [[0,.55],[.55,1]]){const q=[P(-.5,u),P(.5,u),P(.5,v),P(-.5,v)];const o={uv:[[0,u],[1,u],[1,v],[0,v]].map(([i,j])=>tileUV(t,i,j)),normals:q.map(N),tints:[u,u,v,v].map(k=>mix(c0,c1,k))}
  // Both sides carry the light of the mass: a card that is seen from behind is no darker.
  b.face(q,mat,c0,o);b.face(q.slice().reverse(),mat,c0,{uv:o.uv.slice().reverse(),normals:o.normals.slice().reverse(),tints:o.tints.slice().reverse()})}
}
// A tube along points, with a radius at each.
function tube(b,p,r,n=8,tint='ffffff',mat='Bark',rep=1.4){
 let ref=abs(unit(sub(p[1],p[0]))[2])>.9?[1,0,0]:UP,run=0;const turns=max(1,round(TAU*r[0]*b.k/rep)),rings=p.map((q,i)=>{const t=unit(sub(p[min(p.length-1,i+1)],p[max(0,i-1)])),u=unit(sub(ref,mul(t,dot(ref,t)))),v=cross(t,u);ref=u;if(i)run+=len(sub(q,p[i-1]));return {q,u,v,r:r[i],run}})
 const at=(g,a)=>add(g.q,mul(N(g,a),g.r)),N=(g,a)=>add(mul(g.u,cos(a)),mul(g.v,sin(a)))
 for(let i=0;i<rings.length-1;i++)for(let k=0;k<n;k++){const A=rings[i],B=rings[i+1],a=TAU*k/n,c=TAU*(k+1)/n;b.face([at(A,a),at(A,c),at(B,c),at(B,a)],mat,tint,{normals:[N(A,a),N(A,c),N(B,c),N(B,a)],uv:[[k/n*turns,A.run/rep],[(k+1)/n*turns,A.run/rep],[(k+1)/n*turns,B.run/rep],[k/n*turns,B.run/rep]]})}
}
const limb=(b,p,q,r0,r1,tint='d8c0a0')=>tube(b,[p,q],[r0,r1],8,tint)
const curve=(p,q,bow,n)=>Array.from({length:n+1},(_,i)=>{const t=i/n,k=sin(PI*t);return [lerp(p[0],q[0],t)+bow[0]*k,lerp(p[1],q[1],t)+bow[1]*k,lerp(p[2],q[2],t)+bow[2]*k]})
// A mass of sprays about (x,y,z): `r` its radii, `n` how many.
function clump(b,x,y,z,r,n,seed,o={}){
 const {mat='Leaf',tint='ffffff',size=.9,up=.35,least=-.45,tiles=4,first=0,droop=.14,crown,dark=.62}=o,[a,c,e]=Array.isArray(r)?r:[r,r,r*.82],go=random(seed)
 for(let i=0;i<n;i++){
  const h=lerp(1,least,(i+.5)/n),t=i*2.399963+go()*.7,q=sqrt(max(0,1-h*h)),d=[q*cos(t),q*sin(t),h],k=i%3===2?.1:.38,s=size*(.8+.45*go())
  const at=[x+d[0]*a*k,y+d[1]*c*k,z+d[2]*e*k-.06*e],dir=unit([d[0]+(go()-.5)*.7,d[1]+(go()-.5)*.7,d[2]+.28+(go()-.5)*.5]),face=unit([d[0]*.3+(go()-.5)*.8,d[1]*.3+(go()-.5)*.8,1+(go()-.5)*.6])
  const N=p=>{const v=unit([(p[0]-x)/a,(p[1]-y)/c,(p[2]-z)/e+up]);return crown?unit(add(mul(v,.55),mul(unit(sub(p,crown)),.6))):v}
  const l=(mat==='Blossom'?.84:.70)+(mat==='Blossom'?.16:.30)*((h+1)/2)+.14*(go()-.5),w=.10*h+.06*(go()-.5);spray(b,mat,first+floor(go()*tiles),at,dir,abs(dot(face,dir))>.93?[dir[1],-dir[0],.3]:face,s,s*(.95+.1*go()),N,tone(tint,l*dark,w),tone(tint,l,w),droop)
 }
}
// A puff of flowers about c, `r` its radii: small cards that lie on it like scales, their faces outward, so that it is round
// from wherever one looks. `low` is how far down it goes (-1 is all round).
function puff(b,c,r,n,seed,o={}){
 const {tint='ffffff',size=.4,low=-.75,crown}=o,[a,e,h]=r,go=random(seed*977+13)
 for(let i=0;i<n;i++){
  const z=lerp(1,low,(i+.5)/n),t=i*2.399963+go()*.6,q=sqrt(max(0,1-z*z)),k=.80+.24*go(),d=[q*cos(t),q*sin(t),z],n0=unit([d[0]/a,d[1]/e,d[2]/h]),s=size*(.78+.44*go())
  const n1=unit(add(n0,[(go()-.5)*.95,(go()-.5)*.95,(go()-.5)*.95])),w=unit([(go()-.5),(go()-.5),.9]),way=unit(sub(w,mul(n1,dot(w,n1)))),at=sub([c[0]+d[0]*a*k,c[1]+d[1]*e*k,c[2]+d[2]*h*k],mul(way,s*.5))
  const N=p=>{const v=unit([(p[0]-c[0])/a,(p[1]-c[1])/e,(p[2]-c[2])/h+.25]);return crown?unit(add(mul(v,.7),mul(unit(sub(p,crown)),.45))):v}
  const l=.80+.20*z*.9+.12*(go()-.5),pale=go()<.28?.10:0,col=colour(tint).map((v,j)=>min(1,v*l*(j===1?.94+.12*l:1)+pale))
  const P=(i,u)=>add(add(at,mul(way,s*u)),mul(unit(cross(way,n1)),i*s)),Q=[P(-.5,0),P(.5,0),P(.5,1),P(-.5,1)],tile=floor(go()*4),O={uv:[[0,0],[1,0],[1,1],[0,1]].map(([i,j])=>tileUV(tile,i,j)),normals:Q.map(N)}
  b.face(Q,'Blossom',col,O);b.face(Q.slice().reverse(),'Blossom',col,{uv:O.uv.slice().reverse(),normals:O.normals.slice().reverse()})
 }
}
// A broad tree. `kind` is leaf, olive, pink, lilac, white or rowan (red with berries).
const looks={leaf:['Leaf',['f4ffd0','e6f2b8','ffffd8']],olive:['Leaf',['d8e0c0','c8d6b4','e2e6c8']],pink:['Blossom',['ffb4d4','ffa8cc','ffc6dc']],lilac:['Blossom',['cdb0ff','bd9ffa','dcbeff']],white:['Blossom',['ffc2cf','ffb0c6','ffd0c4']],rowan:['Leaf',['ffe08a','ffc27a','f2e890']],
 // The trees of an old wood, and those that live on ash.
 old:['Leaf',['b9d0a0','c8d49a','a8c8a8']],ash:['Leaf',['c8a878','b89a80','d0b070']]}
function tree(b,seed=1,o={}){
 const {h=7,kind='leaf',wide=1}=o,go=random(seed*7919),[mat,tints]=looks[kind],bloom=mat==='Blossom',wood=o.wood||(bloom?'b79a86':'d6bd9a')
 const lean=[(go()-.5)*.10*h,(go()-.5)*.10*h],fork=[lean[0],lean[1],h*(.30+.05*go())],R=h*.034,mid=[0,0,h*.62],big=[h*.44*wide,h*.44*wide,h*.31]
 // The trunk stands on its roots.
 const trunk=curve([0,0,-.35],fork,[(go()-.5)*.05*h,(go()-.5)*.05*h,0],6);tube(b,trunk,[R*2,R*1.5,R*1.16,R*1.04,R,R*.96,R*.94],12,wood)
 for(let i=0;i<5;i++){const a=TAU*i/5+go(),l=R*(3.2+1.6*go());tube(b,[[cos(a)*R*.5,sin(a)*R*.5,R*1.7],[cos(a)*R*1.5,sin(a)*R*1.5,R*.45],[cos(a)*l,sin(a)*l,-.12]],[R*.5,R*.48,R*.16],6,wood)}
 // The pads stand even over the upper part of the crown.
 const n=o.pads||15,pads=Array.from({length:n},(_,i)=>{const e=lerp(.98,-.30,(i+.5)/n),a=i*2.399963+go()*.5,q=sqrt(1-e*e),k=.66+.14*go();return [fork[0]*.7+q*cos(a)*big[0]*k,fork[1]*.7+q*sin(a)*big[1]*k,mid[2]+e*big[2]*k,a]})
 const m=5,arms=Array.from({length:m},()=>[]);const turn=go()*TAU;pads.forEach(p=>{const a=((Math.atan2(p[1]-fork[1],p[0]-fork[0])-turn)%TAU+TAU)%TAU;arms[floor(a/TAU*m)%m].push(p)})
 for(const list of arms){if(!list.length)continue
  const c=list.reduce((s,p)=>add(s,mul(p,1/list.length)),[0,0,0]).slice(0,3),knee=[lerp(fork[0],c[0],.62),lerp(fork[1],c[1],.62),lerp(fork[2],c[2],.58)],out=unit([c[0]-fork[0],c[1]-fork[1],0]),r=R*.62
  const arm=curve(sub(fork,[0,0,R*1.2]),knee,[out[0]*h*.03,out[1]*h*.03,-h*.015],4);tube(b,arm,[r,r*.9,r*.8,r*.72,r*.64],8,wood)
  for(const p of list){const way=curve(knee,[p[0],p[1],p[2]-h*.03],[(go()-.5)*h*.05,(go()-.5)*h*.05,h*.01],3);tube(b,way,[r*.58,r*.42,r*.3,r*.16],6,wood)
   for(let i=0;i<4;i++){const a=go()*TAU,l=h*.10,s=way[2];tube(b,[s,[s[0]+cos(a)*l,s[1]+sin(a)*l,s[2]+h*(.03+.05*go())]],[r*.2,r*.07],4,wood)}}
 }
 if(o.shade)pads.forEach(p=>b.ball(p[0],p[1],p[2]-h*.012,h*.135,'Shade','ffffff',7,5,.72))
 const t=tints[seed%3];pads.forEach((p,i)=>{const k=.80+.30*(p[2]-mid[2]+big[2])/(2*big[2]),s=h*(.155+.03*go()),c=colour(t).map((v,j)=>min(1,v*k*(1+(go()-.5)*.10)));const C=[fork[0]*.7,fork[1]*.7,mid[2]-h*.12];if(bloom){const e=.80+.42*go();puff(b,p,[s*1.08*e,s*1.08*e,s*.80*e],round(70*e),seed*31+i,{tint:c,size:s*.66,crown:C})
   // Sprigs that stand out of the mass, so that the crown has no hard edge.
   for(let q=0;q<4;q++){const a=go()*TAU,u=-.25+1.1*go(),k=sqrt(max(0,1-u*u)),d=[cos(a)*k,sin(a)*k,u],w=s*(.30+.14*go());puff(b,[p[0]+d[0]*s*1.22*e,p[1]+d[1]*s*1.22*e,p[2]+d[2]*s*.95*e],[w,w,w*.8],9,seed*67+i*7+q,{tint:c,size:w*1.25,low:-.6,crown:C})}
   return}clump(b,p[0],p[1],p[2],[s,s,s*.74],o.n||30,seed*31+i,{mat,tint:c,size:s*1.18,up:.5,least:-.5,crown:C})
  if(kind==='rowan')for(let q=0;q<5;q++){const a=go()*TAU,e=.1+.7*go(),B=[p[0]+cos(a)*s*.95,p[1]+sin(a)*s*.95,p[2]+s*(e*.5-.22)];for(let j=0;j<7;j++)b.ball(B[0]+(go()-.5)*.17,B[1]+(go()-.5)*.17,B[2]-go()*.13,.036+.014*go(),'Berry',['e2401f','f05a28','cf2c1c'][j%3],5,3)}
 })
}
// A weeping tree for the water's edge: its arms arch and hang their leaves in curtains.
function willow(b,seed=1,h=7,o={}){
 const go=random(seed*6271),R=h*.045,wood='c9b48c',top=[.1*h*(go()-.5),.1*h*(go()-.5),h*.46];tube(b,curve([0,0,-.35],top,[h*.03,0,0],5),[R*1.9,R*1.4,R*1.1,R,R*.9,R*.85],12,wood)
 for(let i=0;i<11;i++){const a=TAU*i/11+go()*.4,l=h*(.26+.16*go()),p=[top[0]+cos(a)*l,top[1]+sin(a)*l,h*(.74+.14*go())-l*.25],way=curve(top,p,[0,0,h*.15],5);tube(b,way,[R*.5,R*.4,R*.3,R*.22,R*.15,R*.08],6,wood)
  for(let j=1;j<6;j++)for(let k=0;k<5;k++){const q=way[j],e=a+(go()-.5)*2.4,s=[q[0]+cos(e)*h*.05*go(),q[1]+sin(e)*h*.05*go(),q[2]+.1],L=h*(.30+.22*go()),o=[cos(e),sin(e),0],c=.72+.36*go();spray(b,'Frond',3,s,unit([o[0]*.22,o[1]*.22,-1]),o,min(L,s[2]-.5),h*.17,p=>unit([p[0]-top[0],p[1]-top[1],h*.18]),tone('ffffd4',c),tone('f4ffc4',c*.94),0)}
  if(o.shade)b.ball(p[0]*.92,p[1]*.92,h*.50,h*.115,'Shade','ffffff',6,5,2.3)
  clump(b,p[0]*.6,p[1]*.6,h*.80,[h*.15,h*.15,h*.09],9,seed*17+i,{mat:'Leaf',tint:'eef6b8',size:h*.15})}
}
// The tall dark one of the south: fine sprays that lie close, upright, in a slim flame.
function cypress(b,seed=1,h=8){
 const go=random(seed*104729),r=h*.095;tube(b,[[0,0,-.3],[0,0,h*.1],[0,0,h*.5]],[h*.022,h*.017,h*.008],8,'c4a888')
 const R=z=>r*Math.pow(sin(PI*min(1,(z+.10)*.90)),.60)*(1-.30*z),n=round(h*25)
 b.lathe([[r*.2,h*.05],[R(.1)*.62,h*.1],[R(.35)*.66,h*.35],[R(.65)*.62,h*.65],[0,h*.93]],9,'Foliage','1f3d22',{crease:80})
 for(let i=0;i<n;i++){const t=.03+.90*(i/n)**1.05,a=i*2.399963,q=R(t)*(.62+.12*go()),d=[cos(a),sin(a),0],s=h*.135*(1.12-.45*t)*(.8+.4*go()),c=.62+.40*t+.18*(go()-.5);spray(b,'Frond',0,[d[0]*q,d[1]*q,t*h-s*.2],unit([d[0]*.30+(go()-.5)*.2,d[1]*.30+(go()-.5)*.2,1]),d,s,s*.86,p=>unit([p[0],p[1],r*.45]),tone('dcecc0',c*.62),tone('eaf6c4',c),0)}
}
const shrub=(b,x,y,z,r,seed,o={})=>clump(b,x,y,z+r*.34,[r,r,r*.9],o.n||26,seed,{size:r*.88,up:.7,least:-.25,droop:.10,tint:['eef8c4','dcecb0','fff8c8'][seed%3],...o})
// A bush that is all in flower.
function blooms(b,x,y,z,r,seed,tint='b88cf0'){
 clump(b,x,y,z+r*.30,[r,r,r*.8],16,seed,{size:r*.9,up:.7,least:-.25,tint:'e2efb4'})
 {const go=random(seed*53+5),n=11;for(let i=0;i<n;i++){const e=lerp(.95,.12,(i+.5)/n),a=i*2.399963+go(),q=sqrt(1-e*e),s=r*(.32+.12*go());puff(b,[x+cos(a)*q*r*.86,y+sin(a)*q*r*.86,z+r*.42+e*r*.78],[s,s,s*.82],16,seed*7+i,{tint,size:s*1.05,low:-.4})}}
}
// A fern: a crown of fans.
function fern(b,x,y,z,r,seed){const go=random(seed*443+1);for(let i=0;i<5;i++){const a=TAU*i/5+go()*.6,d=[cos(a),sin(a)],c=.8+.3*go();spray(b,'Frond',1,[x,y,z-.03],unit([d[0]*.55,d[1]*.55,1]),[-d[0],-d[1],.55],r*(.9+.3*go()),r*1.1,()=>unit([d[0]*.5,d[1]*.5,1]),tone('f2ffc8',c*.6),tone('fbffd6',c),.28)}}
// Flowers of the meadow: two crossed cards. `kind` is 0 gold, 1 white, 2 violet, 3 pale yellow.
function meadow(b,x,y,z,h,kind,seed){const go=random(seed*977+5),a=go()*PI;for(const e of [0,1,2]){const t=a+e*PI/3,d=[cos(t),sin(t),0];spray(b,'Meadow',kind,[x+(go()-.5)*.2,y+(go()-.5)*.2,z-.02],unit([(go()-.5)*.25,(go()-.5)*.25,1]),d,h,h*.98,()=>unit([d[0]*.2,d[1]*.2,1]),tone('ffffff',.72),tone('ffffff',1),.02)}}
// A clipped hedge between two points: a dark body under a coat of short sprays.
function hedge(b,p,q,w=.8,h=.9,seed=1,o={}){
 const l=hypot(q[0]-p[0],q[1]-p[1]),a=Math.atan2(q[1]-p[1],q[0]-p[0])*180/PI,go=random(seed*613+round(l*10)),size=o.size||.40,tint=o.tint||'e8f4bc'
 b.at(p[0],p[1],p[2]||0,a,g=>{
  g.box(l/2,0,0,l,w*.72,h*.82,'Foliage','3d6a26',{skip:'b',chamfer:min(.12,w*.2)})
  const put=(c,m,d)=>{const s=size*(.8+.45*go()),k=.74+.34*go();spray(g,'Leaf',floor(go()*4),c,unit(add(d,[(go()-.5)*.9,(go()-.5)*.5,(go()-.5)*.5])),m,s,s,()=>unit(add(m,[(go()-.5)*.3,0,.25])),tone(tint,k*.62),tone(tint,k),.05)}
  for(let i=0,n=Math.ceil(l*w*22);i<n;i++)put([l*(i+.5)/n,(go()-.5)*w*.8,h*.78],[0,0,1],[go()-.5,go()-.5,.55])
  for(const e of [-1,1])for(let i=0,n=Math.ceil(l*h*26);i<n;i++)put([l*(i+.5)/n,e*w*.31,h*(-.06+.80*((i*.618034)%1))],[0,e,.2],[(go()-.5)*.9,e*.34,.7])
  for(const e of [0,l])for(let i=0,n=Math.ceil(w*h*24);i<n;i++)put([e-(e?1:-1)*.06,(go()-.5)*w*.6,h*(.05+.7*go())],[e?1:-1,0,.2],[e?.4:-.4,(go()-.5)*.6,.8])
 })
}
// Ivy on a wall that faces -Y: hangs from z down by `drop`, or climbs when `climb` is set. `bloom` puts roses on it.
function ivy(b,x,y,z,w,drop,seed,o={}){
 const go=random(seed*7717+3),n=o.n?round(o.n*.62):round(w*drop*3.2+3)
 for(let i=0;i<n;i++){
  const t=go()**(o.climb?1.25:1.5),s=.78+.42*go(),X=x+(go()-.5)*w*(1-.55*t*(o.climb?1:.8)),Z=o.climb?z+t*drop:z-t*drop,out=.04+.10*go(),k=.74+.36*go(),d=unit([(go()-.5)*.9,-.10,o.climb?1:-1]),m=unit([(go()-.5)*.4,-1,.25])
  spray(b,'Ivy',floor(go()*4),[X,y-out,o.climb?Z-.15:Z+.1],d,m,min(s,o.climb?9:z-Z+s),s*.95,()=>unit([(go()-.5)*.35,-1,.5]),tone('f4ffd8',k*.8),tone('ffffe0',k),0)
  if(o.bloom&&go()<.55){const e=.34+.2*go();spray(b,'Blossom',floor(go()*4),[X+(go()-.5)*.4,y-out-.07,Z],unit([(go()-.5),-.35,go()-.3]),m,e*1.3,e*1.3,()=>unit([0,-1,.6]),tone(o.bloom,.8),tone(o.bloom,1),0)}
 }
}
// A palm like pot plant for the hall.
function frond(b,x,y,z,h,seed){const go=random(seed*31+7);for(let i=0;i<13;i++){const a=TAU*i/13*2.4+go(),e=.35+.75*go(),d=[cos(a),sin(a)],c=.75+.4*go();spray(b,'Frond',2,[x,y,z+h*.05],unit([d[0]*e,d[1]*e,1]),[-d[0],-d[1],.6],h*(.8+.35*go()),h*.46,()=>unit([d[0]*.5,d[1]*.5,1]),tone('e8f4b8',c*.7),tone('f6ffc8',c),.45)}}
// Leaves keep their size however large the house is (Builder.life): low plants grow a fifth at most, a wall has more ivy.
const G=1.2,small=b=>b.k<=G,g=(f,n=4)=>(b,x,y,z,...a)=>small(b)?f(b,x,y,z,...a):(k=>b.life(q=>f(q,x*k,y*k,z*k,...a),G))(b.k/G)
const grown={
 shrub:g(shrub),blooms:g(blooms),fern:g(fern),meadow:g(meadow),
 clump:(b,x,y,z,r,n,seed,o={})=>small(b)?clump(b,x,y,z,r,n,seed,o):clump(b,x,y,z,r,round(n*1.5),seed,{...o,size:(o.size??.9)*.8}),
 hedge:(b,p,q,...a)=>small(b)?hedge(b,p,q,...a):(k=>b.life(e=>hedge(e,p.map(v=>v*k),q.map(v=>v*k),...a),G))(b.k/G),
 ivy:(b,x,y,z,w,drop,seed,o={})=>small(b)?ivy(b,x,y,z,w,drop,seed,o):(k=>b.life(e=>ivy(e,x*k,y*k,z*k,w*k,drop*k,seed,{...o,...o.n&&{n:round(o.n*k*k)}}),G))(b.k/G)
}
module.exports={spray,tube,limb,tree,willow,cypress,frond,tone,...grown}
