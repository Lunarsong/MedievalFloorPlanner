// Exercise the actual offline roof selector, diagram, inheritance and undo.
const assert=require('node:assert/strict')
const {resolve}=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
;(async()=>{
 require('node:fs').mkdirSync('tmp',{recursive:true})
 const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1440,height:960},offline:true})
  p.setDefaultTimeout(90000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
  await p.goto(pathToFileURL(resolve('Plan.html')).href+'#refectory')
  await p.waitForSelector('#export:enabled')
  await p.click('#editStyle')
  const read=()=>p.evaluate(()=>MedievalFloorPlanner.read())
  assert.equal((await read()).ridgeWidth,112)
  await p.locator('#ridgeWidth').press('End')
  assert.equal((await read()).ridgeWidth,180)
  assert.equal((await read()).trimWidth,41)
  await p.click('#undo')
  assert.equal((await read()).ridgeWidth,112)
  await p.evaluate(recipe=>MedievalFloorPlanner.apply(recipe),require('../examples/plans/Sunlark.json'))
  await p.click('#editStyle')
  await p.locator('#ridgeMap').scrollIntoViewIfNeeded()
  const line=p.locator('#ridgeMap [data-ridge]').first()
  const key=await line.getAttribute('data-ridge')
  assert(key.startsWith('Ridge/'))
  // A straight SVG line has zero bounding width or height. Hit its stroke
  // away from the central junction, exactly as a pointer would.
  const point=await line.locator('path').last().evaluate(path=>{
   const {x,y}=path.getPointAtLength(path.getTotalLength()*.23).matrixTransform(path.getScreenCTM())
   return {x,y}
  })
  await p.mouse.click(point.x,point.y)
  assert.equal(await p.inputValue('#ridgeTarget'),key)
  await p.selectOption('#trim','hewn')
  await p.locator('#ridgeWidth').press('End')
  const doc=await read()
  assert.deepEqual(doc.overrides[key],{trim:'hewn',ridgeWidth:180})
  await p.screenshot({path:'tmp/RidgeInspector.png'})
  await p.click('#resetRidge')
  assert(!(await read()).overrides[key])
  assert.deepEqual(errors,[])
  console.log('Ridge width, map picking, local finish, undo and inheritance passed.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
