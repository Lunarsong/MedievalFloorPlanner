// Drive the offline editor's ordinary import and export paths. View
// stations are authored in plan metres. Output cameras follow glTF.
const {chromium}=require('playwright'),fs=require('node:fs')
const {resolve,join,basename}=require('node:path'),{pathToFileURL}=require('node:url')
const T=require('three'),assert=require('node:assert/strict')
// Add cameras to the scene tree only. The original geometry, textures
// and instance transforms remain byte-for-byte in the binary chunk.
async function withCameras(orig,cameras){
 const chunkEnd=20+orig.readUInt32LE(12)
 const g=JSON.parse(orig.subarray(20,chunkEnd))
 g.cameras??=[]
 for(const {translation,rotation,fovY,aspectRatio,near,far,name,target,projection} of cameras){
  const c=new T.PerspectiveCamera(fovY,aspectRatio,near,far)
  c.position.fromArray(translation)
  c.quaternion.fromArray(rotation)
  assert(c.getWorldDirection(new T.Vector3()).distanceTo(new T.Vector3(...target).sub(c.position).normalize())<1e-6)
  assert(c.projectionMatrix.elements.every((e,i)=>Math.abs(projection[i]-e)<1e-6))
  const camera=g.cameras.push({type:'perspective',name,perspective:{aspectRatio,yfov:fovY*Math.PI/180,znear:near,zfar:far}})-1
  g.scenes[g.scene].nodes.push(g.nodes.push({name,camera,translation,rotation})-1)
 }
 const json=Buffer.from(JSON.stringify(g)),header=Buffer.from(orig.subarray(0,20)),pad=Buffer.alloc((4-json.length%4)%4,32)
 const bytes=Buffer.concat([header,json,pad,orig.subarray(chunkEnd)])
 bytes.writeUInt32LE(bytes.length,8)
 bytes.writeUInt32LE(json.length+pad.length,12)
 assert(orig.subarray(chunkEnd).equals(bytes.subarray(20+bytes.readUInt32LE(12))))
 const report=await require('gltf-validator').validateBytes(bytes)
 assert(!report.issues.numErrors,JSON.stringify(report.issues.messages.slice(0,4)))
 return bytes
}
async function capture(plan,stations,directory){
 if(!directory)throw Error('Usage: node tools/preview-capture.cjs plan.json views.json new-directory')
 const recipe=JSON.parse(fs.readFileSync(plan)),shots=JSON.parse(fs.readFileSync(stations))
 const name=basename(plan,'.json'),out=filename=>join(directory,filename)
 if(name.toLowerCase()==='cameras')throw Error('Choose a plan name other than Cameras.')
 if(!Object.keys(shots).length||Object.keys(shots).some(id=>!/^[-_a-z0-9]+$/i.test(id)))throw Error('Use named views with letters, numbers, underscores or dashes.')
 fs.mkdirSync(directory)
 const args=process.platform==='darwin'?['--use-gl=angle','--use-angle=metal']:[]
 const browser=await chromium.launch({channel:'chrome',args})
 try{
  const p=await browser.newPage({viewport:{width:2698,height:1203},offline:true})
  const errors=[],cameras=[]
  p.setDefaultTimeout(90000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(pathToFileURL(resolve(__dirname,'../Plan.html')).href)
  await p.waitForSelector('#export:enabled')
  const design=await p.evaluate(r=>MedievalFloorPlanner.apply(r),recipe)
  await p.waitForSelector('#export:enabled')
  await p.addStyleTag({content:'#stage > :not(canvas){visibility:hidden!important}'})
  for(const [id,shot] of Object.entries(shots)){
   const view=await p.evaluate(s=>MedievalFloorPlanner.inspect(s),shot)
   cameras.push({name:id,...view})
   await p.locator('#stage canvas').screenshot({path:out(id+'.png')})
   console.log(id,view.width,view.height,view.translation)
  }
  const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#export')])
  const bytes=await withCameras(fs.readFileSync(await dl.path()),cameras)
  fs.writeFileSync(out(name+'.glb'),bytes)
  if(errors.length)throw Error(errors.join('\n'))
  fs.writeFileSync(out(name+'.json'),JSON.stringify(design,null,2)+'\n')
  fs.writeFileSync(out('Cameras.json'),JSON.stringify({units:'metres',axes:'glTF, Y up, camera looking along local negative Z',rotation:'quaternion x, y, z, w',fovY:'vertical degrees',projection:'column-major',cameras},null,2)+'\n')
 }finally{await browser.close()}
}
capture(...process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1})
