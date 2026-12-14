// Glass has two front-facing sides so identical meshes work with face culling
// in Blender, glTF and the editor. Each side is drawn once, even in alpha mode.
function paneFace(g,points,mode,edge=false){
 if(mode==='open')return
 const clear=mode==='clear',opaque=mode==='lit'
 const mat=clear?'ClearGlass':(edge?'Amber':'Honey')+(opaque?'':'Glass')
 const color=clear?'c0e1f7':edge?'ec8737':'ffd079'
 g.face(points,mat,color)
 g.face(points.slice().reverse(),mat,color)
}
module.exports={paneFace}
