#!/usr/bin/env node
// JSON in, checked plans or portable assets out. Use "-" for a pipeline.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {spawnSync}=require('node:child_process')
const {compileDrawing}=require('./plots.cjs')
const {pipeline}=require('node:stream/promises')
// A campus can exceed V8's string limit even though each reusable part
// is small. Emit the same JSON object one mesh at a time, with backpressure.
function* fields(object,plan=false){
 yield '{'
 let comma=''
 for(const [key,value] of Object.entries(object)){
  if(value===undefined)continue
  yield comma+JSON.stringify(key)+':'
  if(plan&&key==='surfaces')yield* fields(value)
  else yield JSON.stringify(value)
  comma=','
 }
 yield '}'
}
function* document(doc){
 yield* fields(doc,true)
 yield '\n'
}
async function run(){
 const [file,out,...rest]=process.argv.slice(2)
 if(!file||file==='--help'||rest.length){
  console.log('node tools/compile.cjs input.json|- [--check|plan.json|house.glb|house.blend]')
  if(file!=='--help')process.exitCode=2
  return
 }
 const doc=compileDrawing(JSON.parse(fs.readFileSync(file==='-'?0:file,'utf8')))
 const {cells,folds,plan,doors,stairs,recipe}=doc
 const stats=doc.drawings?{ok:true,name:recipe.name,placements:plan.length,buildings:doc.drawings.length,
  squares:doc.drawings.reduce((n,d)=>n+d.cells.length,0),bridges:recipe.bridges.length,entranceBays:doc.drawings.flatMap(d=>d.doors)}:
  recipe.kind==='campus'||recipe.kind==='building'?{ok:true,name:recipe.name,placements:plan.length,...doc.stats}:{ok:true,name:recipe.name,squares:cells.length,floors:recipe.floors,placements:plan.length,bridges:recipe.bridges.length,stairwells:doc.flights.length+(doc.wells?.length||0),
   entranceBays:doors.map(({x,y,side})=>[x,y,side]),stair:stairs?[stairs.x,stairs.y,stairs.s]:null,
   dormers:recipe.dormers.length,stacks:doc.stacks.length,hearths:recipe.hearths.length,turrets:doc.turretRooms.length,roofs:doc.roofs.map(r=>({at:r.anchor||r.cells[0],level:r.level,...r.style})),valleys:folds.filter(f=>f.type==='valley'&&f.outer).length}
 if(recipe.stone&&!doc.drawings){
  stats.turrets+=doc.levels[0].core?.lookouts?.length||0
  stats.turretRooms=doc.decks?.filter(d=>d.lookout!=null).length||0
 }
 if(out==='--check'){console.log(JSON.stringify(stats));return}
 if(!out)return pipeline(document(doc),process.stdout)
 const ext=path.extname(out).toLowerCase()
 if(!['.json','.blend','.glb'].includes(ext))throw Error('Output must end in .json, .glb or .blend')
 if(file!=='-'&&path.resolve(file)===path.resolve(out))throw Error('Keep the source recipe separate from the compiled output.')
 fs.mkdirSync(path.dirname(out),{recursive:true})
 if(ext==='.json')await pipeline(document(doc),fs.createWriteStream(out))
 else{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'medieval-floor-planner-'))
  try{
   const src=path.join(tmp,'plan.json')
   await pipeline(document(doc),fs.createWriteStream(src))
   const blender=process.env.BLENDER||(process.platform==='darwin'?'/Applications/Blender.app/Contents/MacOS/Blender':'blender')
   const result=spawnSync(blender,['-b','--factory-startup','--python-exit-code','1','--python',path.join(__dirname,'plan-blender.py'),'--',src,path.resolve(out)],{encoding:'utf8',maxBuffer:16e6})
   if(result.error)throw result.error
   if(result.status!==0||!fs.existsSync(out))throw Error((result.stdout+'\n'+result.stderr).slice(-1800))
   if(ext==='.glb'){
    const bytes=fs.readFileSync(out)
    if(require('./tangents.cjs').repairTangents(bytes))fs.writeFileSync(out,bytes)
   }
  }finally{fs.rmSync(tmp,{recursive:true,force:true})}
 }
 console.log(JSON.stringify({...stats,path:out}))
}
run().catch(e=>{console.error(JSON.stringify({ok:false,error:e.message}));process.exitCode=1})
