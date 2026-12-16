// Original, periodic stone fields in metres. A course divides 5 m exactly,
// so that the bonds meet when the floor below is a shared instance.
const fs=require('node:fs'),path=require('node:path')
const jpeg=require(path.resolve(process.env.DEPS||'node_modules','jpeg-js'))
const {floor,abs,min,max,sqrt}=Math
const clamp=x=>min(1,max(0,x))
const smooth=x=>x*x*(3-2*x)
const mix=(a,b,t)=>a+(b-a)*t
function rnd(a,b){
 let h=Math.imul(a+817,374761393)+Math.imul(b-331,668265263)
 h=Math.imul(h^(h>>>13),1274126177)
 return ((h^(h>>>16))>>>0)/4294967296
}
function field(x,y,n){
 const u=x*n,v=y*n,i=floor(u),j=floor(v),a=smooth(u-i),b=smooth(v-j)
 const k=(i+1)%n,l=(j+1)%n
 return mix(mix(rnd(i,j),rnd(k,j),a),mix(rnd(i,l),rnd(k,l),a),b)-.5
}
function bake(name){
 const real=name==='Quarry',fine=name==='Limestone'
 const rows=real?30:fine?20:24,N=fine?2048:3072
 const pixels=new Uint8ClampedArray(4*N*N),height=new Float32Array(N*N),grain=new Float32Array(N*N)
 const save=k=>{
  const file=path.resolve(__dirname,'../textures/'+name+'-'+k+'.jpg')
  fs.writeFileSync(file,jpeg.encode({data:pixels,width:N,height:N},k==='albedo'?93:87).data)
 }
 function rgb(i,r,g,b){const k=i*4;pixels[k]=r;pixels[k+1]=g;pixels[k+2]=b;pixels[k+3]=255}
 // Irregular bond. Ends of neighbouring blocks use the same perturbed cut.
 const bond=Array.from({length:rows},(_,j)=>{
  const count=floor(rows*(.39+.14*rnd(j,15)))
  const edge=i=>i+.18+.47*(j%2)+.39*(rnd((i+count)%count,j)-.5)
  return {count,cuts:Array.from({length:count+4},(_,i)=>edge(i-2))}
 })
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const x=i/N,y=j/N,k=i+j*N
  const haze=field(x,y,6),blot=field(x,y,35),chips=field(x,y,111)
  const grit=field(x,y,284),sand=field(x,y,673),speck=rnd(i,j)-.5
  const wear=(grit*.053+chips*.047+sand*.026+speck*.01)*(fine?.47:1)
  const Y=y*rows+.023*blot+wear*.36,line=floor(Y),row=(line+rows)%rows,v=Y-line
  const {count,cuts}=bond[row]
  const X=x*count+.014*chips+.008*grit
  let q=floor(X)+2
  if(X<cuts[q])q--
  else if(X>=cuts[q+1])q++
  const a=(q+count-2)%count,u=(X-cuts[q])/(cuts[q+1]-cuts[q])
  const len=(cuts[q+1]-cuts[q])*rows/count
  const tone=rnd(a,row+85)-.5,warm=rnd(a+87,row)-.5
  const dx=min(u,1-u)*len,dy=min(v,1-v)
  const bevel=(real?.079:fine?.061:.112)+tone*.038
  const d=min(dx,dy,.705*(dx+dy)-bevel*.36)+wear-max(0,grit+chips-.38)*.172
  const fill=smooth(clamp((d-.009)*28)),lip=clamp((d-.024)/bevel)
  const plane=.052*(u-.5)*warm+.11*(v-.5)*tone
  const flake=clamp((sand+grit*.68-.48)*6)
  const face=.69+.135*tone+plane+.07*blot+.055*chips+.034*grit+.013*sand-.032*flake
  height[k]=clamp(mix(.12+.08*grit,face-.25*(1-lip)**2,fill))
  grain[k]=grit+sand
  const top=dy<dx?v<.5?1:-.75:u<.5?.34:-.21
  const brush=field(x,y,73)
  const light=22*haze+17*blot+10*chips+9*brush+(real?28:19)*grit+
   (real?27:17)*sand+(real?18:10)*speck-12*flake+tone*(real?40:32)
  const wash=clamp(.15-haze-.55*blot-.22*brush)*23
  const value=mix(real?117:126,(real?182:208)+light+top*(real?19:36)*(1-lip)-wash,fill)
  if(fine){
   // Close-jointed pale blocks with a warm bed, a chalky upper bevel
   // and a few small pockets of darker aggregate in the dressed face.
   const fleck=clamp((sand+.58*grit-speck*.2-.56)*10)
   const chalk=mix(166,234+light*.59+top*27*(1-lip)-wash*.36-fleck*28,fill)
   rgb(k,chalk+6+warm*6,chalk-3-warm*3,chalk-21-warm*19)
  }else rgb(k,value+warm*15+6,value-warm*3-(real?1:7),value-warm*24-(real?9:22)+wash*.39)
 }
 save('albedo')
 const sample=(i,j)=>height[(i+N)%N+((j+N)%N)*N]
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const u=(sample(i-1,j)-sample(i+1,j))*N*.00258,v=(sample(i,j+1)-sample(i,j-1))*N*.00258
  const s=127.5/sqrt(1+u*u+v*v)
  rgb(i+j*N,127.5+s*u,127.5+s*v,127.5+s)
 }
 save('normal')
 for(let i=0;i<N*N;i++)rgb(i,255-125*max(0,.64-height[i]),211+grain[i]*19-height[i]*16,0)
 save('orm')
 for(let i=0;i<N*N;i++){const c=height[i]*255;rgb(i,c,c,c)}
 save('height')
 console.log(name,'baked')
}
for(const name of ['Freestone','Quarry','Limestone'])if(!process.argv[2]||process.argv[2]===name)bake(name)
