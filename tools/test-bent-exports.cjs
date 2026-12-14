// Exercise Blender's tangent export at bends, rotated reveals and narrow mitres.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const validator=require(path.resolve(process.env.DEPS||'node_modules','gltf-validator'))
const {execFileSync}=require('node:child_process')
const tests=[
 require('../examples/buildings/Starspire.json'),
 {...require('../examples/buildings/ConcertHall.json'),ports:[],abutments:[],bend:20,bendAxis:'X',braceBend:24,postBend:8,beamBend:8,timberVariation:100,overrides:{'Verge/1/4/2':{gableWonk:100}}},
 require('../examples/buildings/Belfry.json'),
 require('../examples/buildings/Beacon.json'),
 {...require('../examples/plans/Vesper.json'),bend:-20,bendAxis:'Y',braceBend:-24,postBend:-8,beamBend:-8,postWidth:18},
 require('../examples/plans/Rowan.json'),
 require('../examples/plans/Tudor.json'),
 {...require('../examples/plans/Starfall.json'),bend:16,bendAxis:'X'},
 {...require('../examples/plans/Meridian.json'),bend:-15,bendAxis:'Y'},
 require('../examples/RowanBend.json'),
 {...require('../examples/plans/Tudor.json'),bend:-20,bendAxis:'Y',jetty:80,studWidth:8,postWidth:18,girderWidth:36,joistWidth:18,shutters:'closed'},
 {...require('../examples/plans/Acorn.json'),bend:17,bendAxis:'X'}
]
async function check(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'medieval-floor-planner-bends-'))
 try{
  for(const [i,recipe] of tests.entries()){
   const uri='Bend'+i+'.glb',file=path.join(dir,uri)
   execFileSync(process.execPath,[path.join(__dirname,'compile.cjs'),'-',file],{input:JSON.stringify(recipe)})
   const {issues}=await validator.validateBytes(new Uint8Array(fs.readFileSync(file)),{uri})
   assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues.messages.filter(m=>m.severity<2).slice(0,4)))
   console.log(recipe.name,'passed')
  }
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
check().catch(error=>{console.error(error);process.exitCode=1})
