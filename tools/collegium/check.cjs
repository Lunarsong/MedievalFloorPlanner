'use strict'
// Checks the collegium family: node tools/collegium/check.cjs
const fs=require('fs'),os=require('os'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto')
const {build,scans,bridges,UNIT}=require('./campus.cjs'),{isles}=require('./land.cjs'),G=require('./glb.cjs'),{materials}=require('./materials.cjs'),A=require('./audit.cjs'),{flood}=require('./reach.cjs'),validator=require('gltf-validator')
const root=path.join(__dirname,'../..'),recipe=JSON.parse(fs.readFileSync(path.join(root,'examples/collegium/Tideglass.json')))
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'collegium-')),hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
// A solid's own axes: a place relative to its middle, turned back by its yaw and its pitch (which climbs along its y).
const within=(s,x,y,z)=>{
 const a=-s.yaw*Math.PI/180,X=x-s.at[0],Y=y-s.at[1],Z=z-s.at[2],u=X*Math.cos(a)-Y*Math.sin(a),v=X*Math.sin(a)+Y*Math.cos(a),p=(s.pitch||0)*Math.PI/180
 return [u,v*Math.cos(p)+Z*Math.sin(p),Z*Math.cos(p)-v*Math.sin(p)]
}
// True when a person of radius r at (x, y) whose feet are at z stands in a solid that stops a walker, level or sloping.
const blocked=(solids,x,y,z,r=.3)=>solids.some(s=>{
 if(Math.hypot(x-s.at[0],y-s.at[1])>Math.hypot(s.size[0],s.size[1])/2+r+1)return false
 for(let h=.45;h<=1.7;h+=.25){const [u,v,w]=within(s,x,y,z+h);if(Math.abs(u)<s.size[0]/2+r&&Math.abs(v)<s.size[1]/2+(s.pitch?0:r)&&Math.abs(w)<s.size[2]/2)return true}return false
})
// True when there is something underfoot: the land, or a solid's upper face, no more than a step from z.
const borne=(one,solids,x,y,z)=>Math.abs(one.land.height(x,y)-z)<.45||solids.some(s=>{const [u,v,w]=within(s,x,y,z);return Math.abs(u)<=s.size[0]/2&&Math.abs(v)<=s.size[1]/2&&Math.abs(w-s.size[2]/2)<.45})
// Walks a line of places and says where it stops, or null.
const walk=(one,solids,line)=>{for(let i=0;i<line.length-1;i++){const [a,b]=[line[i],line[i+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1])
 for(let d=0;d<=l;d+=.2){const [x,y,z]=[0,1,2].map(k=>a[k]+(b[k]-a[k])*d/l),at=`${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}`;if(blocked(solids,x,y,z))return 'is blocked at '+at;if(!borne(one,solids,x,y,z))return 'has no ground at '+at}}return null}
