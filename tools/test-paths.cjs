const assert=require('node:assert/strict')
const {compileCampus,layout,siteFromPlots}=require('./campus.cjs')
const {navigation}=require('./campus-walk.cjs')
const {plots}=require('./plots.cjs')
const {move}=require('./campus-edit.cjs')

function site(length,k,pathStyle){
 return {
  version:1,kind:'campus',name:'Paved court',palette:k?'ashlar':'garnet',sweep:51,gardens:false,
  nodes:['A','B'].map((id,i)=>({id,type:'spire',levels:2,at:k?[0,i*(length+12)]:[i*(length+12),0]})),
  links:[{from:'B',to:'A',type:'path',pathStyle}]
 }
}
function verify(r,count){
 const d=compileCampus(r),nav=navigation(d)
 const {paths:[p]}=layout(JSON.parse(JSON.stringify(d.recipe)))
 const {k,L,at}=p
 const [,,x,y,,a]=d.plan.find(([,v])=>v.startsWith('Walk@'))
 assert.deepEqual([x,y,a],[...at,k*90-90])
 const lights=d.plan.filter(([,v])=>v==='Waylight')
 assert.equal(lights.length,count)
 for(const [,key,u,v] of lights){
  assert(!nav.can(u,v),'Walk through lantern base')
  assert(d.lamps.some(t=>t[0]===u&&t[1]===v))
  const offset=Math.abs([u,v][1-k]-at[1-k])
  assert(d.surfaces[key].verts.every(t=>Math.abs(t[1-k])+offset<=p.half[1-k]))
 }
 for(let j=-L/2;j<=L/2;j+=.101){
  const q=at.slice()
  q[k]+=j
  assert(nav.can(...q,0),'Blocked path at '+q)
 }
 const m=d.surfaces[d.plan.find(([,v])=>v.startsWith('Walk@'))[1]]
 assert(m.verts.every(([u,v])=>Math.abs(v)<=L/2+1e-7&&Math.abs(u)<1.46))
 // Project the visible flags, chamfers, string courses and compass onto
 // the ground. A second pavement under the star doubles its area.
 let area=0
 for(const f of m.faces){
  const [a,b,c]=f.map(i=>m.verts[i])
  if([a,b,c].every(v=>v[2]<-.028))continue
  const s=((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))*.5
  assert(s>0,'Inverted paving')
  area+=s
 }
 assert(Math.abs(area-2.918*L)<1e-7)
 return L
}
for(const [L,k,count] of [[4,0,0],[8,1,2],[12,0,4],[28,1,8],[60,0,20]])
 assert.equal(verify(site(L,k,'lantern'),count),L)
verify(site(18,0,'compass'),0)
const old=compileCampus(site(18,1))
assert.deepEqual(old.plan,compileCampus(site(18,1,'plain')).plan)
assert(old.surfaces['Walk@18'])
for(const value of ['constructor','invalid',null,[]])assert.throws(()=>layout(site(8,0,value)),/paving/)
const bridge=site(14,0,'lantern')
bridge.links[0].type='bridge'
assert.throws(()=>layout(bridge),/paving/)
const painted=plots({rows:Array(5).fill('###....###'),bays:[[0,2,2,'E','door'],[0,7,2,'W','door']]})
const r=siteFromPlots(painted.buildings).site
r.links.push({from:'Building1',to:'Building2',type:'path',pathStyle:'lantern'})
assert(Math.abs(verify(r,0)-5.8)<1e-6)
assert(Math.abs(verify(move(r,'Building2',[28,0]),6)-19.8)<1e-6)
console.log('Inlaid path area, lamp clearance, short spans, painted thresholds, directions and moving links passed.')
