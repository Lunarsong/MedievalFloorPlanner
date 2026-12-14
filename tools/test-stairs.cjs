const {layout}=require('./campus.cjs')
const assert=require('node:assert/strict')
const {compile}=require('./plan.cjs')
const {navigation}=require('./campus-walk.cjs')
const {world}=require('./campus-stair.cjs')
function follow(nav,p,route){
 for(const [x,y] of route){
  const n=Math.ceil(Math.hypot(x-p.x,y-p.y)/.078),a=p.x,b=p.y
  for(let i=1;i<=n;i++){
   const prev=p.z,u=a+(x-a)*i/n,v=b+(y-b)*i/n
   assert(nav.move(p,u,v),'blocked at '+[u,v,p.z])
   assert(Math.abs(p.z-prev)<.053)
  }
 }
}
// Check that fitting a room still leaves a continuous path from the
// landing compass to every crossing and the exterior tower entrance.
function checkDoors(r,d,n){
 for(const b of layout(r).blocks){
  if(b.type==='hall')continue
  for(let f=0;f<b.levels;f++){
   const exits=[]
   for(const [i,[x,y]] of [[0,-1],[1,0],[0,1],[-1,0]].entries())if(b.ports.has(i+'-'+f))exits.push([x*b.half[0],y*b.half[1]])
   if(!f&&!['keep','gate'].includes(b.type)){
    const doors=d.plan.filter(([layer,key],i)=>layer==='Deck0'&&d.components[i].id.startsWith(b.id+'/')&&/^(Bay|Mural)@\d+,true,/.test(key))
    assert(doors.length||exits.length,b.id+' needs an entrance')
    for(const [,,x,y] of doors)if(!exits.some(([u,v])=>Math.hypot(u+b.at[0]-x,v+b.at[1]-y)<.01))exits.push([x-b.at[0],y-b.at[1]])
   }
   if(!exits.length)continue
   let visit=new Set([0]),todo=[[0,0]]
   for(let j=0;j<todo.length&&exits.length;j++){
    const [x,y]=todo[j]
    for(const [u,v] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
     if(Math.max(Math.abs(u),Math.abs(v))>b.half[0]*4||visit.has(u*256+v))continue
     visit.add(u*256+v)
     if(n.can(b.at[0]+u/4,b.at[1]+v/4,f)){
      todo.push([u,v])
      const l=exits.findIndex(([a,c])=>Math.hypot(u/4-a,v/4-c)<.38)
      if(l!==-1)exits.splice(l,1)
     }
    }
   }
   assert.deepEqual(exits,[],r.name+' '+b.id+' floor '+f+' inaccessible door')
  }
 }
}
// Vertical rays through the two lanes must find a tread within one rise
// of the walking surface, then two metres of clear air through the slab.
const sampled=new Set()
function checkStair(d,s){
 const meshes=d.plan.filter(([,key,x,y])=>/^(Landing|Stair|Apron)@/.test(key)&&x===s.at[0]&&y===s.at[1])
 for(let f=0;f<s.levels-1;f++){
  const layers=meshes.filter(([,key,x,y,z])=>z===5*f||z===5*(f+1))
  const key=layers.map(q=>q[1]).join('/')
  if(sampled.has(key))continue
  const hits=(u,v,h)=>{
   let step=false
   for(const [,part,,,z] of layers){
    const m=d.surfaces[part]
    for(const tri of m.faces){
     const [a,b,c]=tri.map(i=>m.verts[i])
     const x=b[0]-a[0],y=b[1]-a[1],p=c[0]-a[0],q=c[1]-a[1],det=x*q-y*p
     if(Math.abs(det)<1e-9)continue
     const l=((u-a[0])*q-(v-a[1])*p)/det,k=((v-a[1])*x-(u-a[0])*y)/det
     if(l<0||k<0||l+k>1)continue
     const t=z+a[2]+l*(b[2]-a[2])+k*(c[2]-a[2])-5*f-h
     if(t>=-.016&&t<=.21)step=true
     assert(t<.21||t>2.01,'head obstruction '+part+' '+[t,u,v])
    }
   }
   assert(step,'missing tread '+[s.id,u,v,h])
  }
  for(const flight of [0,1])for(let i=0;i<14;i++){
   const t=(i+.5)/14
   hits(s.x0+s.w*(.5+flight),s.y0+(s.y1-s.y0)*t,flight?5-t*2.5:t*2.5)
  }
  hits(s.x1,(s.y1+s.y2)/2,2.5)
  sampled.add(key)
 }
}
function run(r){
 const d=compile(r),nav=navigation(d)
 checkDoors(r,d,nav)
 let count=0
 for(const s of d.wells){
  checkStair(d,s)
  const p={x:s.at[0],y:s.at[1],z:0,f:0}
  for(const dir of [1,-1])for(let j=1;j<s.levels;j++){
   const level=p.f
   const path=nav.route(s,p.f,dir)
   try{follow(nav,p,path)}catch(e){throw Error(s.id+' from '+level+' direction '+dir+' '+e.message)}
   assert.equal(p.f,level+dir)
   assert.equal(p.z,p.f*5)
   assert(!nav.can(...world(s,s.x1,s.y0+.5),level))
   count++
  }
 }
 assert.equal(count,2*d.stats.staircases)
 console.log(r.name,count+' ascents and descents')
}
if(require.main===module){
 for(const name of ['Gloamkeep','Asterfell','Highmere','Greyhaven'])run(require('../examples/campuses/'+name+'.json'))
 // Exercise every room override on both floors of five different footprints.
 const uses=Object.keys(require('./campus-rooms.cjs').uses)
 for(const [i,use] of uses.entries()){
  const nodes=['spire','keep','drum','orrery','gate'].map((type,j)=>({
   id:'R'+(j+1),type,at:[j*40,0],levels:2,rooms:{0:use,1:uses[(i+1)%uses.length]}
  }))
  const links=nodes.slice(1).map(({id},j)=>({type:'wing',from:nodes[j].id,to:id,levels:2}))
  run({version:1,kind:'campus',palette:'midnight',sweep:48,gardens:false,name:use,nodes,links})
 }
}
module.exports={follow,run}