;(async()=>{
 try{
  const one=build(recipe),two=build(recipe)
  for(const [name,b] of one.modules){
   const f=path.join(dir,'a.glb'),g=path.join(dir,'b.glb');G.write(f,b,name,{});G.write(g,two.modules.get(name),name,{})
   assert.equal(hash(f),hash(g),name+': two builds of one recipe differ')
   for(const m of G.names(b))assert(materials[m],name+': no material '+m)
   // A part that was cut has lost nothing, and no two pieces share a material: an importer would join them again.
   {const q=G.pieces(b),n=q.reduce((t,e)=>t+e.p.idx.length,0),all=G.names(b).reduce((t,k)=>t+b.parts.get(k).idx.length,0);assert.equal(n,all,name+': triangles were lost where a part was cut')
    const raw=fs.readFileSync(f),j=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12))),of=j.meshes[0].primitives.map(e=>e.material);assert.equal(new Set(of).size,of.length,name+': two pieces of one material')}
   const r=await validator.validateBytes(new Uint8Array(fs.readFileSync(f)),{maxIssues:5})
   assert.equal(r.issues.numErrors,0,name+': '+JSON.stringify(r.issues.messages[0]))
  }
  for(const p of one.places)assert(one.modules.has(p.name)||scans[p.name],'a place of no module: '+p.name)
  // The ways that a walker takes are open with either set of the hall's furniture.
  const ways=Object.fromEntries(Object.entries({causeway:[[0,-166,0],[0,-58,0]],'hall door':[[0,-54,0],[0,-44,0]],'hall aisle':[[0,-46,0],[0,-32,0]],'hall side':[[0,-46,0],[13.4,-46,0],[19,-46.2,0]],'quay':[[0,-54,0],[36,-52.5,0],[52,-48.8,0]],'court door':[[13.5,-46,0],[13.5,-19.5,0]],...Object.fromEntries(bridges.map(b=>{const l=Math.hypot(b.q[0]-b.p[0],b.q[1]-b.p[1]),at=(m,z)=>[b.p[0]+(b.q[0]-b.p[0])*m/l,b.p[1]+(b.q[1]-b.p[1])*m/l,z];return ['bridge to '+b.to,[b.p,at(b.a,b.p[2]),at(l-b.c,b.q[2]),b.q]]})),
   ...Object.fromEntries([['Residence, the stair to the beds',[[0,-9,0],[0,-7,.3],[0,-4.1,.3],[-5.95,-3.9,.3],[-5.95,-2.6,.3],[-5.95,2.4,3.6],[-5.95,3.6,3.6],[-9,3.6,3.6],[-10.2,0,3.6]]],['Residence, the lounge',[[0,-4,.3],[8,-3.9,.3],[8,-.6,.3],[12.2,.5,.3],[16,.5,.3]]],['Residence, the loggia',[[0,-4,.3],[0,4,.3],[0,6,.3],[0,7,.05]]]].map(([n,l])=>[n,l.map(([x,y,z])=>[isles.rowan.at[0]+.85*x,isles.rowan.at[1]+10.5+.85*y,-2.5+.85*z])])),
}).map(([n,l])=>[n,l.map(p=>p.map(v=>v*UNIT))]))
  for(const set of ['dining','assembly']){
   const solids=one.solids.filter(s=>(!s.set||s.set===set))
   assert(one.places.some(p=>p.set===set),'no furniture for '+set)
   for(const [n,line] of Object.entries(ways)){const stop=walk(one,solids,line);assert(!stop,`${set}: ${n} ${stop}`)}
  }
  // Every room, floor, terrace and garden is reached on foot from the causeway, with its doors open.
  let places_n=0
  {const set=(o,l)=>l.map(([n,...p])=>[n,p.map((v,k)=>(v+o[k])*UNIT)]),places=[
    ...set([0,0,0],[['the hall',0,-40,0],['the court',0,-14,0],['the steps of the pool',0,-9.3,-.6],['the foot of the steps',0,-7.85,-1.19],['the round garden',-55,-27,0],['the quay',52,-48.8,0],['the skywalk',26.3,31.4,5.6],['the Meridian, above',10.4,31.4,5.6],['the court of the faculty',-72,76,4],...['rowan','briar','wren','lark'].map(k=>['the garden of '+k,isles[k].at[0],isles[k].at[1]-2,-2.5])]),
    ...set([-45,4,0],[['Ember, the great ring',2,-4.9,.2],['Ember, the gallery',-14.5,-5,.9],['Ember, a room below',-18,-5,.9],['Ember, the upper gallery',-14.5,-5,5.2],['Ember, a room above',-18,-5,5.2],['Ember, the north arm',5,12,5.2],['Ember, the south wing',10.4,-17.8,0],['Ember, the small court',-4,16.4,0],['Ember, the range in the north',4,22.2,0]]),
    ...set([50,4,0],[['the Archive, the top terrace',2,0,3],['the Archive, the roof deck',-8,-13,6.7],['the Archive, the tower',-14,13,5.6],['the library',10,0,3],['the library, the gallery',5.2,5,6.7],['the library, the upper gallery',5.2,5,10.1],['the library, the upper gallery in the east',14.8,5,10.1]]),
    ...set([55,-33,0],[['the glasshouse',0,-9.5,0],['the glasshouse, north',0,9.5,0],['the glasshouse, a corner house',8.6,12,0],['the glasshouse, across from it',-8.6,-12,0]]),
    ...set([...isles.workshop.at,isles.workshop.z],[['the workshop',-13,0,0],['the hall of the colossus',18,0,0],['the workshop, the first floor',-12,0,4.4],['the workshop, the loft',-9,0,8.8],['the north walkway',10,8.4,4.4],['the south walkway',10,-8.4,4.4],['the dock',42,0,0]]),
    ...set([...isles.beasts.at,isles.beasts.z],[['the lodge',7,-11,0],['the deck of the lodge',1,-11,4.64],['the jetty',-14.4,-13,.5],['the perches',30,1,0],['the landing green',25,17,.05],['the warren',-18,11,0],['the tortoise',0,5,0],['the north shore',4,37,0]]),
    ...set([...isles.swamp.at,isles.swamp.z],[['the hut in the swamp',14,9,.16],['the boards in the west',-26.6,3.6,.16],['the glowing grove',-21,-11,.1],['the north boards',-4,31,.16]]),
    ...set([...isles.frost.at,isles.frost.z],[['the frozen pond',15,-5,-.1],['the cave of ice',-9,-25.6,-.3],['the arch of ice',9,20,.25]]),
    ...set([...isles.forest.at,isles.forest.z],[['the hollow tree',17,6,0],['the glade',-12,-6,0],['the den',-22,20,0],['the east of the forest',29,2,0]]),
    ...set([...isles.meadow.at,isles.meadow.z],[['the great oak',-17,8,4.1],['the spring',-31,-16,0],['the byre',12,-13,.04],['the hill of the nest',25,12.5,1.95],['the ruin',0,24,1.4]]),
    ...set([...isles.volcano.at,isles.volcano.z],[['the caves',20,-25,0],['the place of the phoenix',-13,-25.6,0],['beyond the arch',6,-27.5,.4],['the rim of the volcano',9.8,-.6,14.4]])]
   for(const set of ['dining','assembly']){const f=flood(one,one.solids.filter(s=>!s.set||s.set===set),[0,-60*UNIT,0],{sea:-9.2});for(const [n,p] of places)assert(f.reached(...p,1.6),`${set}: nobody can walk to ${n}`);places_n=places.length
    // Who steps off the boards into the swamp walks out of it again.
    const [X,Y]=isles.swamp.at,wet=[];for(let x=-24;x<=24;x+=1.5)for(let y=-22;y<=22;y+=1.5){const p=[(X+x)*UNIT,(Y+y)*UNIT],z=one.land.height(...p);if(z<(isles.swamp.z-.7)*UNIT&&f.free(...p,z))wet.push([...p,z])}
    assert(wet.length>60,'the swamp has no water');for(const p of wet)assert(f.reached(...p,.9),`${set}: nobody gets out of the swamp at ${p.map(v=>v.toFixed(1))}`)
    assert(!f.reached(0,0,9*UNIT),'a place in the air was reached')}
   // It does find a way that is shut: with no floor in the library nobody gets in.
   const lib=one.solids.filter(s=>!s.set||s.set==='dining').filter(s=>!(Math.hypot(s.at[0]-60*UNIT,s.at[1]-5.5*UNIT)<2&&s.size[1]>30*UNIT));assert(!flood(one,lib,[0,-60*UNIT,0],{sea:-8}).reached(60*UNIT,4*UNIT,3*UNIT,1.6),'a library with no floor was not found')}
  // The walk itself finds what it should: a rail put across a sloping bridge, and a bridge with no floor.
  {const q=bridges[0],name='bridge to '+q.to,m=ways[name][1].map((v,k)=>(v+ways[name][2][k])/2),near=s=>Math.hypot(s.at[0]-m[0],s.at[1]-m[1])<1.5*UNIT&&s.pitch,deck=one.solids.find(s=>near(s)&&s.size[0]>3);assert(deck,'no sloping deck at the middle of the '+name)
   const rail={...deck,at:[deck.at[0],deck.at[1],deck.at[2]+1],size:[.4,deck.size[1],2.4]};assert.match(String(walk(one,[...one.solids,rail],ways[name])),/blocked/,'a rail along the middle of a sloping bridge was not found')
   assert.match(String(walk(one,one.solids.filter(s=>s!==deck),ways[name])),/no ground/,'a bridge with no deck was not found')}
  // Relief is lit the right way up: the maps have green up, so the bitangent that glTF makes of a tangent points up the picture.
  // Every mapped material of every module is looked at; one that fails is named.
  {const bad=[];let seen=0;for(const [name,module] of one.modules)for(const [m,part] of module.parts){if(!materials[m].map||!part.idx.length)continue
   let right=0,wrong=0;const p=G.compact(part),t=G.tangents(p),V=(a,i)=>[a[i*3],a[i*3+1],a[i*3+2]]
   for(let i=0;i<p.idx.length;i+=3){const [a,b,c]=[p.idx[i],p.idx[i+1],p.idx[i+2]],e=V(p.pos,b).map((v,k)=>v-p.pos[a*3+k]),f=V(p.pos,c).map((v,k)=>v-p.pos[a*3+k]),u=q=>[p.uv[q*2]-p.uv[a*2],p.uv[q*2+1]-p.uv[a*2+1]],[u1,v1]=u(b),[u2,v2]=u(c),d=u1*v2-u2*v1;if(Math.abs(d)<1e-9)continue
    const up=e.map((v,k)=>-(f[k]*u1-v*u2)/d),l=Math.hypot(...up);for(const j of [a,b,c]){const N=V(p.nor,j),T=[t[j*4],t[j*4+1],t[j*4+2]],w=t[j*4+3],B=[N[1]*T[2]-N[2]*T[1],N[2]*T[0]-N[0]*T[2],N[0]*T[1]-N[1]*T[0]],s=w*(B[0]*up[0]+B[1]*up[1]+B[2]*up[2])/l;if(s>.5)right++;else if(s<-.5)wrong++}}
   seen+=right+wrong;if(wrong>(right+wrong)*.01)bad.push([wrong/(right+wrong),`${name}, ${m}: ${wrong} of ${wrong+right} corners`])}
   bad.sort((a,b)=>b[0]-a[0]);assert(seen>1e6&&!bad.length,`relief is lit upside down in ${bad.length} parts:\n${bad.slice(0,20).map(q=>q[1]).join('\n')}`)}
  // No faces that flicker (audit.cjs names them) and no cloth that the wind would tear.
  assert.equal(A.tears(one),0,'corners of a banner with two normals: the wind tears them')
  let most=0,behind=0
  for(const set of ['dining','assembly']){const f=A.fights(A.gather(one,set)),area=f.reduce((s,r)=>s+r[1].area,0);most=Math.max(most,area);assert(area<1,`${set}: ${area.toFixed(2)} m2 of faces fight, first ${f[0]?.[0]} at ${f[0]?.[1].at.map(v=>v.toFixed(1))}`)}
  const seen=A.holes(A.gather(one,'dining'),one.land);behind=seen.reduce((s,r)=>s+r[1].area,0);assert(behind<8*UNIT*UNIT,`${behind.toFixed(1)} m2 of faces are seen from behind, first ${seen[0]?.[0]} at ${seen[0]?.[1].at.map(v=>v.toFixed(1))}`)
  console.log(`collegium: ${one.modules.size} modules valid and the same twice, ${Object.keys(ways).length} ways and ${places_n} places reached on foot in both settings of the hall, ${most.toFixed(2)} m2 of faces in one plane, ${behind.toFixed(1)} m2 seen from behind, no cloth that tears`)
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e.message);process.exit(1)})
