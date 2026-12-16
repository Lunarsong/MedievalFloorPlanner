import * as T from 'three'
import {swept} from './surface.js'
import {kit} from './college.cjs'
import {bed} from './orchard.cjs'

// The foreground and distant orchard use the same seed, branches and pot.
// Only the foliage needs a second mesh. Its origin stays on the bed.
function grove(recipe){
 const cache=new Map(),K=kit(recipe)
 return key=>{
  if(!cache.has(key)){
   const [k,low]=key.split('@')[1].split(',')
   const tree=K.shape(g=>bed(g,K,Number(k),low==='true',true))
   cache.set(key,swept(key,tree).children.find(m=>m.material.name==='Pigment').geometry)
  }
  return cache.get(key)
 }
}

// A ceiling is concealed by its own roof. Keep even the smallest fixtures
// in cutaways, on roof removal and when inspecting a nearby room.
const contents=new Set(['LookoutCeiling','Vault','Bookcase','Globe','Desk','Bed','Bedside','TurretFit','Laboratory','Banquet','Chart'])
function schedule(batch,items,detail){
 // Three invokes the same hook for the sun's orthographic shadow pass.
 // Restore full geometry for it so moving the eye can't stale the shadow.
 batch.onBeforeRender=function(renderer,scene,camera,...rest){
  const auto=camera.isPerspectiveCamera&&detail.mode!=='full'
  const focal=auto?renderer.domElement.clientHeight*.5*camera.projectionMatrix.elements[5]:Infinity
  for(let i=0;i<items.length;i++){
   const item=items[i]
   let visible=item.layer.visible
   if(visible&&item.bound){
    const {center,radius}=item.bound
    const near=Math.max(0,center.distanceTo(camera.position)-radius)
    const limit=detail.mode==='fast'?24:12
    // Hysteresis keeps crowns and fittings stable while orbiting.
    if(auto)item.far=near>Math.max(24,focal/(item.tree?limit:limit*1.5))*(item.far ? .91 : 1.09)
    const far=auto&&item.far
    if(item.tree)this.setGeometryIdAt(i,far?item.coarse:item.full)
    else if(!detail.exposed&&far)visible=false
   }
   this.setVisibleAt(i,visible)
  }
  T.BatchedMesh.prototype.onBeforeRender.call(this,renderer,scene,camera,...rest)
 }
}

// Keep the logical floors, ownership and source geometry separate. Each
// material can draw across floors while each placement retains its own
// frustum test, pick ID, and (for transparent materials) depth sort.
export function batchLayout(root,recipe,detail){
 root.updateMatrixWorld(true)
 const bins=new Map(),foliage=grove(recipe)
 for(const layer of root.children){
  for(const block of layer.children){
   const kind=block.userData.part
   // One distance decision for the entire piece, including its hardware.
   const inside=contents.has(kind)?new T.Box3().setFromObject(block).getBoundingSphere(new T.Sphere()):null
   for(const part of block.children){
    const {geometry,material}=part
    if(!bins.has(material))bins.set(material,{meshes:new Set(),placements:[]})
    const bin=bins.get(material)
    bin.meshes.add(geometry)
    const tree=kind==='Orchard'&&material.name==='Pigment'?foliage(block.name):null
    if(tree)bin.meshes.add(tree)
    bin.placements.push({layer,geometry,tree,inside,matrix:part.matrixWorld,owner:block.userData.component})
   }
  }
  layer.clear()
 }
 for(const [material,{meshes,placements}] of bins){
  let vertices=0,indices=0
  for(const geo of meshes){
   vertices+=geo.attributes.position.count
   indices+=geo.index.count
  }
  const batch=new T.BatchedMesh(placements.length,vertices,indices,material)
  batch.castShadow=batch.receiveShadow=!material.transparent
  const ids=new Map()
  for(const geo of meshes)ids.set(geo,batch.addGeometry(geo))
  const items=[],owners=[]
  for(const {layer,geometry,tree,inside,matrix,owner} of placements){
   const full=ids.get(geometry),i=batch.addInstance(full)
   batch.setMatrixAt(i,matrix)
   const bound=tree?batch.getBoundingSphereAt(full,new T.Sphere()).applyMatrix4(matrix):inside
   items[i]={layer,full,bound,tree:!!tree,coarse:ids.get(tree)}
   owners[i]=owner
  }
  batch.userData.ids=owners
  schedule(batch,items,detail)
  root.add(batch)
 }
}
