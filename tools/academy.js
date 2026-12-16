import * as T from 'three'
import {lightRoomAt} from './room-lights.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {batchLayout} from './layout-detail.js'
import {assemble,relief,prepare,dispose,download} from './surface.js'
import {compileCampus,layout,approachView,size,replaceDesign,ways} from './campus.cjs'
import {pathStyles} from './procession.cjs'
import {styles as lanterns} from './ridge-lantern.cjs'
import {styles as courts} from './court.cjs'
import {names as footprints} from './masonry.cjs'
import {uses} from './campus-rooms.cjs'
import {world} from './campus-stair.cjs'
import {navigation} from './campus-walk.cjs'
import {rhythm,courtView} from './arcades.cjs'
import {move,importSheet,placement,addAt} from './campus-edit.cjs'
import vespercourt from '../examples/campuses/VesperCourt.json'
import highmere from '../examples/campuses/Highmere.json'
import asterfell from '../examples/campuses/Asterfell.json'
import greyhaven from '../examples/campuses/Greyhaven.json'
import gloamkeep from '../examples/campuses/Gloamkeep.json'

const presets={asterfell,highmere,gloamkeep,greyhaven,vespercourt,blank:{...asterfell,courtStyle:'classic',name:'New campus',nodes:[{id:'Heart',at:[0,0],levels:4,type:'spire'}],links:[]}}
const $=id=>document.getElementById(id),map=$('map'),canvas=document.querySelector('canvas')
const names={path:'Paved walk',...footprints,wing:'Teaching wing',wall:'Curtain wall',bridge:'Skybridge',arcade:'Cloister'}
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v)),copy=structuredClone
let pending,doc,model,recipe,nav,selected,tool='',preset=Object.hasOwn(presets,location.hash.slice(1))?location.hash.slice(1):'asterfell'
let undo=[],redo=[],view='orbit',roofs=true,cut=false,dusk=false,slice=0,person=null,drag=null,look=null
let dirty=true,guide=[]
const down=new Set(),scene=new T.Scene(),cam=new T.PerspectiveCamera(43,1,.17,1900)
const detail={mode:'auto',exposed:false}
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
renderer.toneMapping=T.ACESFilmicToneMapping
const controls=new OrbitControls(cam,canvas)
controls.maxPolarAngle=Math.PI*.496;controls.minDistance=.8;controls.maxDistance=660
controls.addEventListener('change',()=>dirty=true)
const sky=new T.HemisphereLight(),sun=new T.DirectionalLight(),lamp=new T.PointLight(0xffc583,0,20)
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00016;sun.shadow.normalBias=.035
const lamps=Array.from({length:4},()=>new T.PointLight(0xffc275,0,7.6))
scene.add(sky,sun,sun.target,lamp,...lamps)
function lightRoom(){
 lightRoomAt(lamps,doc?.lamps,person&&[person.x,person.y,person.z+1.64])
}
const horizon=new T.Mesh(new T.SphereGeometry(1520,32,16),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{noon:{value:1}},
 vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 dir; uniform float noon;
 void main(){
  vec3 d=normalize(dir);
  vec3 haze=mix(vec3(.25,.13,.22),vec3(.89,.85,.75),noon);
  vec3 high=mix(vec3(.014,.025,.093),vec3(.081,.292,.63),noon);
  vec3 c=mix(haze,high,smoothstep(-.09,.64,d.y));
  c+=vec3(1.,.72,.45)*pow(max(0.,dot(d,normalize(vec3(1.,.54,.79)))),12.)*.39;
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
}))
horizon.renderOrder=-2;scene.add(horizon)
const lake=new T.Mesh(new T.PlaneGeometry(2400,2400),new T.MeshStandardMaterial({color:0x295474,roughness:.34}))
lake.position.y=-19.94;lake.rotation.x=-Math.PI/2;lake.receiveShadow=true;scene.add(lake)
const region=new T.Group()
scene.add(region)
for(let i=0;i<66;i++){
 const t=i*2.4,r=335+81*Math.cos(3*i),h=18+31*Math.sin(3.7*i)
 const rock=new T.Mesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({color:0x547088,flatShading:true}))
 rock.scale.set(104,46+h,87)
 rock.position.set(Math.sin(t)*r,-38,Math.cos(t)*r)
 region.add(rock)
}
function light(){
 const [x,y]=doc.center,s=Math.max(...doc.stats.span,100)
 sky.color.set(dusk?0x92b4ff:0xfff7ef);sky.groundColor.set(dusk?0x72475a:0xbdc8e9);sky.intensity=dusk?1.13:1.44
 sun.position.set(x+s,s*1.14,s*.79-y);sun.target.position.set(x,8,-y)
 sun.intensity=dusk?1.43:3.19;sun.color.set(dusk?0xb3c2ff:0xffe1bb)
 const k=s*.91
 Object.assign(sun.shadow.camera,{left:-k,right:k,top:k,bottom:-k,near:.1,far:s*4})
 sun.shadow.camera.updateProjectionMatrix()
 region.position.set(x,0,-y);region.scale.setScalar(Math.max(1,s/174))
 horizon.material.uniforms.noon.value=+!dusk
 const tint=dusk?0x465779:0xb7d4e5
 scene.background=new T.Color(tint);scene.fog=new T.Fog(tint,s*1.41,Math.max(374,s*3.31))
 renderer.toneMappingExposure=dusk?1.03:1.04
 renderer.shadowMap.needsUpdate=true;dirty=true
 $('dusk').classList.toggle('on',dusk)
}
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();dirty=true
}
new ResizeObserver(resize).observe(canvas)
function node(){return recipe.nodes.find(n=>n.id===selected)}
function pick(id){
 selected=id;tool='';drag=null;pending=null
 paint();inspector();hint()
}
const label=id=>id.replace(/([a-z])([A-Z])/g,'$1 $2').replaceAll('_',' ')
function inspector(){
 const n=node(),l=recipe.links[selected],o=n||l,path=n?null:layout(recipe).paths[selected]
 $('selected').textContent=n?label(n.id):label(l.from)+' → '+label(l.to)
 $('tag').textContent=n?'Building':'Connection'
 $('design').hidden=!n;$('connection').hidden=!!n
 $('kind').innerHTML=ways.map(t=>'<option value="'+t+'">'+names[t]+'</option>').join('')
 $('kind').value=o.type
 const fixed=n||['wall','arcade','path'].includes(o.type)
 $('height').hidden=fixed
 $('paving').hidden=!!n||o.type!=='path'
 $('pathStyle').value=o.pathStyle||'plain'
 $('stonework').hidden=!!n||!['bridge','arcade'].includes(o.type)
 $('arcadeStyle').options[2].disabled=o.type!=='bridge'
 $('arcadeStyle').value=o.arcadeStyle||'plain'
 $('linkRoof').hidden=!!n||!['bridge','wing'].includes(o.type)
 $('linkLantern').value=o.lantern||'classic'
 $('linkLantern').disabled=!n&&path.L<10
 $('linkLantern').title=!n&&path.L<10?'Leave 10 m between buildings for a lantern':''
 $('underpass').hidden=!!n||o.type!=='bridge'
 if(!$('underpass').hidden){
  const {arches}=rhythm(path.L,path.arcadeStyle)
  $('supports').textContent=arches>1?arches+' arches below':'Single clear span'
  $('below').disabled=!nav.can(...path.at,0)
 }
 $('height').firstElementChild.textContent=o.type==='bridge'?'Level':'Storeys'
 $('level').min=n?2:1;$('level').value=o.levels
 $('rooms').hidden=!n||!doc.rooms.some(room=>room.id===n.id)
 if(!$('rooms').hidden){
  const f=$('storey').dataset.id===n.id?Math.min(+$('storey').value,n.levels-1):0
  $('storey').dataset.id=n.id
  $('storey').innerHTML=Array.from({length:n.levels},(_,i)=>'<option value="'+i+'">'+(i?'Level '+i:'Ground')+'</option>').join('')
  $('storey').value=f;describe()
 }
 const half=n?doc.sites.find(b=>b.id===n.id).extent:null
 if(n)$('metric').textContent=half[0]*2+' × '+half[1]*2+' m  ·  '+n.at.join(', ')+' m'
 else if(path.type==='path'){
  const text=path.pathStyle!=='lantern'?'':path.posts.length?' · '+path.posts.length*2+' lanterns':' · Lamps need 7 m clear'
  $('metric').textContent=+path.L.toFixed(2)+' m path'+text
 }else $('metric').textContent=path.L+' m span · '+(o.type==='bridge'?o.levels*5+' m above court':o.levels*5+' m high')
 $('remove').disabled=!!n&&recipe.nodes.length===1
 $('link').disabled=!n||recipe.nodes.length<2
 $('approach').value=String(recipe.approach??4)
 $('approach').disabled=!doc.gate
 $('approachStyle').disabled=!doc.gate||recipe.approach===0
 $('approachStyle').value=recipe.approachStyle||'solid'
 const style=recipe.courtStyle||'classic',court=doc.court
 $('courtStyle').value=style
 $('courtStyle').disabled=!doc.gate
 $('visitCourt').disabled=!court
 if(court){
  const count=court.parts.filter(p=>p.kind==='Knot'||p.kind==='Light').length
  const extra=style==='orrery'?(court.parts.some(p=>p.kind==='Sphere')?' · Armillary sphere':' · No room for the sphere'):''
  const countLabel=style==='parade'?'lamp':'bed'
  $('courtFit').textContent=court.length+' m walk · '+count+' '+countLabel+(count===1?'':'s')+extra
 }else $('courtFit').textContent=!doc.gate?'Add a gate with a clear southern approach.':
  style==='classic'?'Choose a walk or garden to furnish the space behind the gate.':'Leave the north arch free of links and at least 12 m clear behind it.'
 $('gardenStyle').value=recipe.gardenStyle||'classic'
 $('gardenStyle').parentNode.hidden=!recipe.gardens
 $('palette').value=recipe.palette;$('sweep').value=recipe.sweep;$('amt').value=recipe.sweep+'%';$('gardens').checked=recipe.gardens;$('fortified').checked=!!recipe.fortified
 $('undo').disabled=!undo.length;$('redo').disabled=!redo.length
 $('preset').value=preset||'custom'
}
function describe(){
 const n=node(),room=doc.rooms.find(r=>r.id===n.id&&r.f===+$('storey').value)
 $('roomName').textContent=room?uses[room.use]:''
}
$('storey').onchange=describe
const studios=new Map()
$('design').onclick=()=>{
 const b=layout(recipe).blocks.find(o=>o.id===selected)
 const tab=window.open('Plan.html#design='+encodeURIComponent(JSON.stringify(b.design)),'_blank')
 if(tab)studios.set(tab,{id:b.id,original:JSON.stringify(node())})
 else hint('Allow this page to open the building editor in a new tab.')
}
addEventListener('message',event=>{
 const ref=studios.get(event.source)
 if(!ref||event.origin!==(location.protocol==='file:'?'null':location.origin)||event.data?.action!=='placeDesign')return
 const {id,original}=ref
 let message
 try{
  const current=recipe.nodes.find(n=>n.id===id)
  if(!current||original!==JSON.stringify({...current,at:JSON.parse(original).at}))throw Error('This site changed. Open its current design before applying edits.')
  const r=replaceDesign(recipe,id,event.data.design)
  change(r,id,false,preset,true)
  ref.original=JSON.stringify(node())
  message='Updated '+label(id)+' in Layout.'
 }catch(e){message=e.message}
 event.source.postMessage({action:'placed',message},location.protocol==='file:'?'*':location.origin)
 hint(message)
})
$('importPlan').onclick=()=>$('planFile').click()
$('planFile').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 e.target.value=''
 try{
  const p=JSON.parse(await file.text())
  const sheet=importSheet(p),n=sheet.nodes.length
  if(recipe.nodes.length+n>48)throw Error('This drawing needs '+n+' free places. A layout holds at most 48 buildings.')
  const what=n===1?p.name||'the building':n+' buildings'
  const prompt='Click to place '+what+'. '+(sheet.adjusted?'Spacing adjusted for the grid and clearances. ':'')+'Esc cancels.'
  pending={...sheet,prompt}
  tool='add';paint();hint()
 }catch(e){pending=null;tool='';paint();hint(e.message)}
}
$('pathStyle').replaceChildren(...Object.entries(pathStyles).map(([key,label])=>new Option(label,key)))
$('linkLantern').replaceChildren(...Object.entries(lanterns).map(([key,label])=>new Option(label,key)))
$('courtStyle').replaceChildren(...Object.entries(courts).map(([key,label])=>new Option(label,key)))
$('newKind').replaceChildren(new Option('Automatic',''),...ways.map(k=>new Option(names[k],k)))
$('newKind').onchange=()=>{
 const kind=$('newKind').value
 $('newHeight').hidden=!['bridge','wing'].includes(kind)
 $('newHeight').firstElementChild.textContent=kind==='bridge'?'Level':'Storeys'
}
function hint(msg=''){
 $('placement')?.remove()
 $('linkOptions').hidden=tool!=='link'
 $('note').textContent=msg||pending?.prompt||(tool==='add'?'Click open ground to place a tower. Esc cancels.':tool==='link'?'Choose a second building in the same row or column.':'Drag a building to move its connected row or column. Select a line to edit the crossing.')
 $('note').classList.toggle('error',!!msg)
 for(const id of ['link','add'])$(id).classList.toggle('on',tool===id&&!pending)
 $('importPlan').classList.toggle('on',!!pending)
 map.classList.toggle('place',!!tool)
}
function paint(r=recipe){
 if(!drag){
  const [x,y]=doc.center
  const span=pending?Math.max(...pending.boxes.flatMap(({at,half})=>at.map((v,k)=>2*(Math.abs(v)+half[k])))):0
  const w=Math.max(...doc.stats.span,span,64)+32
  map.setAttribute('viewBox',[x-w/2,-y-w/2,w,w].join(' '))
 }
 const plots=new Map(doc.sites.map(b=>[b.id,b]))
 const irregular=new Set(doc.plots.map(({b})=>b.id))
 const blocks=new Map(r.nodes.map(n=>[n.id,n.at]))
 let svg='<defs><pattern id="grid" patternUnits="userSpaceOnUse" width="10" height="10"><path d="M0 10V0H10" stroke="#c9d2bf" stroke-width=".48" fill="none"/></pattern></defs><rect x="-600" y="-600" width="1200" height="1200" fill="url(#grid)"/>'
 if(!drag&&doc.court)for(const {kind,at:[x,y],half:[w,d]} of doc.court.parts){
  const color=kind==='Knot'?'#769361':kind==='Walk'?'#e2cdab':'#bf8f44'
  svg+='<rect pointer-events="none" x="'+(x-w)+'" y="'+(-y-d)+'" width="'+(2*w)+'" height="'+(2*d)+'" rx="'+(kind==='Sphere'?w:1)+'" fill="'+color+'"/>'
 }
 for(const [i,l] of r.links.entries()){
  const [x,y]=blocks.get(l.from),[u,v]=blocks.get(l.to),d='M'+x+' '+(-y)+'L'+u+' '+(-v)
  const color=i===selected?'#bd5924':l.type==='bridge'?'#be893b':l.type==='wall'?'#787a72':'#719180'
  svg+='<g data-link="'+i+'"><title>'+l.from+' – '+l.to+'</title><path class="track" d="'+d+'" stroke="'+color+'" stroke-width="'+(l.type==='wing'?5:3.6)+'" '+(l.type==='bridge'?'stroke-dasharray="3.4 1.25"':'')+'/><path d="'+d+'" stroke="transparent" stroke-width="7"/></g>'
 }
 for(const {at:[x,y],type,id,levels} of r.nodes){
  const site=plots.get(id)
  const [w,h]=site?.half||size(type),rect=irregular.has(id)||['plan','keep','hall','gate'].includes(type),active=id===selected
  svg+='<g data-node="'+id+'" transform="translate('+x+' '+(-y)+')"><title>'+label(id)+'</title>'
  const decks=doc.decks.filter(d=>d.id===id&&!d.floor&&d.lookout==null&&d.polygon&&d.at[0]===blocks.get(id)[0]&&d.at[1]===blocks.get(id)[1])
  const poly=d=>'<polygon points="'+d.polygon.map(([u,v])=>[u,-v]).join(' ')+'"'
  const shape=decks.length?poly(decks[0]):rect?'<rect x="'+(-w)+'" y="'+(-h)+'" width="'+w*2+'" height="'+h*2+'" rx="1"':'<circle r="'+w+'"'
  if(site&&(decks.length<2||doc.decks.some(d=>d.id===id&&!d.floor&&!d.polygon))&&site.extent.some((v,i)=>v!==site.half[i])){
   const [a,b]=site.extent,[dx,dy]=site.delta
   svg+='<rect x="'+(dx-a)+'" y="'+(-dy-b)+'" width="'+a*2+'" height="'+b*2+'" rx="1" fill="#ceded2" stroke="#668478" stroke-width=".54"/>'
  }
  for(const d of doc.decks.filter(d=>d.id===id&&d.floor&&d.polygon&&d.gallery))svg+=poly(d)+' fill="#f4c491" stroke="#935b21" stroke-width=".84"/>'
  for(const d of doc.decks.filter(d=>d.id===id&&d.lookout!=null&&d.floor===levels-1))svg+=poly(d)+' fill="#b3ddd3" stroke="#28685d" stroke-width=".68"/>'
  for(const d of decks.slice(1))svg+=poly(d)+' fill="#d2decc" stroke="#275849" stroke-width=".85"/>'
  svg+=shape+' class="tile" fill="'+(active?'#f2c477':rect?'#c2d8d3':'#e0e8d9')+'" stroke="'+(active?'#a85825':'#275849')+'" stroke-width="1.12"/><text fill="#23473b" y=".25">'+(type==='hall'?'Hall':type==='gate'?'G':levels)+'</text></g>'
 }
 map.innerHTML=svg
 marker()
}
function marker(){
 $('walker')?.remove()
 if(!person)return
 const {x,y,yaw}=person
 map.insertAdjacentHTML('beforeend','<path id="walker" pointer-events="none" transform="translate('+x+' '+(-y)+') rotate('+yaw*180/Math.PI+')" d="M0 -5L3.6 3L0 1.7L-3.6 3Z" stroke="white" stroke-width=".8" fill="#b74418"/>')
}
function coord(e){
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(map.getScreenCTM().inverse())
 return [p.x,-p.y]
}
map.onpointerdown=e=>{
 if(e.button!==0)return
 const id=e.target.closest('[data-node]')?.dataset.node,line=e.target.closest('[data-link]')?.dataset.link
 if(tool==='link'&&id){
  if(id===selected)return pick(id)
  const r=copy(recipe)
  const grid=r.nodes.some(n=>[selected,id].includes(n.id)&&n.type==='plan')
  const type=$('newKind').value||(grid?'path':'arcade')
  const levels=$('newHeight').hidden?1:+$('newLevel').value
  r.links.push({from:selected,to:id,type,levels})
  return change(r,r.links.length-1)
 }
 if(tool==='add'&&(!id||pending)){
  const batch=addAt(recipe,placement(recipe,coord(e)),pending)
  change(batch.recipe,batch.first,true)
 }else if(id){
  pick(id);drag={at:coord(e),start:node().at,p:e.pointerId}
  map.setPointerCapture(e.pointerId)
 }else if(line!=null)pick(+line)
}
map.onpointerleave=()=>$('placement')?.remove()
map.onpointermove=e=>{
 if(pending&&tool==='add'){
  const [u,v]=placement(recipe,coord(e))
  if(!$('placement')){
   if($('note').classList.contains('error'))hint()
   const boxes=pending.boxes.map(({at:[x,y],half:[w,h]},i)=>
    '<rect x="'+(x-w)+'" y="'+(-y-h)+'" width="'+(2*w)+'" height="'+(2*h)+'" rx="1"/>'+
    '<text x="'+x+'" y="'+(-y)+'" stroke="none" fill="#164237">'+pending.nodes[i].levels+'</text>')
   map.insertAdjacentHTML('beforeend','<g id="placement" pointer-events="none" fill="#80d4b999" stroke="#1b5a4b" stroke-dasharray="2 1">'+boxes.join('')+'</g>')
  }
  $('placement').setAttribute('transform','translate('+u+' '+(-v)+')')
  return
 }
 if(!drag||drag.p!==e.pointerId)return
 const p=coord(e)
 drag.preview=move(recipe,selected,drag.start.map((v,i)=>v+p[i]-drag.at[i]))
 paint(drag.preview)
}
map.onpointerup=e=>{
 if(!drag||drag.p!==e.pointerId)return
 const r=drag.preview;drag=null
 if(r&&JSON.stringify(r)!==JSON.stringify(recipe))change(r,selected)
 else paint()
}
map.onpointercancel=()=>{drag=null;paint()}
function snapshot(){return {recipe,selected,preset}}
function show(docNext,id,frame=false){
 const next=assemble(docNext.recipe.name,docNext)
 batchLayout(next,docNext.recipe,detail)
 if(model){scene.remove(model);dispose(model)}
 guide=[]
 scene.add(next);model=next;doc=docNext;recipe=doc.recipe;nav=navigation(doc)
 const {buildings,bridges,span,triangles,modules}=doc.stats
 $('title').textContent=recipe.name
 const sub=document.createElement('small')
 sub.textContent=buildings+' buildings · '+bridges+' skybridges · '+span.join(' × ')+' m'
 $('title').append(sub)
 $('stats').textContent=modules+' meshes  /  '+triangles.toLocaleString()+' triangles'
 $('hall').hidden=!recipe.nodes.some(n=>n.type==='hall');$('bridge').hidden=!bridges
 $('gate').textContent=doc.gate?'Gate':'Walk'
 const stops=[]
 if(doc.court)stops.push('court')
 if(recipe.links.some(l=>l.type==='path'))stops.push('path')
 if(doc.wells.length)stops.push('stairs')
 if(doc.wells.some(s=>s.turret))stops.push('turret')
 if(recipe.links.some(l=>!['wall','path'].includes(l.type)))stops.push('vault')
 if(recipe.links.some(l=>l.arcadeStyle==='viaduct'))stops.push('viaduct')
 stops.push(...new Set(doc.rooms.map(r=>r.use)))
 $('dest').hidden=!stops.length
 $('dest').innerHTML='<option value="">Walk to…</option>'+stops.map(k=>'<option value="'+k+'">'+(uses[k]||({court:'Inner court',path:'Paved path',stairs:'Staircase',turret:'Stair turret',vault:'Vaulted walk',viaduct:'Viaduct court'})[k])+'</option>').join('')
 pick(id??recipe.nodes[0].id)
 light()
 if(frame||person&&!nav.can(person.x,person.y,person.f))camera(doc.gate&&recipe.approach>=6?'frontage':'orbit')
 else {visibility();if(person)updatePerson()}
}
function change(r,id=selected,frame=false,next=preset,strict=false){
 let d
 try{d=compileCampus(r)}catch(e){paint();inspector();hint(e.message);if(strict)throw e;return false}
 undo.push(snapshot());if(undo.length>60)undo.shift()
 redo=[];preset=next;show(d,id,frame);return true
}
function historyStep(a,b){
 if(!a.length)return
 b.push(snapshot());const v=a.pop()
 preset=v.preset;show(compileCampus(v.recipe),v.selected,true)
}
$('undo').onclick=()=>historyStep(undo,redo)
$('redo').onclick=()=>historyStep(redo,undo)
$('preset').onchange=e=>change(presets[e.target.value],null,true,e.target.value)
$('reset').onclick=()=>change(presets[preset||'blank'],null,true,preset||'blank')
for(const id of ['link','add'])$(id).onclick=()=>{pending=null;tool=tool===id?'':id;paint();hint()}
$('remove').onclick=()=>{
 const r=copy(recipe)
 if(node()){r.nodes=r.nodes.filter(n=>n.id!==selected);r.links=r.links.filter(l=>l.to!==selected&&l.from!==selected)}
 else r.links.splice(selected,1)
 change(r,r.nodes[0].id)
}
$('linkLantern').onchange=$('kind').onchange=$('level').onchange=$('pathStyle').onchange=$('arcadeStyle').onchange=()=>{
 if(node())return
 const r=copy(recipe),o=r.links[selected]
 o.type=$('kind').value;o.levels=Math.max(1,+$('level').value)
 const style=$('arcadeStyle').value
 if(o.type==='bridge'&&style!=='plain')o.arcadeStyle=style
 else if(o.type==='arcade'&&style!=='plain')o.arcadeStyle='carved'
 else delete o.arcadeStyle
 if(['bridge','wing'].includes(o.type)&&$('linkLantern').value!=='classic')o.lantern=$('linkLantern').value
 else delete o.lantern
 if(o.type==='path'&&$('pathStyle').value!=='plain')o.pathStyle=$('pathStyle').value
 else delete o.pathStyle
 change(r)
}
$('courtStyle').onchange=e=>change({...recipe,courtStyle:e.target.value})
$('visitCourt').onclick=()=>visit('court')
$('approachStyle').onchange=e=>change({...recipe,approachStyle:e.target.value})
$('approach').onchange=e=>change({...recipe,approach:Number(e.target.value)})
$('sweep').oninput=e=>$('amt').value=e.target.value+'%'
$('sweep').onchange=e=>change({...recipe,sweep:+e.target.value})
$('palette').onchange=e=>change({...recipe,palette:e.target.value})
$('fortified').onchange=e=>change({...recipe,fortified:e.target.checked})
$('detail').onchange=()=>{
 detail.mode=$('detail').value
 renderer.setPixelRatio(Math.min(devicePixelRatio,detail.mode==='fast'?1:1.6))
 dirty=true
}
$('pom').onchange=()=>{relief($('pom').checked);dirty=true}
$('gardenStyle').onchange=e=>change({...recipe,gardenStyle:e.target.value})
$('gardens').onchange=e=>change({...recipe,gardens:e.target.checked})
function visibility(){
 const max=Math.max(...recipe.nodes.map(n=>n.levels))-1
 slice=clamp(slice,0,max)
 detail.exposed=cut||!roofs
 for(const layer of model.children){
  const key=layer.name
  layer.visible=key==='Roof'?roofs&&!cut:key.startsWith('Deck')?!cut||+key.slice(4)<=slice:true
 }
 $('floor').textContent='Level '+(person?.f??slice)
 $('roof').classList.toggle('on',roofs&&!cut);$('cut').classList.toggle('on',cut)
 $('lower').disabled=person?!atCompass()||!person.f:!slice
 $('higher').disabled=person?!(atCompass()?.levels>person.f+1):slice===max
 renderer.shadowMap.needsUpdate=true;dirty=true
}
function atCompass(){return !guide.length&&person&&nav.station(person.x,person.y)}
function updatePerson(){
 const {x,y,f,yaw,pitch}=person
 cam.position.set(x,person.z+1.68,-y)
 cam.rotation.set(pitch,-yaw,0,'YXZ')
 lamp.position.copy(cam.position)
 lightRoom()
 const station=atCompass()
 $('lower').disabled=!station||!f;$('higher').disabled=!station||station.levels<=f+1
 $('floor').textContent='Level '+f
 $('help').textContent=guide.length?'Following stairs · WASD to take over · Esc to orbit':'Drag to look · ← → to turn · WASD to walk · '+(station?'Q / E follow stairs at '+label(station.id):'Shift to run · Q / E at a compass')+' · Esc to orbit'
 marker();dirty=true
}
function camera(mode,target){
 view=mode;guide=[];person=null;down.clear();look=null;controls.enabled=false
 const [x,y]=doc.center,s=Math.max(...doc.stats.span,45),peak=doc.stats.peak
 for(const key of ['gate','orbit','frontage','hall','top','bridge'])$(key).classList.toggle('on',mode===key)
 if(mode==='top'||mode==='orbit'||mode==='frontage'){
  const d=Math.max(s*(mode==='top'?1.49:1.22)/Math.min(cam.aspect,1.43),s*.88,peak*.96)/Math.tan(43*Math.PI/360)*.59
  controls.target.set(x,mode==='top'?0:peak*.26,-y)
  if(mode==='top')cam.position.set(x,d+peak*.49,-y+.01)
  else if(mode==='frontage'){
   const distance=Math.max(s*1.12,1.62*s/cam.aspect,peak*1.7)
   controls.target.set(x-s*.044,peak*.244,-y)
   cam.position.set(x+distance*(recipe.approachStyle==='processional'?.139:.298),peak*.391,-y+distance)
  }else cam.position.set(x+d*.344,peak*.26+d*.288,-y+d*.946)
  cam.fov=43;cam.near=.17;controls.enabled=true;controls.update()
  $('help').textContent='Drag to orbit · Scroll to zoom · Right-drag to pan · Click a building to select'
 }else{
  cut=false;roofs=true
  let p=target
  if(mode==='gate'){
   const gate=recipe.nodes.find(n=>n.type==='gate'&&doc.gate?.every((v,i)=>v===n.at[i]))
   pick((gate||recipe.nodes[0]).id)
   p=gate?{x:doc.gate[0],y:doc.lo[1]+approachView(recipe),f:0,pitch:recipe.approachStyle==='processional'?.135:.19}:visitPoint(node())
  }
  if(mode==='hall'){
   const hall=node()?.type==='hall'?node():recipe.nodes.find(n=>n.type==='hall')
   pick(hall.id)
   p=visitPoint(hall)
  }
  if(mode==='bridge'){
   const paths=layout(recipe).paths
   const path=paths[selected]?.type==='bridge'?paths[selected]:paths.find(p=>p.type==='bridge')
   pick(paths.indexOf(path))
   p=visitPoint(path)
   p[path.k?'y':'x']-=path.L*.391
   p.pitch=.185
  }
  person={yaw:0,pitch:0,...p,z:p.z??p.f*5}
  cam.fov=74;cam.near=.042;canvas.focus()
  updatePerson()
 }
 lamp.intensity=person?4.2:0;lightRoom()
 $('title').hidden=!!person;cam.updateProjectionMatrix()
 marker();visibility()
}
function visitPoint(o){
 const [x,y]=o.at
 if(doc.plots.some(p=>p.b.id===o.id))return nav.entry(o.id)
 if(o.k!=null){
  const p={x,y,f:o.floor,yaw:o.k?0:Math.PI/2}
  if(o.type==='path'){
   const axis=o.k?'y':'x'
   p[axis]-=o.L*.397
   if(!nav.can(p.x,p.y,0))p[axis]=o.at[o.k]
   p.pitch=-.133
  }
  return p
 }
 const s=doc.wells.find(a=>a.id===o.id),f=o.id===selected?+$('storey').value:0
 const use=doc.rooms.find(r=>r.id===o.id&&r.f===f).use
 const yaw=use==='throne'&&o.type==='keep'?0:use==='council'?-.699:use==='chamber'?-1.01:-Math.PI/2
 return {x,y,f,yaw:yaw+(s.sign<0?Math.PI:0),pitch:use==='throne'?.01:.081}
}
for(const id of ['orbit','frontage','top','hall','gate','bridge'])$(id).onclick=()=>camera(id)
function visit(key){
 if(['hall','gate','bridge'].includes(key)){
  if($(key).hidden)return false
  camera(key)
  return true
 }
 if(key==='court'){
  if(!doc.court)return false
  const {x,start,parts}=doc.court,orb=parts.find(p=>p.kind==='Sphere')
  camera('visit',{x,y:start+2,f:0,pitch:.18,yaw:orb?Math.sign(orb.at[0]-x)*.22:0})
  return true
 }
 if(key==='path'){
  const paths=layout(recipe).paths
  const p=paths[selected]?.type==='path'?paths[selected]:paths.find(a=>a.pathStyle==='lantern')||paths.find(a=>a.type==='path')
  if(!p)return false
  pick(paths.indexOf(p))
  camera('visit',visitPoint(p))
  return true
 }
 if(key==='viaduct'){
  const paths=layout(recipe).paths
  const p=paths.filter(a=>a.arcadeStyle==='viaduct'&&nav.can(...a.at,0)).sort((a,b)=>b.L-a.L)[0]
  if(!p)return false
  pick(paths.indexOf(p))
  const view=courtView(p,nav.can)
  if(view)camera('visit',view)
  else walkBelow(p)
  return true
 }
 if(key==='vault'){
  const paths=layout(recipe).paths,p=paths.find(a=>a.type==='wing')||paths.find(a=>!['wall','path'].includes(a.type))
  if(!p)return false
  const pt=visitPoint(p)
  pt[p.k?'y':'x']-=p.L*.37
  pick(paths.indexOf(p));camera('visit',{...pt,pitch:.18});return true
 }
 const stair=key==='stairs'||key==='turret'
 const r=doc.rooms.find(r=>r.use===key&&r.id.toLowerCase()===key)||doc.rooms.find(r=>r.use===key&&['Keep','Zenith'].includes(r.id))||doc.rooms.find(r=>r.use===key)
 const s=key==='turret'?doc.wells.find(a=>a.id===selected&&a.turret)||doc.wells.find(a=>a.turret):stair?doc.wells.find(a=>['Keep','Zenith'].includes(a.id))||doc.wells[0]:r&&doc.wells.find(a=>a.id===r.id)
 if(!s)return false
 const [x,y]=world(s,(s.x0+s.x1)/2,s.y0-(s.turret?.83:1.54))
 pick(s.id);$('storey').value=stair?0:r.f;describe()
 camera('visit',stair?{x,y,f:0,yaw:s.turret?Math.atan2(s.turret.dx,s.turret.dy):s.sign===1?0:Math.PI,pitch:.27}:visitPoint(node()))
 return true
}
$('dest').onchange=e=>{visit(e.target.value);e.target.value=''}
$('focus').onclick=()=>camera('visit',visitPoint(node()||layout(recipe).paths[selected]))
function walkBelow(path){
 const p={...visitPoint(path),f:0,pitch:.29}
 // Stand in the first opening with both rows of piers in view.
 const {arches}=rhythm(path.L,path.arcadeStyle)
 const distance=path.L*(arches>1?.5-.5/arches:.33),key=path.k?'y':'x'
 for(let i=0;i<distance;i+=.25){
  p[key]-=.25
  if(!nav.can(p.x,p.y)){p[key]+=.25;break}
 }
 camera('visit',p)
}
$('below').onclick=()=>walkBelow(layout(recipe).paths[selected])
$('dusk').onclick=()=>{dusk=!dusk;light()}
$('roof').onclick=()=>{if(cut)roofs=true;else roofs=!roofs;cut=false;visibility()}
$('cut').onclick=()=>{if(person)camera('orbit');cut=!cut;visibility()}
function step(direction){
 if(person){
  const n=atCompass()
  if(!n)return
  guide=nav.route(n,person.f,direction)
  canvas.focus()
  updatePerson()
 }else{slice+=direction;cut=true}
 visibility()
}
$('higher').onclick=()=>step(1);$('lower').onclick=()=>step(-1)
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('stage').requestFullscreen()
let cursor
canvas.addEventListener('pointerdown',e=>{
 cursor=[e.clientX,e.clientY]
 if(person){guide=[];canvas.setPointerCapture(e.pointerId);look=cursor}
})
canvas.addEventListener('pointermove',e=>{
 if(!look||!person)return
 // Layout measures heading clockwise from north. updatePerson negates it for Three.js.
 person.yaw+=(e.clientX-look[0])*.004
 person.pitch=clamp(person.pitch-(e.clientY-look[1])*.004,-1.49,1.49)
 look=[e.clientX,e.clientY];updatePerson()
})
canvas.addEventListener('pointercancel',()=>look=null)
canvas.addEventListener('pointerup',e=>{
 look=null
 if(person||!cursor||Math.hypot(cursor[0]-e.clientX,cursor[1]-e.clientY)>4)return
 const r=new T.Raycaster(),b=canvas.getBoundingClientRect()
 r.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},cam)
 const hit=r.intersectObjects(model.children.filter(l=>l.visible),true)[0]
 if(!hit)return
 const d=hit.object.userData
 const key=(d.ids?.[hit.batchId??hit.instanceId]||d.component||'').split('/')[0]
 if(recipe.nodes.some(n=>n.id===key))pick(key)
 else{
  const i=layout(recipe).paths.findIndex(p=>p.id===key)
  if(i!==-1)pick(i)
 }
})
window.addEventListener('keydown',e=>{
 if($('editor').open||e.target.matches('input,textarea,select'))return
 const k=e.key.toLowerCase()
 if(k==='escape'){tool='';pending=null;paint();hint();if(person)camera('orbit')}
 if((e.metaKey||e.ctrlKey)&&k==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click();return}
 if(person&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
  if(!e.repeat&&['q','e'].includes(k))step(k==='q'?-1:1)
  if(k==='arrowleft'||k==='arrowright')e.preventDefault()
  if(['w','a','s','d','shift','arrowleft','arrowright'].includes(k)){guide=[];down.add(k)}
 }
})
window.addEventListener('keyup',e=>down.delete(e.key.toLowerCase()))
window.addEventListener('blur',()=>{down.clear();look=null})
let last=0
function tick(now){
 const dt=Math.min(guide.length?.6:.09,(now-last)*.001);last=now
 if(person&&guide.length){
  let budget=dt*3.85
  while(guide.length&&budget>0){
   const [x,y]=guide[0],dx=x-person.x,dy=y-person.y,d=Math.hypot(dx,dy)
   if(d<1e-6){guide.shift();continue}
   const t=Math.min(.085,budget,d)
   const angle=Math.atan2(dx,dy)-person.yaw,prev=person.z
   if(!nav.move(person,person.x+t*dx/d,person.y+t*dy/d)){guide=[];break}
   person.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,2.9*t)
   person.pitch+=((person.z-prev)/t*.61-.087-person.pitch)*Math.min(1,t*2)
   budget-=t
  }
  updatePerson()
 }
 if(person&&down.size){
  person.yaw+=dt*1.77*(down.has('arrowright')-down.has('arrowleft'))
  const u=down.has('d')-down.has('a'),v=down.has('w')-down.has('s'),c=Math.cos(person.yaw),s=Math.sin(person.yaw)
  const m=dt*(down.has('shift')?10:4)/Math.max(1,Math.hypot(u,v)),n=Math.ceil(m/.105)||1
  for(let i=0;(u||v)&&i<n;i++){
   const x=person.x+m*(v*s+u*c)/n,y=person.y+m*(v*c-u*s)/n
   nav.move(person,x,person.y)
   nav.move(person,person.x,y)
  }
  updatePerson()
 }
 if(dirty){horizon.position.copy(cam.position)
  renderer.render(scene,cam)
  const {triangles,calls}=renderer.info.render
  const summary=triangles.toLocaleString()+' triangles · '+calls.toLocaleString()+' draws'
  if($('frame').textContent!==summary)$('frame').textContent=summary
  dirty=false
 }
 requestAnimationFrame(tick)
}
$('recipe').onclick=()=>{$('json').value=JSON.stringify(recipe,null,2);$('error').textContent='';$('editor').showModal()}
$('close').onclick=()=>$('editor').close()
$('apply').onclick=()=>{
 try{change(JSON.parse($('json').value),null,true,null,true);$('editor').close()}
 catch(e){$('error').textContent=e.message}
}
$('save').onclick=async()=>{
 try{const d=compileCampus(JSON.parse($('json').value));await download(d.recipe.name,d.recipe,'json',d)}
 catch(e){$('error').textContent=e.message}
}
$('export').onclick=async()=>{
 $('export').disabled=true;$('export').textContent='Exporting…'
 try{await download(recipe.name,recipe,'glb',doc)}catch(e){$('warning').textContent=e.message}
 finally{$('export').disabled=false;$('export').textContent='↓ Export GLB'}
}
async function start(){
 await prepare();resize()
 let input=presets[preset]
 if(location.hash.startsWith('#place=')){
  const placed=JSON.parse(decodeURIComponent(location.hash.slice(7)))
  input=placed.kind==='campus'?placed:replaceDesign(presets.blank,'Heart',placed)
  preset=null
 }
 show(compileCampus(input),null,true)
 if(new URLSearchParams(location.search).has('spaced'))$('note').textContent='Spacing adjusted for the 2 m grid, roofs and projecting features. Drag to reposition, or select a building and choose Connect.'
 $('load').remove();$('export').disabled=false
 window.MedievalFloorLayout=window.AlderwickCampus={
  read:()=>copy(recipe),design:id=>copy(layout(recipe).blocks.find(b=>b.id===id)?.design),compile:compileCampus,apply:r=>change(r,null,true,null,true),
  visit,position:()=>copy(person),select:id=>{
   if(!recipe.nodes.some(n=>n.id===id)&&!(Number.isInteger(id)&&recipe.links[id]))throw Error('Unknown building or connection.')
   pick(id)
  }
 }
 const destination=new URLSearchParams(location.search).get('visit')
 if(destination)visit(destination)
 requestAnimationFrame(tick)
}
start().catch(e=>{$('load').textContent=e.message;console.error(e)})
