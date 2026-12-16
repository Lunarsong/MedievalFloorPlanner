// Retain port alignment by propagating each coordinate independently.
// A north/south link couples X and an east/west link couples Y.
function move(recipe,id,at){
 const r=structuredClone(recipe),byId=new Map(r.nodes.map(n=>[n.id,n]))
 for(let k=0;k<2;k++){
  const batch=new Set([id])
  for(const v of batch)for(const {from,to} of r.links){
   if(v!==from&&v!==to)continue
   if(byId.get(from).at[k]===byId.get(to).at[k])batch.add(v===from?to:from)
  }
  for(const v of batch)byId.get(v).at[k]=Math.round(at[k]/2)*2
 }
 return r
}
// Import a saved sheet through the same partition and spacing rules as
// the direct handoff from Building. Keep the single-plan format intact.
function importSheet(input){
 if(input?.kind==='campus')throw Error('Open a complete layout with Recipe. Import plan takes a building or drawing.')
 const {plots}=require('./plots.cjs')
 const {siteFromPlots,replaceDesign,layout}=require('./campus.cjs')
 const {ports,abutments,...drawing}=input||{}
 const {buildings}=plots(drawing)
 const {site,adjusted}=siteFromPlots(buildings)
 if(buildings.length===1)site.nodes=replaceDesign(site,'Building1',input).nodes
 const {blocks}=layout(site)
 return {nodes:site.nodes,adjusted,boxes:blocks.map(b=>({
  at:b.at.map((v,k)=>v+b.delta[k]),half:b.extent
 }))}
}
// Snap the anchor once. Snapping each plot separately could shift a
// neighbour a bay sideways and make the next bridge impossible.
function placement(recipe,p){
 return p.map((v,k)=>{
  const n=2*Math.round(v/2)
  if(recipe.nodes.some(b=>b.at[k]===n))return n
  return recipe.nodes.find(b=>Math.abs(b.at[k]-n)<=2)?.at[k]??n
 })
}
function addAt(recipe,at,sheet){
 const r=structuredClone(recipe)
 const prefix=sheet?'Building':'Tower'
 const batch=sheet?.nodes||[{type:'spire',levels:4,at:[0,0]}]
 let i=1,first
 for(const node of batch){
  while(r.nodes.some(n=>n.id===prefix+i))i++
  const id=prefix+i++
  first??=id
  r.nodes.push({...node,id,at:node.at.map((v,k)=>v+at[k])})
 }
 return {recipe:r,first}
}
module.exports={move,importSheet,placement,addAt}
