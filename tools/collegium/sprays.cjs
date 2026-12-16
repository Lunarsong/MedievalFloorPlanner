#!/usr/bin/env node
// Composes the pictures of leaves and flowers out of photographed ones (CC0, Poly Haven).
//   NODE_PATH=<where sharp is> node tools/collegium/sprays.cjs <downloads> [name...]
// Each picture is a sheet of two by two sprays that grow from the middle of their lower edge:
// textures/collegium/<name>-{albedo.png,normal.jpg}. A leaf is cut out by its outline, turned about
// its stem with its normals, and shades what lies under it.
const path=require('node:path'),sharp=require('sharp')
const {random}=require('./core.cjs'),{sin,cos,PI,hypot,atan2,max,min,floor,ceil,round,abs}=Math,TAU=2*PI
const out=path.join(__dirname,'../../textures/collegium'),N=2048,T=N/2
const clamp=(x,a=0,b=1)=>max(a,min(b,x)),rgb=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255)
// Where each leaf lies in its picture: its box, its stem and its tip, in pixels of the 2k picture.
const leaf=(box,stem,tip)=>({box,stem,tip}),up=(x,y,w,h,s=.5,t=.5)=>leaf([x,y,w,h],[x+w*s,y+h],[x+w*t,y])
const cuts={
 periwinkle:{file:'periwinkle_plant/periwinkle_plant',leaves:[leaf([650,1639,596,344],[652,1975],[1240,1660]),leaf([1240,1634,551,351],[1243,1977],[1785,1655]),leaf([420,244,333,162],[421,330],[752,330]),leaf([1201,137,335,155],[1203,155],[1533,235]),leaf([1126,1352,398,199],[1128,1478],[1520,1432]),leaf([299,463,212,377],[312,838],[430,465])],flowers:[leaf([592,505,483,492],[833,997],[833,505]),leaf([1632,1226,345,353],[1804,1579],[1804,1226])]},
 heart:{file:'shrub_03/shrub_03',alpha:'shrub_03/shrub_03_alpha_2k.png',leaves:[up(110,83,430,522,.53,.42),up(650,247,408,489,.5,.3),up(63,637,573,688,.56,.48),up(950,777,260,434,.55,.5),up(978,1236,555,695,.53,.43),up(620,1282,220,290,.5,.45),up(102,1380,393,471,.55,.32)]},
 fern:{file:'fern_02/fern_02',alpha:'fern_02/fern_02_alpha_2k.png',leaves:[up(641,50,291,1513,.3,.6),up(1120,55,228,968,.75,.75),up(1462,222,251,1612,.85,.75),up(181,228,300,1714,.7,.75),up(1049,1045,238,931,.75,.7)]},
 jacaranda:{file:'jacaranda_tree/jacaranda_tree_leaves',leaves:[{...leaf([330,46,1694,920],[332,455],[2010,430]),not:[0,650,885,1440]},leaf([0,664,877,760],[2,1010],[870,1000]),leaf([501,1207,1546,831],[2045,1640],[510,1600])]},
 gazania:{file:'flower_gazania/flower_gazania',leaves:[leaf([47,677,1074,535],[50,1200],[1110,700]),leaf([574,1071,952,368],[1520,1380],[580,1190]),leaf([1235,180,620,368],[1240,530],[1800,170])],flowers:[leaf([43,1353,657,648],[370,2001],[370,1353]),leaf([797,1494,493,498],[1040,1992],[1040,1494])]},
 empodium:{file:'flower_empodium/flower_empodium',flowers:[leaf([1190,1054,356,377],[1370,1431],[1370,1054]),leaf([1201,1538,342,377],[1370,1915],[1370,1538])]}
}
async function load(down,k){
 const c=cuts[k],raw=async f=>(await sharp(path.join(down,f)).toColourspace('srgb').removeAlpha().resize(2048,2048).raw().toBuffer())
 const col=await raw(c.file+'_diff_2k.jpg'),nor=await raw(c.file+'_nor_gl_2k.jpg'),a=c.alpha&&await raw(c.alpha)
 const alpha=new Float32Array(2048*2048);for(let i=0;i<alpha.length;i++)alpha[i]=a?a[i*3]/255:clamp((max(col[i*3],col[i*3+1],col[i*3+2])-20)/22)
 return {...c,col,nor,alpha}
}
class Sheet{
 constructor(){this.col=new Float32Array(N*N*3);this.a=new Float32Array(N*N);this.nor=new Float32Array(N*N*3);for(let i=0;i<N*N;i++)this.nor[i*3+2]=1}
 // Over what is there: colour, normal (x right, y up) and cover.
 dab(x,y,c,n,a){if(x<0||y<0||x>=N||y>=N||a<=0)return;const i=y*N+x,k=a;for(let j=0;j<3;j++){this.col[i*3+j]=this.col[i*3+j]*(1-k)+c[j]*k;this.nor[i*3+j]=this.nor[i*3+j]*(1-k)+n[j]*k}this.a[i]=max(this.a[i],a)}
 // A leaf whose stem stands at p (pixels, y down) and which points to `t` (radians, 0 is right, up is +).
 lay(tile,src,q,p,t,size,o={}){
  const {paint=c=>c,wide=1,shade=1,shadow=.45,tilt=[0,0]}=o,[bx,by,bw,bh]=q.box,dx=q.tip[0]-q.stem[0],dy=-(q.tip[1]-q.stem[1]),l=hypot(dx,dy),own=atan2(dy,dx),k=size/l,flip=o.flip?-1:1
  const R=ceil(hypot(bw,bh)*k*1.05),x0=tile[0]*T,y0=tile[1]*T,C=cos(t),S=sin(t),c0=cos(own),s0=sin(own)
  const at=(X,Y)=>{ // a pixel of the sheet in the leaf's picture
   const u=X-p[0],v=-(Y-p[1]),f=(u*C+v*S)/k,g=(-u*S+v*C)/k/wide*flip,x=q.stem[0]+f*c0-g*s0,y=q.stem[1]-(f*s0+g*c0)
   if(q.not&&x>q.not[0]&&x<q.not[2]&&y>q.not[1]&&y<q.not[3])return -1
   return x<max(0,bx-2)||y<max(0,by-2)||x>min(2046,bx+bw+2)||y>min(2046,by+bh+2)?-1:floor(y)*2048+floor(x)
  }
  const box=[max(x0+6,floor(p[0]-R)),max(y0+6,floor(p[1]-R)),min(x0+T-7,ceil(p[0]+R)),min(y0+T-7,ceil(p[1]+R))],turn=t-own
  for(let Y=box[1];Y<=box[3];Y++)for(let X=box[0];X<=box[2];X++){
   if(shadow){const j=at(X-7,Y-10);if(j>=0&&src.alpha[j]>.4){const i=Y*N+X;if(this.a[i]>0)for(let m=0;m<3;m++)this.col[i*3+m]*=1-shadow*.5}}
  }
  for(let Y=box[1];Y<=box[3];Y++)for(let X=box[0];X<=box[2];X++){
   let a=0,c=[0,0,0],n=[0,0,0];for(const [e,f] of [[.25,.25],[.75,.25],[.25,.75],[.75,.75]]){const j=at(X+e,Y+f);if(j<0)continue;const w=src.alpha[j];a+=w/4;for(let m=0;m<3;m++){c[m]+=w*src.col[j*3+m]/255/4;n[m]+=w*(src.nor[j*3+m]/127.5-1)/4}}
   if(a<.06)continue;c=paint(c.map(v=>v/a)).map(v=>v*shade);n=n.map(v=>v/a);n[1]*=flip
   const nx=n[0]*cos(turn)-n[1]*sin(turn)+tilt[0],ny=n[0]*sin(turn)+n[1]*cos(turn)+tilt[1],m=hypot(nx,ny,n[2])||1
   this.dab(X,Y,c,[nx/m,ny/m,n[2]/m],a)
  }
 }
 stem(p,q,w0,w1,c){const x0=floor(p[0]/T)*T+6,x1=x0+T-13,at=(x,y,...r)=>x>x0&&x<x1&&this.dab(x,y,...r);const l=hypot(q[0]-p[0],q[1]-p[1]),n=ceil(l);for(let i=0;i<=n;i++){const t=i/n,w=w0+(w1-w0)*t,x=p[0]+(q[0]-p[0])*t,y=p[1]+(q[1]-p[1])*t,u=(q[1]-p[1])/l,v=-(q[0]-p[0])/l;for(let s=-w;s<=w;s+=.5){const e=s/w;at(round(x+u*s),round(y+v*s),c.map(k=>k*(.8+.3*-e*(u>0?1:-1))),[u*e*.8,-v*e*.8,.6],1)}}}
 async write(name){
  // What is clear takes the colour of what stands near it, so that no edge is dark from afar.
  const m=[0,0,0];let w=0;for(let i=0;i<N*N;i++)if(this.a[i]>.5){w++;for(let k=0;k<3;k++)m[k]+=this.col[i*3+k]}for(let k=0;k<3;k++)m[k]/=w
  const c=Buffer.alloc(N*N*4),n=Buffer.alloc(N*N*3)
  for(let i=0;i<N*N;i++){const a=this.a[i],e=clamp(a*1.4);for(let k=0;k<3;k++){c[i*4+k]=round(255*clamp(this.col[i*3+k]*e+m[k]*(1-e)));n[i*3+k]=round(127.5*(1+clamp(this.nor[i*3+k]*e+(k===2?1:0)*(1-e),-1,1)))}c[i*4+3]=round(255*a)}
  await sharp(c,{raw:{width:N,height:N,channels:4}}).png({compressionLevel:9,palette:false}).toFile(path.join(out,name+'-albedo.png'))
  await sharp(n,{raw:{width:N,height:N,channels:3}}).jpeg({quality:88,chromaSubsampling:'4:4:4'}).toFile(path.join(out,name+'-normal.jpg'));console.log(name,'cover',(w/N/N).toFixed(2))
 }
}
const tiles=[[0,0],[1,0],[0,1],[1,1]],lum=c=>c[0]*.3+c[1]*.59+c[2]*.11
// Towards a colour: the picture keeps its light and dark, and `keep` of its own hue.
const towards=(h,keep=.4,base=.42,soft=.8)=>{const t=rgb(h);return c=>{const g=lum(c),q=1+(g/base-1)*soft;return t.map((v,i)=>clamp(v*q*(1-keep)+c[i]*(v/ max(.2,t[1]))*keep*1.25))}}
const art={
 // A twig with some forty small leaves: the crown of every broad tree and bush.
 async Leaf(d){
  const s=await load(d,'periwinkle'),S=new Sheet(),wood=rgb('7d6a42')
  for(const [i,t] of tiles.entries()){
   const go=random(101+i*17),X=t[0]*T+T/2,Y=t[1]*T+T-8,tips=[],bend=(go()-.5)*130
   const main=[X+bend,Y-640-50*go()];S.stem([X,Y],main,7,3,wood);tips.push([[X,Y],main])
   for(let k=0;k<6;k++){const u=.2+.12*k,e=k%2?1:-1,p=[X+(main[0]-X)*u,Y+(main[1]-Y)*u],a=PI/2-e*(.75+.35*go()),l=390-130*u+70*go(),q=[p[0]+cos(a)*l,p[1]-sin(a)*l];S.stem(p,q,4,2,wood);tips.push([p,q])}
   const list=[];for(const [p,q] of tips){const l=hypot(q[0]-p[0],q[1]-p[1]),a=atan2(p[1]-q[1],q[0]-p[0]),n=round(l/52);for(let k=1;k<=n;k++){const u=k/n,e=k%2?1:-1;if(p[1]===Y&&u<.3)continue;list.push([[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u],u===1?a:a+e*(.65+.4*go()),150+45*go()])}}
   list.sort(()=>go()-.5);list.forEach(([p,a,l],k)=>{const u=k/list.length,old=go();S.lay(t,s,s.leaves[floor(go()*s.leaves.length)],p,a,l,{flip:go()<.5,wide:.9+.2*go(),shade:.72+.36*u,paint:towards(old<.18?'d6dc6a':old<.6?'a6cf58':'8fc04c',.35),tilt:[(go()-.5)*.5,(go()-.5)*.5]})})
  }
  await S.write('Leaf')
 },
 // Heads of flowers, all but white: the tint of what wears them brings the colour. Each spray is a few round heads; a
 // flower stands out from the ones under it, and between the heads one sees through.
 async Blossom(d){
  const s=await load(d,'periwinkle'),S=new Sheet(),wood=rgb('8a7a5c')
  const pale=k=>c=>{const g=lum(c),eye=clamp((c[1]-c[2])*2.4),q=clamp(.50+g*.95)*k,d=1-q;return [clamp(q+d*.42),clamp(q-.10*d),clamp(q+d*.16)*(1-.30*eye)]}
  for(const [i,t] of tiles.entries()){
   const go=random(907+i*29),X=t[0]*T+T/2,Y=t[1]*T+T-8,heads=[]
   for(let k=0;k<7;k++){const a=TAU*k/6+go()*.5,q=k?1:0;heads.push([X+cos(a)*285*q+(go()-.5)*50,Y-520-sin(a)*300*q+(go()-.5)*50,165+45*go()])}
   for(const [x,y] of heads)S.stem([X,Y],[x,y],5,2,wood)
   heads.sort(()=>go()-.5);for(const [x,y,r] of heads){const n=30
    for(let k=0;k<n;k++){const u=1-k/(n-1),a=k*2.399963+go()*.4,q=Math.sqrt(u)*r,z=96+40*go(),b=go()*TAU,px=x+cos(a)*q,py=y+sin(a)*q*.94,up=-sin(a)*Math.sqrt(u)
     S.lay(t,s,s.flowers[floor(go()*2)],[px-cos(b)*z/2,py+sin(b)*z/2],b,z,{wide:.66+.34*go()*(1-u*.4),shade:1,paint:pale(.74+.22*(1-u)+.10*up+.06*(go()-.5)),shadow:.42,tilt:[cos(a)*Math.sqrt(u)*.75,-sin(a)*Math.sqrt(u)*.75]})}}
  }
  await S.write('Blossom')
 },
 // Ivy: strands of heart shaped leaves. It hangs or climbs along the sheet's height.
 async Ivy(d){
  const s=await load(d,'heart'),S=new Sheet(),wood=rgb('6b5a3a')
  for(const [i,t] of tiles.entries()){
   const go=random(313+i*41),X=t[0]*T+T/2,Y=t[1]*T+T-8,list=[]
   for(let k=0;k<5;k++){let p=[X+(k-2)*70,Y-20*go()],a=PI/2-(k-2)*.05;for(let j=0;j<9;j++){a+=(go()-.5)*.4-(a-PI/2)*.35;const q=[p[0]+cos(a)*94,p[1]-sin(a)*94];S.stem(p,q,3.4,2.6,wood);for(const e of [-1,1])if(go()<.85)list.push([q,a+e*(.7+.6*go()),118+64*go()-j*4]);p=q}}
   list.sort(()=>go()-.5);list.forEach(([p,a,l],k)=>S.lay(t,s,s.leaves[floor(go()*s.leaves.length)],p,a,l,{flip:go()<.5,wide:.85+.3*go(),shade:.66+.4*k/list.length,paint:towards(go()<.22?'b4cc5c':go()<.5?'7db350':'68a046',.2,.5,.9),tilt:[(go()-.5)*.6,(go()-.5)*.6]}))
  }
  await S.write('Ivy')
 },
 // Fine fans for the dark trees of the south, for ferns, and for the hanging leaves of a willow.
 async Frond(d){
  const f=await load(d,'fern'),j=await load(d,'jacaranda'),S=new Sheet()
  {const t=tiles[0],go=random(5),X=t[0]*T+T/2,Y=t[1]*T+T-8;for(let k=0;k<64;k++){const u=go(),a=PI/2+(go()-.5)*(1.5-.9*u),p=[X+(go()-.5)*330*(1-u*.6),Y-u*640];S.lay(t,f,f.leaves[k%5],p,a,230+120*go(),{flip:go()<.5,wide:1.9,shade:.62+.42*k/64,paint:towards(go()<.3?'86ae58':'649650',.1,.36,.9),shadow:.35,tilt:[(go()-.5)*.7,(go()-.5)*.4]})}}
  {const t=tiles[1],go=random(9),X=t[0]*T+T/2,Y=t[1]*T+T-8;for(let k=0;k<7;k++){const a=PI/2+(k%2?1:-1)*(.12*k);S.lay(t,f,f.leaves[k%5],[X,Y],a,900-40*k,{flip:k%2>0,wide:1.25,shade:1-.07*k,paint:towards('7aab46',.35,.36,.9)})}}
  {const t=tiles[2],X=t[0]*T+T/2,Y=t[1]*T+T-8;S.lay(t,j,j.leaves[0],[X,Y],PI/2,980,{wide:1,paint:towards('8dba50',.3,.42,.8)})}
  {const t=tiles[3],go=random(19),X=t[0]*T+T/2,Y=t[1]*T+T-8,w=await load(d,'periwinkle');for(let k=0;k<5;k++){const x=X+(k-2)*120,q=[x+(go()-.5)*120,Y-930];S.stem([X+(k-2)*40,Y],[x,Y-260],3,2.4,rgb('9a9350'));S.stem([x,Y-260],q,2.4,1.4,rgb('9a9350'));for(let m=0;m<26;m++){const u=m/26,e=m%2?1:-1;S.lay(t,w,w.leaves[m%6],[x+(q[0]-x)*u,Y-200-u*720],PI/2-e*(.5+.25*go()),104+30*go(),{wide:.42,shade:.75+.3*go(),paint:towards(go()<.5?'a9c65a':'8fb54c',.3)})}}}
  await S.write('Frond')
 },
 // Four clumps that stand in a meadow: gold, white, violet, and pale yellow.
 async Meadow(d){
  const g=await load(d,'gazania'),p=await load(d,'periwinkle'),e=await load(d,'empodium'),S=new Sheet(),green=rgb('6f9440')
  const kinds=[{s:g,paint:c=>[clamp(c[0]*1.12),clamp(c[1]*1.08),c[2]],size:170},{s:g,paint:c=>{const y=clamp((c[0]-c[2]-.35)*3),k=clamp(.35+c[0]*.72),l=lum(c);if(l<.40&&c[0]>=c[1]*.98)return [.95*(.6+l),.70*(.6+l),.16];return c[0]>.62&&c[2]<.35?[k,k*.98,k*.93]:[clamp(c[0]*1.25),clamp(c[1]*1.1),c[2]*.5]},size:150},{s:p,paint:c=>{const q=clamp(.26+1.2*lum(c));return [q*.76,q*.58,clamp(q*1.04)]},size:140},{s:e,paint:c=>[clamp(c[0]*1.35),clamp(c[1]*1.25),c[2]*.9],size:130}]
  for(const [i,t] of tiles.entries()){
   const go=random(71+i*13),k=kinds[i],X=t[0]*T+T/2,Y=t[1]*T+T-8,list=[]
   for(let n=0;n<34;n++){const a=PI/2+(go()-.5)*1.5;S.lay(t,p,p.leaves[n%6],[X+(go()-.5)*620,Y+10],a,260+230*go(),{wide:.34,flip:go()<.5,shade:.55+.45*n/34,paint:towards(go()<.4?'9dbb52':'6f9c40',.2)})}
   for(let n=0;n<13;n++){const x=X+(go()-.5)*700,h=430+420*go(),q=[x+(go()-.5)*130,Y-h];S.stem([X+(x-X)*.55,Y],q,4,3,green);list.push(q)}
   list.sort((a,c)=>a[1]-c[1]);for(const q of list){const z=k.size*(.75+.5*go()),a=PI/2+(go()-.5)*.8,w=1.6*.5+.25*go();S.lay(t,k.s,k.s.flowers[floor(go()*2)],[q[0]-cos(a)*z/2,q[1]+sin(a)*z/2],a,z,{wide:w,shade:.9+.14*go(),paint:k.paint,tilt:[(go()-.5)*.5,.35]})}
  }
  await S.write('Meadow')
 }
}
module.exports={art}
if(require.main===module)(async()=>{const [d,...names]=process.argv.slice(2);for(const n of names.length?names:Object.keys(art))await art[n](d)})()
