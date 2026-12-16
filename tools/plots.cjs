// The editor can contain several buildings. Keep the original cell addresses
// in every plan so a split, a bridge and undo never rebase a painted detail.
const {prepare,regions,compile,solve,has,heightAt}=require('./plan.cjs')
const {bridgeAt}=require('./bridge.cjs')
function partition(input){
 const recipe=prepare(input)
 const union=recipe.rows.map((row,y)=>[...row].map((c,x)=>bridgeAt(recipe,x,y)?'#':c).join(''))
 const groups=regions(union)
 if(groups.length<2)return {recipe,plans:[recipe]}
 if(groups.length>48)throw Error('Use at most 48 separate buildings on this grid.')
 const owners=new Map()
 groups.forEach((cells,i)=>cells.forEach(p=>owners.set(p.join(),i)))
 const plans=groups.map((cells,i)=>{
  const owns=(x,y)=>owners.get(x+','+y)===i
  const floors=Math.max(...cells.map(p=>heightAt(recipe,...p)))
  const p={...recipe,floors,rows:recipe.rows.map((row,y)=>[...row].map((c,x)=>owns(x,y)?c:'.').join(''))}
  // A portal belongs to the original layout node. Detached drawings open
  // as a new site and acquire ports only when connected in that site.
  if(p.ports||p.abutments){p.ports=[];p.abutments=[]}
  if(floors===1)p.jetty=0
  if(p.stair!=='auto'&&Array.isArray(p.stair)&&!owns(...p.stair))p.stair='auto'
  for(const field of ['bays','hearths','doorStyles','jetties','turrets','dormers','gables','roofStyles','bridges']){
   p[field]=recipe[field].filter(item=>{
    const pos=['bridges','roofStyles'].includes(field)?item?.at:item
    const k=field==='bays'||field==='hearths'?1:0
    if(!Array.isArray(pos)||!owners.has(pos[k]+','+pos[k+1]))throw Error('Check the occupied square for '+field+'.')
    return owns(pos[k],pos[k+1])
   })
  }
  if(p.stone&&floors!==recipe.floors){
   p.rooms=Object.fromEntries(Object.entries(p.rooms).filter(([f])=>+f<floors))
   p.turretRooms=Object.fromEntries(Object.entries(p.turretRooms).filter(([key])=>+key.split(':')[1]<floors))
  }
  return p
 })
 return {recipe,plans}
}
function plots(input,build=compile){
 const {recipe,plans}=partition(input)
 const buildings=plans.map((p,i)=>{
  try{return build(p)}
  catch(e){
   if(plans.length===1)throw e
   const y=p.rows.findIndex(row=>/[^.]/.test(row)),x=p.rows[y].search(/[^.]/)
   throw Error('Building '+(i+1)+' at ('+x+', '+y+') · '+e.message)
  }
 })
 return {recipe,buildings}
}
const solvePlots=input=>plots(input,solve)
// Assemble only the draw list. Selection, walking, room data and animation
// stay with the active building. Generated mesh keys are local to a build.
function preview(buildings,active){
 if(buildings.length===1)return active
 const surfaces={},plan=[],components=[],paving=new Set()
 for(const [index,b] of buildings.entries()){
  const prefix=b===active?'':'Lot'+index+'_'
  for(const [key,m] of Object.entries(b.surfaces))surfaces[prefix+key]=m
  for(const [i,part] of b.plan.entries()){
   const [layer,key,x,y,z,turn]=part
   if(layer==='Street'&&key==='Setts'){
    const pos=x+','+y
    if(paving.has(pos)||buildings.some(q=>has(q.recipe.rows,x/2,-y/2-1)))continue
    paving.add(pos)
   }
   plan.push([layer,b.surfaces[key]?prefix+key:key,x,y,z,turn])
   const c=b.components[i]
   components.push(b===active?c:{...c,id:index+':'+c.id})
  }
 }
 return {recipe:active.recipe,plan,components,surfaces}
}
// Use a fixed order on disk, independent of the inspector selection.
function compileDrawing(input){
 if(input?.kind==='campus')return compile(input)
 const {buildings,recipe}=plots(input)
 if(buildings.length===1)return buildings[0]
 return {...preview(buildings,buildings[0]),recipe,
  drawings:buildings.map(d=>({cells:d.cells,recipe:d.recipe,doors:d.doors.map(({x,y,side})=>[x,y,side])}))}
}
module.exports={partition,plots,solvePlots,preview,compileDrawing}
