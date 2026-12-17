// The land under the academy, for an engine's terrain: where each isle lies and how high it is, as a
// heightmap, and masks that say where the ground is trodden, bare rock or sand.
// The plan's axes: x east, y north, z up, metres. Rows of the files run along +x, the first is the
// smallest y.
const {hash,lerp}=require('./core.cjs'),R=require('./terrain.cjs'),H=require('./habitats.cjs')
const {abs,max,min,exp,hypot,floor,round,cos,sin,PI}=Math
const SEA=-10,UP=2.4
// Wide enough for the great habitats, which lie far out (habitats.cjs).
const SIZE=2048,STEP=.5,N=SIZE/STEP+1
// Heights are written as 16 bits over this range.
const LOW=-40,SPAN=240
const move=(p,[x,y])=>p.map(q=>[q[0]+x,q[1]+y]),mirror=p=>p.map(([x,y])=>[-x,y]).reverse()

// The isles. `z` is the lawn; `cliff` how many metres the face takes from the lawn to its foot.
const house=[[-31,-9],[-25,-22],[-7,-27],[13,-26],[27,-19],[32,-3],[30,12],[17,23],[-3,27],[-22,23],[-32,9]]
const isles={
 main:{z:0,p:[[-53,-55.5],[0,-55.5],[53,-55.5],[66,-53.2],[74,-46],[75.5,-37],[74,-26],[72.5,-8],[75,15],[73,34],[63,46],[48,50],[20,50.5],[4,51],[-12,50],[-23,47.5],[-30,43.5],[-41,41],[-54,40],[-67,36.5],[-75.5,20],[-74,-8],[-74,-26],[-75.5,-37],[-74,-46],[-66,-53.2]]},
 gate:{z:0,soft:2,p:[[-11,-160],[11,-160],[15,-170],[10,-181],[0,-184],[-10,-181],[-15,-170]]},
 workshop:{z:-4.5,at:[114,82],p:[[-33,-10],[-27,-23],[-6,-28],[21,-26.5],[35,-15],[38,3],[28,19.5],[0,25],[-25,18]]},
 // The isle where the beasts are studied.
 beasts:{z:-2,at:[22,114],p:[[-39,-8],[-32,-24],[-13,-32],[11,-31],[33,-26],[46,-12],[48,6],[46,24],[34,36],[14,43],[-8,42],[-29,40],[-41,27]]},
 rowan:{z:-2.5,at:[-130,12],p:house},
 briar:{z:-2.5,at:[-122,-58],p:house.map(([x,y])=>[x*1.0+(y>0?2:0),y*1.02])},
 wren:{z:-2.5,at:[130,8],p:mirror(house)},
 lark:{z:-2.5,at:[122,-60],p:mirror(house).map(([x,y])=>[x-(y>0?1:0),y*1.02])},
 faculty:{z:4,at:[-72,76],p:[[-33,-9],[-28,-23],[-9,-30],[14,-28],[30,-20],[35,-4],[32,14],[20,27],[0,31],[-20,28],[-33,14]]}
}
for(const k in isles){const s=isles[k];s.name=k;s.at??=[0,0];s.shore=R.soften(move(s.p,s.at),s.soft||2);const X=s.shore.map(p=>p[0]),Y=s.shore.map(p=>p[1]);s.box=[min(...X),min(...Y),max(...X),max(...Y)]}
// Where the workshop's dock leaves its isle: x, y.
const dock=[isles.workshop.at[0]+31,isles.workshop.at[1]-1]
// The upper terrace of the observatory, which stands on the main isle behind a wall.
const upper=[[-21,20],[-13.5,20],[13.5,20],[13.5,43],[4,46],[-12,46.5],[-21,44]]
// Rocks in the near sea: x, y, radius, height over the sea.
const skerries=[[-30,-80,5,2.0],[27,-78,5.5,2.4],[-62,-72,4,1.4],[44,-90,7,3.0],[-18,-104,4.4,1.2],[21,-116,6,2.4],[-40,-122,8,3.4],[-163,-32,6,2.8],[166,-30,6,2.4],[168,32,5,2.0],[-170,42,7,3.4],[-119,60,5,2.0],[-13,68,6,2.6],[68,66,5,2.0],[163,62,6,2.4],[-12,-142,5,1.8],[18,-152,5,1.8],[-26,-168,6,2.4],[28,-176,6,2.4],[-84,-24,3.2,.9],[84,-26,3.2,.9],[-100,-92,6,2.2],[100,-95,5,1.8],[-30,92,6,2.6],[84,122,5,1.8],[6,178,6.5,3.2],[40,184,5,1.8],[22,200,7,3.6],[-18,196,5,1.8],[64,200,5,2.0],[-112,212,6,2.6],[-6,284,6,2.4],[160,156,6,2.6],[140,224,6,3.0],[-104,134,4,1.4]]
// Isles out at sea: x, y, radius, height over the sea.
const far=[[-430,-150,46,17],[428,-120,50,20],[-330,-330,54,18],[360,-350,60,21],[-520,-300,40,14],[560,-260,44,16]]

