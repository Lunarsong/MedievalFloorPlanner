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
// Cut the coloured pieces and lead lines from a single plane. Keep
// clear corners for a view out, with no second sheet behind the glass.
function leaded(g,points,mode,pattern,columns,tall=false){
 const [l,y,lo]=points[0],[r,,hi]=points[2]
 const w=(r-l)/columns
 const jewel=pattern==='ruby'?['a81b39','e94836','842741']:['0e439e','14b5c9','2c598e']
 const pane=(p,mat,tint)=>{
  const face=p.map(([x,z])=>[x,y,z])
  g.face(face,mat,tint)
  g.face(face.reverse(),mat,tint)
 }
 if(points.length>4)paneFace(g,points.slice(2),mode)
 for(let k=0;k<columns;k++){
  const x=l+(k+.5)*w,h=hi-lo
  const cell=(a,b,accent)=>{
   const mid=lo+h*(b+a)*.5
   const rim=(rx,rz)=>[[x,mid-rz],[x+rx,mid],[x,mid+rz],[x-rx,mid]]
   const A=w*.5,B=h*(b-a)*.5
   const outer=rim(A,B),edge=rim(A-.019,B-.031)
   // In a stacked light leave the field translucent. A slender lozenge
   // of colour sits inside the lead instead of filling the whole bay.
   const stacked=columns===3
   const eye=rim(A*.425,B*.46),heart=rim(A*.425-.014,B*.46-.026)
   const inner=rim(A*.63,B*.68)
   for(let i=0;i<4;i++){
    const j=(i+1)%4
    const band=(p,q,mat,tint)=>pane([p[i],p[j],q[j],q[i]],mat,tint)
    const corner=[x+(i<2?A:-A),mid+(i===1||i===2?B:-B)]
    paneFace(g,[outer[i],corner,outer[j]].map(([u,z])=>[u,y,z]),mode)
    band(outer,edge,'Metal','49382d')
    if(stacked)paneFace(g,[edge[i],edge[j],inner[j],inner[i]].map(([u,z])=>[u,y,z]),mode)
    band(stacked?inner:edge,eye,'JewelGlass',jewel[(i+accent)%3])
    band(eye,heart,'Metal','8a6231')
   }
   if(stacked)paneFace(g,heart.map(([u,z])=>[u,y,z]),mode,true)
   else{
    pane([heart[0],heart[1],heart[2]],'JewelGlass','f5a02c')
    pane([heart[2],heart[3],heart[0]],'JewelGlass','ffe185')
   }
  }
  if(columns===3){
   // Keep the tall nave windows in proportion. A short clerestory
   // or a stacked tower light still fits a single lozenge.
   const rows=tall?Math.max(1,Math.round(h/(4.5*w))):1
   for(let j=0;j<rows;j++)cell(j/rows,(j+1)/rows,k+j)
  }else{cell(0,.5,k);cell(.5,1,1-k)}
 }
}
module.exports={paneFace,leaded}
