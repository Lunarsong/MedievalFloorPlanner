import {path} from './bend.cjs'
import {fireplaces} from './firelight.js'
import * as T from 'three'
import {lightRoomAt} from './room-lights.js'
import {walk} from './walk.cjs'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {bounds} from './bridge.cjs'
import {dirs,heightAt} from './plan.cjs'
import {assemble,instance,dispose,prepare,relief} from './surface.js'

export async function studio(stage,onPick){
 const renderer=new T.WebGLRenderer({canvas:stage.querySelector('canvas'),alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.setClearColor(0x000000,0)
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.1
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(33,1,.12,600),ortho=new T.OrthographicCamera(-1,1,1,-1,.1,600)
 const orbit=new OrbitControls(cam,renderer.domElement)
 orbit.maxPolarAngle=Math.PI*.492
 orbit.minDistance=.25
 ortho.up.set(0,0,-1);const top=new OrbitControls(ortho,renderer.domElement)
 top.enableRotate=false;top.enabled=false
 top.mouseButtons.LEFT=T.MOUSE.PAN;top.minZoom=.6;top.maxZoom=10
 const sky=new T.HemisphereLight(0xd9e8ff,0xbca987,1.66)
 const sun=new T.DirectionalLight(0xffe0af,4.27)
 sun.castShadow=true
 sun.shadow.mapSize.set(2048,2048)
 sun.shadow.bias=-.00008;sun.shadow.normalBias=.014
 // The cursor is a separate scene node. It can never get into a GLB.
 const cursor=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({
  color:0xffb34f,opacity:.29,transparent:true,depthWrite:false,depthTest:false,toneMapped:false
 }))
 const outline=new T.LineSegments(new T.EdgesGeometry(cursor.geometry),new T.LineBasicMaterial({
  color:0xffe297,transparent:true,depthTest:false,toneMapped:false
 }))
 cursor.add(outline);cursor.renderOrder=100;outline.renderOrder=101;cursor.visible=false;scene.add(cursor)
 function highlight(cell,tool,direction,dormer,spec){
  cursor.visible=!!(cell&&spec)
  if(!cursor.visible){paint();return}
  const {x,y,side}=cell,{floors}=spec
  let cx=2*x+1,cy=2*y+1,base=spec.storeyHeight*level
  cursor.scale.set(2,.095,2)
  if(tool==='bays'||tool==='roof'||tool==='jet'){
   const [u,v]=dirs[side],inset=dormer?(heightAt(spec,x,y)?1:-1):0
   cx+=u*(1-inset);cy+=v*(1-inset)
   const width=dormer?1.42:.21
   cursor.scale.set(u?width:1.97,dormer?1.89:2.79,v?width:1.97)
   const height=heightAt(spec,x,y)||heightAt(spec,x+u,y+v)
   if(dormer||tool==='roof'){
    base=spec.storeyHeight*height+(spec.loft&&height===floors?.95:0)+(dormer?.26:-.22)
    if(!dormer)cursor.scale.y=.68
   }
   if((tool==='roof'?height>1:level>0)&&assembly?.levels[1]){
    const e=assembly.levels[1].sides.get([x,y,side].join('/'))
    if(e?.offset){cx+=e.offset*u;cy+=e.offset*v}
   }
  }
  if(tool==='stair'){
   const [u,v]=dirs[direction];cx+=u;cy+=v
   cursor.scale.set(u?4:1.98,.19,v?4:1.98)
   base=spec.storeyHeight*Math.min(level,floors+(spec.loft?1:0)-2)
  }
  cursor.position.copy(world((grid.visible?gridChart:chart).map([cx,-cy,base+cursor.scale.y*.5])))
  cursor.material.color.set(tool==='erase'?0xf06a47:0xffb34f)
  paint()
 }
 const ground=new T.Mesh(new T.PlaneGeometry(280,280),new T.ShadowMaterial({opacity:.27,color:0x1b362f}))
 ground.rotation.x=-Math.PI/2;ground.position.y=-.32;ground.receiveShadow=true
 scene.add(ground,sky,sun,sun.target)
 const world=([x,y,z])=>new T.Vector3(x,z,-y)
 const fill=new T.PointLight(0xffcd90,0,5,2)
 scene.add(fill)
 let dormers=[],leaves=[],active,back=.63,look=[0,0],drag
 let chart,assembly
 let navigation,player,walkOpen,route,flues,effects,flameTimer
 const keys=new Set()
 const mobile=()=>mode==='walk'||mode==='fly'
 const eyeMode=()=>mode==='inside'||mobile()
 function resetWalk(location='entry'){
  player=navigation.spawn(location)
  const [x,y]=chart.map([player.x,-player.y])
  const [u,w]=chart.map([player.x-.4*Math.sin(player.yaw),-player.y+.4*Math.cos(player.yaw)])
  look=[Math.atan2(x-u,w-y),player.pitch]
  keys.clear()
  paint()
 }
 let moving=false,lastTick
 function step(now){
  if(!keys.size||!mobile()||document.querySelector('dialog[open]')){moving=false;keys.clear();return}
  const pressed=k=>Number(keys.has(k))
  const dt=Math.min(.095,(now-lastTick)/1000)
  lastTick=now
  const forward=pressed('w')+pressed('arrowup')-pressed('s')-pressed('arrowdown')
  const right=pressed('d')-pressed('a')
  look[0]+=dt*1.77*(pressed('arrowleft')-pressed('arrowright'))
  if(mode==='fly'){
   const delta=new T.Vector3(right,0,-forward).applyEuler(new T.Euler(look[1],look[0],0,'YXZ'))
   delta.y+=pressed('e')-pressed('q')
   cam.position.addScaledVector(delta.normalize(),dt*(keys.has('shift')?14:4.5))
   paint();requestAnimationFrame(step);return
  }
  const r=Math.cos(look[0]),s=Math.sin(look[0]),v=dt*2.35/Math.max(1,Math.hypot(forward,right))
  const [x,y]=chart.map([player.x,-player.y])
  const [u,w]=chart.map([x+v*(r*right-s*forward),y+v*(r*forward+s*right)],true)
  player=navigation.advance(player,u-player.x,-w-player.y,walkOpen)
  paint();requestAnimationFrame(step)
 }
 function press(key){
  keys.add(key)
  if(!moving){moving=true;lastTick=performance.now()-16;requestAnimationFrame(step)}
 }
 addEventListener('keydown',e=>{
  if(!mobile()||e.metaKey||e.altKey||e.ctrlKey||document.querySelector('dialog[open]')||e.target.matches('input,textarea'))return
  const k=e.key.toLowerCase()
  if(!(mode==='fly'&&['q','e','shift'].includes(k))&&!['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k))return
  e.preventDefault();press(k)
 })
 addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
 addEventListener('blur',()=>keys.clear())
 for(const el of stage.querySelectorAll('[data-step]')){
  el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);press(el.dataset.step)}
  el.onlostpointercapture=()=>keys.delete(el.dataset.step)
 }
 function sight(){
  if(mode==='fly'){
   cam.rotation.set(look[1],look[0],0,'YXZ');fill.position.copy(cam.position);return
  }
  if(mode==='walk'&&player){
   cam.position.copy(world(chart.map([player.x,-player.y,player.h+1.60])))
   cam.rotation.set(look[1],look[0],0,'YXZ')
   fill.position.copy(cam.position)
   return
  }
  if(!active||mode!=='inside')return
  const a=world(active.eye),b=world(active.target),dir=a.clone().sub(b).normalize()
  cam.position.copy(a).addScaledVector(dir,back)
  cam.lookAt(b);cam.rotateY(look[0]);cam.rotateX(look[1])
  fill.position.copy(cam.position).addScaledVector(dir,-.43)
 }
 const canvas=renderer.domElement
 // This overlay and the ray use the same chart and storey plane.
 // Capture the chart for a full stroke so a growing bend cannot pull
 // new squares out from under the mouse.
 const grid=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({
  color:0x245c59,transparent:true,opacity:.55,depthTest:false,depthWrite:false,toneMapped:false
 }))
 grid.renderOrder=95;grid.visible=false;scene.add(grid)
 const plane=new T.Plane(new T.Vector3(0,1,0)),gridRay=new T.Raycaster()
 let gridChart,gridKey,stroke
 function gridMode(recipe,enabled,floor,valid,fit=false){
  grid.visible=enabled
  if(building)building.visible=valid||!enabled
  if(!enabled){gridKey=null;cursor.visible=false;paint();return}
  if(stroke!=null)return
  const n=recipe.rows.length,alt=recipe.storeyHeight*floor+.028
  const key=JSON.stringify([recipe.rows,recipe.bridges,recipe.bend,recipe.bendAxis,recipe.storeyHeight,floor])
  if(gridKey!==key){
   gridKey=key
   gridChart=valid?chart:{map:p=>p}
   plane.constant=-alt
   const pts=[]
   const at=(x,y)=>world(gridChart.map([x,-y,alt]))
   for(let i=0;i<=n*2;i+=2)for(let j=0;j<n*2;j+=.5)
    pts.push(at(i,j),at(i,j+.5),at(j,i),at(j+.5,i))
   grid.geometry.dispose();grid.geometry=new T.BufferGeometry().setFromPoints(pts)
   grid.geometry.computeBoundingBox()
  }
  if(fit){
   const bounds=grid.geometry.boundingBox,mid=bounds.getCenter(new T.Vector3()),dim=bounds.getSize(new T.Vector3())
   const w=Math.max(dim.x/cam.aspect,dim.z)*1.27
   Object.assign(ortho,{top:w/2,bottom:-w/2,left:-w*cam.aspect/2,right:w*cam.aspect/2,zoom:1})
   ortho.position.copy(mid).y+=115;top.target.copy(mid);ortho.lookAt(mid);ortho.updateProjectionMatrix();top.update()
   orbit.target.copy(mid);cam.position.copy(mid).addScaledVector(new T.Vector3(.25,1,.45).normalize(),w*1.91)
   orbit.update()
  }
  paint()
 }
 function bindGrid(start,move,end,leave){
  function point(e){
   const b=canvas.getBoundingClientRect(),camera=mode==='plan'?ortho:cam
   gridRay.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},camera)
   const p=gridRay.ray.intersectPlane(plane,new T.Vector3())
   if(!p)return null
   const [x,y]=gridChart.map([p.x,-p.z],true)
   return [x/2,-y/2]
  }
  canvas.addEventListener('pointerdown',e=>{
   if(!grid.visible||e.altKey||e.shiftKey||e.button!==0||!e.isPrimary)return
   e.preventDefault();e.stopImmediatePropagation()
   stroke=e.pointerId;canvas.setPointerCapture(stroke);start(e,point(e))
  },true)
  canvas.addEventListener('pointermove',e=>{
   if(grid.visible&&(e.pointerId===stroke||!e.buttons))move(e,point(e))
  })
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,e=>{
   if(e.pointerId!==stroke)return
   stroke=null;end(e)
  },true)
  canvas.addEventListener('pointerleave',()=>{if(grid.visible&&!stroke)leave()})
 }
 // Instancing changes the render tree but never the logical placement.
 const ray=new T.Raycaster(),mark=new T.Group(),accent=new T.MeshBasicMaterial({
  color:0xffc355,transparent:true,opacity:.44,polygonOffset:true,polygonOffsetFactor:-2,
  polygonOffsetUnits:-2,depthWrite:false,toneMapped:false,side:T.DoubleSide
 })
 scene.add(mark)
 function idOf(mesh,i){
  if(mesh.isInstancedMesh)return mesh.userData.ids[i]
  for(let node=mesh;node;node=node.parent)if(node.userData.component)return node.userData.component
 }
 let picked='',pressAt
 function focus(){
  if(!mark.children.length)return false
  const bounds=new T.Box3().setFromObject(mark)
  const dir=cam.position.clone().sub(orbit.target).normalize()
  bounds.getCenter(orbit.target)
  const distance=Math.max(.65,bounds.getSize(new T.Vector3()).length()*.961/Math.min(cam.aspect,1)/Math.tan(cam.fov*Math.PI/360))
  cam.position.copy(orbit.target).addScaledVector(dir,distance)
  orbit.update();paint();return true
 }
 // Fit the active plan's actual summit. A different tower height, an
 // edited terrace or a leaning peak must not leave the camera behind.
 function focusCrown(){
  const box=new T.Box3(),keep=assembly.recipe.type==='keep'
  const parts=keep?/^(Citadel|Bartizan|Pavilion|Belfry)@/:/^(Cap|Zenith|Clock|Armillary|Louvre|Arcature|DrumLight)@/
  for(const [layer,key,x,y,z,turn] of assembly.plan){
   if(layer!=='Roof'||!parts.test(key))continue
   const a=turn*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
   for(const [u,v,h] of assembly.surfaces[key].verts)
    box.expandByPoint(world(chart.map([x+c*u-s*v,y+s*u+c*v,z+h])))
  }
  if(box.isEmpty())return
  const size=box.getSize(new T.Vector3())
  const distance=.55*size.z+.58*Math.max(size.y,size.x/cam.aspect)/Math.tan(cam.fov*Math.PI/360)
  box.getCenter(orbit.target)
  cam.position.copy(orbit.target).addScaledVector(new T.Vector3(.41,keep?.46:.081,1).normalize(),distance)
  orbit.update();paint()
 }
 // Prefer the free entrance to the end joined to a gallery. Work in
 // its own plane so a north or side gable also faces the camera.
 function focusFront(){
  const fronts=assembly.plan.filter(([,key])=>/^(Rose|Gatefront|Foregate)@/.test(key))
  if(!fronts.length)return
  const [,key,x,y,z,turn]=fronts.find(([,k])=>!k.includes(',linked'))||fronts[0]
  const a=turn*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
  const points=assembly.surfaces[key].verts
  let w=0,h=0
  for(const [u,,t] of points){w=Math.max(w,Math.abs(u));h=Math.max(h,t)}
  // The roof can overtop the pinnacles, especially in ashlar. Include
  // the crest at this gable without framing a taller wing behind it.
  for(const [layer,name,X,Y,Z,rot] of assembly.plan){
   if(layer!=='Roof'||!/^(Verge|Flashing|Canopy)/.test(name))continue
   const angle=rot*Math.PI/180,dx=Math.cos(angle),dy=Math.sin(angle)
   for(const [u,v,t] of assembly.surfaces[name].verts){
    if(Z+t-z<=h)continue
    const U=X-x+dx*u-dy*v,V=Y-y+dy*u+dx*v
    if(Math.abs(c*U+s*V)<=w+1&&Math.abs(s*U-c*V)<3)h=Z+t-z
   }
  }
  const target=world(chart.map([x,y,z+h*.493]))
  const front=world(chart.map([x+s+c*.23,y-c+s*.23,z+h*.493]))
  const distance=(assembly.gateApron?.beacon?13:4)+Math.max(h*.658,w*1.243/cam.aspect)/Math.tan(cam.fov*Math.PI/360)
  orbit.target.copy(target)
  cam.position.copy(target).addScaledVector(front.sub(target).normalize(),distance)
  orbit.update();paint()
 }
 function indicate(id){
  picked=id;mark.clear()
  if(id&&building){
   building.updateMatrixWorld(true)
   building.traverseVisible(mesh=>{
    if(!mesh.isMesh)return
    const i=mesh.isInstancedMesh?mesh.userData.ids.indexOf(id):0
    if(i<0||idOf(mesh,i)!==id)return
    const m=new T.Mesh(mesh.geometry,accent)
    m.matrixAutoUpdate=false
    if(mesh.isInstancedMesh)mesh.getMatrixAt(i,m.matrix)
    m.matrix.premultiply(mesh.matrixWorld)
    m.renderOrder=98;mark.add(m)
   })
  }
  paint()
 }
 canvas.addEventListener('pointerdown',e=>{
  pressAt=e.button===0&&e.isPrimary?e:null
 })
 canvas.addEventListener('pointercancel',()=>pressAt=null)
 canvas.addEventListener('pointerup',e=>{
  const p=pressAt;pressAt=null
  if(!building||!p||e.pointerId!==p.pointerId||Math.hypot(p.clientX-e.clientX,p.clientY-e.clientY)>4)return
  if(!stage.classList.contains('picking')&&!p.altKey)return
  const box=canvas.getBoundingClientRect(),camera=mode==='plan'?ortho:cam,meshes=[]
  building.traverseVisible(o=>{if(o.isMesh)meshes.push(o)})
  ray.near=camera.near
  ray.setFromCamera({x:2*(e.clientX-box.left)/box.width-1,y:1-2*(e.clientY-box.top)/box.height},camera)
  for(const hit of ray.intersectObjects(meshes,false)){
   const id=idOf(hit.object,hit.instanceId)
   if(id){onPick(id);return}
  }
  onPick('')
 })
 canvas.addEventListener('pointerdown',e=>{
  if(!eyeMode())return
  canvas.setPointerCapture(e.pointerId)
  drag=[e.clientX,e.clientY,...look]
 })
 canvas.addEventListener('pointermove',e=>{
  if(!drag||!eyeMode())return
  const speed=mobile()?-.005:.005
  look=[drag[2]+(e.clientX-drag[0])*speed,T.MathUtils.clamp(drag[3]+(e.clientY-drag[1])*speed,-1.38,1.38)]
  paint()
 })
 canvas.addEventListener('lostpointercapture',()=>drag=null)
 canvas.addEventListener('wheel',e=>{
  if(mode!=='inside')return
  e.preventDefault();back=T.MathUtils.clamp(back+e.deltaY*.002,-.39,1.44);paint()
 },{passive:false})
 const turretLights=[],pendantLights=[]
 let pendants=[]
 let dirty=false,building,lines,box,center,size,span=0,mode='orbit',level=0
 function paint(){
  if(dirty||(!building&&!grid.visible))return
  dirty=true
  requestAnimationFrame(()=>{
   dirty=false
   sight();cam.near=eyeMode()?.022:T.MathUtils.clamp(orbit.getDistance()*.013,.03,.48)
   cam.updateProjectionMatrix()
   // One light per turret follows the active floor even on tall stacks.
   for(const lamp of turretLights){
    const stack=lamp.userData.stack
    const f=eyeMode()?Math.floor(cam.position.y/5):stack.display
    lamp.position.y=5*T.MathUtils.clamp(f,stack.first,stack.last)+2.82
   }
   if(pendantLights.length)lightRoomAt(pendantLights,pendants,
    eyeMode()&&[cam.position.x,-cam.position.z,cam.position.y])
   clearTimeout(flameTimer)
   if(mode==='walk'&&effects.tick(performance.now()*.001,cam)&&!matchMedia('(prefers-reduced-motion: reduce)').matches)flameTimer=setTimeout(paint,55)
   renderer.render(scene,mode==='plan'?ortho:cam)
  })
 }
 orbit.addEventListener('change',paint);top.addEventListener('change',paint)
 function frame(reset=false){
  const width=stage.clientWidth,h=stage.clientHeight
  if(!width||!h)return
  renderer.setSize(width,h,false)
  cam.aspect=width/h
  if(!building)return
  if(mode==='fly'){paint();return}
  if(mode==='walk'){if(reset)resetWalk(route);paint();return}
  if(mode==='inside'){back=.63;look=[0,0];paint();return}
  const painted=assembly.recipe.storybook
  const span=assembly.recipe.bridges?.[0]
  const start=span?span.axis==='X'?new T.Vector3(.23,.195,1):new T.Vector3(1,.195,.23):new T.Vector3(.66,painted?.36:.637,1)
  const dir=reset?start.normalize():cam.position.clone().sub(orbit.target).normalize()
  const flat=Math.max(size.x/cam.aspect,size.z)*1.49
  Object.assign(ortho,{left:-flat*cam.aspect/2,right:flat*cam.aspect/2,top:flat/2,bottom:-flat/2,zoom:1})
  ortho.position.copy(center).add(new T.Vector3(0,115,0))
  top.target.copy(center);ortho.lookAt(center);ortho.updateProjectionMatrix();top.update()
  const target=center.clone()
  if(mode==='cut')target.y=1.1+level*assembly.recipe.storeyHeight/2
  const scale=.5/Math.tan(T.MathUtils.degToRad(cam.fov/2))
  const distance=Math.max(Math.hypot(size.x,size.z)*1.08/cam.aspect,Math.hypot(size.x,size.z)*.52+size.y*.87)*scale*(painted?1.17:1.23)
  cam.position.copy(target).addScaledVector(dir,distance)
  orbit.target.copy(target);orbit.update()
  paint()
 }
 new ResizeObserver(()=>frame()).observe(stage)
 await prepare()
 function build(data,reset=false,drawing=data){
  // A finish edit should leave a first-person inspection in place.
  const layout=r=>JSON.stringify([r.type,r.rows,r.bridges,r.floors,r.storeyHeight,r.stair,r.loft,r.bays,r.jetty,r.jetties,r.hearths])
  if(reset||!assembly||layout(assembly.recipe)!==layout(data.recipe))player=null
  assembly=data;chart=path(data)
  const next=assemble(data.recipe.name,drawing)
  if(building){
   scene.remove(building,lines,flues);dispose(building)
   effects.dispose();flues.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
   lines.geometry.dispose();lines.material.dispose()
  }
  building=next
  box=new T.Box3().setFromObject(building)
  const old=center
  size=box.getSize(new T.Vector3());center=box.getCenter(new T.Vector3())
  span=Math.max(size.length()*.56,6)
  Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:.35,far:Math.max(92,span*3)})
  sun.shadow.camera.updateProjectionMatrix()
  sun.target.position.copy(center);sun.position.copy(center).add(new T.Vector3(20,27,16).setLength(Math.max(37,span*1.6)))
  dormers=data.views
  leaves=[]
  const pivots=new Map(dormers.flatMap(d=>d.hinges.map(h=>[h.leaf,{...h,edge:d.edge}])))
  building.traverse(obj=>{
   const h=pivots.get(obj.userData.part)
   if(h)leaves.push({obj,sign:h.sign,edge:h.edge})
  })
  navigation=walk(data)
  flues=new T.Group()
  effects=fireplaces(building,data.stacks)
  for(const st of data.stacks){
   for(const [j,hole] of st.passages.entries()){
    const path=hole.route.map(world),p=path[0],r=world(hole.to)
    r.y+=.08;path.push(r)
    const mat=new T.MeshBasicMaterial({color:[0xff9b40,0x55ffff,0xff79c6,0xb6eb45][j],depthTest:false,depthWrite:false,toneMapped:false,transparent:true})
    const mark=(geo,v)=>{
     const mesh=new T.Mesh(geo,mat);mesh.position.copy(v);mesh.renderOrder=103+j;flues.add(mesh)
     return mesh
    }
    for(let k=1;k<path.length;k++){
     const u=path[k-1],v=path[k]
     const delta=v.clone().sub(u)
     const tube=mark(new T.CylinderGeometry(.047,.047,delta.length(),7),u.clone().lerp(v,.5))
     tube.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize())
    }
    mark(new T.SphereGeometry(.143,10,7),p)
    mark(new T.ConeGeometry(.126,.276,9),r)
   }
  }
  scene.add(flues)
  instance(building)
  // Small local pools of light, capped for predictable shader cost.
  for(const {a,b,center:[cx,cy],style} of data.doors.slice(0,3)){
   const light=new T.PointLight(0xffa564,6,5,2)
   const t=style==='round'?.8025:.5
   light.position.set(cx-(b[0]-a[0])*t+(b[1]-a[1])*.322,2.38,-cy+(b[1]-a[1])*t+(b[0]-a[0])*.322)
   light.position.copy(world(chart.map([light.position.x,-light.position.z,light.position.y])))
   building.add(light)
  }
  for(const b of (data.recipe.bridges||[]).filter(b=>b.style!=='plain').slice(0,2)){
   const [x,y,u,v]=bounds(b)
   const light=new T.PointLight(0xffaf57,10,6,2)
   light.userData.room=b.floor
   const off=b.width%2?0:1
   light.position.copy(world(chart.map([x+u+(b.axis==='Y'?off:0),-y-v+(b.axis==='X'?off:0),data.recipe.storeyHeight*b.floor-1.04])))
   building.add(light)
  }
  if(data.doors.length)for(const level of [0,data.recipe.floors-1].filter((v,i,a)=>a.indexOf(v)===i)){
   const {a,b,center:[cx,cy]}=data.doors[level?data.doors.length-1:0]
   const light=new T.PointLight(0xffad59,4,7,2)
   light.userData.room=level
   light.position.set(cx-(b[1]-a[1])*.89,level*data.recipe.storeyHeight+1.79,-cy-(b[0]-a[0])*.89)
   light.position.copy(world(chart.map([light.position.x,-light.position.z,light.position.y])))
   building.add(light)
  }
  turretLights.length=0
  for(const q of data.levels[0].core?.lookouts||[]){
   const h=data.recipe.floors-1
   const light=new T.PointLight(data.recipe.stone==='ashlar'?0xffc885:0xbbe9ff,3,4.7,2)
   light.position.copy(world(chart.map([data.origin[0]+q.center[0],data.origin[1]+q.center[1],h*5+2.82])))
   light.userData.room=q.start
   light.userData.stack={first:q.start,last:h,display:h}
   turretLights.push(light)
   building.add(light)
  }
  pendantLights.length=0
  pendants=(data.lamps||[]).filter(a=>a[5]==='pendant').map(a=>chart.map(a))
  if(pendants.length){
   for(let i=0;i<Math.min(4,pendants.length);i++){
    const light=new T.PointLight(0xffc275,0,7.6)
    pendantLights.push(light)
    building.add(light)
   }
  }else if(data.lamps)for(const h of new Set(data.lamps.map(l=>Math.floor(l[2]/5)))){
   const light=new T.PointLight(0xffbf87,6,10,2)
   light.position.copy(world(chart.map([...data.origin,h*5+2.7])));light.userData.room=h
   building.add(light)
   if(h>=3)break
  }
  scene.add(building)
  const geo=new T.BufferGeometry(),points=[],colors=[]
  for(const {start,end,type} of data.folds)for(const [x,y,z] of [start,end]){
   points.push(x,z,-y)
   colors.push(...new T.Color({ridge:0xffee82,hip:0xffffe5,valley:0x2de5ed}[type]).toArray())
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  lines=new T.LineSegments(geo,new T.LineBasicMaterial({vertexColors:true,depthTest:false,toneMapped:false,transparent:true}))
  lines.renderOrder=99;scene.add(lines)
  if(old&&!reset&&!grid.visible&&mode!=='fly'){
   const shift=center.clone().sub(old)
   cam.position.add(shift);orbit.target.add(shift)
   ortho.position.add(shift);top.target.add(shift)
  }
  if(!grid.visible&&(reset||!old||old.distanceTo(center)>.4))frame(reset)
  paint()
 }
 function display(settings,refit=false){
  if(!building)return
  const {roof,street,seams,night}=settings
  const reset=mode!==settings.mode||level!==settings.level
  const exitInside=eyeMode()&&!['walk','inside','fly'].includes(settings.mode)
  mode=settings.mode;level=settings.level
  orbit.enabled=mode==='orbit'||mode==='cut';top.enabled=mode==='plan'
  active=dormers[settings.window%dormers.length]
  if(reset||settings.window!==display.current){look=[0,0];back=.63}
  if(reset&&mode==='fly'){
   const angles=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ')
   look=[angles.y,angles.x];keys.clear()
  }
  display.current=settings.window
  walkOpen=settings.doors
  if(mode==='walk'&&(reset||!player||route!==settings.location))resetWalk(settings.location)
  route=settings.location
  flues.visible=settings.flues&&!eyeMode()
  // Retain the inspection lens when changing materials in Fly mode.
  if(reset||mode!=='fly')cam.fov=mode==='fly'?62:mode==='walk'?74:mode==='inside'?68:33
  fill.intensity=mobile()?3.2:mode==='inside'?3.6:0
  for(const {obj,sign,edge} of leaves){
   obj.rotation.y=settings.open.has(edge)?sign*1.18:0
  }
  stage.classList.toggle('dusk',night)
  stage.classList.toggle('interior',eyeMode())
  sky.intensity=night?.73:!roof?2.7:1.79
  sky.color.set(night?0x8bafff:0xd9e8ff)
  sun.color.set(night?0xc4d3ff:0xffe0b9)
  sun.intensity=night?1.07:!roof?2.43:4.13
  relief(mode!=='plan'&&settings.pom!==false)
  lines.visible=roof&&seams
  for(const layer of building.children){
   const k=layer.userData.layer
   if(k==='Roof')layer.visible=roof
   if(k==='Street')layer.visible=street
   if(k?.startsWith('Floor'))layer.visible=roof||Number(k.slice(5))<=level
   if(layer.isPointLight){
    const {room,stack}=layer.userData
    if(stack)stack.display=roof?stack.last:level
    layer.visible=room==null||roof||room<=level
    layer.intensity=room!=null?(night?23:3):(night?15:5)
   }
   if(k?.startsWith('Floor'))for(const part of layer.children){
    if(/Door$/.test(part.userData.part)){
     if(!part.userData.pivot)part.userData.pivot=part.quaternion.clone()
     part.quaternion.copy(part.userData.pivot)
     if(settings.doors)part.rotateY(T.MathUtils.degToRad(part.userData.hinge?.swing??90))
    }
   }
  }
  if(reset||refit)frame(refit||exitInside)
  indicate(picked)
  paint()
 }
 // Cameras shared with the Blender detail plates use Z-up metres.
 function inspect([eye,target,lens],fovY){
  cam.position.copy(world(eye))
  cam.lookAt(world(target))
  const angles=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ')
  look=[angles.y,angles.x]
  cam.fov=fovY??2*Math.atan(18/(lens*Math.min(1.24,cam.aspect)))*180/Math.PI
  paint()
  if(fovY)return new Promise(resolve=>requestAnimationFrame(()=>resolve({
   width:canvas.width,height:canvas.height,translation:cam.position.toArray(),rotation:cam.quaternion.toArray(),
   target:world(target).toArray(),fovY:cam.fov,aspectRatio:cam.aspect,
   near:cam.near,far:cam.far,projection:cam.projectionMatrix.toArray()
  })))
 }
 return {build,display,frame,inspect,gridMode,bindGrid,indicate,focus,focusCrown,focusFront,showPick:show=>{mark.visible=show;paint()},highlight,resetWalk,position:()=>mode==='fly'?{x:cam.position.x,y:cam.position.z,h:cam.position.y,yaw:look[0],pitch:look[1]}:mode==='walk'?{x:player.x,y:player.y,h:player.h,yaw:look[0],pitch:look[1]}:null}
}