const fade=t=>t*t*t*(t*(t*6-15)+10)
const noise=(x,y,s=0)=>{const i=floor(x),j=floor(y),u=fade(x-i),v=fade(y-j);return lerp(lerp(hash(i,j,s),hash(i+1,j,s),u),lerp(hash(i,j+1,s),hash(i+1,j+1,s),u),v)}
const fbm=(x,y,s,n=4)=>{let a=.5,r=0,k=0;for(let i=0;i<n;i++){r+=a*noise(x,y,s+i);k+=a;a*=.5;x=x*2.03+7.1;y=y*2.03+3.7}return r/k}
const step=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
// How far inside an outline a place is; outside it is below nothing.
const depth=(p,x,y)=>R.inside(p,x,y)?R.away(p,x,y):-R.away(p,x,y)

// How far a place is in the deep channel: 1 at its middle, 0 well beside it.
const inChannel=(x,y)=>exp(-((((hypot((x-10)/250,(y-50)/290)-1)*270)/36)**2))
// A land knows what is built on it: `floors` ({p, z, sink}) are paved or built, and the ground goes under
// them; `cuts` are channels; `still` places keep their outline (a bridge's end, a quay).
class Land{
 constructor(){this.floors=[];this.pits=[];this.pools=[];this.greens=[];this.cuts=[];this.still=[];this.walks=[];this.beds=[];this.mounds=[]}
 floor(p,z,sink=.3,inset=.55){const X=p.map(q=>q[0]),Y=p.map(q=>q[1]);this.floors.push({p,z,sink,inset,box:[min(...X),min(...Y),max(...X),max(...Y)]})}
 // Ground that is heaped up: a hill with a round back, or `flat`, a step with a level top. `front` [x, y, d]: cut off
 // steeply where it looks, at d from its middle, for a door.
 mound(x,y,r,h,z,o={}){this.mounds.push({x,y,r,h,z,...o})}
 // Ground that is trodden, as a line: {p:[[x,y]...], w}.
 walk(p,w,soft=false){this.walks.push({p,w,soft,box:[min(...p.map(q=>q[0]))-w,min(...p.map(q=>q[1]))-w,max(...p.map(q=>q[0]))+w,max(...p.map(q=>q[1]))+w]})}
 line(r,x,y){let d=1e9;for(let i=0;i<r.p.length-1;i++){const a=r.p[i],b=r.p[i+1],X=b[0]-a[0],Y=b[1]-a[1],t=max(0,min(1,((x-a[0])*X+(y-a[1])*Y)/(X*X+Y*Y||1)));d=min(d,hypot(x-a[0]-t*X,y-a[1]-t*Y))}return d-r.w/2}
 // 1 on open lawn, 0 on what is built and along a paved walk: there the ground is level.
 level(x,y){
  let k=1;const near=(b,m)=>x>b[0]-m&&x<b[2]+m&&y>b[1]-m&&y<b[3]+m
  for(const r of this.walks)if(!r.soft&&near(r.box,3.5))k=min(k,step(.3,3.5,this.line(r,x,y)))
  for(const f of this.floors)if(near(f.box,3.5))k=min(k,step(.3,3.5,-depth(f.p,x,y)))
  return k
 }
 // 1 where the outline may wander, 0 where something is built against it.
 free(x,y){let k=1;for(const [a,b,r] of this.still)k=min(k,step(r,r+5,hypot(x-a,y-b)));return k}
 isle(s,x,y){
  const [x0,y0,x1,y1]=s.box,m=40;if(x<x0-m||x>x1+m||y<y0-m||y>y1+m)return null
  let d=depth(s.shore,x,y);if(d<-m)return null
  const f=d>-9&&d<7?this.free(x,y):1
  if(s.name==='main'&&y<-50&&abs(x)<52)return {d,f:0}
  return {d:d+f*(9*(fbm(x/19,y/19,11,3)-.5)+2*(fbm(x/3.8,y/3.8,17,2)-.5)),f}
 }
 // The height of the open ground, and what it is: near 1 in `rock` on a face of a cliff.
 ground(x,y){
  let away=1e9,h=-1e9,on=null
  for(const k in isles){
   const s=isles[k],q=this.isle(s,x,y);if(!q){const [a,b,c,e]=s.box;away=min(away,hypot(max(a-x,0,x-c),max(b-y,0,y-e)));continue}
   const d=q.d;away=min(away,max(0,-d))
   // The lawn swells a little away from what is built, and rounds off at its lip.
   const roll=d>1.5?q.f*step(1.5,7,d)*(1.7*(fbm(x/15,y/15,23)-.40))*this.level(x,y):0
   let z=s.z+(d>0?(s.form?s.form(x-s.at[0],y-s.at[1])-.35*exp(-d/.7)*q.f:roll-.35*exp(-d/.7)*q.f):0)
   if(d<=0){
    // The face: courses of stone, steeper where the rock is hard, with a shelf at the water here and there.
    const t=-d,hard=noise(x/17,y/17,31),w=lerp(2.2,6.2,hard**1.5)*(q.f<.5?.55:1),foot=SEA+lerp(-2.6,.3,step(.38,.72,noise(x/21,y/21,37)))*(q.f<.5?.4:1)
    const u=min(1,t/w),c=3.2,n=u*c+.55*(fbm(x/4.2,y/4.2,41,3)-.5),courses=min(1,max(0,(floor(n)+step(.35,.95,n-floor(n)))/c)),slope=lerp(u,courses,.72)
    z=lerp(s.z-.35*q.f,foot,min(1,slope))
    if(t>w){const out=t-w;z=lerp(min(z,foot-.07*out),-30,step(0,26,out)*.62)}
   }
   if(z>h){h=z;on=s.name}
  }
  for(const [a,b,r,t] of skerries){const q=hypot(x-a,y-b);away=min(away,max(0,q-r)+9);if(q<r*2){const e=q/r+.5*(fbm(x/3.1,y/3.1,53,3)-.5);const z=SEA+t-(t+9)*step(.22,1.25,e);if(z>h){h=z;on='skerry'}}}
  for(const [i,[a,b,r,t]] of far.entries()){
   const dx=x-a,dy=y-b,q=hypot(dx,dy);if(q>r*2.2)continue
   const turn=Math.atan2(dy,dx),lobe=1+.2*sin(2*turn+i)+.13*sin(3*turn+i*2.1),e=q/(r*lobe)+.42*(fbm(x/26,y/26,61,4)-.5)
   const ridge=1-abs(2*fbm(x/34+i,y/34,67,4)-1),back=t*(.34+.66*ridge**1.4)*(1-.5*e*e),z=e<1?SEA+back*(.35*step(1,.95,e)+.65*step(1,.84,e)):SEA-9*step(1,1.22,e)
   away=min(away,max(0,(e-1)*r));if(z>h){h=z;on='far'}
  }
  const wide=H.ground(x,y);if(wide){const v=SEA+wide.z;away=min(away,max(0,-wide.d));if(v>h){h=v;on='habitat'}}
  // A deep channel goes all round the isles, where nothing that stands on the bed is near.
  const channel=12*inChannel(x,y)*step(10,48,away)
  const bed=-channel+SEA-2.6-15*(1-exp(-away/30))+1.1*(fbm(x/19,y/19,71)-.5)*2+min(1,away/45)*(12*(fbm(x/95,y/95,73,3)-.5)+5*step(.62,.92,1-abs(2*fbm(x/48,y/48,79,4)-1)))
  return {z:max(h,bed),on:h>bed?on:'sea'}
 }
 height(x,y){
  let {z}=this.ground(x,y)
  if(x>-21&&x<13.5&&y>20&&y<46.6&&R.inside(upper,x,y)&&R.away(upper,x,y)>.45)z=UP
  if(this.mounds.length){let near=0,to=0,up=0,step1=0;for(const m of this.mounds){const d=hypot(x-m.x,y-m.y);if(d>m.r+3)continue;const k=1-step(m.r,m.r+3,d);if(k>near){near=k;to=m.z}if(d<m.r){if(m.flat)step1+=m.h*(1-step(m.r-1.3,m.r,d));else up=max(up,m.h*(1-(d/m.r)**2)**1.25*(m.front?1-step(m.front[2]-.5,m.front[2]+.2,(x-m.x)*m.front[0]+(y-m.y)*m.front[1]):1))}}if(near)z=lerp(z,to,near)+up+step1}
  for(const f of this.floors){const [a,b,c,d]=f.box;if(x<a||x>c||y<b||y>d||!R.inside(f.p,x,y))continue;const e=R.away(f.p,x,y);if(e>=f.inset)z=f.z-f.sink;else z=min(z,f.z-.02)}
  for(const [a,b,r,to] of this.pits)if(hypot(x-a,y-b)<r)z=min(z,to)
  // A garden lies level: the lawn may rise from its edge on, not through it.
  for(const [a,b,r,to] of this.greens){const d=hypot(x-a,y-b)-r;if(d<3)z=min(z,to+.28*max(0,d))}
  for(const [a,b,r,lobe,to] of this.pools){const d=hypot(x-a,y-b);if(d<r*1.4&&d<r*lobe(Math.atan2(y-b,x-a))+.1)z=min(z,to)}
  for(const [a,b,c,d,to] of this.cuts)if(x>a&&x<c&&y>b&&y<d)z=min(z,to)
  return z
 }
 // How much of each ground there is: trodden gravel, bare rock, sand. The rest is grass.
 cover(x,y,z){
  let gravel=0,bare=0
  for(const r of this.walks){const [a,b,c,d]=r.box;if(x<a||x>c||y<b||y>d)continue;gravel=max(gravel,1-step(-.28,.32,this.line(r,x,y)+.34*(fbm(x/.9,y/.9,83,2)-.5)))}
  for(const f of this.floors){const [a,b,c,d]=f.box;if(x<a-.6||x>c+.6||y<b-.6||y>d+.6)continue;const e=depth(f.p,x,y);gravel=max(gravel,step(-.55,.1,e))}
  for(const p of this.beds)bare=max(bare,1-step(p[2]*.75,p[2],hypot(x-p[0],y-p[1])))
  for(const [a,b,r,lobe] of this.pools){const d=hypot(x-a,y-b);if(d<r*1.4)bare=max(bare,1-step(.1,.4,d-r*lobe(Math.atan2(y-b,x-a))))} // no grass through a pool's floor
  return {gravel:max(gravel,bare)}
 }
 // The files: heights as 16 bits, the mask of trodden ground over the near isles, and for each habitat what carries no
 // grass and the colour of its ground.
 write(){
  const heights=new Uint16Array(N*N),row=new Float32Array(N)
  for(let j=0;j<N;j++){const y=-SIZE/2+j*STEP;for(let i=0;i<N;i++)heights[j*N+i]=round(max(0,min(1,(this.height(-SIZE/2+i*STEP,y)-LOW)/SPAN))*65535)}
  const [x0,y0,x1,y1]=MASK,w=round((x1-x0)/CELL),h=round((y1-y0)/CELL),mask=Buffer.alloc(20+w*h)
  mask.write('TZON',0,'latin1');[1,1,w,h].forEach((v,i)=>mask.writeUInt32LE(v,4+i*4))
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)mask[20+j*w+i]=round(255*this.cover(x0+(i+.5)*CELL,y0+(j+.5)*CELL).gravel)
  const zones={};for(const [k,s] of Object.entries(H.all())){const {M}=H,n=2*M/PALE,f=2*M/FINE,tints=Buffer.alloc(20+n*n*16),bare=Buffer.alloc(20+f*f);tints.write('TZON',0,'latin1');[1,2,n,n].forEach((v,i)=>tints.writeUInt32LE(v,4+i*4));bare.write('TZON',0,'latin1');[1,1,f,f].forEach((v,i)=>bare.writeUInt32LE(v,4+i*4))
   for(let j=0;j<n;j++)for(let i=0;i<n;i++)H.skin(s,-M+(i+.5)*PALE,-M+(j+.5)*PALE).c.forEach((v,q)=>tints.writeFloatLE(v,20+(j*n+i)*16+q*4))
   for(let j=0;j<f;j++)for(let i=0;i<f;i++)bare[20+j*f+i]=round(255*H.skin(s,-M+(i+.5)*FINE,-M+(j+.5)*FINE).bare)
   zones[k]={tints,bare,box:s.box}}
  return {heights:Buffer.from(heights.buffer),mask,zones}
 }
}
// The part of the plan that the mask covers, and the width of its cells.
const MASK=[-200,-192,176,168],CELL=.25
// The cells of a habitat's ground colours, and of its bare ground.
const PALE=1,FINE=.5
module.exports={Land,inChannel,isles,dock,upper,skerries,far,SEA,UP,SIZE,STEP,N,LOW,SPAN,MASK,CELL,depth,noise,fbm,step}
