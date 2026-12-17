#!/usr/bin/env node
// Original painted textures of the Collegium family: cloth, panes, water. The built surfaces are surfaces.cjs's.
//   node tools/collegium/paint.cjs [name...]      writes textures/collegium/<Name>-<channel>.{jpg,png}
// The look is hand painted: broad soft colour shifts, one clear value per stone or tile, a light
// upper edge and a warm joint. Detail that would shimmer at a distance is left out.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib')
const jpeg=require(path.resolve(process.env.DEPS||path.join(__dirname,'../../node_modules'),'jpeg-js'))
const OUT=path.join(__dirname,'../../textures/collegium')
const {sin,cos,floor,sqrt,abs,exp,min,max,PI,hypot,atan2,round}=Math,TAU=2*PI
const clamp=(x,a=0,b=1)=>max(a,min(b,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const fract=x=>x-floor(x)
const hex=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16))
function rnd(a,b,s=0){
 let h=Math.imul(a+817+s*131,374761393)+Math.imul(b-331-s*57,668265263)
 h=Math.imul(h^(h>>>13),1274126177);h=Math.imul(h^(h>>>15),2246822519)
 return ((h^(h>>>16))>>>0)/4294967296
}
// Periodic value noise: n by m cells over the tile. About -.5 to .5.
function noise(u,v,n,m=n,s=0){
 const x=u*n,y=v*m,i=floor(x),j=floor(y),a=smooth(0,1,x-i),b=smooth(0,1,y-j)
 const p=(k,l)=>rnd(((k%n)+n)%n,((l%m)+m)%m,s)
 return mix(mix(p(i,j),p(i+1,j),a),mix(p(i,j+1),p(i+1,j+1),a),b)-.5
}
const fbm=(u,v,n,o=4,s=0)=>{let r=0,a=1;for(let k=0;k<o;k++){r+=a*noise(u,v,n<<k,n<<k,s+k);a*=.5}return r}
// The distance to the nearest edge and the cell of a periodic cellular field.
function cells(u,v,n,s=0,jitter=.8){
 const x=u*n,y=v*n,i=floor(x),j=floor(y);let a=9,b=9,id=0
 for(let l=-1;l<=1;l++)for(let k=-1;k<=1;k++){
  const p=((i+k)%n+n)%n,q=((j+l)%n+n)%n
  const d=hypot(i+k+.5+jitter*(rnd(p,q,s)-.5)-x,j+l+.5+jitter*(rnd(p,q,s+9)-.5)-y)
  if(d<a){b=a;a=d;id=rnd(p,q,s+21)}else if(d<b)b=d
 }
 return {edge:b-a,near:a,id}
}
function png(file,w,h,rgba){
 const crcs=png.t??=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0})
 const crc=b=>{let c=0xffffffff;for(const x of b)c=crcs[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0}
 const chunk=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),o=Buffer.alloc(8);o.writeUInt32BE(d.length);const c=Buffer.alloc(4);c.writeUInt32BE(crc(b));return Buffer.concat([o.subarray(0,4),b,c])}
 const raw=Buffer.alloc((w*4+1)*h);for(let y=0;y<h;y++)rgba.copy(raw,y*(w*4+1)+1,y*w*4,(y+1)*w*4)
 const head=Buffer.alloc(13);head.writeUInt32BE(w);head.writeUInt32BE(h,4);head.set([8,6,0,0,0],8)
 fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]))
}
// fn(u,v) gives {rgb,h,rough,metal}. v runs up the tile.
function tile(name,N,fn,o={}){
 const rgb=Buffer.alloc(N*N*4,255),orm=Buffer.alloc(N*N*4,255),nor=Buffer.alloc(N*N*4,255),H=new Float32Array(N*N)
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const r=fn((x+.5)/N,1-(y+.5)/N),i=y*N+x
  for(let k=0;k<3;k++)rgb[i*4+k]=clamp(round(r.rgb[k]),0,255)
  H[i]=r.h||0
  orm[i*4]=clamp(round(255*(r.ao??1)),0,255);orm[i*4+1]=clamp(round(255*(r.rough??.85)),0,255);orm[i*4+2]=clamp(round(255*(r.metal||0)),0,255)
 }
 const at=(x,y)=>H[((y+N)%N)*N+(x+N)%N],k=(o.relief||1)*N/256
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const a=k*(at(x-1,y)-at(x+1,y)),b=k*(at(x,y+1)-at(x,y-1)),l=127.5/hypot(a,b,1),i=(y*N+x)*4
  nor[i]=127.5+a*l;nor[i+1]=127.5+b*l;nor[i+2]=127.5+l
 }
 const save=(c,d,q)=>fs.writeFileSync(path.join(OUT,name+'-'+c+'.jpg'),jpeg.encode({data:d,width:N,height:N},q).data)
 save('albedo',rgb,93);save('normal',nor,92);save('orm',orm,88)
}
// A picture with an opacity: fn(x,y) in pixels gives [r,g,b,a] with a from 0 to 1.
function card(name,W,H,fn,ext='png'){
 const d=Buffer.alloc(W*H*4)
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const c=fn(x+.5,y+.5),i=(y*W+x)*4;for(let k=0;k<3;k++)d[i+k]=clamp(round(c[k]),0,255);d[i+3]=clamp(round(255*(c[3]??1)),0,255)}
 if(ext==='png')png(path.join(OUT,name+'-albedo.png'),W,H,d)
 else fs.writeFileSync(path.join(OUT,name+'-albedo.jpg'),jpeg.encode({data:d,width:W,height:H},93).data)
}
// Courses of blocks. Returns the block and the distances to its sides, in metres.
function bond(u,v,M,rows,least,most,seed){
 const y=v*rows,j=((floor(y)%rows)+rows)%rows,t=fract(y),hgt=M/rows
 const cuts=bond[M+'/'+rows+'/'+seed+'/'+j]??=(()=>{
  const w=[];let s=0,i=0
  while(s<M-most*.6){const k=mix(least,most,rnd(i++,j,seed));w.push(k);s+=k}
  const f=M/s,off=rnd(99,j,seed)*M;let a=0
  return {off,list:w.map(k=>[a*f,(a+=k)*f])}
 })()
 const x=((u*M-cuts.off)%M+M)%M;let i=cuts.list.findIndex(c=>x<c[1]);if(i<0)i=cuts.list.length-1
 const [a,b]=cuts.list[i]
 return {id:[i,j],l:x-a,r:b-x,b:t*hgt,t:(1-t)*hgt,w:b-a,h:hgt}
}
const painterly=(u,v,s=0)=>fbm(u+.06*noise(u,v,5,5,s+40),v+.06*noise(u,v,5,5,s+41),4,4,s)
const art={
 Rock(){
  // Pale sea cliff: broad planes, warm strata, few dark cracks.
  const a=hex('e0d3b4'),b=hex('bba987'),c=hex('f1e7cc')
  tile('Rock',1024,(u,v)=>{
   const w=.05*fbm(u,v,4,3,90),q=cells(u+w,v*1+w,7,91),r=cells(u-w,v+w*.6,19,92)
   const p=painterly(u,v,93),band=sin(TAU*(v*9+1.6*fbm(u,v,3,3,94))),f=fbm(u,v,40,3,95)
   const tone=q.id-.5,crack=1-smooth(.0,.06,q.edge),chip=1-smooth(0,.10,r.edge)
   const t=clamp(.46+.9*tone*.5+.5*p+.10*band+.12*(r.id-.5))
   const col=t<.5?b.map((x,n)=>mix(x,a[n],t*2)):a.map((x,n)=>mix(x,c[n],t*2-1))
   const k=1-.17*crack-.05*chip+.06*f
   return {rgb:col.map(x=>x*k),h:.05*smooth(0,.16,q.edge)+.03*tone+.013*smooth(0,.2,r.edge)+.012*f,rough:.92,ao:1-.35*crack}
  },{relief:13})
 },
 Grass(){
  const deep=hex('4c7a30'),mid=hex('719a42'),sun=hex('9cb85a')
  tile('Grass',1024,(u,v)=>{
   const p=fbm(u,v,3,4,100),s=noise(u+.02*noise(u,v,9,9,104),v,170,60,101)+.6*noise(u,v,90,200,102),q=cells(u,v,26,103)
   const t=clamp(.5+.75*p+.36*s+.12*(q.id-.5))
   let c=t<.5?deep.map((x,n)=>mix(x,mid[n],t*2)):mid.map((x,n)=>mix(x,sun[n],t*2-1))
   // Small flowers in drifts.
   const drift=noise(u,v,5,5,105)
   if(drift>.12&&q.near<.11&&q.id>.62)c=q.id>.86?hex('fff3d6'):q.id>.74?hex('d9b3f2'):hex('ffe07a')
   return {rgb:c,h:.02*s+.01*p,rough:.95}
  },{relief:9})
 },
 Pane(){
  // Leaded lights of colored glass, each of a hue of its own: honey and straw, with a little
  // amber, sea green and violet among them. None is dark: what is dark is lead, and nothing is seen through that.
  const N=1024,d=Buffer.alloc(N*N*4,255),g=Buffer.alloc(N*N*4,255)
  const hues=[[.36,'ffe6ab'],[.72,'fff2d2'],[.88,'ffcf7c'],[.93,'ffb061'],[.98,'a5e6d6'],[1.01,'d0b8f4']].map(([k,c])=>[k,hex(c)])
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const u=(x+.5)/N,v=1-(y+.5)/N,i=(y*N+x)*4,a=floor(u*12),b=floor(v*8),lx=fract(u*12),ly=fract(v*8)
   const e=min(min(lx,1-lx)/12,min(ly,1-ly)/8),lead=1-smooth(.0016,.0030,e),pick=rnd(a,b,121),c=hues.find(h=>pick<h[0])[1]
   // Old glass: waves and seeds in it, a little deeper toward the lead.
   const w=fbm(u+.03*pick,v,9,4,120),seed=smooth(.36,.44,noise(u,v,90,90,122)),k=(.90+.16*(rnd(a,b,123)-.5)+.14*w+.10*seed)*(.84+.16*smooth(0,.016,e))
   c.forEach((q,n)=>{d[i+n]=clamp(round(q*k*(1-.95*lead)),0,255);g[i+n]=clamp(round(q*k*(1-.97*lead)),0,255)})
  }
  fs.writeFileSync(path.join(OUT,'Pane-albedo.jpg'),jpeg.encode({data:d,width:N,height:N},92).data)
  fs.writeFileSync(path.join(OUT,'Pane-glow.jpg'),jpeg.encode({data:g,width:N,height:N},92).data)
 },
 Crystal(){
  // Six faces of a stone with a light in it: each of a depth of its own, veils and flaws inside, a bright line where two meet.
  const N=1024,d=Buffer.alloc(N*N*4,255),g=Buffer.alloc(N*N*4,255),deep=hex('0b5f7c'),mid=hex('2fcfd0'),pale=hex('d9fff4'),violet=hex('8f8cf0'),tone=[.34,.78,.5,.95,.26,.64]
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const u=(x+.5)/N,v=1-(y+.5)/N,i=(y*N+x)*4,f=floor(u*6),c=fract(u*6),e=min(c,1-c)
   const veil=fbm(u+.35*v,v,5,4,190),flaw=smooth(.26,.36,Math.abs(noise(u+.5*v,v,14,22,191))),edge=1-smooth(.015,.05,e),lean=(c-.5)*(f%2?.36:-.36)
   const t=clamp(tone[f]+lean+.55*veil+.12*flaw)
   let q=t<.5?mix3(deep,mid,t*2):mix3(mid,pale,(t-.5)*1.7);q=mix3(q,violet,clamp(.5*noise(u,v,3,3,192)+.12))
   q=mix3(q,pale,edge*.85)
   q.forEach((k,n)=>{d[i+n]=clamp(round(k*.8),0,255);g[i+n]=clamp(round(k*(.3+.7*max(t,edge))),0,255)})
  }
  fs.writeFileSync(path.join(OUT,'Crystal-albedo.jpg'),jpeg.encode({data:d,width:N,height:N},93).data);fs.writeFileSync(path.join(OUT,'Crystal-glow.jpg'),jpeg.encode({data:g,width:N,height:N},93).data)
 },
 PaneTeal(){
  // Sea glass in lead: each light of a shade of its own, seeds and waves in it, brighter toward the middle.
  const N=1024,d=Buffer.alloc(N*N*4,255),g=Buffer.alloc(N*N*4,255),deep=hex('1f7f86'),pale=hex('a6ecd9'),sky=hex('5fb9d6')
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   const u=(x+.5)/N,v=1-(y+.5)/N,i=(y*N+x)*4,X=u*10+.5*(floor(v*7)%2),cx=fract(X),cy=fract(v*7),a=((floor(X)%10)+10)%10,b=floor(v*7)
   const e=min(min(cx,1-cx)/10,min(cy,1-cy)/7),lead=1-smooth(.0018,.0034,e),t=rnd(a,b,180),w=fbm(u+.03*t,v,9,4,181),seed=smooth(.33,.42,noise(u,v,90,90,182))
   let c=mix3(deep,pale,clamp(.30+.5*t+.8*w));c=mix3(c,sky,clamp(rnd(a,b,183)*1.2-.6))
   const k=(1+.25*seed)*(.82+.5*smooth(0,.05,e))
   c.forEach((q,n)=>{d[i+n]=clamp(round(q*.72*(1-.86*lead)),0,255);g[i+n]=clamp(round(q*k*(1-.97*lead)),0,255)})
  }
  fs.writeFileSync(path.join(OUT,'PaneTeal-albedo.jpg'),jpeg.encode({data:d,width:N,height:N},92).data);fs.writeFileSync(path.join(OUT,'PaneTeal-glow.jpg'),jpeg.encode({data:g,width:N,height:N},92).data)
 },
 Ripple(){
  const a=hex('1f8f96'),b=hex('8ff0df')
  tile('Ripple',512,(u,v)=>{
   const q=cells(u+.05*noise(u,v,6,6,130),v+.05*noise(u,v,6,6,131),7,132,.9),l=1-smooth(0,.16,q.edge)
   return {rgb:a.map((c,n)=>mix(c,b[n],.75*l+.2*(q.id-.2))),h:.02*l+.01*noise(u,v,14,14,133),rough:.06}
  },{relief:7})
 },
 Banner(){
  // Violet cloth, a gold compass, a tide along the hem. The reference's own heraldry.
  const W=384,H=1152,violet=hex('4b1f78'),dark=hex('35145a'),gold=hex('e9b04c'),teal=hex('1d7c84'),foam=hex('7fd0c4')
  card('Banner',W,H,(x,y)=>{
   const u=x/W,v=y/H,p=painterly(u,v*2.5,140)
   let c=mix3(violet,dark,clamp(.35+.9*p+.25*abs(u-.5)))
   const wave=k=>.800+.052*k+.034*sin(TAU*(u*1.0+.21*k+.12))+.013*sin(TAU*(u*2+.4*k))
   for(const [k,col] of [[0,teal],[1,foam],[1.35,teal],[2.3,foam],[2.65,teal]]){if(v>wave(k))c=col.map(q=>q*(1+.22*p));if(abs(v-wave(k))<.0032)c=gold}
   const e=min(u,1-u)*W
   if(e>15&&e<21||e<6)c=gold
   const m=emblem(x-W/2,y-H*.30,W*.30);if(m)c=gold.map((q,n)=>q*(m+.12*p))
   return [...c,1]
  },'jpg')
 },
 Runner(){
  const N=512,teal=hex('17695f'),dark=hex('0f4d4a'),gold=hex('e3ad50')
  card('Runner',N,N,(x,y)=>{
   const p=painterly(x/N,y/N,150),e=min(x,N-x,y,N-y)
   let c=mix3(teal,dark,clamp(.4+p))
   if(e>16&&e<26||e>34&&e<38||e<6)c=gold
   const m=emblem(x-N/2,y-N/2,N*.30);if(m)c=gold.map(q=>q*m)
   return [...c,1]
  },'jpg')
 },
 Scroll(){
  // A drawing of the workshop: ink on old paper.
  const W=512,H=768,paper=hex('eeddb4'),ink=hex('6b5535')
  const strokes=[],ring=(x,y,r,a=0,b=TAU)=>{for(let i=0;i<40;i++){const s=a+(b-a)*i/40,t=a+(b-a)*(i+1)/40;strokes.push([x+r*cos(s),y+r*sin(s),x+r*cos(t),y+r*sin(t)])}}
  const L=(...p)=>{for(let i=0;i<p.length-2;i+=2)strokes.push([p[i],p[i+1],p[i+2],p[i+3]])}
  // The figure of a golem, its joints and its measures.
  ring(256,150,42);ring(256,150,30,.3,2.8);L(222,200,160,236,150,330,178,344,196,262);L(290,200,352,236,362,330,334,344,316,262)
  L(222,200,290,200,318,262,300,380,212,380,194,262,222,200);ring(256,280,34);ring(256,280,17)
  L(214,380,196,470,188,590,236,590,246,470,252,390);L(298,380,316,470,324,590,276,590,266,470,260,390)
  ring(160,240,24);ring(352,240,24);ring(192,472,17);ring(320,472,17);ring(164,338,18);ring(348,338,18)
  L(96,120,96,600);L(88,120,104,120);L(88,600,104,600);L(256,70,256,640);L(120,660,392,660);for(let i=0;i<9;i++)L(400,130+i*26,400+40+30*rnd(i,1,160),130+i*26)
  card('Scroll',W,H,(x,y)=>{
   let d=99;for(const [a,b,c,e] of strokes){const X=c-a,Y=e-b,t=clamp(((x-a)*X+(y-b)*Y)/(X*X+Y*Y||1));d=min(d,hypot(x-a-t*X,y-b-t*Y))}
   const p=painterly(x/W,y/H,161),edge=min(x,W-x,y,H-y),k=1+.12*p-.18*(1-smooth(0,40,edge)),m=.82*(1-smooth(1.1,2.6,d))
   return [...paper.map((q,n)=>mix(q*k,ink[n],m)),1]
  },'jpg')
 },
 Fall(){
  // Falling water, for a sheet that the fall of a culvert is drawn on.
  const W=256,H=512
  card('Fall',W,H,(x,y)=>{
   const u=x/W,v=y/H,s=noise(u,v,26,3,170)+.6*noise(u,v,60,6,171),edge=smooth(0,.16,min(u,1-u)+.10*noise(0,v,2,12,172))
   const k=clamp(.55+1.1*s);return [mix(70,235,k),mix(196,255,k),mix(196,250,k),edge*clamp(.42+.6*k)]
  })
 },
 Leaf(){leaves('Leaf',1,26,['3f6f24','568a30','76a640','98bd56'],.15,[.40,.22])},
 Ivy(){leaves('Ivy',2,24,['38692a','4f8533','6b9f42'],.13,[.48,.40])},
 Blossom(){
  // Clusters of small round petals, neutral: the tree brings its colour.
  const N=512,r=[];for(let i=0;i<150;i++){const a=rnd(i,1,180)*TAU,d=sqrt(rnd(i,2,180))*.40;r.push([.5+d*cos(a),.5+d*sin(a),.028+.030*rnd(i,3,180),rnd(i,4,180)])}
  card('Blossom',N,N,(x,y)=>{
   const u=x/N,v=y/N;let c=[205,190,205,0]
   for(const [a,b,s,t] of r){const X=u-a,Y=v-b,d=hypot(X,Y),q=s*(.82+.18*cos(5*atan2(Y,X)+t*9));if(d<q){const k=.80+.20*t+.16*(1-d/q)-.10*(Y/q);c=d<q*.2?[255,236,170,1]:[255*k,250*k,255*k,1]}}
   return c
  })
 }
}
const mix3=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t))
// The compass of the Collegium: a ring, a four pointed star over a lesser one. Gives a brightness.
function emblem(x,y,r){
 const d=hypot(x,y)/r,a=atan2(y,x),ray=(n,w,l,o=0)=>{const t=abs(fract((a+o)/TAU*n+.5)-.5)/n*TAU,q=d*cos(t),s=d*sin(t);return q<l&&s<w*(1-q/l)}
 if(d>1.42)return 0
 if(d<.12)return .7
 if(ray(4,.17,1.38))return fract(a/TAU*4+.5)<.5?1.12:.82
 if(ray(4,.12,.80,PI/4))return fract((a+PI/4)/TAU*4+.5)<.5?1.0:.74
 if(abs(d-.98)<.055||abs(d-.80)<.022)return 1
 return 0
}
function leaves(name,seed,count,greens,size,[len,wid]){
 const N=512,list=[];
 for(let i=0;i<count*4;i++){const a=rnd(i,1,seed*7)*TAU,d=sqrt(rnd(i,2,seed*7))*.40;list.push({x:.5+d*cos(a),y:.5+d*sin(a),t:a+(rnd(i,3,seed*7)-.5)*1.4,s:size*(.75+.5*rnd(i,4,seed*7)),c:hex(greens[floor(rnd(i,5,seed*7)*greens.length)]),k:.78+.4*i/(count*4)})}
 card(name,N,N,(x,y)=>{
  const u=x/N,v=1-y/N;let c=[80,130,50,0]
  for(const l of list){
   const X=u-l.x,Y=v-l.y,a=X*cos(l.t)+Y*sin(l.t),b=-X*sin(l.t)+Y*cos(l.t),q=a/(l.s*len*1.6),w=wid*l.s*1.05*sqrt(max(0,1-q*q))*(1-.35*q)
   if(abs(q)<1&&abs(b)<w){const rib=abs(b)<l.s*.018?1.16:b>0?1.05:.92;c=[...l.c.map(z=>z*l.k*rib),1]}
  }
  return c
 })
}
module.exports={rnd,noise,fbm,cells,bond,painterly,clamp,mix,smooth,fract,hex,OUT}
if(require.main===module){
 fs.mkdirSync(OUT,{recursive:true})
 const names=process.argv.slice(2)
 for(const [name,fn] of Object.entries(art))if(!names.length||names.includes(name)){const t=Date.now();fn();console.log(name,Date.now()-t,'ms')}
}
