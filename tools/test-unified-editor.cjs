// Exercise both directions of the offline design handoff, including
// changes of footprint, saved room edits and a real browser GLB export.
const {resolve}=require('node:path'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict'),fs=require('node:fs')
const {chromium}=require(resolve(process.env.DEPS||'node_modules','playwright'))
const validator=require(resolve(process.env.DEPS||'node_modules','gltf-validator'))
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
 try{
  const ctx=await browser.newContext({viewport:{width:1460,height:940}})
  ctx.setDefaultTimeout(90000)
  const errors=[]
  ctx.on('page',tab=>tab.on('pageerror',e=>{console.log(e.message);errors.push(e.message)}))
  ctx.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  const p=await ctx.newPage()
  const open=async(p,target)=>{
   const [tab]=await Promise.all([p.waitForEvent('popup'),p.click(target)])
   await tab.waitForSelector('#export:enabled')
   return tab
  }
  const url=pathToFileURL(resolve('Plan.html')).href
  await p.goto(url+'#vesper')
  await p.waitForSelector('#export:enabled')
  const height=async(page,h)=>{
   await page.fill('#storeyHeight',String(h))
   await page.press('#storeyHeight','Tab')
   await page.waitForFunction(h=>Alderwick.read().storeyHeight===h,h)
   await page.waitForSelector('#export:enabled')
  }
  await height(p,5.6)
  const q=await open(p,'#placeDesign')
  const site=()=>q.evaluate(()=>AlderwickCampus.read())
  assert.equal((await site()).nodes[0].plan.storeyHeight,5.6)
  const w=await open(q,'#design')
  await height(w,5.2)
  await w.click('#returnDesign')
  await q.waitForFunction(()=>AlderwickCampus.read().nodes[0].plan.storeyHeight===5.2)
  await q.click('#undo')
  assert.equal((await site()).nodes[0].plan.storeyHeight,5.6)
  await w.close()
  await q.selectOption('#preset','vespercourt')
  await q.waitForFunction(()=>AlderwickCampus.read().nodes.length===5)
  await q.click('#focus')
  await q.waitForFunction(()=>!!AlderwickCampus.position())
  await q.close()
  console.log('Mixed site, height, apply to layout and undo passed')
  await p.goto(url+'#greathall')
  await p.reload()
  await p.waitForFunction(()=>window.Alderwick?.read().type==='hall')
  await p.waitForSelector('#export:enabled')
  for(const type of require('./masonry.cjs').types){
   await p.selectOption('#footprint',type)
   assert.equal(await p.evaluate(()=>Alderwick.read().type),type)
  }
  // The detailing menu keeps the footprint. Load the square tower starter
  // explicitly before checking its stair well and furniture.
  assert.equal(await p.evaluate(()=>Alderwick.read().rows.filter(r=>r.includes('#')).length),16)
  await p.selectOption('#preset',{label:'Spire'})
  await p.fill('#towerFloors','7')
  await p.press('#towerFloors','Tab')
  await p.selectOption('#roomFloor','6')
  await p.selectOption('#roomUse','library')
  await p.click('#inRoom')
  await p.waitForFunction(()=>Alderwick.position()?.h===30)
  await p.keyboard.press('Escape')
  await p.click('#whole')
  await p.evaluate(()=>Alderwick.select(Alderwick.compile(Alderwick.read()).components.find(c=>c.kind==='Bay').id))
  await p.selectOption('#local-glazing','clear')
  assert.equal(await p.evaluate(()=>Object.values(Alderwick.read().overrides)[0].glazing),'clear')
  const [file]=await Promise.all([p.waitForEvent('download'),p.click('#export')])
  const report=await validator.validateBytes(fs.readFileSync(await file.path()),{uri:'Spire.glb'})
  assert.equal(report.issues.numErrors+report.issues.numWarnings,0,JSON.stringify(report.issues.messages.slice(0,3)))
  await p.click('#editPlan')
  await p.fill('#towerFloors','12')
  await p.press('#towerFloors','Tab')
  await p.selectOption('#tallRise','A')
  await p.locator('#board').scrollIntoViewIfNeeded()
  const {x,y,width}=await p.locator('#board').boundingBox()
  const unit=width/(10*32+22)
  await p.mouse.click(x+unit*(8*32+35),y+unit*(4*32+35))
  await p.waitForFunction(()=>Alderwick.read().rows[4][8]==='A')
  await p.waitForSelector('#export:enabled')
  assert.deepEqual(await p.evaluate(()=>{
   const d=Alderwick.compile(Alderwick.read())
   return [d.outline,d.rooms.length,d.rooms[6].use,d.wells.length,d.plan.filter(x=>x[1].startsWith('WingFlags@')).length]
  }),['octagon',12,'library',1,10])
  await p.click('#undo')
  assert.equal(await p.evaluate(()=>Alderwick.compile(Alderwick.read()).outline),'octagon')
  assert.deepEqual(errors,[])
  console.log('All masonry types, floor 6, Piece controls, GLB and 12-storey brush passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
