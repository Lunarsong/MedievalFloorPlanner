// Local Z-up parts, instanced at a rigid transform. Only like finishes
// share a mesh pool. Continuous fields use building-space anchors.
const {repeats}=require('./campus-uv.cjs')
const {kit}=require('./college.cjs')
function assembly(recipe,pool={}){
 let glazing,turretGlass
 const plan=[],surfaces={},components=[],decks=[],wells=[],rooms=[],lamps=[],K=kit(recipe,field=>field==='turretGlass'?turretGlass:glazing)
 const deck=(at,half,floor,oct=false,polygon)=>decks.push({at,half,floor,oct,...polygon&&{polygon}})
 // Different starting courses share the carved geometry. Only the UVs of
 // masonry or paving (and the paving tint) depend on the placement.
 const profiles=new Map()
 function shifted(name,make){
  if(!profiles.has(name))profiles.set(name,make())
  const m=profiles.get(name)
  const variant={...m,uvs:m.uvs.slice(),tints:m.tints.slice()}
  if(m.openings)Object.defineProperty(variant,'openings',{value:m.openings})
  return variant
 }
 let prefix
 function put(layer,name,x,y,z,a,make,offset=0,width){
  const kind=name.split('@')[0]
  if(typeof layer==='number')layer=(recipe.kind==='campus'?'Deck':'Floor')+layer
  const id=recipe.kind!=='campus'?require('./components.cjs').station(kind,layer,x,y,z,a):
   prefix+'/'+layer+'/'+kind+'/'+x+','+y+','+z+','+a
  glazing=recipe.overrides?.[id]?.glazing
  if(glazing)name+='@glass'+glazing
  if(kind==='Lookout'||name.includes('@stacked,')){
   turretGlass=recipe.overrides?.[id]?.turretGlass||recipe.turretGlass
   name+='@inlay'+turretGlass
  }
  // Keep the exact facet width even when the part label rounds it.
  const profile=width===undefined?name:name+'@width'+width
  // Keep the scale and slope of the planar UVs. Shift the origin of
  // each course along the wall and carry it through successive storeys.
  if(/^(CollegeEntry|Bay|Mural|Keep|Gallery|Gate|Ashlar|Lancet|Transept|Rose|Lookout)($|@)/.test(name)){
   const unit=repeats[K.C.rock],du=offset%unit,dv=z%unit
   name+='@uv'+du.toFixed(3)+','+dv
   if(!pool[name]){
    const m=shifted(profile,make)
    for(const [j,mat] of m.materials.entries())if(mat===K.C.rock){
      const [a,b,c]=m.faces[j].map(i=>m.verts[i])
      const front=(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0])
      const shift=front<0?-du:du
      m.uvs[j]=m.uvs[j].map(([u,v])=>[u+shift/unit,v+dv/unit])
     }
    pool[name]=m
   }
  }
  // A rigid transform moves the panel, but its paving stays on a single
  // grid across the stair cut, the polygon infills and the painted wing.
  if(['Span','Landing','WingFlags','Spandrel','Terrace','Loggia','OrielDeck','Apron','StairLanding'].includes(kind)){
   const unit=repeats.Flags,c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180)
   name+='@uv'+[x%unit,y%unit,a].map(v=>v.toFixed(5)).join(',')
   if(!pool[name]){
    const m=shifted(profile,make)
    for(const [j,mat] of m.materials.entries())if(mat==='Flags'){
     const p=m.faces[j].map(i=>m.verts[i])
     if(p.some(v=>Math.abs(v[2]-p[0][2])>1e-6))continue
     m.uvs[j]=p.map(([u,v])=>[(x%unit+c*u-s*v)/unit,(y%unit+s*u+c*v)/unit])
     m.tints[j]='ffeacc'
    }
    pool[name]=m
   }
  }
  surfaces[name]??=pool[name]??=make()
  plan.push([layer,name,x,y,z,a])
  components.push({id,layer,kind})
 }

 return {plan,surfaces,components,decks,wells,rooms,lamps,K,deck,put,group:id=>prefix=id}
}
module.exports={assembly}
