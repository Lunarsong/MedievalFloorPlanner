// Flatten a planner export into one draw per material for the game editor.
// Keep all vertices, texture maps and tangent frames. The editor's mesh
// indices then refer to stable draws, even on instanced hall components.
const T=require('three'),fs=require('node:fs'),assert=require('node:assert/strict')
const path=require('node:path')
const [file,dir,plan]=process.argv.slice(2)
if(!file||!dir||fs.existsSync(dir))throw Error('Supply a planner GLB, an unused output directory and optionally its plan JSON.')
const name=path.basename(file,'.glb').replace(/[^a-zA-Z0-9_-]+/g,'_')
if(!name)throw Error('Give the GLB a name.')
const asset=(folder,ext)=>path.join(dir,'Assets',folder,name+ext)
const lamps=plan?require('./plan.cjs').compile(JSON.parse(fs.readFileSync(plan))).lamps||[]:[]
const b=fs.readFileSync(file),end=20+b.readUInt32LE(12)
const g=JSON.parse(b.subarray(20,end))
assert(b.toString('ascii',0,4)==='glTF'&&b.readUInt32LE(4)===2)
assert(!g.animations&&!g.skins&&g.buffers.length===1&&!g.buffers[0].uri)
const groups=new Map()
function read(i){
 const a=g.accessors[i],v=g.bufferViews[a.bufferView]
 const type={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[a.componentType]
 const components={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type]
 assert(type&&components&&!a.normalized&&!a.sparse&&(!v.byteStride||v.byteStride===components*type.BYTES_PER_ELEMENT))
 return new T.BufferAttribute(new type(b.buffer,end+8+(v.byteOffset||0)+(a.byteOffset||0),a.count*components).slice(),components)
}
function visit(i,parent){
 const n=g.nodes[i],m=new T.Object3D()
 if(n.translation)m.position.fromArray(n.translation)
 if(n.rotation)m.quaternion.fromArray(n.rotation)
 if(n.scale)m.scale.fromArray(n.scale)
 m.updateMatrix()
 if(n.matrix)m.matrix.fromArray(n.matrix)
 m.matrix.premultiply(parent)
 if(n.mesh!=null)for(const p of g.meshes[n.mesh].primitives){
  assert.equal(p.mode??4,4)
  assert(!p.targets&&p.indices!=null&&p.material!=null)
  assert(m.matrix.determinant()>0)
  const a=new T.BufferGeometry()
  for(const [name,id] of Object.entries(p.attributes))a.setAttribute(name.toLowerCase(),read(id))
  a.setIndex(read(p.indices))
  a.applyMatrix4(m.matrix)
  if(!groups.has(p.material))groups.set(p.material,[])
  groups.get(p.material).push(a)
 }
 for(const c of n.children||[])visit(c,m.matrix)
}
for(const root of g.scenes[g.scene].nodes)visit(root,new T.Matrix4())
const bufferViews=[],pieces=[],accessors=[],nodes=[],meshes=[]
let byteOffset=0
function write(buf,target){
 const index=bufferViews.push({buffer:0,byteOffset,byteLength:buf.length,target})-1
 const pad=Buffer.alloc((4-buf.length%4)%4)
 pieces.push(buf,pad)
 byteOffset+=buf.length+pad.length
 return index
}
for(const img of g.images||[]){
 assert(img.bufferView!=null)
 const v=g.bufferViews[img.bufferView],p=end+8+(v.byteOffset||0)
 img.bufferView=write(b.subarray(p,p+v.byteLength))
}
;(async()=>{
const {mergeGeometries}=await import(require('node:url').pathToFileURL(require.resolve('three/addons/utils/BufferGeometryUtils.js')))
let total=0
for(const [material,parts] of groups){
 const geo=mergeGeometries(parts)
 assert(geo)
 geo.computeBoundingBox()
 const attributes={}
 const store=(a,index,bounds)=>accessors.push({
  bufferView:write(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength),index?34963:34962),
  count:a.count,type:index?'SCALAR':'VEC'+a.itemSize,componentType:index?a.array instanceof Uint32Array?5125:5123:5126,
  ...(bounds?{min:bounds.min.toArray(),max:bounds.max.toArray()}:{})
 })-1
 for(const [k,a] of Object.entries(geo.attributes))attributes[k.toUpperCase()]=store(a,false,k==='position'?geo.boundingBox:null)
 const name=g.materials[material].name
 nodes.push({name,mesh:meshes.length})
 meshes.push({name,primitives:[{mode:4,attributes,indices:store(geo.index,true),material}]})
 assert.equal(geo.index.count,parts.reduce((n,p)=>n+p.index.count,0))
 total+=geo.index.count/3
}
const views=[]
for(const id of g.scenes[g.scene].nodes){
 const n=g.nodes[id]
 if(n.camera==null)continue
 const camera=g.cameras[n.camera]
 // Named stations from preview-capture are unparented perspective nodes.
 if(!camera.perspective||!n.translation||!n.rotation)continue
 const eye=new T.Vector3(...n.translation),forward=new T.Vector3(0,0,-1).applyQuaternion(new T.Quaternion(...n.rotation))
 eye.x*=-1;forward.x*=-1
 views.push({name:n.name,fovY:camera.perspective.yfov*180/Math.PI,aspect:camera.perspective.aspectRatio,
  look_at:{target:eye.addScaledVector(forward,10).toArray(),direction:forward.toArray(),distance:10}})
}
delete g.cameras
Object.assign(g,{nodes,meshes,accessors,bufferViews,buffers:[{byteLength:byteOffset}],scenes:[{nodes:nodes.map((_,i)=>i)}],scene:0})
const json=Buffer.from(JSON.stringify(g)),header=Buffer.from(b.subarray(0,20)),pad=Buffer.alloc((4-json.length%4)%4,32)
const binary=Buffer.from(b.subarray(end,end+8))
binary.writeUInt32LE(byteOffset,0)
const out=Buffer.concat([header,json,pad,binary,...pieces])
out.writeUInt32LE(out.length,8)
out.writeUInt32LE(json.length+pad.length,12)
console.log(total+' triangles, '+meshes.length+' draws')
const result=await require('gltf-validator').validateBytes(out)
assert(!result.issues.numErrors,JSON.stringify(result.issues.messages.slice(0,4)))
let scene=`[scene name="${name}" version=1]

[entity id="sun"]
Light.type = 0
Light.color = (1, 0.935, 0.86)
Light.intensity = 87000
Light.intensityUnit = Lux
Light.castsShadows = true
Light.castsLight = true
Light.cascadeCount = 4
Name.value = "Sun"
Transform.position = (0, 10, 0)
Transform.rotation = (0.35, 0.27, -0.1, 0.89)
Transform.scale = (1, 1, 1)

[entity id="sky"]
SkyEnvironment.NorthHeading = 180
SkyEnvironment.TimeOfDayHours = 9.75
SkyEnvironment.AnimateTimeOfDay = false
SkyEnvironment.AutoSunMoon = true
SkyEnvironment.SunLight = "sun"
SkyEnvironment.TimeOfDayDrivesSunLight = true
SkyEnvironment.IblIntensity = 1.25
SkyEnvironment.AmbientTintGround = (1.14, 1.08, 0.96)
Name.value = "Day"
Transform.position = (0, 0, 0)
Transform.rotation = (0, 0, 0, 1)
Transform.scale = (1, 1, 1)

`
for(let i=0;i<meshes.length;i++)scene+=`[entity id="part${i}"]
MeshRenderer.meshAsset = [path="Models/${name}.glb"]
MeshRenderer.meshId = ${i}
MeshRenderer.renderLayers = [0]
MeshRenderer.shadowCasting = On
MeshRenderer.receiveShadows = true
Name.value = "Part ${i}"
Transform.position = (0, 0, 0)
Transform.rotation = (0, 0, 0, 1)
Transform.scale = (1, 1, 1)

`
// This game importer mirrors glTF X. Use the same basis for lights.
// The daylight study uses a fixed exposure calibration for every plan.
for(const [i,[x,y,z,tone,power]] of lamps.entries())scene+=`[entity id="lamp${i}"]
Light.type = 1
Light.color = (${tone==='crystal'?'0.55, 0.86, 1':'1, 0.805, 0.552'})
Light.intensity = ${power*145000}
Light.intensityUnit = Lumen
Light.range = 16
Light.castsShadows = false
Light.castsLight = true
Name.value = "Lamp ${i}"
Transform.position = (${-x}, ${z}, ${-y})
Transform.rotation = (0, 0, 0, 1)
Transform.scale = (1, 1, 1)

`
fs.mkdirSync(dir)
for(const child of ['Models','Scenes'])fs.mkdirSync(path.join(dir,'Assets',child),{recursive:true})
if(views.length)fs.writeFileSync(path.join(dir,'Views.json'),JSON.stringify(views,null,2)+'\n')
fs.writeFileSync(asset('Models','.glb'),out)
fs.writeFileSync(asset('Scenes','.scene'),scene)
})().catch(e=>{console.error(e);process.exitCode=1})
