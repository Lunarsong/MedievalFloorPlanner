// The tide tram: a line on the sea bed that goes round by the isle of the beasts and the five great habitats. It comes up
// out of the water at each stop. Here are its way, the viaduct that carries it, the stops, the car, and what grows beside it.
const H=require('./habitats.cjs'),L=require('./land.cjs'),Z=require('./beasts.cjs'),P=require('./parts.cjs'),G=require('./reef.cjs')
const {lerp,hash,TAU,PI}=require('./core.cjs'),{sin,cos,abs,max,min,round,floor,ceil,hypot,atan2,sqrt}=Math,{fbm,step}=H,SEA=L.SEA,D=180/PI
const DECK=SEA+2.3      // a stop's floor, over the sea
const DEEP=SEA-13       // how deep it goes where the bed lets it
const DIVE=9            // and how much deeper where it goes under the deep channel
const STEEP=.23         // the steepest it climbs
const GAP=4             // of the points of its way
const HALF=10.5,BACK=-6.2 // a stop's half length, and how far its floor reaches to the land
const NAMES={beasts:'Beasts\' Isle',meadow:'The High Meadow',volcano:'The Fire Mountain',forest:'The Old Forest',snow:'The Frozen Peak',marsh:'The Lantern Marsh'}
// The stops: on the side that looks to the academy, out where the water is deep enough to carry the line.
function stops(land){
 const all=H.all(),out=[]
 for(const k of ['beasts','meadow','volcano','forest','snow','marsh']){
  const s=all[k],at=k==='beasts'?[26,152.5]:s.places.station.slice(0,2).map((v,i)=>v+s.at[i]),r=k==='beasts'?1:s.places.station[2]*.55,to=k==='beasts'?[0,1]:(l=>[-at[0]/l,(60-at[1])/l])(hypot(at[0],60-at[1]))
  let d=r;while(d<120&&!(land.height(at[0]+to[0]*d,at[1]+to[1]*d)<SEA-2.2&&land.height(at[0]+to[0]*(d+6),at[1]+to[1]*(d+6))<SEA-2.6))d+=1
  d+=5;const track=[at[0]+to[0]*d,at[1]+to[1]*d],line=e=>land.height(at[0]+to[0]*e,at[1]+to[1]*e)
  // The way out to it begins where it can go straight down to the stop's floor without meeting the ground.
  let e=r;for(let q=r;q<d+BACK;q+=.5){const z0=line(q);let clear=true;for(let u=q+.5;u<d+BACK;u+=.5)if(line(u)>lerp(z0,DECK,(u-q)/(d+BACK-q))+.02){clear=false;break}if(clear){e=q;break}}
  const a=[at[0]+to[0]*e,at[1]+to[1]*e]
  // The way goes round with the sun's hand turned back: east, north, west.
  out.push({key:k,name:NAMES[k],to,track,foot:[...a,land.height(...a)],yaw:atan2(to[1],to[0])})}
 return out
}
const smooth=(p0,p1,p2,p3,t)=>p0.map((_,i)=>.5*(2*p1[i]+(p2[i]-p0[i])*t+(2*p0[i]-5*p1[i]+4*p2[i]-p3[i])*t*t+(3*p1[i]-p0[i]-3*p2[i]+p3[i])*t*t*t))
function way(land){
 const S=stops(land),n=S.length,P=[]
 S.forEach((s,i)=>{const a=S[(i+n-1)%n].track,c=S[(i+1)%n].track,go=[c[0]-a[0],c[1]-a[1]],side=[-s.to[1],s.to[0]],w=go[0]*side[0]+go[1]*side[1]>0?1:-1;s.way=[side[0]*w,side[1]*w];s.hand=w
  for(const u of [-46,-15,0,15,46])P.push([s.track[0]+s.way[0]*u+s.to[0]*(abs(u)===46?9:0),s.track[1]+s.way[1]*u+s.to[1]*(abs(u)===46?9:0)])
  // Between two stops it swings out over the deep.
  const q=S[(i+1)%n],m=[(s.track[0]+q.track[0])/2,(s.track[1]+q.track[1])/2],o=hypot(...m)||1,l=hypot(q.track[0]-s.track[0],q.track[1]-s.track[1]);for(const t of [.33,.67])P.push([0,1].map(j=>lerp(s.track[j],q.track[j],t)+m[j]/o*l*.035*(t<.5?1:-1)+(s.to[j]+q.to[j])*l*.03))})
 const fine=[];for(let i=0;i<P.length;i++)for(let k=0;k<40;k++)fine.push(smooth(P[(i+P.length-1)%P.length],P[i],P[(i+1)%P.length],P[(i+2)%P.length],k/40))
 // At even steps along it.
 const len=[0];for(let i=1;i<=fine.length;i++)len.push(len[i-1]+hypot(fine[i%fine.length][0]-fine[i-1][0],fine[i%fine.length][1]-fine[i-1][1]));const whole=len.at(-1),m=round(whole/GAP),pts=[];for(let k=0,i=0;k<m;k++){const d=k*whole/m;while(len[i+1]<d)i++;const u=(d-len[i])/(len[i+1]-len[i]),a=fine[i],b=fine[(i+1)%fine.length];pts.push([lerp(a[0],b[0],u),lerp(a[1],b[1],u)])}
 const gap=whole/m,near=s=>pts.reduce((b,p,i)=>{const e=hypot(p[0]-s.track[0],p[1]-s.track[1]);return e<b[0]?[e,i]:b},[1e9,0])[1]
 // As deep as it may go, clear of the bed, level at the stops, and no steeper than STEEP.
 const z=pts.map(([x,y])=>{let h=-1e9;for(const [a,b] of [[0,0],[2,0],[-2,0],[0,2],[0,-2]])h=max(h,land.height(x+a,y+b));return max(DEEP-DIVE*L.inChannel(x,y),h+1.4)});for(const s of S){s.i=near(s);for(let k=-4;k<=4;k++)z[(s.i+k+m)%m]=DECK}
 for(let r=0;r<3;r++)for(let i=0;i<2*m;i++){const a=i%m,b=(i+1)%m;z[b]=max(z[b],z[a]-STEEP*gap);const c=(2*m-i)%m,d=(c+m-1)%m;z[d]=max(z[d],z[c]-STEEP*gap)}
 const held=new Set(S.flatMap(s=>[-4,-3,-2,-1,0,1,2,3,4].map(k=>(s.i+k+m)%m)));for(let r=0;r<14;r++){const q=z.slice();for(let i=0;i<m;i++)if(!held.has(i))z[i]=(q[(i+m-1)%m]+2*q[i]+q[(i+1)%m])/4}
 return {stops:S,gap,points:pts.map(([x,y],i)=>[x,y,z[i]])}
}
const at=(w,t)=>{const p=w.points,m=p.length,i=((floor(t)%m)+m)%m;return smooth(p[(i+m-1)%m],p[i],p[(i+1)%m],p[(i+2)%m],t-floor(t))}
const ahead=(w,t)=>{const a=at(w,t-.1),c=at(w,t+.1),l=hypot(...c.map((v,i)=>v-a[i]));return c.map((v,i)=>(v-a[i])/l)}
// A length of the viaduct from one point of the way to another, about the first.
const LAMP='ffd9a0'
const reach=(w,land,i0,i1)=>b=>{
 const o=w.points[i0%w.points.length],fine=3,n=(i1-i0)*fine,row=k=>{const p=at(w,i0+k/fine),d=ahead(w,i0+k/fine),l=hypot(d[0],d[1])||1;return {p:p.map((v,j)=>v-o[j]),r:[d[1]/l,-d[0]/l,0],yaw:atan2(d[1],d[0])*D,pitch:Math.asin(d[2])*D}},rows=Array.from({length:n+1},(_,k)=>row(k)),line=(s,h)=>rows.map(q=>[q.p[0]+q.r[0]*s,q.p[1]+q.r[1]*s,q.p[2]+h])
 for(const s of [-.78,.78])b.sweep(line(s,-.22),[[-.045,0],[.045,0],[.045,.05],[.06,.06],[.06,.14],[-.06,.14],[-.06,.06],[-.045,.05]],'Brass','ffffff',{bare:true})
 // Two lengths meet in a bend and lie over each other there: every other one is a hair smaller.
 const e=(i0/(i1-i0)|0)%2*.006;b.sweep(line(0,-.30-e),[[-1.25+e,-.34],[-.9+e,-.62+2*e],[.9-e,-.62+2*e],[1.25-e,-.34],[1.25-e,0],[-1.25+e,0]],'Ashlar','cfd8cc',{bare:true})
 for(const s of [-1,1])b.sweep(line(s*1.22,-.34),[[-.10,0],[.10,0],[.14,.10],[.10,.2],[-.10,.2],[-.14,.10]],'Trim','dfe6da',{bare:true})
 for(let k=0;k<n;k++){const q=rows[k],face=o[2]+q.p[2]-.21-DECK,dip=abs(face)<.04?.05:0;b.at(q.p[0],q.p[1],q.p[2]-.30-dip,q.yaw,g=>g.box(0,0,0,.34,2.1,.09,'Wood','8a6a4c'))}
 // Piers of three stones, with a brace to each side, down to the bed.
 for(let k=0;k<n;k+=6){const q=rows[k],X=q.p[0]+o[0],Y=q.p[1]+o[1],bed=land.height(X,Y)-o[2]-.8,top=q.p[2]-.9;if(top-bed<1)continue;b.at(q.p[0],q.p[1],0,q.yaw,g=>{g.box(0,0,top-.3,1.5,2.3,.34,'Trim','d5ddd0',{chamfer:.05});g.box(0,0,bed+.7,.95,1.5,top-.3-bed-.7,'Ashlar','b9c8bc',{chamfer:.06});g.box(0,0,bed,1.7,2.4,.9,'Ashlar','a9baac',{chamfer:.08});for(const s of [-1,1])g.bar([s*.45,0,top-1.1],[s*1.9,0,top-.1],.5,.22,'Ashlar','b9c8bc')})}
}
// A hoop of brass over the line, with a lantern that shines on the way.
function hoop(b){const r=2.55;b.at(0,0,1.15,90,g=>{g.hoop([0,0,0],r,.11,[1,0,0],[0,0,1],'Brass','e8c48a',72,10);g.hoop([0,.16,0],r-.02,.045,[1,0,0],[0,0,1],'Gilt','ffffff',72,8);g.hoop([0,-.16,0],r-.02,.045,[1,0,0],[0,0,1],'Gilt','ffffff',72,8)
  for(let i=0;i<8;i++){const a=TAU*(i+.5)/8;g.ball(r*cos(a),0,r*sin(a),.17,'Gilt','ffffff',20,12)}
  for(const s of [-1,1]){g.at(s*r*.80,0,r*.62,0,k=>{k.ball(0,0,0,.25,'Lamp',LAMP,22,14);for(let j=0;j<4;j++)k.hoop([0,0,0],.27,.018,[cos(j*PI/4),sin(j*PI/4),0],[0,0,1],'Brass','ffffff',20,4)})}
  g.lathe([[.22,r-.05],[.12,r+.22],[.2,r+.36],[.05,r+.62],[0,r+.66]],20,'Gilt','ffffff',{crease:40})});for(const s of [-1,1])b.box(0,s*1.65,-1.45,.5,.6,.5,'Ashlar','b9c8bc',{chamfer:.05})}
