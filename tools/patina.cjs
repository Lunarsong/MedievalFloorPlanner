// A periodic sheet of weathered copper. Broad mineral blooms, narrow rain
// marks, hammered dents and folded joints all share one height field.
const jpeg=require('jpeg-js'),fs=require('node:fs')
const N=768
let seed=573
function field(w,h=w){
 const cells=Float32Array.from({length:w*h},()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296-.5)
 const ease=t=>t*t*(3-2*t)
 return (u,v)=>{
  const i=Math.floor(u*w),j=Math.floor(v*h),s=ease(u*w-i),t=ease(v*h-j)
  const a=(x,y)=>cells[(x%w+w)%w+(y%h+h)%h*w]
  const row=k=>a(i,k)*(1-s)+a(i+1,k)*s
  return row(j)*(1-t)+row(j+1)*t
 }
}
const pool=field(5),salt=field(23),fleck=field(213),runs=field(127,8),hammer=field(49),grain=field(623)
const maps={},height=new Float32Array(N*N)
const write=(name,i,...rgb)=>{
 const data=maps[name]??=Buffer.alloc(N*N*4)
 rgb.forEach((v,j)=>data[i*4+j]=Math.max(0,Math.min(255,Math.round(v))))
 data[i*4+3]=255
}
for(let y=0;y<N;y++)for(let x=0;x<N;x++){
 const u=x/N,v=y/N,i=y*N+x,h=hammer(u,v),f=fleck(u,v),g=grain(u,v)
 const q=pool(u+.023*h,v)+.54*salt(u,v)+.29*runs(u,v)+.23*f+.15*g
 const edge=a=>Math.abs(a-Math.round(a))
 const d=Math.min(edge(4*v),edge(u+(Math.floor(4*v)%2)*.5))
 const seam=Math.exp(-d*133),lip=Math.exp(-Math.abs(d-.018)*110)
 const k=64*q+15*h+11*g+26*lip-62*seam-15*((4*v)%1)
 const flecks=Math.max(0,Math.min(1,(q+.13*f-.36)*6))
 write('albedo',i,39+k+56*flecks,162+k+10*flecks,159+k-12*flecks)
 write('orm',i,252-93*seam,147+42*q-61*lip,73+90*flecks+55*lip)
 height[i]=.54+.06*h+.023*f+.012*g+.078*lip-.34*seam
}
const at=(x,y)=>height[(y+N)%N*N+(x+N)%N]
for(let y=0;y<N;y++)for(let x=0;x<N;x++){
 const a=2.8*(at(x-1,y)-at(x+1,y)),b=2.8*(at(x,y+1)-at(x,y-1)),k=127/Math.hypot(a,b,1)
 write('normal',y*N+x,128+k*a,128+k*b,128+k)
 write('height',y*N+x,...Array(3).fill(at(x,y)*255))
}
for(const [name,data] of Object.entries(maps))fs.writeFileSync('textures/Patina-'+name+'.jpg',jpeg.encode({data,width:N,height:N},92).data)
