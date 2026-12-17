// What stands and grows in the great habitats (habitats.cjs shapes their ground): the landmarks on their level places, the
// water, the ice and the fire, boards over the marsh, and the woods, tree by tree, each a thing of its own.
const H=require('./habitats.cjs'),N=require('./wilds.cjs'),P=require('./parts.cjs'),F=require('./flora.cjs'),V=require('./gardens.cjs'),Z=require('./beasts.cjs'),L=require('./land.cjs')
const {lerp,hash,random,colour,TAU,PI}=require('./core.cjs'),{sin,cos,abs,max,min,round,floor,hypot,atan2}=Math,{fbm,step,M,MERE}=H,D=180/PI,SEA=L.SEA
// A sheet that lies level wherever the ground is lower, in squares of `q`; `box` is the part of the habitat that it covers.
function sheet(b,s,level,mat,[x0,y0,x1,y1],q=2.5,tint='ffffff'){
 const least=s.name==='marsh'?H.BANK:1,low=(x,y)=>H.height(s,x,y)<level+.12&&H.inside(s,x,y)>least;let n=0
 for(let y=y0;y<y1-.01;y+=q)for(let x=x0;x<x1-.01;x+=q){const c=[[x,y],[x+q,y],[x+q,y+q],[x,y+q]];if(!c.some(p=>low(...p))&&!low(x+q/2,y+q/2))continue;b.face(c.map(([u,v])=>[u-x0,v-y0,0]),mat,tint);n++}
 return n
}
// Fire that runs in a bed: a ribbon of many lengths, higher in its middle, drawn in the units that its skin is made for.
function ribbon(b,line,w,from,to,[X,Y,Z0]){
 const n=8,d=.8,len=[0];for(let i=1;i<line.length;i++)len.push(len[i-1]+hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]))
 const at=t=>{t=max(0,min(len.at(-1)-.001,t));let i=1;while(len[i]<t)i++;const u=(t-len[i-1])/(len[i]-len[i-1]);return line[i].map((v,k)=>lerp(line[i-1][k],v,u))}
 const row=t=>{const p=at(t),a=at(t-1.2),c=at(t+1.2),l=hypot(c[0]-a[0],c[1]-a[1])||1,k=[-(c[1]-a[1])/l,(c[0]-a[0])/l],W=w*(1+.16*sin(t*.23)+.10*sin(t*.61+2));return Array.from({length:n+1},(_,i)=>{const s=i/n*2-1;return {p:[p[0]+k[0]*s*W-X,p[1]+k[1]*s*W-Y,p[2]-.05+.34*(1-s*s)+.10*(fbm(p[0]/1.7+s*3,p[1]/1.7,611,2)-.5)-Z0],uv:[s*W/6,-t/6]}})}
 const m=max(2,round((to-from)/d)),rows=Array.from({length:m+1},(_,i)=>row(lerp(from,to,i/m))),past=[row(from-d),row(to+d)]
 const nor=(i,k)=>{const q=(a,c)=>(a<0?past[0]:a>m?past[1]:rows[a])[max(0,min(n,c))].p,u=q(i+1,k).map((v,j)=>v-q(i-1,k)[j]),v=q(i,k+1).map((e,j)=>e-q(i,k-1)[j]),c=[v[1]*u[2]-v[2]*u[1],v[2]*u[0]-v[0]*u[2],v[0]*u[1]-v[1]*u[0]],s=c[2]<0?-1:1,l=hypot(...c)||1;return c.map(e=>s*e/l)}
 for(let i=0;i<m;i++)for(let k=0;k<n;k++){const q=[[i,k],[i+1,k],[i+1,k+1],[i,k+1]],p=q.map(([a,c])=>rows[a][c]);const up=(p[1].p[0]-p[0].p[0])*(p[2].p[1]-p[0].p[1])-(p[1].p[1]-p[0].p[1])*(p[2].p[0]-p[0].p[0])>0,o=up?[0,1,2,3]:[0,3,2,1];b.face(o.map(j=>p[j].p),'Lava','ffffff',{uv:o.map(j=>p[j].uv),normals:o.map(j=>nor(...q[j]))})}
 return len.at(-1)
}
function lake(b,r){const n=72,m=10,p=(i,k)=>{const a=TAU*k/n,q=r*i/m;return [q*cos(a),q*sin(a),.18*(fbm(q*cos(a)/4+9,q*sin(a)/4,613,3)-.5)]};for(let i=0;i<m;i++)for(let k=0;k<n;k++){const q=i?[p(i,k),p(i+1,k),p(i+1,k+1),p(i,k+1)]:[p(0,0),p(1,k),p(1,k+1)];b.face(q,'Lava','ffffff',{uv:q.map(v=>[v[0]/6+100,v[1]/6])})}}
// A stretch of boards on piles: from one place to the next, along x.
const planks=l=>b=>{const m=max(3,round(l/.34));for(let k=0;k<m;k++)b.box((k+.5)*l/m,.04*(hash(k,3)-.5),-.08+.012*hash(k,5),l/m-.035,2.1+.14*(hash(k,7)-.5),.08,'Wood',['d9a878','c99a6c','e0b88a','cfa074'][min(3,floor(4*hash(k,9)))],{chamfer:0});for(const s of [-.8,.8])b.box(l/2,s,-.224,l-.04,.14,.14,'Wood','8a5a38');b.solid(l/2,0,-.6,l+.5,2.2,.6);for(const u of [.05,.95])for(const s of [-.94,.94])b.at(u*l,s,0,0,g=>g.lathe([[.1,-3.2],[.09,.14],[0,.17]],8,'Wood','7a5236'))}
// The places where something grows: a jittered grid over the habitat, so that nothing stands on another.
function grid(s,gap,seed,want){const out=[],n=floor(M/gap);for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){const x=(i+.82*(hash(i,j,seed)-.5))*gap,y=(j+.82*(hash(i,j,seed+1)-.5))*gap;if(abs(x)>M-4||abs(y)>M-4||H.inside(s,x,y)<4)continue;if(want(x,y,H.height(s,x,y),hash(i,j,seed+2)))out.push([x,y,hash(i,j,seed+3),hash(i,j,seed+4)])}return out}
function settle({put,places,solids,land,make,UNIT,GROWTH}){
 const all=H.all(),info={}
 for(const k in all){const s=all[k],[X,Y]=s.at,z=(x,y)=>SEA+H.height(s,x,y),at=n=>{const [x,y]=s.places[n];return [X+x,Y+y,z(x,y)]}
  const clear=(x,y,k,low=k<1.5)=>H.way(s,x,y)<k||Object.entries(s.places).some(([n,[a,c,r]])=>hypot(x-a,y-c)<(r||({hut:9,lake:0,young:0}[n]??6))+k-.5)||(!low&&H.pastures(s).some(([a,c,r])=>hypot(x-a,y-c)<r+1))
  const mark=(n,f,o={})=>{const [x,y,h]=at(n);put('Beasts '+n,f,x,y,h+(o.up||0),o.yaw||0,{light:true,scale:o.scale||1})}
  // One of a kind that stands here: a tree carries its own trunk, so that it needs no box beside it.
  const grow=(kind,x,y,turn,big,o={})=>{const i=1+floor(3*hash(x,y,7)),name=`${o.low?'Low':'Wood'} ${kind} ${i}`;make(name,b=>(o.low?low[kind]:tree[kind])(b,i),o.low?UNIT:GROWTH);places.push({name,at:[(X+x)*UNIT,(Y+y)*UNIT,(z(x,y)-(o.sink??.12))*UNIT],yaw:round(turn*360),scale:+big.toFixed(3),...!o.low&&{trunk:+(.30*(o.stout||1)).toFixed(2)},habitat:k})}
  const water=(name,level,mat,area,q)=>{const T=q*24;for(let y=area[1];y<area[3];y+=T)for(let x=area[0];x<area[2];x+=T){const n=`${name} ${round((x-area[0])/T)} ${round((y-area[1])/T)}`;let some=0;const f=b=>{some=sheet(b,s,level,mat,[x,y,min(x+T,area[2]),min(y+T,area[3])],q)};put(n,f,X+x,Y+y,SEA+level,0)}}
  if(k==='meadow'){
   mark('oak',N.make.oak,{scale:1.7,up:-.2});mark('byre',N.make.byre,{scale:1.15,yaw:20});mark('ruin',N.make.ruin,{scale:1.5,yaw:-12,up:-.2});mark('spring',N.make.spring,{scale:1.25});mark('green',Z.green||N.make.green,{scale:1.2})
   {const [x,y,h]=at('hill');for(const [r] of Z.tiers)land.mound(x,y,r*1.25,.65*1.25,h,{flat:true});put('Beasts hill',Z.hill,x,y,h,0,{light:true,scale:1.25})}
   water('Meadow lake',s.places.lake[3]=H.height(s,-50,-52)+2.1,'Lake',[-110,-100,10,-8],2.5)
   const wood=(x,y)=>fbm(x/44+3,y/44,701,3);for(const [x,y,a,c] of grid(s,5.4,711,(x,y,h,r)=>h>s.places.lake[3]+.5&&!clear(x,y,2.2)&&H.steep(s,x,y)<.7&&(wood(x,y)>.60?r<.8:r<.012)))grow(hash(x,y,3)<.16?'white':hash(x,y,3)<.3?'pink':hash(x,y,3)<.42?'olive':'leaf',x,y,a,1.15+.75*c)
   for(const [x,y,a,c] of grid(s,3.3,721,(x,y,h,r)=>h>s.places.lake[3]+.2&&!clear(x,y,.9)&&H.steep(s,x,y)<.8&&r<.10+.5*step(.52,.66,fbm(x/19,y/19,703,3))))grow(['meadow','meadow','bloom','shrub'][floor(4*hash(x,y,5))],x,y,a,.9+.7*c,{low:true,sink:.02})
  }
  if(k==='forest'){
   mark('hollow',N.make.hollow,{scale:1.8,yaw:200});mark('glade',N.make.glade,{scale:1.5});mark('den',N.make.den,{scale:1.6,yaw:150});mark('log',N.make.log,{scale:1.5,yaw:40})
   const dense=(x,y)=>fbm(x/38,y/38,731,3);for(const [x,y,a,c] of grid(s,5.6,741,(x,y,h,r)=>h>1.6&&!clear(x,y,1.5)&&H.steep(s,x,y)<.95&&H.along(s.brook,x,y).d>4.2&&r<.30+.75*step(.34,.52,dense(x,y))))grow(hash(x,y,3)<.06?'rowan':hash(x,y,3)<.14?'olive':hash(x,y,3)<.46?'leaf':'old',x,y,a,1.15+.85*c**1.6,{stout:1.5})
   for(const [x,y,a,c] of grid(s,3.4,751,(x,y,h,r)=>h>1.2&&!clear(x,y,.8)&&H.steep(s,x,y)<1&&r<.34))grow(['fern','fern','fern','shrub','glow','bloom'][floor(6*hash(x,y,5))],x,y,a,.9+.9*c,{low:true,sink:.02})
   // Leaves of many autumns and the twigs that came with them, each on the ground where it fell: a tile of the wood is one piece.
   {const T=72,ways=['b5561e','c9822c','8a4a22','d9a441','7a3a1c','9c6b2e'];for(let ty=-216;ty<216;ty+=T)for(let tx=-216;tx<216;tx+=T){const fell=[]
     for(let i=0;i<16200;i++){const x=tx+T*hash(tx+i,ty,21),y=ty+T*hash(tx,ty+i,22);if(H.inside(s,x,y)<3||H.height(s,x,y)<1.2)continue;const k=H.skin(s,x,y);if(hash(x,y,23)>(H.way(s,x,y)<.3?.10:.10+.9*k.bare)||H.steep(s,x,y)>.8||H.along(s.brook,x,y).d<3.4)continue;fell.push([x,y])}
     if(fell.length<30)continue;const cx=tx+T/2,cy=ty+T/2,cz=z(cx,cy);put(`Forest litter ${(tx+216)/T} ${(ty+216)/T}`,b=>{for(const [x,y] of fell){const e=.25,g=[(z(x+e,y)-z(x-e,y))/(2*e),(z(x,y+e)-z(x,y-e))/(2*e)],on=(u,v,up)=>[x-cx+u,y-cy+v,z(x,y)-cz+g[0]*u+g[1]*v+up+.03],a=hash(x,y,24)*6.2832,c=cos(a),d=sin(a),h=hash(x,y,25)
      if(h<.06){const l=.35+.6*hash(x,y,26);F.tube(b,[on(-c*l,-d*l,.015),on(d*.05,-c*.05,.035),on(c*l,d*l,.02)],[.022,.018,.008],4,'8a6a4c')}
      else{const l=.06+.06*hash(x,y,26),w=l*(.44+.16*hash(x,y,30)),up=.012+.03*hash(x,y,27),P=(t,q,r)=>on(c*l*t-d*w*q,d*l*t+c*w*q,r),tip=P(1,.12,up*1.6),end=P(-1,0,.012),rib=P(.1,0,.008),side=(s,u)=>[P(-.62,.62*s,u*.6),P(-.08,s,u),P(.52,.62*s,u*1.15)],A=side(1,up+.012),B=side(-1,up+.022),o=floor(hash(x,y,28)*6),q=.75+.5*hash(x,y,29),t=ways[o],N={normals:[0,1,2,3].map(()=>{const n=1/hypot(g[0],g[1],1);return [-g[0]*n,-g[1]*n,n]})}
       const tint=colour(t).map(v=>min(1,v*q));for(const f of [[end,rib,A[1],A[0]],[rib,tip,A[2],A[1]],[end,B[0],B[1],rib],[rib,B[1],B[2],tip]])b.face(f,'Fallen',tint,N)}}},X+cx,Y+cy,cz,0)}}
   // What the storms have thrown down lies between the old ones.
   for(const [x,y,a,c] of grid(s,30,761,(x,y,h,r)=>h>1.6&&!clear(x,y,4)&&H.steep(s,x,y)<.35&&H.along(s.brook,x,y).d>6&&r<.62))put('Beasts log',N.make.log,X+x,Y+y,z(x,y)-.12,round(a*360),{light:true,scale:+(.75+.75*c).toFixed(2)})
   {const p=s.brook,T=10;for(let i=0;i<p.length-1;i+=T){const q=p.slice(i,i+T+1),o=q[0];if(q.length<2)break;put('Forest brook '+(i/T+1),b=>{const w=2.5;const L2=q.map((v,j)=>{const a=p[max(0,i+j-1)],c=p[min(p.length-1,i+j+1)],l=hypot(c[0]-a[0],c[1]-a[1])||1;return [-(c[1]-a[1])/l*w,(c[0]-a[0])/l*w]});for(let j=0;j<q.length-1;j++)for(const [s0,s1] of [[-1,0],[0,1]]){const Q=(m,e)=>[q[m][0]+L2[m][0]*e-o[0],q[m][1]+L2[m][1]*e-o[1],q[m][2]-o[2]];const f=[Q(j,s1),Q(j,s0),Q(j+1,s0),Q(j+1,s1)],up=(f[1][0]-f[0][0])*(f[2][1]-f[0][1])-(f[1][1]-f[0][1])*(f[2][0]-f[0][0])>0;b.face(up?f:f.slice().reverse(),'Water','ffffff')}},X+o[0],Y+o[1],SEA+o[2],0)}}
  }
  if(k==='marsh'){
   mark('hut',N.make.hut,{scale:1.25,up:MERE+.12-H.height(s,...s.places.hut.slice(0,2))})
   water('Marsh water',MERE,'Bog',[-230,-230,230,230],2.5)
   // Boards wherever a trail goes over water, from dry ground to dry ground.
   const laid=[];for(const r of s.trails){const p=r.p;let from=null;const len=[0];for(let i=1;i<p.length;i++)len.push(len[i-1]+hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));const on=t=>{let i=1;while(i<p.length-1&&len[i]<t)i++;const u=max(0,min(1,(t-len[i-1])/(len[i]-len[i-1]||1)));return [0,1].map(a=>lerp(p[i-1][a],p[i][a],u))},wet=t=>H.height(s,...on(t))<MERE+.28;const d=4;for(let t=0;t+d<len.at(-1);t+=d){if(!wet(t)&&!wet(t+d/2)&&!wet(t+d))continue;const a=on(t),c=on(t+d),l=hypot(c[0]-a[0],c[1]-a[1]),q=Math.ceil(l*2-1e-6)/2,mid=[(a[0]+c[0])/2,(a[1]+c[1])/2];if(laid.some(([x,y])=>hypot(x-mid[0],y-mid[1])<1.1))continue;
    // Where two stretches lie over each other each has a height of its own, the lowest that is free.
    const near=new Set(laid.filter(([x,y])=>hypot(x-mid[0],y-mid[1])<d+1.6).map(v=>v[2]));let up=0;while(near.has(up))up++;laid.push([...mid,up]);put('Marsh boards '+q,planks(q),X+a[0],Y+a[1],SEA+MERE+.36+.036*up,atan2(c[1]-a[1],c[0]-a[0])*D)}}
   for(const [x,y,a,c] of grid(s,6.6,761,(x,y,h,r)=>!clear(x,y,2)&&(h>MERE+.15?r<.42:h>MERE-1.2&&r<.035)))grow(hash(x,y,3)<.78?'willow':hash(x,y,3)<.9?'lilac':'olive',x,y,a,1.2+.8*c)
   for(const [x,y,a,c] of grid(s,3.6,771,(x,y,h,r)=>!clear(x,y,.8)&&h>MERE+.1&&r<.3))grow(['fern','reed','reed','shrub','bloom'][floor(5*hash(x,y,5))],x,y,a,.9+.8*c,{low:true,sink:.02})
   for(const [x,y,a,c] of grid(s,4.4,781,(x,y,h,r)=>!clear(x,y,1.4)&&h<MERE-.1&&h>MERE-2.4&&r<.36*step(.42,.6,fbm(x/16,y/16,783,2))))grow(h2(x,y)<.55?'reed':'lily',x,y,a,1+.9*c,{low:true,sink:h2(x,y)<.55?.1:H.height(s,x,y)-MERE-.02})
   for(const [x,y,a,c] of grid(s,11,791,(x,y,h,r)=>!clear(x,y,2)&&h>MERE-1.1&&h<MERE+.5&&r<.4))grow('glow',x,y,a,1.8+1.9*c,{low:true,sink:.05})
  }
  if(k==='snow'){
   mark('frozen',N.make.frozen,{scale:1.6,up:.1});mark('icecave',N.make.icecave,{scale:1.6,yaw:-30,up:-.3});mark('icearch',N.make.icearch,{scale:1.9,yaw:30,up:-.3});mark('frostnest',N.make.frostnest,{scale:1.3})
   const dense=(x,y)=>fbm(x/36+7,y/36,801,3);for(const [x,y,a,c] of grid(s,5.8,811,(x,y,h,r)=>h>1&&h<74&&!clear(x,y,2)&&H.steep(s,x,y)<.85&&r<(.06+.9*step(.44,.58,dense(x,y)))*(1-step(46,74,h))))grow('fir',x,y,a,1.1+1.1*c,{stout:.9})
  }
  if(k==='volcano'){
   mark('perch',N.make.perch,{scale:1.7});mark('caves',N.make.caves,{scale:1.5,yaw:10});mark('rim',N.lookout,{scale:1.2,yaw:150,up:.3})
   {const c=s.crater;put('Lava lake',b=>lake(b,c.r+1.5),X+c.x,Y+c.y,SEA+c.z,0)}
   {let T=26,all=1e9;for(let t=0,i=1;t<all;t+=T,i++){const l=s.lava,o=l[min(l.length-1,i*3)];put('Lava stream '+i,b=>{let e=0;for(let q=1;q<l.length;q++)e+=hypot(l[q][0]-l[q-1][0],l[q][1]-l[q-1][1]);all=e;ribbon(b,l,5.0,t,min(e,t+T),o)},X+o[0],Y+o[1],SEA+o[2],0)}}
   const l=s.lava;for(let i=0;i<l.length;i+=5)put('Lava light',b=>{b.box(0,0,-30,.01,.01,.01,'Iron','000000');b.light(0,0,2.4,{range:24,power:5,color:'ff6a22'})},X+l[i][0],Y+l[i][1],SEA+l[i][2],0,{light:true});put('Lava lake light',b=>{b.box(0,0,-30,.01,.01,.01,'Iron','000000');b.light(0,0,7,{range:60,power:26,color:'ff6a22'})},X+s.crater.x,Y+s.crater.y,SEA+s.crater.z,0,{light:true})
   for(const [x,y,a,c] of grid(s,7.5,821,(x,y,h,r)=>h>1.5&&h<34&&!clear(x,y,2)&&H.steep(s,x,y)<.75&&H.along(s.lava,x,y).d>14&&r<.75*(1-H.skin(s,x,y).bare)))grow(hash(x,y,3)<.3?'rowan':'ash',x,y,a,1+.6*c)
   for(const [i,p] of [[1,[120,-70]],[2,[-40,-130]],[3,[164,40]],[1,[70,150]],[2,[-130,40]],[3,[52,-150]],[1,[-150,-20]]])put('Basalt '+i,b=>N.columns(b,[2.6,2.1,1.8][i%3],[3.4,2.6,2.0][i%3],i%3+11),X+p[0],Y+p[1],z(...p)-.3,p[0]*7,{scale:2+.4*i})
  }
  info[k]={at:[X,Y],places:Object.fromEntries(Object.entries(s.places).map(([n,[x,y]])=>[n,at(n)])),trails:s.trails.map(r=>r.p.filter((_,i)=>i%2===0||i===r.p.length-1).map(([x,y])=>[X+x,Y+y,z(x,y)])),...s.lava&&{lava:s.lava.map(([x,y,h])=>[X+x,Y+y,SEA+h]),crater:[X+s.crater.x,Y+s.crater.y,SEA+s.crater.z]},...s.brook&&{brook:s.brook.map(([x,y,h])=>[X+x,Y+y,SEA+h])},mere:SEA+MERE,pastures:H.pastures(s).map(([x,y,r])=>[X+x,Y+y,z(x,y),r])}
 }
 return info
}
const h2=(x,y)=>hash(x,y,17)
const tree={leaf:(b,i)=>F.tree(b,i+20,{kind:'leaf',wood:'b5a587',shade:true,h:7.8}),olive:(b,i)=>F.tree(b,i+25,{kind:'olive',shade:true,h:6.2,wide:1.15}),rowan:(b,i)=>F.tree(b,i+25,{kind:'rowan',shade:true,h:6.2}),old:(b,i)=>F.tree(b,i+40,{kind:'old',wood:'a39a80',shade:true,h:12,wide:.92,pads:22,n:34,roots:1.5}),ash:(b,i)=>F.tree(b,i+50,{kind:'ash',shade:true,h:5.4,wide:.9,pads:11,n:22}),willow:(b,i)=>F.willow(b,i,6.4,{shade:true}),fir:(b,i)=>N.fir(b,i,{shade:true}),pink:(b,i)=>F.tree(b,i+20,{kind:'pink',shade:true,h:6}),white:(b,i)=>F.tree(b,i+25,{kind:'white',shade:true,h:6}),lilac:(b,i)=>F.tree(b,i+25,{kind:'lilac',shade:true,h:6})}
const some=(n,r,f)=>{for(let i=0;i<n;i++){const a=i*2.4,q=r*Math.sqrt((i+.3)/n);f(q*cos(a),q*sin(a),i)}}
const low={
 fern:(b,i)=>some(5,1.1,(x,y,k)=>F.fern(b,x,y,0,.8+.4*hash(k,i),k+i*9)),shrub:(b,i)=>some(2,.7,(x,y,k)=>F.shrub(b,x,y,0,.8+.35*hash(k,i),k+i*7)),
 bloom:(b,i)=>some(4,1.1,(x,y,k)=>F.blooms(b,x,y,0,.7+.3*hash(k,i),k+i*11,['fff0d8','c9a0ff','ffb0c6','ffe08a'][(k+i)%4])),
 meadow:(b,i)=>some(9,1.6,(x,y,k)=>F.meadow(b,x,y,0,.8+.4*hash(k,i),(k%3?i:i+1)%4,k+i*13)),
 glow:(b,i)=>some(5,1.0,(x,y,k)=>require('./palmhouse.cjs').glow(b,x,y,0,.5+.5*hash(k,i),k+i*5)),
 lily:(b,i)=>some(8,1.9,(x,y,k)=>{V.lily(b,x,y,.01,.3+.4*hash(k,i),hash(i,k)*360,['5f8c44','6f9c48','4f7c50'][k%3]);if(k%5===i%5)V.lotus(b,x+.2,y,.04,1.5,['ffd3ea','e9d4ff','bfeaff'][i%3])}),
 reed:(b,i)=>F.clump(b,0,0,.0,[1.1,1.1,1.5],26,i+880,{mat:'Frond',size:1.5,up:1,least:0,tint:['cfd07a','b8c46a','d8c884'][i%3]})
}
module.exports={settle,tree,low}