// Where the line goes under: two piers, an arch with the tide's sign, and lanterns.
function gate(b){for(const s of [-1,1]){b.box(0,s*3.0,-9,1.5,1.3,13.4,'Ashlar','e2dcc6',{chamfer:.08});b.box(0,s*3.0,4.4,1.8,1.6,.4,'Trim','fff0d4',{chamfer:.06});P.lamp(b,0,s*3.0,4.8,.36,{range:15,power:2})}
 const n=22,r=3.0;for(let i=0;i<n;i++){const a0=PI*i/n,a1=PI*(i+1)/n,q=(a,e)=>[e*cos(a),e*sin(a)+3.2],[A,B]=[q(a0,r-.55),q(a1,r-.55)],[C,E]=[q(a0,r+.3),q(a1,r+.3)],w=.5;for(const s of [-1,1]){const f=[[s*w,A[0],A[1]],[s*w,B[0],B[1]],[s*w,E[0],E[1]],[s*w,C[0],C[1]]];b.face(s>0?f.slice().reverse():f,'Trim','f4e8d0')}
  b.face([[w,A[0],A[1]],[w,B[0],B[1]],[-w,B[0],B[1]],[-w,A[0],A[1]]],'Ashlar','e2dcc6');b.face([[-w,C[0],C[1]],[-w,E[0],E[1]],[w,E[0],E[1]],[w,C[0],C[1]]],'Trim','f4e8d0')}
 b.at(0,0,6.4,90,g=>{g.hoop([0,0,0],.72,.09,[1,0,0],[0,0,1],'Gilt','ffffff',56,10);g.hoop([0,0,0],.36,.05,[1,0,0],[0,0,1],'Rune','ffffff',24,6);for(let i=0;i<8;i++){const a=TAU*i/8;g.bar([.36*cos(a),0,.36*sin(a)],[.95*cos(a),0,.95*sin(a)],.05,.05,'Gilt','ffffff')}})
}
// A stop. x: along the line, y: from the land out to the sea; the line lies at y 0, its floor is at 0.
function stop(b){
 const plank=(x0,x1,y0,y1,z,mat='Wood')=>{const n=round((y1-y0)/.34);for(let i=0;i<n;i++){const y=lerp(y0,y1,(i+.5)/n);b.box((x0+x1)/2,y,z-.09,x1-x0,(y1-y0)/n-.03,.09,mat,['d9a878','c99a6c','e0b88a','cfa074'][floor(4*hash(i,x0))%4],{chamfer:0})}}
 plank(-HALF,HALF,BACK,-1.02,0);plank(-HALF,HALF,-.64,.64,0);plank(-HALF,HALF,1.02,2.3,0);b.solid(0,(BACK+2.3)/2,-.6,HALF*2,2.3-BACK,.6)
 for(const y of [BACK+.2,-1.1,2.2])b.box(0,y,-.46,HALF*2,.3,.36,'Wood','8a5a38');for(const x of [-9.6,-4.8,0,4.8,9.6])for(const y of [BACK+.5,-1.8,2.0])b.at(x,y,0,0,g=>g.lathe([[.42,-15],[.40,-.7],[.52,-.6],[.52,-.46],[0,-.46]],14,'Ashlar','c9c4b0',{crease:40}))
 // Rails to the sea and at the ends, with nothing across the line but air that holds a walker.
 const rail=(p,q)=>P.balustrade(b,[...p,0],[...q,0],{balls:false,pier:4});rail([-HALF+.1,2.16],[HALF-.1,2.16]);for(const s of [-1,1]){const x=s*(HALF-.14);s<0?rail([x,BACK+.2],[x,-1.1]):rail([x,-1.1],[x,BACK+.2]);b.solid(s*HALF,.5,0,.3,3.6,2.4)
  const w=[[s*(HALF-.1),BACK+.16],[s*1.9,BACK+.16]];s<0?rail(w[1],w[0]):rail(w[0],w[1])}
 // The roof: brass ribs on slim columns, and panes of the sea's own green between them.
 const R=x=>Array.from({length:25},(_,i)=>{const t=i/24,y=lerp(BACK+.1,1.9,t);return [x,y,3.0+1.5*sin(PI*(.06+.88*t))-.1*t]}),xs=[-8,-5.33,-2.67,0,2.67,5.33,8]
 for(const x of xs){b.sweep(R(x),[[-.06,0],[.06,0],[.06,.14],[-.06,.14]],'Brass','ffffff',{bare:false});for(let i=0;i<24;i+=8){const p=R(x)[i+2];b.ball(p[0],p[1],p[2]+.2,.07,'Gilt','ffffff',14,9)}}
 for(let i=0;i<xs.length-1;i++){const A=R(xs[i]),B=R(xs[i+1]);for(let k=0;k<24;k++){const q=[A[k],B[k],B[k+1],A[k+1]].map(p=>[p[0],p[1],p[2]+.07]);b.face(q,i%2?'GlassTeal':'Glass','ffffff')}}
 for(const k of [0,8,16,24])b.sweep(xs.map(x=>{const p=R(x)[k];return [p[0],p[1],p[2]+.07]}),[[-.04,0],[.04,0],[.04,.08],[-.04,.08]],'Brass','ffffff')
 for(const x of [-8,-2.67,2.67,8])for(const y of [BACK+.62,-1.5]){const t=(y-BACK-.1)/(1.8-BACK),top=3.0+1.5*sin(PI*(.06+.88*t))-.1*t;b.at(x,y,0,0,g=>g.lathe([[.26,0],[.26,.16],[.15,.28],[.11,.5],[.09,top-.5],[.2,top-.2],[.24,top]],24,'Brass','ffffff',{crease:35}));b.solid(x,y,0,.4,.4,3)}
 for(const x of [-5.33,5.33])P.hanging(b,x,-3.6,4.4,.5,.3,{range:13,power:1.7});bell(b)
 for(const x of [-5.4,5.4]){b.box(x,BACK+1.15,0,3.6,.62,.10+.36,'Wood','a87850',{chamfer:.03});b.box(x,BACK+.84,.46,3.6,.10,.62,'Wood','b98a5c',{chamfer:.03});b.solid(x,BACK+1.0,0,3.6,.9,.7)}
}
// The sign of a stop, a thing of its own: a dial with the line as a ring of six lights, on a post before the car's door.
function sign(b){b.lathe([[.24,0],[.24,.10],[.14,.22],[.07,.4],[.06,1.0],[.11,1.1],[.05,1.18]],26,'Brass','ffffff',{crease:35})
 b.at(0,0,0,0,g=>g.at(0,0,1.62,0,k=>{k.hoop([0,0,0],.46,.05,[1,0,0],[0,0,1],'Gilt','ffffff',56,10);for(let i=0;i<6;i++){const a=TAU*i/6+PI/2;k.ball(.46*cos(a),.02,.46*sin(a),.085,'Glow',['fff0d0','ffe08a','ff8a50','8adf7a','bfe4ff','c9a0ff'][i],18,12)}k.ball(0,0,0,.13,'Rune','ffffff',24,16)}));b.solid(0,0,0,.4,.4,1.8)
}
// The bell of a stop.
function bell(b){b.at(2.67,-1.5,2.5,0,g=>{g.bar([0,0,.1],[0,.7,.1],.06,.06,'Brass','ffffff');g.at(0,.62,-.34,0,k=>k.lathe([[.21,0],[.18,.06],[.13,.22],[.10,.36],[.04,.42],[0,.43]],16,'Gilt','ffffff',{crease:50}))})
}
// The way out to a stop, from the land down (or up) to its floor: drawn level, and laid along its slope.
const pier=s=>b=>{const l=hypot(s.track[0]-s.foot[0],s.track[1]-s.foot[1])+BACK,dz=DECK-s.foot[2],k=dz/l,n=ceil(l/.36)
 b.with([1,0,0,0, 0,1,0,0, 0,k,1,0],g=>{for(let i=0;i<n;i++)g.box(0,l*(i+.5)/n,-.09+.02,3.0+.14*(hash(i,3)-.5),l/n-.03,.09,'Wood',['d9a878','c99a6c','e0b88a','cfa074'][floor(4*hash(i,9))%4],{chamfer:0});for(const e of [-1.2,1.2])g.box(e,l/2,-.34,.22,l,.25,'Wood','8a5a38');const m=max(2,round(l/2.6))
  for(const e of [-1.45,1.45]){for(let i=0;i<=m;i++)g.at(e,min(l-.1,max(.1,l*i/m)),0,0,q=>q.lathe([[.12,-13],[.11,1.0],[.15,1.03],[.10,1.18],[0,1.22]],9,'Wood','7a5236',{crease:40}));for(const h of [.55,.96])g.bar([e,0,h],[e,l,h],.07,.07,'Wood','8a5a38')}})
 b.at(0,0,0,0,g=>{const a=atan2(dz,l)*D;g.solid(0,l/2,dz/2-.5,3.0,hypot(l,dz)+.5,.5,{pitch:a});for(const e of [-1,1])for(let i=0;i<4;i++)g.solid(e*1.5,l*(i+.5)/4,dz*(i+.5)/4-.5,.2,l/4,1.9)})
 for(const e of [-1,1])P.lamp(b,e*1.45,.1,1.22,.2,{range:11,power:1.3})
}
// The car: a long bell of glass in brass ribs on a keel of enamel, its door to the land side (-y). x: the way it goes.
const LONG=2.15,NOSE=1.15,WIDE=1.05,MID=.80,HIGH=.98
function car(b){
 const xs=[];for(let i=0;i<=8;i++)xs.push(-LONG-NOSE*cos(PI/2*i/8));for(let i=1;i<8;i++)xs.push(lerp(-LONG,LONG,i/8));for(let i=0;i<=8;i++)xs.push(LONG+NOSE*sin(PI/2*i/8))
 const size=x=>{const e=max(0,abs(x)-LONG)/NOSE;return sqrt(max(0,1-e*e))},m=44,shape=k=>{const a=TAU*k/m-PI/2,c=cos(a),s=sin(a),p=.74;return [Math.sign(c)*abs(c)**p*WIDE,Math.sign(s)*abs(s)**p*HIGH]},Q=(x,k)=>{const [y,z]=shape(k),t=size(x);return [x,y*t,MID+z*t]}
 const nor=(i,k)=>{const x=xs[i],a=Q(min(LONG+NOSE-.01,x+.03),k),c=Q(max(-LONG-NOSE+.01,x-.03),k),e=Q(x,k+.5),f=Q(x,k-.5),u=a.map((v,j)=>v-c[j]),v=e.map((w,j)=>w-f[j]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=hypot(...n)||1;return l<1e-9||size(x)<.02?[Math.sign(x),0,0]:n.map(w=>w/l)}
 const door=(x,y,z)=>y<0&&abs(x)<.72&&z>.02&&z<1.62
 for(let i=0;i<xs.length-1;i++)for(let k=0;k<m;k++){const p=[[i,k],[i+1,k],[i+1,k+1],[i,k+1]],q=p.map(([a,c])=>Q(xs[a],c)),mid=[0,1,2].map(j=>(q[0][j]+q[1][j]+q[2][j]+q[3][j])/4);if(door(...mid))continue
  const low=mid[2]<.56,mat=low?'Seam':'Glass',pts=size(xs[i])<.02?[q[0],q[1],q[2]]:size(xs[i+1])<.02?[q[0],q[1],q[3]]:q,ids=size(xs[i])<.02?[0,1,2]:size(xs[i+1])<.02?[0,1,3]:[0,1,2,3],N=ids.map(j=>nor(...p[j])),cr=[0,1,2].map(j=>{const u=pts[1].map((v,e)=>v-pts[0][e]),w=pts[2].map((v,e)=>v-pts[0][e]);return u[(j+1)%3]*w[(j+2)%3]-u[(j+2)%3]*w[(j+1)%3]}),out=cr[0]*N[0][0]+cr[1]*N[0][1]+cr[2]*N[0][2]>0
  b.face(out?pts:pts.slice().reverse(),mat,low?'3f9a94':'ffffff',{normals:out?N:N.slice().reverse()});if(low)b.face(out?pts.slice().reverse():pts,mat,'2f7a78',{normals:(out?N.slice().reverse():N).map(v=>v.map(e=>-e))})}
 // Ribs, a belt at the sill, and a spine.
 // Round and unbroken, and cut where the door is.
 const ROUND=Array.from({length:10},(_,i)=>[cos(TAU*i/10),sin(TAU*i/10)]),tube=(pts,r,mat,up,w=1)=>{let run=[];const end=()=>{if(run.length>1)b.sweep(run,ROUND.map(([u,v])=>[u*r*w,v*r]),mat,'ffffff',{crease:80,up});run=[]};for(const p of pts){if(p===null)end();else run.push(p)}end()}
 const FINE=m*2,ring=x=>Array.from({length:FINE+1},(_,k)=>{const p=Q(x,k/2);return door(...p)&&abs(x)<.7?null:p})
 for(const x of [-LONG,-1.43,-.74,.74,1.43,LONG])tube(ring(x),.042,'Brass',[1,0,0],1)
 const along=k=>{const l=[];for(let i=0;i<=72;i++){const x=-LONG-NOSE+.02+(2*LONG+2*NOSE-.04)*i/72,p=Q(x,k);l.push(door(...p)?null:p)}return l};for(const k of [.15*m,.35*m,.5*m])tube(along(k),.036,k===.5*m?'Gilt':'Brass',k===.5*m?[0,1,0]:[0,0,1])
 // The door's frame, and its veil: the sea keeps out of itself.
 {const e=WIDE+.02;for(const x of [-.74,.74])b.bar([x,-e,.0],[x,-e*.86,1.66],.09,.10,'Gilt','ffffff');b.bar([-.74,-e*.86,1.66],[.74,-e*.86,1.66],.09,.10,'Gilt','ffffff');b.face([[-.72,-e,.02],[.72,-e,.02],[.72,-e*.86,1.64],[-.72,-e*.86,1.64]],'GlassTeal','bffff4');b.face([[-.72,-e*.86,1.64],[.72,-e*.86,1.64],[.72,-e,.02],[-.72,-e,.02]],'GlassTeal','bffff4')}
 // Within: a floor, a long seat by the sea side and one at each end.
 b.box(0,0,-.02,LONG*2+1.1,1.7,.06,'Wood','a87850',{chamfer:.02});const seat=(x,y,w,d,back)=>{b.box(x,y,.04,w,d,.24,'Wood','7a4a30',{chamfer:.02});b.box(x,y,.28,w,d,.09,'Cloth','6a3a96',{chamfer:.035});if(back)b.box(x+back[0],y+back[1],.36,back[0]?.08:w,back[0]?d:.08,.42,'Cloth','7a46a8',{chamfer:.035})};seat(0,.68,3.6,.38,[0,.2]);seat(-2.35,-.1,.42,1.1,[-.22,0]);seat(2.5,-.1,.42,1.1)
 P.hanging(b,-1.1,0,1.72,.05,.10,{light:false});P.hanging(b,1.1,0,1.72,.05,.10,{light:false});b.light(0,0,1.3,{range:5,power:.8,color:'ffd9a0'})
 // Outside: the great lantern before it, fins, wheels, a screw behind.
 b.at(LONG+NOSE+.12,0,.62,0,g=>{g.ball(0,0,0,.20,'Lamp','ffe2a8',26,16);for(let i=0;i<4;i++)g.hoop([0,0,0],.215,.02,[0,cos(i*PI/4),sin(i*PI/4)],[1,0,0],'Gilt','ffffff',24,5)});b.light(LONG+NOSE+1.4,0,.7,{range:16,power:3,color:'ffdca6'})
 for(const s of [-1,1])for(const x of [-1.7,-.9,.9,1.7]){b.hoop([x,s*.80,-.06],.20,.035,[1,0,0],[0,0,1],'Brass','ffffff',22,6);for(let i=0;i<3;i++){const a=PI*i/3;b.bar([x-.18*cos(a),s*.80,-.06-.18*sin(a)],[x+.18*cos(a),s*.80,-.06+.18*sin(a)],.035,.035,'Brass','ffffff')}}
 for(const s of [-1,1]){const f=[[-2.5,s*.80,.55],[-3.6,s*1.45,.85],[-3.75,s*1.40,.62],[-2.9,s*.85,.34]];b.sheet(f,'Seam','3f9a94')}b.sheet([[-1.9,0,1.74],[-3.2,0,2.35],[-3.45,0,2.1],[-2.9,0,1.35]],'Seam','3f9a94')
 b.at(-LONG-NOSE-.1,0,.8,0,g=>{g.hoop([0,0,0],.42,.04,[0,1,0],[0,0,1],'Gilt','ffffff',28,6);for(let i=0;i<5;i++){const a=TAU*i/5,c=cos(a),s=sin(a);g.sheet([[.06,-.07*s,.07*c],[-.06,.07*s,-.07*c],[-.10,.40*c+.10*s,.40*s-.10*c],[.10,.40*c-.10*s,.40*s+.10*c]],'Brass','ffffff')}g.ball(0,0,0,.10,'Gilt','ffffff',20,12)})
}
function settle({put,places,solids,land,make,UNIT}){
 const w=way(land),m=w.points.length,LONGER=9
 for(const s of w.stops){put('Tram stop',stop,...s.track,DECK,s.yaw*D-90,{light:true});{const c=cos(s.yaw-PI/2),n=sin(s.yaw-PI/2),x=-1.55,y=-1.45;put('Tram sign '+(w.stops.indexOf(s)+1),sign,s.track[0]+x*c-y*n,s.track[1]+x*n+y*c,DECK,s.yaw*D-90)}put('Tram pier '+s.key,pier(s),...s.foot,s.yaw*D-90,{light:true})
  // Where its rails go into the sea, on either side.
  for(const d of [-1,1]){let i=s.i;while(w.points[(i+m)%m][2]>SEA-.6)i+=d;const p=w.points[(i+m)%m],a=ahead(w,(i+m)%m);put('Tram gate',gate,p[0],p[1],SEA+.3,atan2(a[1],a[0])*D,{light:true})}}
 for(let i=0;i<m;i+=LONGER){const o=w.points[i];put('Tram line '+(i/LONGER+1),reach(w,land,i,min(m,i+LONGER)),...o,0)}
 let n=0;for(let i=3;i<m;i+=7){const p=w.points[i];if(p[2]>SEA-5)continue;const a=ahead(w,i),y=atan2(a[1],a[0])*D;put('Tram hoop',hoop,...p,y,{solid:false});if(n++%2===0)places.at(-1).lit=true}
 // The gardens of the sea, thick and thin, near enough to see from the car.
 for(let i=0;i<m;i++){const p=w.points[i],a=ahead(w,i);for(const e of [-1,1])for(let k=0;k<3;k++){const h=(...v)=>hash(i,k,e,...v),out=(k===0?3.6:k===1?8:17)+(k===0?4:k===1?8:16)*h(1),x=p[0]+e*a[1]*out+3*(h(2)-.5),y=p[1]-e*a[0]*out+3*(h(3)-.5),z=land.height(x,y);if(z>SEA-3.4)continue
   const lush=fbm(x/26,y/26,901,3),weed=fbm(x/34,y/34,907,3),room=SEA-z,q=h(5);if(h(4)>.30+1.1*step(.42,.62,lush))continue
   const [kind,f,no]=weed>.52&&room>7&&out>6.2?['kelp',G.kelp,4]:q<.16?['grass',G.eelgrass,3]:q<.60?['coral',G.coral,6]:q<.76?['light',G.glowing,3]:q<.90?['stone',G.stone,3]:room>7&&out>6.2?['kelp',G.kelp,4]:['grass',G.eelgrass,3],j=floor(no*h(6)),big=kind==='kelp'?min(1.25,(room-1.4)/9):kind==='stone'?.8+.7*h(7):.9+1.0*h(7)**2
   if(big<.35)continue;put('Sea '+kind+' '+(j+1),f(j),x,y,z-.1,round(h(8)*360),{solid:false,scale:+big.toFixed(2)})}}
 for(let i=22;i<m;i+=46){const p=w.points[i];if(p[2]>SEA-9)continue;const a=ahead(w,i),z=land.height(p[0],p[1]);if(p[2]-z<5)put('Sea arch',G.arch,p[0],p[1],min(z,p[2]-1),atan2(a[1],a[0])*D,{solid:false})}
 make('Tide tram',car,UNIT);const exact=s=>{let best=[1e9,0];for(let u=-2;u<=2;u+=.01){const p=at(w,s.i+u+m),d=hypot(p[0]-s.track[0],p[1]-s.track[1]);if(d<best[0])best=[d,s.i+u]}return +((best[1]+m)%m).toFixed(3)}
 return {deck:DECK*UNIT,gap:w.gap*UNIT,points:w.points.map(p=>p.map(v=>+(v*UNIT).toFixed(3))),stops:w.stops.map(s=>({key:s.key,name:s.name,at:exact(s),track:[...s.track,DECK].map(v=>+(v*UNIT).toFixed(3)),yaw:+(s.yaw*D-90).toFixed(2),out:[-s.to[0],-s.to[1]]}))}
}
module.exports={car,sign,hoop,stop,settle,stops,way,at,ahead,DECK,SEA,GAP}
