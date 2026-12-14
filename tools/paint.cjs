// Tileable, original PBR fields. No source photographs or game assets.
// Rebuild from the project root with node tools/paint.cjs
const fs=require('node:fs'),path=require('node:path')
const jpeg=require(path.resolve(process.env.DEPS||'node_modules','jpeg-js'))
const tau=Math.PI*2, {sin,cos,floor,sqrt,abs,exp,min,max}=Math
const fract=x=>x-floor(x),clamp=x=>max(0,min(1,x)),mix=(a,b,t)=>a+(b-a)*t
const hash=(x,y)=>fract(sin(x*179.118+y*428.91+7.613)*21898.013)
const smooth=t=>t*t*(3-2*t)
function noise(u,v,n,m){
 const a=floor(u*n),b=floor(v*m),x=smooth(fract(u*n)),y=smooth(fract(v*m))
 const p=(i,j)=>hash((a+i+n)%n,(b+j+m)%m)
 return mix(mix(p(0,0),p(1,0),x),mix(p(0,1),p(1,1),x),y)-.5
}
const bell=(x,r)=>exp(-x*x/(r*r))
const stain=(u,v)=>noise(u,v,7,9)+.45*noise(u,v,30,37)+.18*noise(u,v,88,89)
function boards(u,v,timber){
 // U runs across the grain. Stagger joints and avoid a line along cell edges.
 const count=timber?4:10,q=u*count+.19
 const j=floor(q)%count,k=hash(j,17),t=fract(v+.783*k+.08)
 const a=fract(q),phase=tau*(t+hash(j,42)),s=sin(phase),w=(a-.31-.38*hash(j,57))*1.6
 const knot=cos(phase)>.1?bell(s,.22)*bell(w,.35)*hash(j,3):0
 const wave=.09*s+.035*sin(t*tau*4+7*k)+.055*noise(u,v,32,4)
 const x=q+wave+w*knot*.97
 const rings=sin(x*tau*3+.76*sin(x*tau*2)+2*sin(x*tau+v*tau))
 const grain=noise(u,v,152,4)+noise(u,v,314,17)*.42
 const growth=sin(tau*(x*13+wave*4)+rings*1.6)
 const joint=timber?1:min(a,1-a,min(t,1-t)*9)
 const shade=timber?.5:clamp(joint/.065)
 const nick=timber?0:bell(joint,.016)
 const nail=timber?0:bell(abs(a-.50)-.29,.018)*bell(10*min(t,1-t)-.128,.018)
 const brush=floor((rings*.55+growth*.19+grain*.66+.5)*5)/5
 const ink=bell(knot-.62,.13)+bell(knot-.88,.08)
 const value=.86+.13*brush+.10*stain(u,v)+(timber?.09:.25)*(k-.5)-.18*ink-.32*knot
   -.32*nick-.18*(1-shade)+.12*bell(joint-.034,.017)-.46*nail
 const col=timber?[160,115,77]:[153,112,81]
 return [...col.map((c,i)=>c*value+(timber?[6,0,11][i]:0)),.66+.05*grain+.035*rings-.42*nick-.06*(1-shade)-.26*nail,161+25*nick+15*grain]
}
function roof(u,v,warm){
 // Tapered, slightly scalloped courses. Paint the lip and its contact shadow.
 const y=v*6,x=u*5,first=floor(y+.22)
 let a,t,k,j
 for(j=first;j>=first-1;j--){
  a=fract(x+(j&1)*.5+.033*sin(tau*v*4))
  k=hash((floor(x+(j&1)*.5+.033*sin(tau*v*4))+5)%5,(j+6)%6)
  t=y-j+.18-.30*(2*a-1)**4-.074*k
  if(t>=0)break
 }
 const d=min(a,1-a),rough=stain(u,v)
 const brush=noise(u,v,72,24)+.38*noise(u,v,187,90)
 const bands=floor(7*(.41*k+.17*rough+.14*brush))/7
 const color=warm?[182,65,50]:[77,95,170]
 const shade=.77+bands+.14*rough-.31*clamp(t)-.38*bell(d,.018)-.36*bell(t,.031)
 const shine=bell(t-.066,.037)*(.78+brush*.54)+bell(a-.036,.014)*.38
 return [...color.map((c,i)=>c*shade+shine*[68,67,87][i]+[2,5,15][i]),.84-.43*clamp(t)-.2*bell(d,.015)-.19*bell(t,.04)+rough*.053,178+brush*21]
}
function field(u,v,stone){
 const n=stain(u,v),b=noise(u,v,44,51),brush=floor(8*(n+.23*b))/8
 if(!stone)return [240+brush*25,231+brush*34,211+brush*45,.5+.18*n+.055*b,212]
 const y=v*6+.07*n,j=floor(y),x=u*4+.5*(j&1)+.13*b+.08*n
 const a=fract(x),t=fract(y),k=hash((floor(x)+4)%4,(j+6)%6)
 const d=min(.5-abs(t-.5),(.5-abs(a-.5))*1.35,1.09-abs(a-.5)*1.3-abs(t-.5))
 const v0=.70+.36*k+.22*brush-.44*bell(d,.052)+.24*bell(1-t-.082,.045)
 return [158*v0,126*v0+4,103*v0+13,.22+.52*clamp(d/.14)+.12*n,207+12*b]
}
function paint(name,N,fn,parallax=false){
 const wrap=(x,y)=>((y+N)%N)*N+(x+N)%N
 const pixels=Buffer.alloc(N*N*4),bump=new Float32Array(N*N),rough=new Float32Array(N*N)
 const save=channel=>fs.writeFileSync(path.join(__dirname,'../textures',name+'-'+channel+'.jpg'),jpeg.encode({data:pixels,width:N,height:N},94).data)
 function rgb(i,a,b,c){
  const byte=x=>max(0,min(255,Math.round(x)))
  pixels[i*4]=byte(a);pixels[i*4+1]=byte(b);pixels[i*4+2]=byte(c);pixels[i*4+3]=255
 }
 for(let i=0;i<N*N;i++){
  const [r,g,b,h,q]=fn((i%N+.5)/N,1-(floor(i/N)+.5)/N)
  bump[i]=h;rough[i]=q;rgb(i,r,g,b)
 }
 save('albedo')
 for(let i=0;i<N*N;i++){
  const x=i%N,y=floor(i/N)
  const a=(bump[wrap(x-1,y)]-bump[wrap(x+1,y)])*N*.007
  const b=(bump[wrap(x,y+1)]-bump[wrap(x,y-1)])*N*.007
  const k=127.5/Math.hypot(a,b,1)
  rgb(i,127.5+a*k,127.5+b*k,127.5+k)
 }
 // Z is positive in tangent space.
 save('normal')
 for(let i=0;i<N*N;i++)rgb(i,255-85*clamp(.55-bump[i]),rough[i],0)
 save('orm')
 if(parallax){
  for(let i=0;i<N*N;i++){const c=255*bump[i];rgb(i,c,c,c)}
  save('height')
 }
}
// Broad rectangular stones with a rolled lip, clipped corners, slate
// cleavage, small chips and independent cool and warm brush strokes.
function thickSlate(u,v){
 const y=v*6,x=u*4
 let j=floor(y+.19),k,a,t
 const rough=stain(u,v),flake=noise(u,v,79,47)
 for(let i=0;i<2;i++,j--){
  const q=x+(j&1)*.5+.017*rough+.032*sin(tau*v*2)
  a=fract(q); k=hash((floor(q)+4)%4,((j%6)+6)%6)
  t=y-j+.139-.049*k-.037*(a-.5)*sin(k*31)-.019*rough-.009*flake
    -.12*clamp((abs(2*a-1)-.82)/.18)
  if(t>=0)break
 }
 const d=min(a,1-a),s=clamp(1-t),bevel=clamp(t/.082)*clamp(d/.046)
 const grain=noise(u,v,152,91),chip=clamp((noise(u,v,53,34)+.42*grain-.28)*6)*bell(t-.096,.066)
 const split=bell(a-.16-.043*k+.016*rough+.034*t,.006)*clamp(1-t*3.64)*k
 const stroke=floor((.76*rough+.26*flake+.1*grain)*8)/8
 const shine=(.66+.37*flake+.41*k)*bell(t-.088,.027)+.37*bell(a-.047,.02)
 const value=.52+.37*s+.31*k+.23*stroke-.24*(1-bevel)-.32*bell(d,.013)-.36*bell(t,.024)-.18*split
 const h=.34+.51*s-.29*(1-bevel)-.159*chip-.061*split+.063*stroke
 return [61*value+50*shine+33*chip+14*k,77*value+57*shine+21*chip,132*value+63*shine-23*chip+8,h,163+37*stroke+36*chip]
}
// The separate edge tiles take the roof tint. Broken brushwork and
// mineral specks follow the rolled faces without a second set of joints.
function slateEdge(u,v){
 const fold=stain(u,v),brush=noise(u+.026*fold,v,28,62)
 const line=noise(u,v,104,19),dust=noise(u,v,179,167)
 const chip=clamp((brush-.21+line*.21)*5),cleft=bell(fold-.17+.021*line,.012)*clamp(.45+brush)
 const hue=floor((fold+.55*brush+.23*line)*7)/7
 const light=223+61*hue+22*line+14*dust-40*cleft
 return [light+36*chip,light+7+12*chip,light+9-26*chip,.57+.097*fold+.035*dust+.064*brush-.15*chip-.07*cleft,159+44*brush]
}
// Use a single sawn face for every projecting beam end. Its UVs stay
// inside the cut so the annual rings never wrap onto the long grain.
function cutOak(u,v){
 const a=u-.463,b=v-.551,theta=Math.atan2(b,a),r=Math.hypot(a,b)
 const rough=stain(u,v),grain=noise(u,v,188,163)
 const radius=r+.009*rough+.004*grain+.022*Math.sin(3*theta)*r
 const ring=bell(fract(radius*13+.116*sin(radius*42))-.48,.108)
 const split=(t,w,h)=>bell(Math.sin(theta-t+.034*rough),w)*clamp((r-h)*12)
 const check=split(.51,.013,.20)+split(1.89,.008,.31)+split(2.53,.017,.43)
 const value=1.03+.14*rough+.097*grain-.18*ring-.49*check-.14*r
 return [177*value,129*value,89*value,.74-.061*ring-.36*check+.073*grain,184+19*rough]
}
paint('CutOak',512,cutOak)
paint('SlateEdge',768,slateEdge)
if(!process.argv.includes('--edge-only')){
paint('RoyalSlate',1536,thickSlate,true)
if(!process.argv.includes('--slate-only')){
paint('Boards',1024,(x,y)=>boards(x,y,false))
paint('Chestnut',512,(x,y)=>boards(x,y,true))
paint('BlueTile',768,(x,y)=>roof(x,y,false),true)
paint('ClayTile',768,(x,y)=>roof(x,y,true),true)
paint('Limewash',512,(x,y)=>field(x,y,false))
paint('Fieldstone',512,(x,y)=>field(x,y,true),true)
}
}
