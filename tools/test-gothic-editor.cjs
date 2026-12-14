// Exercise actual controls under file:// with all network requests blocked.
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
const {chromium}=require(resolve(process.env.DEPS||'node_modules','playwright'))
const fs=require('node:fs')
;(async()=>{
 fs.mkdirSync('tmp',{recursive:true})
 const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1450,height:930},offline:true})
  const url=pathToFileURL(resolve('Plan.html')).href
  p.setDefaultTimeout(90000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,320))})
  await p.goto(url+'#starspire')
  const ready=()=>p.waitForSelector('#export:enabled')
  const read=()=>p.evaluate(()=>Alderwick.read())
  await ready()
  const base=await read()
  assert.deepEqual(base,require('../examples/buildings/Starspire.json'))
  assert(await p.locator('#gallery [value=E]').isDisabled())
  for(const [key,value] of Object.entries({cluster:'pair',apex:'west',portal:'plain',vault:'rib',gallery:'N'})){
   await p.selectOption('#'+key,value)
   await ready()
   assert.equal((await read())[key],value)
  }
  await p.click('#undo')
  assert.equal((await read()).gallery,'S')
  await p.click('#redo')
  assert.equal((await read()).gallery,'N')
  await p.click('#seeGallery')
  await p.waitForFunction(()=>Alderwick.position()?.h===15&&Alderwick.position().y<4)
  await p.keyboard.press('Escape')
  await p.click('#seeVault')
  await p.waitForFunction(()=>Alderwick.position()?.pitch>.5)
  await p.keyboard.press('Escape')
  console.log('Starspire gallery, cluster, entrance, peak, vault, history and walking passed')
  const locations=require('./detail-views.json')
  for(const id of ['LibraryWing','LibraryReturn','LibraryOriel','GalleryLight','GalleryRail','GalleryHearth']){
   await p.goto(url+'?detail='+id)
   await p.waitForFunction(()=>!!window.Alderwick?.position())
   const [x,y,h]=locations[id][0],pose=await p.evaluate(()=>Alderwick.position())
   assert.deepEqual([pose.x,pose.y,pose.h],[x,-y,h])
   await p.locator('#stage').screenshot({path:'tmp/inspect-'+id+'.jpg',quality:94})
  }
  assert.deepEqual(errors,[])
  console.log('Six offline interior views passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
