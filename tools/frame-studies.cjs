// Use the same local overrides for the study photographs and their 3D links.
const studies={Swept:{postBend:8,braceBend:24,beamBend:8},Reverse:{postBend:-8,braceBend:-24,beamBend:-8}}
const gableShapes={Swept:{...studies.Swept,timberVariation:45,gableWonk:15},Crooked:{beamBend:-4,postBend:4,braceBend:13,timberVariation:92,gableWonk:96}}
const focus={HallTruss:'Verge/1/4/2',HallJoin:'Verge/1/4/2',VesperTurret:'TurretRoom/1/7/2/E'}
function variant(plan,key,style){
 const profiles=key==='HallTruss'?gableShapes:studies
 if(!Object.hasOwn(focus,key)||!Object.hasOwn(profiles,style))return plan
 const id=focus[key]
 return {...plan,overrides:{...plan.overrides,[id]:{...plan.overrides?.[id],...profiles[style]}}}
}
module.exports={studies,gableShapes,focus,variant}
