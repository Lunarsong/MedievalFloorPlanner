// Keep the stock kit flight intact for standalone use. In a plan split
// its four return assemblies by connected solid, before material variants.
function landing(m,H=3){
 const flight=require('./campus-stair.cjs')
 if(flight.turns(H)){
  const s=flight.compact,K=require('./college.cjs').kit({palette:'midnight',sweep:0})
  const stairs=first=>K.shape(g=>flight.stair(g,s,K.C,K.trim,K.gold,first,H))
  const rails=top=>K.shape(g=>flight.rails(g,s,top,K.gold))
  return {Stair:stairs(false),StairBase:stairs(true),StairTop:rails(true),StairLanding:rails(false)}
 }
 const roots=m.verts.map((_,i)=>i)
 function root(i){while(roots[i]!==i)i=roots[i];return i}
 for(const f of m.faces)for(const i of f)roots[root(i)]=root(f[0])
 const bounds=new Map(),map=new Map()
 for(const [i,[x,y,z]] of m.verts.entries()){
  const k=root(i),b=bounds.get(k)||[Infinity,-Infinity,Infinity,-Infinity,Infinity,-Infinity]
  for(const [j,d] of [x,y,z].entries()){
   b[j*2]=Math.min(b[j*2],d);b[j*2+1]=Math.max(b[j*2+1],d)
  }
  bounds.set(k,b)
 }
 const out={}
 for(const [i,f] of m.faces.entries()){
  const [l,r,a,b,base,top]=bounds.get(root(f[0]))
  const side=r<.242?'L':l>1.758?'R':null
  const end=b<.16&&base>.02&&top<1.04?'Foot':a>3.84&&base>3.02&&top<4.04?'Head':null
  const name=side&&end?'Rail'+end+side:'Stair'
  const part=out[name]??={verts:[],faces:[],uvs:[],tints:[],materials:[]}
  part.faces.push(f.map(j=>{
   if(!map.has(j))map.set(j,part.verts.push(m.verts[j])-1)
   return map.get(j)
  }))
  for(const k of ['uvs','materials','tints'])part[k].push(m[k][i])
 }
 if(H!==3){
  out.Stair=require('./height.cjs').flight(H)
  for(const name of ['RailHeadL','RailHeadR'])out[name].verts=out[name].verts.map(([x,y,z])=>[x,y,z+H-3])
 }
 return out
}
module.exports={landing}
