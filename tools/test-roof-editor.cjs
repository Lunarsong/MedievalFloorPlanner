const {resolve}=require('node:path')
const {copyFileSync}=require('node:fs')
const {pathToFileURL}=require('node:url')
const dep=name=>require(resolve(process.env.DEPS||'node_modules',name))
const {chromium}=dep('playwright'),jpeg=dep('jpeg-js')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1280,height:800}})
  p.setDefaultTimeout(100000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,350))})
  for(const [url,api] of [['Plan.html?detail=Rooflet','Alderwick'],['Academy.html?visit=vault#asterfell','AlderwickCampus']]){
   const [file,suffix]=url.split('?')
   await p.goto(pathToFileURL(resolve(file)).href+'?'+suffix)
   await p.waitForFunction(api=>window[api]?.position(),api)
   const pose=()=>p.evaluate(api=>window[api].position(),api)
   if(file==='Plan.html')await p.click('#editStyle')
   const pom=p.locator('#pom')
   await pom.scrollIntoViewIfNeeded()
   assert(await pom.isChecked())
   const eye=await pose()
   const shot=async tag=>{
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))))
    const rect=await p.locator('canvas[aria-label="Assembled 3D house"], #stage canvas, main canvas').last().boundingBox()
    const clip={x:rect.x+rect.width*.1,y:rect.y+rect.height*.22,width:rect.width*.8,height:rect.height*.51}
    return jpeg.decode(await p.screenshot({clip,type:'jpeg',quality:98,path:'tmp/'+api+'-'+tag+'.jpg'})).data
   }
   const on=await shot('on')
   await pom.uncheck()
   const off=await shot('off')
   await pom.check()
   const again=await shot('again')
   assert.deepEqual(await pose(),eye)
   function difference(a,b){
    let changed=0
    for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>18)changed++
    return changed/(a.length/4)
   }
   const delta=difference(on,off),noise=difference(on,again)
   console.log(file,'parallax on/off vs repeat',delta,noise,errors)
   assert(delta>.004&&delta>noise*5,'Parallax must visibly change the rendered surface')
   if(process.env.CAPTURES==='1'){
    const surface=file==='Plan.html'?'Slate':'Stone'
    for(const tag of ['on','off'])copyFileSync('tmp/'+api+'-'+tag+'.jpg','previews/'+surface+'-'+tag+'.jpg')
   }
   if(file==='Plan.html'){
    for(const [id,value] of Object.entries({trim:'capped',hipTrim:'oak',valleyTrim:'channel',edgeTrim:'copper',bands:'bound',cover:'plum'})){
     await p.selectOption('#'+id,value)
     assert.equal(await p.evaluate(k=>Alderwick.read()[k],id),value)
    }
    const result=await p.evaluate(()=>{
     const r=Alderwick.read(),id=Alderwick.compile(r).components.find(c=>c.kind==='Flashing').id
     Alderwick.patch(id,{trim:'hewn',valleyTrim:'copper',bands:'none'})
     return [Alderwick.read().trim,Alderwick.read().overrides[id]]
    })
    assert.deepEqual(result,['capped',{trim:'hewn',valleyTrim:'copper',bands:'none'}])
   }
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
