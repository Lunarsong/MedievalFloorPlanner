// Check linked designs with a real offline editor on each side of the handoff.
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const {chromium}=require(resolve(process.env.DEPS||'node_modules','playwright'))
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
 try{
  const ctx=await browser.newContext({viewport:{width:1512,height:1024}})
  ctx.setDefaultTimeout(90000)
  const errors=[]
  ctx.on('page',p=>p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,400))}))
  const site=await ctx.newPage()
  await site.goto(pathToFileURL(resolve('Academy.html')).href)
  await site.waitForSelector('#export:enabled')
  for(const [id,side] of [['Sentinel','S'],['West','S']]){
   if(id==='West')await site.selectOption('#preset','gloamkeep')
   await site.locator('[data-node="'+id+'"] .tile').click()
   const [tab]=await Promise.all([site.waitForEvent('popup'),site.click('#design')])
   await tab.waitForSelector('#export:enabled')
   const read=()=>tab.evaluate(()=>Alderwick.read())
   const original=await site.evaluate(id=>AlderwickCampus.design(id),id)
   assert.deepEqual(await read(),original)
   await tab.locator('#towerRules').scrollIntoViewIfNeeded()
   await tab.waitForTimeout(480)
   await tab.screenshot({path:'tmp/'+id+'Studio.png'})
   await tab.click('#walkTurret')
   await tab.waitForFunction(()=>Alderwick.position()?.h===0)
   await tab.keyboard.down('w')
   try{await tab.waitForFunction(()=>Alderwick.position().h>.24)}finally{await tab.keyboard.up('w')}
   await tab.keyboard.press('Escape')
   assert.equal(await tab.locator('#board polygon').count(),2)
   assert.equal(await tab.locator('#stairTurret option:disabled').count(),2)
   for(const [key,value] of Object.entries({towerShape:'round',towerWindows:'lancet',buttresses:'plain',stairTurret:side})){
    await tab.selectOption('#'+key,value)
    assert.equal((await read())[key],value)
    await tab.waitForSelector('#export:enabled')
   }
   await tab.click('#undo')
   assert.equal((await read()).stairTurret,original.stairTurret)
   await tab.click('#redo')
   const next=await read()
   await tab.click('#returnDesign')
   await site.waitForFunction(id=>AlderwickCampus.design(id).stairTurret==='S',id)
   assert.deepEqual(await site.evaluate(id=>AlderwickCampus.design(id),id),next)
   await tab.close()
   await site.click('#undo')
   assert.deepEqual(await site.evaluate(id=>AlderwickCampus.design(id),id),original)
   console.log(id,'tower controls, undo, redo, footprint and turret across layout passed')
  }
  await site.close()
  const tower=await ctx.newPage()
  for(const name of ['Sentinel','Westwatch','Northwatch']){
   await tower.goto(pathToFileURL(resolve('Plan.html')).href+'#'+name.toLowerCase())
   await tower.reload()
   await tower.waitForSelector('#export:enabled')
   assert.deepEqual(await tower.evaluate(()=>Alderwick.read()),require('../examples/buildings/'+name+'.json'))
   await tower.locator('#towerRules').scrollIntoViewIfNeeded()
   if(name==='Sentinel'){
    await tower.waitForTimeout(650)
    await tower.screenshot({path:(process.env.CAPTURES?'previews':'tmp')+'/SentinelPlan.png'})
   }
  }
  console.log('Freestanding presets match the exported recipes')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
