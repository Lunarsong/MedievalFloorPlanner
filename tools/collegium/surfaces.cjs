#!/usr/bin/env node
// The academy's built surfaces: its own courses, slabs, tiles and boards, each piece cut from another
// place of a photographed surface (CC0, Poly Haven).
//   NODE_PATH=<where sharp is> node tools/collegium/surfaces.cjs <downloads> [Name...]
// <downloads>/<slug>/{diff,nor_gl,arm}.jpg are read; textures/collegium/<Name>-{albedo,normal,orm}.jpg written.
// The drawing gives layout, colour and the large relief; the photograph gives grain, pits and wear.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const {rnd,noise,fbm,bond,painterly,clamp,mix,smooth,fract,hex,OUT}=require('./paint.cjs')
const {sin,cos,floor,sqrt,abs,exp,min,max,PI,hypot}=Math,TAU=2*PI
const R=1024
let down
// A photographed surface, read at a place in metres. `size` is how many metres the picture shows.
// Gives k, the lightness about 1; r g b, the hue about 1; nx ny, the slope; rough; ao.
async function scan(slug,size){
 const get=f=>sharp(path.join(down,slug,f+'.jpg')).resize(R,R).removeAlpha().raw().toBuffer()
 const [d,n,a]=await Promise.all(['diff','nor_gl','arm'].map(get)),m=[0,0,0];let rm=0
 for(let i=0;i<d.length;i+=3){for(let k=0;k<3;k++)m[k]+=d[i+k]*3/d.length;rm+=a[i+1]*3/a.length}
 const grey=m[0]*.3+m[1]*.59+m[2]*.11
 return (x,y)=>{
  const u=fract(x/size)*R,v=fract(1-fract(y/size))*R,i=floor(u),j=floor(v),s=u-i,t=v-j,I=(i+1)%R,J=(j+1)%R
  const q=[[(j*R+i)*3,(1-s)*(1-t)],[(j*R+I)*3,s*(1-t)],[(J*R+i)*3,(1-s)*t],[(J*R+I)*3,s*t]]
  const at=(b,c)=>{let r=0;for(const [p,w] of q)r+=b[p+c]*w;return r}
  const r=at(d,0),g=at(d,1),b=at(d,2),k=(r*.3+g*.59+b*.11)/grey
  return {k,r:r/m[0]/k,g:g/m[1]/k,b:b/m[2]/k,nx:at(n,0)/127.5-1,ny:at(n,1)/127.5-1,rough:at(a,1)/rm,ao:at(a,0)/255}
 }
}
// `M` metres square, N pixels: fn(x,y) in metres gives {rgb 0..255, h in metres, nx, ny, rough, ao, metal}.
async function tile(name,M,N,fn){
 const rgb=Buffer.alloc(N*N*3),nor=Buffer.alloc(N*N*3),orm=Buffer.alloc(N*N*3),H=new Float32Array(N*N),S=new Float32Array(N*N*2)
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const r=fn((x+.5)/N*M,(1-(y+.5)/N)*M),i=y*N+x
  for(let k=0;k<3;k++)rgb[i*3+k]=clamp(r.rgb[k],0,255)
  H[i]=r.h||0;S[i*2]=r.nx||0;S[i*2+1]=r.ny||0
  orm[i*3]=255*clamp(r.ao??1);orm[i*3+1]=255*clamp(r.rough??.85,.04,1);orm[i*3+2]=255*clamp(r.metal||0)
 }
 const at=(x,y)=>H[((y+N)%N)*N+(x+N)%N],k=N/M/2
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=y*N+x,a=k*(at(x-1,y)-at(x+1,y))+S[i*2],b=k*(at(x,y+1)-at(x,y-1))+S[i*2+1],l=127.5/hypot(a,b,1)
  nor[i*3]=127.5+a*l;nor[i*3+1]=127.5+b*l;nor[i*3+2]=127.5+l
 }
 const raw={raw:{width:N,height:N,channels:3}},to=c=>path.join(OUT,name+'-'+c+'.jpg')
 await sharp(rgb,raw).jpeg({quality:91,chromaSubsampling:'4:4:4'}).toFile(to('albedo'))
 await sharp(nor,raw).jpeg({quality:91,chromaSubsampling:'4:4:4'}).toFile(to('normal'))
 await sharp(orm,raw).resize(N/2,N/2).jpeg({quality:88}).toFile(to('orm'))
 console.log(name,N+' px,',M+' m')
}
// How far a point lies inside a piece with round corners, in metres.
const inset=(l,r,b,t,c)=>{const x=min(l,r),y=min(b,t);return x<c&&y<c?c-hypot(c-x,c-y):min(x,y)}
const tint=(c,s,keep,soft)=>[s.r,s.g,s.b].map((q,n)=>c[n]*(1+(s.k-1)*soft)*(1+(q-1)*keep))
const art={
 async Ashlar(){
  // Four metres square, eight courses of dressed limestone with worn arrises.
  const A=await scan('sandstone_cracks',2),B=await scan('sandstone_blocks_04',2),base=hex('f4dcac'),joint=hex('c09a64')
  await tile('Ashlar',4,2048,(x,y)=>{
   const u=x/4,v=y/4,q=bond(u,v,4,8,.62,1.18,1),[i,j]=q.id,id=rnd(i,j,2),ox=rnd(i,j,3)*7,oy=rnd(i,j,4)*7
   const s=id<.6?A(x+ox,y+oy):B(x+ox,y+oy),big=painterly(u,v,7)
   const wear=.005*noise(u,v,70,70,3)+.004*noise(u,v,190,190,4)+.010*max(0,noise(u,v,22,22,5)-.16)
   const d=inset(q.l,q.r,q.b,q.t,.020)-.004+wear,inside=smooth(.0005,.0045,d),round=1-smooth(.002,.026,d)
   const tone=rnd(i,j,6)-.5,hue=.75*rnd(i,j,5)-.22,top=q.t<q.b&&q.t<min(q.l,q.r)?1:q.b<min(q.l,q.r)?-.7:.1
   const c=tint(base,s,.5,.85).map((w,n)=>w*(1+.17*tone+.09*big+.07*round*top)+[9,0,-15][n]*hue)
   const k=inside*(1-.16*(1-smooth(0,.05,d)))+(1-inside)
   return {rgb:c.map((w,n)=>mix(joint[n]*(.9+.25*big+.2*(s.k-1)),w*k,inside)),h:.011*inside*(1-.55*round*round)+.004*tone*inside,
    nx:1.05*s.nx*inside,ny:1.05*s.ny*inside,rough:mix(.95,.84*s.rough,inside),ao:mix(.55,mix(.82,1,smooth(0,.03,d)),inside)*mix(1,s.ao,.6)}
  })
 },
 async Trim(){
  // Dressed stone with no joints: mouldings, balusters, columns. The grain is fine, the colour even.
  const B=await scan('sandstone_blocks_04',2),base=hex('f8e6c0')
  await tile('Trim',2,1024,(x,y)=>{
   // Two looks at the scan, blended so that the tile closes and no joint of the photograph is read.
   const u=x/2,v=y/2,w=smooth(-.12,.12,noise(u,v,5,5,20)),a=B(x,y),b=B(x+.9,y+1.3),s={};for(const k in a)s[k]=mix(a[k],b[k],w)
   const p=painterly(u,v,11)
   return {rgb:tint(base,s,.35,.42).map((q,n)=>q*(1+.07*p)+[3,0,-6][n]*p),nx:.42*s.nx,ny:.42*s.ny,rough:.8*s.rough,ao:mix(1,s.ao,.4)}
  })
 },
 async Plaster(){
  const P=await scan('painted_plaster_wall',2),base=hex('f8ebcf')
  await tile('Plaster',2,1024,(x,y)=>{const s=P(x,y),p=painterly(x/2,y/2,12);return {rgb:tint(base,s,.1,.6).map(q=>q*(1+.05*p)),nx:1.3*s.nx,ny:1.3*s.ny,rough:.86*s.rough}})
 },
 async Paving(){
  // One metre flags on a grid, some split; feet have worn their edges round.
  const A=await scan('large_floor_tiles_02',3),B=await scan('sandstone_cracks',2),set=['ebcf9f','e6c592','eed5a8','e6c79e','ebcaa6'].map(hex),joint=hex('a98a60')
  await tile('Paving',4,2048,(x,y)=>{
   const u=x/4,v=y/4,i=floor(x),j=floor(y),a=x-i,b=y-j,kind=rnd(i,j,30);let l=a,r=1-a,t=1-b,f=b,n=0
   if(kind<.22){if(a<.5)r=.5-a;else{l=a-.5;n=1}}else if(kind<.4){if(b<.5)t=.5-b;else{f=b-.5;n=2}}
   const id=i*3+n,at=k=>floor(rnd(id,j,k)*3),s=A(at(35)+.04+.92*a,at(36)+.04+.92*b),g=B(x+rnd(id,j,37)*2,y+rnd(id,j,38)*2)
   const p=painterly(u,v,33),d=inset(l,r,f,t,.030)-.004+.004*noise(u,v,70,70,31)+.003*noise(u,v,170,170,32)
   const inside=smooth(.0005,.005,d),round=1-smooth(.002,.030,d),base=set[floor(rnd(id,j,39)*set.length)],tone=rnd(id,j,40)-.5
   const c=tint(tint(base,s,.1,.55),g,.4,.4).map(q=>q*(1+.07*tone+.09*p+.05*round))
   return {rgb:c.map((q,k)=>mix(joint[k]*(1+.3*p),q,inside)),h:.008*inside*(1-.5*round*round)+.003*tone*inside,nx:(1.2*s.nx+.45*g.nx)*inside,ny:(1.2*s.ny+.45*g.ny)*inside,
    rough:mix(.95,(.70+.10*p)*mix(1,s.rough,.7),inside),ao:mix(.6,1,inside)}
  })
 },
 async Marble(){
  // The hall's floor: polished flags, cream with rose and honey ones among them, veins that end at the joint.
  const set=['f5deb4','eecb99','f8e8c8','eacfa6','f2d9b2'].map(hex),joint=hex('ad8c62'),A=await scan('marble_01',2)
  await tile('Marble',4,2048,(x,y)=>{
   const u=x/4,v=y/4,q=bond(u,v,4,4,.8,1.35,50),[i,j]=q.id,o=rnd(i,j,55),U=u+o,V=v+rnd(i,j,56),d=inset(q.l,q.r,q.b,q.t,.008)
   const p=fbm(U,V,5,5,51),w=.10*fbm(U,V,7,4,57),line=(n,s,k)=>exp(-abs(fbm(U+w,V-w*.7,n,6,s))*k)
   const vein=line(6,52,46)+.55*line(13,58,70)*smooth(-.1,.3,p),cloud=smooth(-.35,.5,fbm(U-w,V+w,9,5,59)),s=A(x+o*3,y+o*5)
   const inside=smooth(.0008,.0032,d),c=set[floor(rnd(i,j,53)*set.length)]
   return {rgb:c.map((z,n)=>mix(joint[n],z*(.93+.11*cloud+.06*p+.10*(clamp(s.k,.8,1.1)-1))-[26,40,52][n]*min(1,vein),inside)),h:.003*inside,rough:mix(.75,.22+.10*(1-cloud)+.05*vein,inside),ao:mix(.75,1,inside)}
  })
 },
 async Barrel(){
  // Half round clay tiles, neutral: sixteen across and twelve courses to four metres.
  const A=await scan('sandstone_cracks',2),B=await scan('concrete_wall_008',2)
  await tile('Barrel',4,2048,(x,y)=>{
   const rows=12,cols=16,v=y/4,u=x/4,slip=j=>.020*(rnd(j%rows,3,74)-.5);let Y=v*rows,j=floor(Y),t=fract(Y)
   const X0=x*4,i0=floor(X0),id0=rnd(i0%cols,j,71);t=t+.07*(id0-.5);if(t<0){t+=1;j=(j+rows-1)%rows}else if(t>=1){t-=1;j=(j+1)%rows}
   const X=X0+slip(j)+.10*(rnd(i0%cols,j,70)-.5)*.5,a=clamp(fract(X0)-.5+(X-X0),-.5,.5),id=rnd(i0%cols,j,71),id2=rnd(i0%cols,j,73)
   const taper=.455-.035*t,e=abs(a)/taper,cover=e<1,crown=cover?sqrt(1-e*e):0,s=A(x+id*9,y+id2*9),g=B(x+id2*5,y+id*7),p=painterly(u,v,72)
   const lip=exp(-((t/.045)**2)),under=smooth(.86,1,t),edge=cover?smooth(1,.9,e):0
   let k=(cover?158+46*crown+36*(id-.5)+26*p:110)*(1+(s.k-1)*.28)*(1+(g.k-1)*.6)
   k*=cover?mix(.66,1,edge)*(1+.08*lip)*(1-.34*under):.62
   const warm=(id2-.5)*16+8*p
   return {rgb:[k+warm,k-.15*warm,k-.75*warm],h:cover?.052*crown+.020*(1-t):.004,nx:.22*s.nx+.8*g.nx,ny:.22*s.ny+.8*g.ny,rough:.80*g.rough,ao:cover?mix(.55,1,crown)*(1-.4*under):.42}
  })
 },
 async Slate(){
  // Cut slates, neutral, each of a value of its own: sixteen across, sixteen courses to four metres.
  const A=await scan('large_floor_tiles_02',3),B=await scan('sandstone_cracks',2)
  await tile('Slate',4,2048,(x,y)=>{
   const rows=16,cols=16,u=x/4,v=y/4,Y=v*rows,first=floor(Y);let out
   for(let j=first+1;j>=first-1;j--){
    const jj=((j%rows)+rows)%rows,X=u*cols+.5*(jj&1)+.03*(noise(0,jj/rows,1,rows,85)),i=((floor(X)%cols)+cols)%cols,a=fract(X),t=Y-j
    const id=rnd(i,jj,80),id2=rnd(i,jj,81),foot=-.24-.09*id+.17*(abs(a-.5)*2)**3.2+.025*noise(u,v,130,130,86)
    if(t<foot||t>1.1)continue
    const d=min(a,1-a)-.012,p=painterly(u,v,82),s=A(id*9+.1+.8*a*.25,id2*9+.1+.8*(t+.3)*.25),g=B(x+id*7,y+id2*7)
    if(d<0&&t<.9)continue
    const edge=exp(-((max(0,d)/.018)**2)),lip=exp(-(((t-foot)/.035)**2)),under=smooth(.60,.86,t)
    const k=(196+52*(id-.5)+30*p+20*lip)*(1+(s.k-1)*.7)*(1+(g.k-1)*.35)*(1-.20*edge)*(1-.30*under)
    out={rgb:[k+16*(id2-.5),k,k-18*(rnd(i,jj,84)-.5)],h:.016*(1-t)-.003*(edge+lip),nx:1.5*s.nx+.4*g.nx,ny:1.5*s.ny+.4*g.ny,rough:.56*s.rough+.10*p,ao:(1-.25*edge)*(1-.45*under)}
    break
   }
   return out||{rgb:[58,62,70],h:-.006,rough:.95,ao:.35}
  })
 },
 async Seam(){
  // Standing seam copper, neutral: eight trays to four metres, rain marks and old blooms down the slope.
  const A=await scan('green_metal_rust',1),B=await scan('painted_plaster_wall',2)
  await tile('Seam',4,2048,(x,y)=>{
   const u=x/4,v=y/4,X=x*2,i=floor(X),a=fract(X),d=min(a,1-a)/2,o=(i%2)*.5,lap=fract(y/2+o),lh=min(lap,1-lap)*2,tray=rnd(i,floor(y/2+o)%2,64)
   const s=A(x+tray*3,y+tray*5),b=B(x,y),p=painterly(u,v,63),n=fbm(u,v,10,5,65)
   const rain=noise(u+.006*noise(u,v,9,3,61),v,150,4,60)+.5*noise(u,v,330,7,62)
   const bloom=smooth(.02,.32,n+.35*rain),seam=1-smooth(.007,.013,d),foot=exp(-(((d-.018)/.010)**2)),cut=exp(-((lh/.006)**2))
   const oil=.0016*noise(u,v,18,9,66)
   const k=(200+22*(tray-.5)+26*p+14*rain+14*bloom)*(1+(clamp(b.k,.7,1.2)-1)*.9)*(1+(clamp(s.k,.8,1.2)-1)*.5)+26*seam-34*foot-46*cut
   return {rgb:[k-6*p-4*bloom,k+2,k+7*p+2*bloom],h:.016*seam-.002*cut+oil,nx:.6*s.nx+.5*b.nx,ny:.6*s.ny+.5*b.ny,rough:.40+.16*bloom+.10*rain,ao:1-.3*foot,metal:.3*(1-.6*bloom)}
  })
 },
 async Wood(){
  // Oiled oak: eight boards across, the grain along v.
  const A=await scan('oak_veneer_01',1.83),a=hex('a86a3a'),b=hex('854a26')
  await tile('Wood',1.6,1024,(x,y)=>{
   const X=x/.2,i=floor(X),t=fract(X),d=min(t,1-t)*.2,id=rnd(i,3,110),Y=y
   // The scan's length is close to the board's: it is drawn out so that the tile closes.
   const s=A(x+id*5,(Y/1.6)*1.83+rnd(i,4,110)*1.83),p=painterly(x/1.6,y/1.6,111)
   const gap=1-smooth(.0006,.0028,d),round=1-smooth(.002,.009,d)
   const k=(1+(s.k-1)*1.9)*(1+.22*(id-.5)+.12*p)*(1-.14*round)
   return {rgb:a.map((c,n)=>mix(mix(c,b[n],rnd(i,5,110))*k,34-6*n,gap)),h:-.0035*gap-.0012*round,nx:2.2*s.nx,ny:2.2*s.ny,rough:mix(.50+.30*(1-s.k)+.1*p,.9,gap),ao:mix(1,.45,gap)}
  })
 },
 async Metal(){
  // Cast and burnished metal, neutral: the hammer's faint planes, dulled in the hollows.
  const A=await scan('green_metal_rust',1)
  await tile('Metal',1,1024,(x,y)=>{
   const s=A(x,y),p=painterly(x,y,120),h=noise(x,y,34,34,121)+.6*noise(x,y,61,61,122),f=noise(x,y,260,260,123),dull=smooth(-.2,.7,-h*.5-.7*p)
   const k=240+8*p-20*dull
   return {rgb:[k,k-2*dull,k-7*dull],h:.0011*h+.00006*f,nx:.5*s.nx,ny:.5*s.ny,rough:.22+.08*p+.20*dull+.06*f,ao:1,metal:1}
  })
 },
 async Weave(){
  // Cloth, neutral: a linen's threads and a soft fold or two.
  const A=await scan('rough_linen',.25)
  await tile('Weave',1,1024,(x,y)=>{
   const s=A(x,y),p=painterly(x,y,130),k=232*(1+(s.k-1)*1.1)*(1+.08*p)
   return {rgb:[k,k,k],h:.004*fbm(x,y,3,2,131),nx:1.2*s.nx,ny:1.2*s.ny,rough:.92}
  })
 }
}
module.exports={art,scan,tile}
if(require.main===module)(async()=>{const [d,...names]=process.argv.slice(2);down=path.resolve(d);for(const n of names.length?names:Object.keys(art))await art[n]()})()
