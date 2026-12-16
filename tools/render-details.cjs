// Generate the cut-ins from the same recipes and camera stations as Plan.
const {execFileSync}=require('node:child_process')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const {families}=require('./components.cjs')
const mercer=require('../examples/plans/Mercer.json'),lantern=require('../examples/plans/Lantern.json')
const blk=process.env.BLENDER||(process.platform==='darwin'?'/Applications/Blender.app/Contents/MacOS/Blender':'blender')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'medieval-floor-planner-views-'))
const chosen=process.argv.slice(2)
function stage(r,shots,style=''){
 const keys=shots.filter(n=>!chosen.length||chosen.includes(n+style))
 if(!keys.length)return
 const blend=path.join(dir,'study.blend')
 execFileSync(process.execPath,[path.join(__dirname,'compile.cjs'),'-',blend],{input:JSON.stringify(r)})
 execFileSync(blk,['-b',blend,'--python-exit-code','1','--python',path.join(__dirname,'render-details.py')],
 {stdio:'inherit',env:{...process.env,FOLDER:style?dir:process.env.FOLDER||'previews',DETAILS:keys.join(',')}})
 if(style)for(const k of keys)fs.copyFileSync(path.join(dir,k+'.png'),path.join(process.env.FOLDER||'previews',k+style+'.png'))
}
try{
 const house=require('../examples/plans/Vesper.json'),concert=require('../examples/buildings/ConcertHall.json')
 const {studies,variant,gableShapes}=require('./frame-studies.cjs')
 stage(require('../examples/buildings/Dawngate.json'),['Dawngate'])
 stage(require('../examples/buildings/Starspire.json'),['Starspire','SouthGallery','StarVault','CarvedGate','TurretRoom','TurretArch','TurretCrown','NorthStep','NorthJoin','NorthWeb'])
 stage(require('../examples/buildings/Moonwatch.json'),['Moonwatch','ReadingNook','HerbRoom','StarChart'])
 stage(concert,['HighVault'])
 stage(require('../examples/buildings/Belfry.json'),['BellTower','Lantern','LibraryWing','LibraryReturn','LibraryOriel'])
 stage(require('../examples/buildings/Beacon.json'),['Beacon'])
 stage(require('../examples/buildings/Sentinel.json'),['Sentinel','GreatLight','StairCourt'])
 stage(require('../examples/buildings/Westwatch.json'),['Westwatch'])
 stage(require('../examples/buildings/Northwatch.json'),['Northwatch'])
 stage(house,['VesperHeel','VesperTurret'])
 stage(concert,['HallTruss','HallJoin','HallPorch','HallButtress'])
 for(const style of Object.keys(gableShapes))stage(variant(concert,'HallTruss',style),['HallTruss'],style)
 for(const style of Object.keys(studies)){
  stage(variant(house,'VesperTurret',style),['VesperTurret'],style)
  stage(variant(concert,'HallJoin',style),['HallJoin'],style)
 }
 stage({...mercer,...families.starfall,family:'starfall'},['Abutment','Newel','PostFoot','InsideGable','Rake'])
 stage(require('./fixtures/LanternReport.json'),['RoundLight','Swing'])
 stage(require('../examples/plans/Starfall.json'),['Saddles','GalleryLight','GalleryRail','GalleryHearth'])
 stage({...require('../examples/plans/Sunlark.json'),carving:'compass'},['CarvedRidge'])
 stage(require('../examples/plans/Sunlark.json'),['PlainRidge','GreatTimber','Rooflet','OrielRoof'])
 stage(lantern,['BayLight','Ridge','Valley'])
 const clear=structuredClone(lantern)
 clear.overrides['Oriel/1/2/7/S'].glazing='clear'
 stage(clear,['BayClear'])
}finally{fs.rmSync(dir,{recursive:true,force:true})}
