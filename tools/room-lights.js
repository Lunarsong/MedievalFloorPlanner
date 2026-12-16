// The Plan and Layout cameras share a small pool of local lights. Sources
// and the eye point are in the Z-up coordinates of the compiled plan.
export function lightRoomAt(lamps,sources,eye){
 if(!eye){for(const l of lamps)l.intensity=0;return}
 const [x,y,z]=eye
 const near=sources.map(a=>[Math.hypot(x-a[0],y-a[1],z-a[2]),a])
  .filter(([d,a])=>a[5]==='pendant'?d<21:d<10&&Math.abs(a[2]-z)<3.86)
  .sort((a,b)=>a[0]-b[0])
 lamps.forEach((l,j)=>{
  if(!near[j]){l.intensity=0;return}
  const [d,[u,v,h,t,power,kind]]=near[j]
  const hall=kind==='pendant'
  l.position.set(u,h,-v)
  l.color.set(t==='crystal'?0xffe7c2:hall?0xffcc92:t==='warm'?0xffb86a:0x54dfff)
  l.distance=hall?16:7.6
  l.intensity=power*Math.min(1,hall?(21-d)/8:(10-d)/4)
 })
}
