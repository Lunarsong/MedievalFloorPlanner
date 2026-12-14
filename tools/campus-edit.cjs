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
module.exports={move}
