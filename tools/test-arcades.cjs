const assert=require('node:assert/strict')
const {compileCampus,layout}=require('./campus.cjs')
const {move}=require('./campus-edit.cjs')
const {navigation}=require('./campus-walk.cjs')
const {rhythm,courtView}=require('./arcades.cjs')
const {repeats}=require('./campus-uv.cjs')

const site=(length,levels,arcadeStyle,k=0)=>({
 version:1,kind:'campus',name:'Arcade',palette:k?'ashlar':'ivory',sweep:65,gardens:false,
 nodes:['West','East'].map((id,i)=>({id,type:'spire',levels:levels+2,
  at:k?[0,i*(length+12)]:[i*(length+12),0]})),
 links:[{from:'East',to:'West',type:levels?'bridge':'arcade',levels:levels||1,arcadeStyle}]
})
for(const [k,L,f,n] of [[0,4,1,1],[1,18,2,3],[0,36,2,3],[1,42,3,5],[0,68,1,7]]){
 const r=site(L,f,'viaduct',k)
 const d=compileCampus(r),nav=navigation(d)
 const [link]=layout(JSON.parse(JSON.stringify(d.recipe))).paths
 assert.equal(link.L,L)
 const view=courtView(link,nav.can)
 assert(view&&nav.can(view.x,view.y))
 assert(Math.abs((link.at[0]-view.x)*Math.cos(view.yaw)-(link.at[1]-view.y)*Math.sin(view.yaw))<1e-6)
 assert(!courtView(link,()=>false))
 const {arches,bays}=rhythm(L,link.arcadeStyle)
 assert.equal(arches,n)
 assert.equal(bays%n,0)
 const parts=kind=>d.components.filter(c=>c.kind===kind)
 assert.equal(parts('Pier').length,2*(bays-1))
 assert.equal(parts('Balustrade').length,bays*2)
 const [span]=d.plan.filter(([,name])=>name.startsWith('Span@'))
 const m=d.surfaces[span[1]]
 assert(Math.min(...m.verts.map(p=>p[2]))+5*f<-.086,'footings meet paving')
 // Every strip of the arch soffit must share its texture seam with
 // the next one. Measure the total unrolled length as well.
 const unit=repeats[k?'Quarry':'Limestone']
 const faces=m.faces.flatMap((tri,j)=>tri.every(i=>m.smooth?.[i])?[j]:[])
 assert.equal(faces.length,n*18*2)
 for(let i=0;i<faces.length;i+=2){
  const j=faces[i]
  const [a,b,c]=m.faces[j].map(p=>m.verts[p])
  const [u,v,w]=m.uvs[j]
  assert(Math.abs((v[0]-u[0])*unit-(b[1]-a[1]))<1e-6)
  assert(Math.abs((w[1]-v[1])*unit-Math.hypot(c[0]-b[0],c[2]-b[2]))<1e-6)
  if(i%36)assert.deepEqual(u,m.uvs[faces[i-1]][2])
 }
 const can=(x,y,f=0)=>nav.can(link.at[0]+(k?-y:x),link.at[1]+(k?x:y),f)
 for(let u=-L/2;u<=L/2;u+=.125){
  assert(can(u,0,f),'through walk upstairs')
  if(Math.abs(u)<L/2-.68)assert(can(u,0),'through walk below '+[L,u])
 }
 for(let i=0;i<n;i++){
  const x=L*((i+.5)/n-.5)
  for(let y=-3;y<=3;y+=.125)assert(can(x,y),'walk across the court under each arch')
  if(i)assert(!can(x-L/n/2,.87),'footing stops a walker')
 }
 assert(!can(0,2.54,f),'no deck beyond rail')
 assert(!can(-L/2+L/bays/2,2.017,f),'balustrade stops a walker')
}
const plain=site(36,2,undefined)
const free=site(36,2,'carved')
for(const r of [plain,free]){
 const d=compileCampus(r)
 assert.equal(d.components.some(c=>c.kind==='Pier'),r===free)
 assert(navigation(d).can(18,.87),'no supports under a free span')
}
const cloister=compileCampus(site(18,0,'carved'))
assert(cloister.components.some(c=>c.kind==='Pier'))
assert(!cloister.components.some(c=>c.kind==='Balustrade'))
assert(navigation(cloister).can(6+18/8,2.21))
const original=site(18,2,'viaduct')
const [long]=layout(move(original,'East',[64,0])).paths
assert.equal(rhythm(long.L,long.arcadeStyle).arches,5)
assert.equal(layout(original).paths[0].L,18)
for(const type of ['arcade','wing','wall','path']){
 const r=site(18,0,'viaduct')
 r.links[0].type=type
 assert.throws(()=>layout(r),/viaduct needs a skybridge/)
}
assert.throws(()=>layout(site(36,1,'unrecognised')),/carved stone/)
// A setback on the deck level must not drive a support right through
// an occupied room. A projection outside the capital width remains legal.
const stepped=site(32,1,'viaduct')
const plan={rows:Array(5).fill('222221'),storeyHeight:5,floors:2}
stepped.nodes[0]={id:'West',at:[0,0],type:'plan',plan}
assert.throws(()=>layout(stepped),/West projects.*level 0.*clear span/)
plan.rows=['222221',...Array(4).fill('22222.')]
assert.equal(layout(stepped).paths[0].L,34)
console.log('Gothic cloister, free spans, arch counts, supports, headroom routes and continuous soffits passed')
