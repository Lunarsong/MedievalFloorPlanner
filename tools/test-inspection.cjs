const {resolve}=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require(resolve(process.env.DEPS||'node_modules','playwright'))
const assert=require('node:assert/strict')
const views=require('./detail-views.json')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1300,height:896}})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())})
  for(const [view,[[x,y,h]]] of Object.entries(views)){
   await p.goto(pathToFileURL(resolve('Plan.html')).href+'?detail='+view)
   await p.waitForFunction(()=>window.Alderwick?.position(),null,{timeout:55000})
   const pose=await p.evaluate(()=>Alderwick.position())
   assert.deepEqual([pose.x,pose.y,pose.h],[x,-y,h])
   if(view==='Swing')assert.equal((await p.evaluate(()=>Alderwick.read())).bridges.length,2)
   if(view==='BayClear')assert.equal((await p.evaluate(()=>Alderwick.read())).overrides['Oriel/1/2/7/S'].glazing,'clear')
   if(view==='Newel')assert.equal((await p.evaluate(()=>Alderwick.read())).family,'starfall')
   await p.locator('#stage').screenshot({path:'tmp/live-'+view+'.jpg',quality:88})
   if(view==='HallJoin'||view==='VesperTurret'){
    const id=view==='HallJoin'?'Verge/1/4/2':'TurretRoom/1/7/2/E'
    if(view==='HallJoin'){
     await p.click('#editGable')
     assert.equal(await p.locator('#pieceName').textContent(),id)
     await p.click('#trussCrook')
     assert.equal(await p.evaluate(id=>Alderwick.read().overrides[id].gableWonk,id),96)
     await p.click('#trussSweep')
     assert.equal(await p.evaluate(id=>Alderwick.read().overrides[id].braceBend,id),24)
     await p.click('#trussReset')
     assert.equal(await p.evaluate(id=>Alderwick.read().overrides[id],id),undefined)
    }else await p.evaluate(id=>Alderwick.select(id),id)
    assert.match(await p.locator('#pieceHelp').textContent(),/tiers/)
    const before=await p.evaluate(()=>Alderwick.read())
    for(const [field,value] of [['braceBend',-24],['postBend',-8],['beamBend',8],['timberVariation',100],['girderWidth',32]]){
     await p.locator('#local-'+field).fill(String(value))
     const r=await p.evaluate(()=>Alderwick.read())
     assert.equal(r.overrides[id][field],value)
     assert.equal(r[field],before[field])
    }
    await p.click('#resetPiece')
    assert.equal((await p.evaluate(()=>Alderwick.read())).overrides[id],undefined)
   }
   console.log(view)
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
