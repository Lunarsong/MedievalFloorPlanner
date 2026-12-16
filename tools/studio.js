import {plots,solvePlots,preview,compileDrawing} from './plots.cjs'
import {siteFromPlots,individualPlan} from './campus.cjs'
import modules from '../models/local-meshes.json'
import {turns} from './campus-stair.cjs'
import {masonryPlans,masonryControls} from './studio-masonry.js'
import {toPlan} from './masonry.cjs'
import twins from '../examples/drawings/TwinLodges.json'
import larkspur from '../examples/buildings/Larkspur.json'
import refectory from '../examples/buildings/Refectory.json'
import astrology from '../examples/buildings/Astrology.json'
import dawngate from '../examples/buildings/Dawngate.json'
import fortressGate from '../examples/buildings/Gate.json'
import highKeep from '../examples/buildings/Keep.json'
import emberhall from '../examples/buildings/Emberhall.json'
import oakHall from '../examples/buildings/OakHall.json'
import warden from '../examples/buildings/Warden.json'
import zenith from '../examples/buildings/Zenith.json'
import belfry from '../examples/buildings/Belfry.json'
import {turretStops} from './tower-profile.cjs'
import moonwatch from '../examples/buildings/Moonwatch.json'
import starspire from '../examples/buildings/Starspire.json'
import sentinel from '../examples/buildings/Sentinel.json'
import westwatch from '../examples/buildings/Westwatch.json'
import northwatch from '../examples/buildings/Northwatch.json'
import beacon from '../examples/buildings/Beacon.json'
import concertHall from '../examples/buildings/ConcertHall.json'
import vesper from '../examples/plans/Vesper.json'
import report from './fixtures/LanternReport.json'
import detailViews from './detail-views.json'
import {variant,gableShapes,focus as studyFocus} from './frame-studies.cjs'
import bellfoundry from '../examples/plans/Bellfoundry.json'
import meridian from '../examples/plans/Meridian.json'
import starfall from '../examples/plans/Starfall.json'
import lantern from '../examples/plans/Lantern.json'
import {bounds,bridgeAt,normalize as checkBridges} from './bridge.cjs'
import {families,knobs,choices,validate} from './components.cjs'
import sunlark from '../examples/plans/Sunlark.json'
import tudor from '../examples/plans/Tudor.json'
import acorn from '../examples/plans/Acorn.json'
import crescent from '../examples/plans/Crescent.json'
import {compile,solve,id,has,onFloor,dirs,trace,mask,heightAt,heights,fixedHeight,run,canLight} from './plan.cjs'
import {download} from './surface.js'
import {studio} from './studio-scene.js'
import rowan from '../examples/plans/Rowan.json'
import mercer from '../examples/plans/Mercer.json'
import hall from '../examples/plans/Hall.json'
import lodge from '../examples/plans/Lodge.json'
import court from '../examples/plans/Court.json'
import inn from '../examples/plans/Inn.json'

const $=s=>document.getElementById(s),all=s=>[...document.querySelectorAll(s)]
const icons={bridge:'M2 5h20v5H2zM4 10v10m16-10v10M4 19a8 7 0 0 1 16 0M7 5v5m10-5v5',jet:'M2 4h20v6H2zM6 10v11m12-11v11M3 10l3 5m15-5-3 5',
 code:'M7 5l-6 7 6 7M17 5l6 7-6 7M14 3l-4 18',save:'M12 2v13m-5-5 5 5 5-5M3 15v6h18v-6',undo:'M9 4L3 10l6 6M4 10h10a6 6 0 0 1 6 6v3',redo:'M15 4l6 6-6 6M20 10H10a6 6 0 0 0-6 6v3',plus:'M12 4v16M4 12h16',
 build:'M2 2h8v8H2zM14 2h8v8h-8zM2 14h8v8H2zM18 14v8M14 18h8',erase:'M3 14L14 3l7 7-10 11H8l-5-5zM8 9l7 7M10 21h12',door:'M2 21h20M5 21V3h14v18M6 4l9 2v15M12 12v2',stairs:'M2 21v-5h5v-5h5V6h5V2h5M8 21h14V8',
 focus:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6M11 12h2',roof:'M2 12l10-9 10 9M5 10v11h14V10',grid:'M3 3h18v18H3zM3 12h18M12 3v18',fold:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15M15 6v15',moon:'M21 14A10 10 0 0 1 10 3 9.5 9.5 0 1 0 21 14',close:'M5 5l14 14M5 19 19 5'
}
for(const el of all('[data-icon]')){
 const size=el.dataset.tool?20:16
 el.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24"><path d="'+icons[el.dataset.icon]+'"/></svg>')
}
const clone=structuredClone,templates=[hall,lodge,inn,court,mercer,rowan,crescent,sunlark,tudor,acorn,starfall,lantern,meridian,bellfoundry,vesper,twins,...Object.values(masonryPlans),refectory,concertHall,belfry,beacon,starspire,sentinel,westwatch,northwatch,moonwatch,dawngate,warden,astrology,zenith,fortressGate,highKeep,emberhall,oakHall,larkspur],previous=[],next=[]
const blank=()=>({...solve({rows:['#']}).recipe,name:'New house',rows:Array(10).fill('..........')})
const pad=(rows,n)=>Array.from({length:n},(_,i)=>(rows[i]||'').slice(0,n).padEnd(n,'.'))
const normalise=r=>r.kind==='building'?normalise(toPlan(clone(r))):({...blank(),...families[r.family],...(r.stone?{turretLevels:'single',turretRooms:{}}:{}),...clone(r),rows:pad(r.rows,Math.max(10,r.rows.length,r.rows[0].length))})
const floorNames=['Ground','First','Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth','Ninth','Tenth','Eleventh','Twelfth']
for(let n=10;n<=24;n++)$('size').add(new Option(n+' × '+n,n))
$('size').onchange=()=>{
 const n=+$('size').value
 if(trace(r.rows).cells.some(([x,y])=>x>=n||y>=n)||r.bridges.some(b=>bounds(b).slice(2).some(d=>d>n))){
  $('size').value=r.rows.length;return note('Move or erase the outer squares before shrinking the grid.')
 }
 edit(()=>r.rows=pad(r.rows,n),true)
}
const plans={...masonryPlans,fortressgate:fortressGate,highkeep:highKeep,emberhall,oakhall:oakHall,twinlodges:twins,moonwatch,starspire,sentinel,westwatch,northwatch,belfry,beacon,refectory,larkspur,dawngate,warden,astrology,zenith,concerthall:concertHall,greathall:masonryPlans.hall,vesper,bellfoundry,mercer,starfall,lantern,meridian,sunlark,acorn,tudor,rowan,crescent,inn,hall,court,lodge}
const shortcut=location.hash.slice(1)
const detail=new URLSearchParams(location.search).get('detail')
const linked=shortcut.startsWith('design=')&&window.opener
function openingPlan(){
 if(shortcut.startsWith('design=')){
  try{
   const design=JSON.parse(decodeURIComponent(shortcut.slice(7)))
   if(design.kind==='campus')throw Error('Open a building, not a layout.')
   return compile(design).recipe
  }catch(e){console.warn(e.message)}
 }
 if(!Object.hasOwn(detailViews,detail))return Object.hasOwn(plans,shortcut)?plans[shortcut]:rowan
 if(['Abutment','Newel','InsideGable','Rake','PostFoot'].includes(detail))return {...mercer,...families.starfall,family:'starfall'}
 if(['Swing','RoundLight'].includes(detail))return report
 if(['VesperHeel','VesperTurret'].includes(detail))return vesper
 if(['BellTower','Lantern','LibraryWing','LibraryReturn','LibraryOriel'].includes(detail))return belfry
 if(['Moonwatch','ReadingNook','HerbRoom','StarChart'].includes(detail))return moonwatch
 if(['Starspire','SouthGallery','StarVault','CarvedGate','TurretRoom','TurretArch','TurretCrown','NorthStep','NorthJoin','NorthWeb'].includes(detail))return starspire
 if(['GalleryLight','GalleryRail','GalleryHearth'].includes(detail))return starfall
 if(detail==='Dawngate')return dawngate
 if(detail==='ClockTower')return zenith
 if(detail==='CopperLantern')return astrology
 if(['DiningHall','RoseHall'].includes(detail))return refectory
 if(detail==='WardenFront')return warden
 if(['HighVault','AssemblyHall'].includes(detail))return concertHall
 if(detail==='Beacon')return beacon
 if(['Sentinel','GreatLight','StairCourt'].includes(detail))return sentinel
 if(detail==='Westwatch')return westwatch
 if(detail==='Northwatch')return northwatch
 if(['HallTruss','HallJoin','HallPorch','HallButtress'].includes(detail))return concertHall
 if(detail==='Saddles')return starfall
 if(detail==='CarvedRidge')return {...sunlark,carving:'compass'}
 if(['PlainRidge','GreatTimber','Rooflet','OrielRoof'].includes(detail))return sunlark
 if(detail==='BayClear'){
  const q=clone(lantern)
  q.overrides['Oriel/1/2/7/S'].glazing='clear'
  return q
 }
 return lantern
}
const study=new URLSearchParams(location.search).get('study')
const startPlan=variant(openingPlan(),detail,study)
let buildings=[],activeCell=null,drawing
let activeBridge=0,selectedFace='',zone='',r=normalise(startPlan),brush='#',cap='gable',data,view,tool='build',bay='door',direction='N',drag,hover,timer,rangeStart,raf,loading=true
const display={pom:true,painting:false,mode:'orbit',level:0,roof:true,street:true,night:false,seams:false,flues:false,location:'entry',doors:false,window:0,open:new Set()}
const states={showRoof:'roof',street:'street',night:'night',flues:'flues',seams:'seams',doors:'doors'}
const board=$('board')
function select(button,on){
 button.classList.toggle('on',on)
 button.setAttribute('aria-pressed',on?'true':'false')
}
function note(text){
 $('notice').textContent=text;$('notice').hidden=false
 clearTimeout(timer);timer=setTimeout(()=>$('notice').hidden=true,3100)
}
function remember(old){
 if(JSON.stringify(old)===JSON.stringify(r))return
 previous.push(old)
 if(previous.length>80)previous.shift()
 next.length=0
}
function edit(action,frame=false){
 const old=clone(r)
 action();remember(old);refresh(frame)
}
function travel(source,target){
 if(!source.length)return
 const prior=r.stone
 target.push(clone(r));r=source.pop()
 if(prior!==r.stone){
  display.mode='orbit';display.location='entry';display.painting=false
  display.roof=true;display.level=0;chosenId='';page(false)
 }
 refresh(prior!==r.stone)
}
$('undo').onclick=()=>travel(previous,next)
$('redo').onclick=()=>travel(next,previous)
addEventListener('keydown',e=>{
 if($('recipe').open||!e.metaKey&&!e.ctrlKey)return
 if(e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
 if(e.key.toLowerCase()==='y'){e.preventDefault();$('redo').click()}
})
for(const [label,isMasonry] of [['Timber plans',false],['Masonry plans',true]]){
 const group=document.createElement('optgroup')
 group.label=label
 for(const [index,p] of templates.entries())if(!!p.stone===isMasonry)group.append(new Option(p.name,index))
 $('preset').append(group)
}
$('preset').prepend(new Option('Custom plan',''))
$('preset').options[0].disabled=true
const syncMasonry=masonryControls(()=>({r,data}),display,edit,presentation,startWalk,resizeFloors,note)
$('seeGate').onclick=$('seeFront').onclick=()=>{
 display.mode='orbit';display.roof=true;display.painting=false
 presentation()
 view?.focusFront()
}
$('seeKeep').onclick=$('seeCrown').onclick=()=>{
 display.mode='orbit';display.roof=true;display.painting=false
 presentation()
 view?.focusCrown()
}
function focusBuilding(i){
 activeCell=buildings[i].cells[0]
 chosenId='';selectedFace='';zone='';display.location='entry';display.window=0
 $('ridgeTarget').value=''
 refresh(true)
}
$('lotSelect').onchange=e=>focusBuilding(+e.target.value)
$('saveLot').onclick=async()=>{
 if(!data||buildings.length<2)return
 try{
  const plan=individualPlan(data,buildings.indexOf(data))
  await download(plan.name,plan,'json',data)
  note('Saved '+plan.name+' as a separate plan.')
 }catch(e){note(e.message)}
}
$('placeDesign').onclick=()=>{
 if(!data)return note('Finish the floor plan before placing it.')
 try{
  const {site,adjusted}=buildings.length>1?siteFromPlots(buildings):{site:data.recipe}
  window.open('Academy.html'+(adjusted?'?spaced=1':'')+'#place='+encodeURIComponent(JSON.stringify(site)),'_blank')
 }catch(e){note(e.message)}
}
$('returnDesign').hidden=!linked
$('returnDesign').onclick=()=>{
 if(!window.opener||window.opener.closed)return note('The layout tab is closed. Save this recipe to import it later.')
 if(data&&buildings.length===1)window.opener.postMessage({action:'placeDesign',design:data.recipe},location.protocol==='file:'?'*':location.origin)
}
addEventListener('message',e=>{
 if(linked&&e.source===window.opener&&e.data?.action==='placed')note(e.data.message)
})
function load(p){
 if(p.kind==='campus')throw Error('Open a whole layout in Layout.')
 if(!!p.stone!==!!r.stone)page(false)
 display.painting=false
 const old=clone(r)
 activeCell=null;activeBridge=0;chosenId='';$('ridgeTarget').value='';view?.indicate('');selectedFace='';zone='';display.location='entry';display.flues=false;r=normalise(p);remember(old);brush='#';display.level=0;display.window=0;display.open.clear();display.mode='orbit';display.doors=false;display.roof=true;tool='build';refresh(true)
}
$('preset').onchange=e=>load(templates[Number(e.target.value)])
let chosenId='',inspecting=false
const unitOf=k=>knobs[k][3]||' cm'
function panels(detail){
 $('masonryPlan').hidden=!r.stone||!!detail
 $('details').hidden=detail!==true
 $('planSettings').hidden=!!detail
 $('inspector').hidden=detail!=='piece'
}
function page(detail){
 document.querySelector('aside').scrollTop=0
 if(detail&&display.painting)setPaint(false)
 inspecting=detail==='piece'
 $('gableTools').hidden=inspecting||!data?.roofs.some(framed)
 panels(detail)
 select($('editPlan'),!detail);select($('editStyle'),detail===true);select($('editPiece'),inspecting)
 $('stage').classList.toggle('picking',inspecting)
 view?.indicate(inspecting?chosenId:'')
 pieceControls()
}
function pick(id){
 const lot=/^(\d+):(.+)$/.exec(id)
 if(lot&&buildings[+lot[1]]){
  focusBuilding(+lot[1])
  id=lot[2]
 }
 if(id&&!data?.components.some(c=>c.id===id))throw Error('Unknown component '+id)
 chosenId=id
 page('piece')
 document.querySelector('aside').scrollTop=0
 return data?.components.find(c=>c.id===id)?.id||null
}
function patch(id,values){
 if(!data?.components.some(c=>c.id===id))throw Error('Unknown component '+id)
 if(values!==null&&(!values||typeof values!=='object'||Array.isArray(values)))throw Error('Use an object or null.')
 const overrides={...r.overrides},next={...overrides[id],...values}
 for(const key in next)if(next[key]===null)delete next[key]
 if(values===null||!Object.keys(next).length)delete overrides[id]
 else overrides[id]=next
 validate({...r,overrides})
 edit(()=>r.overrides=overrides)
 return {...overrides[id]}
}
const framed=o=>!(r.stone&&r.type==='hall'&&r.portal==='carved')&&o.profile&&o.edges.some(e=>e.gable&&!e.attach)
const trussId=o=>['Verge',o.level,...o.cells[0]].join('/')
$('editGable').onclick=()=>pick($('editGable').dataset.target)
$('trussReset').onclick=()=>patch(chosenId,{postBend:null,beamBend:null,braceBend:null,timberVariation:null,gableWonk:null})
$('trussSweep').onclick=()=>patch(chosenId,gableShapes.Swept)
$('trussCrook').onclick=()=>patch(chosenId,gableShapes.Crooked)
function pieceControls(){
 if(!inspecting)return
 const list=data?.components||[],item=list.find(o=>o.id===chosenId)
 if(!item)chosenId=''
 const types=[...new Set(list.map(o=>o.kind))].sort()
 const count=Object.keys(r.overrides).length
 $('pieceFocus').disabled=!item
 $('resetAll').disabled=!count
 $('resetAll').textContent='Reset all ('+count+')'
 $('resetPiece').disabled=!r.overrides[chosenId]
 $('pieceName').textContent=chosenId||'No piece selected'
 $('pieceHelp').textContent=item?'Building values follow Style. Reset restores inheritance for one setting. Changes are saved in the recipe.':'Select a component to edit it. A star marks a piece with local settings.'
 $('trussStyles').hidden=true
 let tiers=false
 if(item?.kind==='Verge'){
  const roof=data.roofs.find(o=>['Verge',o.level,...o.cells[0]].join('/')===chosenId)
  const frames=roof?.profile?.frames||[]
  if(roof&&framed(roof)){
   $('trussStyles').hidden=false
   $('pieceHelp').textContent='Wonkiness varies individual studs and braces. Both ends of the timbers stay seated.'
  }
  if(frames.length){
   tiers=true
   const span=Math.max(...frames.map(t=>t.span))
   const group=frames.filter(t=>t.span===span&&t.side===frames.find(a=>a.span===span).side)
   $('pieceHelp').textContent=span+' m gable · '+group.length+' timber tiers. Wonkiness varies individual timbers. Stud width sizes the curved braces. Both gables on this roof share these settings.'
  }
 }
 if(item?.kind==='TurretRoom'){
  const index=list.filter(c=>c.kind==='TurretRoom').indexOf(item)
  const room=data.turretRooms[index]
  if(room)$('pieceHelp').textContent=(room.rails.length-1)+' tiers above the main windows. Vertical bow shapes the corner posts. Beam camber shapes the wraparound rails.'
 }
 const box=$('pieceFields')
 if(!rangeStart){
  $('pieceType').replaceChildren(new Option('Choose type',''),...types.map(k=>new Option(k,k)))
  $('pieceType').value=item?.kind||''
  $('pieceId').replaceChildren(...list.filter(c=>c.kind===item?.kind).map(o=>new Option((r.overrides[o.id]?'★ ':'')+o.id.split('/').slice(1).join(' · '),o.id)))
  $('pieceId').value=chosenId;$('pieceId').disabled=!item
 }
 const fieldKey=chosenId+':'+tiers+':'+$('trussStyles').hidden+':'+item?.fields.join(',')
 if(box.dataset.id!==fieldKey){
  box.dataset.id=fieldKey;box.replaceChildren()
  for(const k of item?.fields||[]){
  if(item.kind==='Verge'&&((k==='gableWonk'&&$('trussStyles').hidden)||(!tiers&&['girderWidth','beamBend'].includes(k))))continue
   const row=document.createElement('div'),id='local-'+k,attr=knobs[k]
   const title=attr?attr[0]:({cover:'Roof finish',trim:'Ridge',hipTrim:'Diagonal hips',valleyTrim:'Valleys',edgeTrim:'Eaves & gables',bands:'Straps',windowShape:'Window shape',carving:'Carving',masonry:'Masonry',porch:'Entrance cover',dressing:'Window trim',palette:'Material palette',shutters:'Shutters',turretGlass:'Tower glass',glazing:'Glazing'})[k]
   row.innerHTML='<div class="line"><label for="'+id+'">'+title+'<output></output></label><button title="Use house setting" aria-label="Reset '+title+'"></button></div>'
   const input=document.createElement(attr?'input':'select')
   input.id=id
   if(attr){
    input.type='range';input.min=attr[1];input.max=attr[2]
    input.oninput=()=>{
     rangeStart??=clone(r)
     const local=r.overrides[chosenId]??={}
     local[k]=Number(input.value)
     queue()
    }
    input.onchange=()=>{if(rangeStart)remember(rangeStart);rangeStart=null;refresh()}
   }else{

    for(const [value,text] of Object.entries(choices[k]))input.add(new Option(text,value))
    input.onchange=()=>patch(chosenId,{[k]:k==='glazing'&&input.value==='auto'?null:input.value})
   }
   row.querySelector('button').onclick=()=>patch(chosenId,{[k]:null})
   row.append(input);box.append(row)
  }
 }
 for(const k of item?.fields||[]){
  if(item.kind==='Verge'&&((k==='gableWonk'&&$('trussStyles').hidden)||(!tiers&&['girderWidth','beamBend'].includes(k))))continue
  const input=$('local-'+k),row=input.parentNode,button=row.querySelector('button')
  const v=r.overrides[chosenId]?.[k]
  button.textContent=v===undefined?'House':'Reset'
  button.disabled=v===undefined
  input.value=v??r[k]??(k==='ridgeWidth'?(r.overrides[chosenId]?.trimWidth??r.trimWidth):undefined)??(k==='turretGlass'?'auto':0)
  if(['masonry','dressing','beamBend'].includes(k)&&item.kind==='Window')input.disabled=(r.overrides[chosenId]?.windowShape??r.windowShape)==='lancet'
  if(k==='shutters')input.disabled=(r.overrides[chosenId]?.windowShape??r.windowShape)!=='square'
  if(knobs[k])row.querySelector('output').textContent=input.value+unitOf(k)
 }
}
$('pieceType').onchange=e=>pick(data?.components.find(o=>o.kind===e.target.value)?.id||'')
$('pieceId').onchange=e=>pick(e.target.value)
$('showPick').onchange=()=>view?.showPick($('showPick').checked)
$('pieceFocus').onclick=()=>{
 if(!['orbit','cut'].includes(display.mode)){display.mode='orbit';presentation(true)}
 if(!view?.focus())note('This piece is hidden. Check Roof, Paving and the current floor.')
}
$('resetPiece').onclick=()=>patch(chosenId,null)
$('resetAll').onclick=()=>edit(()=>r.overrides={})
$('editPiece').onclick=()=>page('piece')
$('clear').onclick=()=>{page(false);load(blank())}
$('editStyle').onclick=()=>page(true)
$('editPlan').onclick=()=>page(false)
const widths={postWidth:['Main posts',18,28],studWidth:['Wall studs',8,21],girderWidth:['Girders',16,36],joistWidth:['Joists',7,18]}
const finishes=['cover','trim','hipTrim','valleyTrim','edgeTrim','bands','glazing','dressing','windowShape','carving','masonry','porch']
for(const b of all('[data-family]'))b.onclick=()=>edit(()=>{
 r.family=b.dataset.family
 Object.assign(r,families[r.family])
})
for(const k of finishes)for(const [value,title] of Object.entries(choices[k]))$(k).add(new Option(title,value))
$('pom').onchange=e=>{display.pom=e.target.checked;view?.display(display)}
const sizing={...knobs,...widths}
delete sizing.shade
delete sizing.gableWonk
for(const [k,[title,lo,hi]] of Object.entries(sizing)){
 const label=document.createElement('label')
 label.innerHTML=title+'<output id="'+k+'Val"></output><input aria-label="'+title+'" type="range" id="'+k+'" min="'+lo+'" max="'+hi+'">'
 $(k==='ridgeWidth'?'ridgeControl':widths[k]?'widths':k==='sillDepth'?'sillControl':k==='roofLift'?'liftControl':['trimWidth','trimBow','trimTwist','dormerRise'].includes(k)?'trimControl':'bends').append(label)
 $(k).oninput=()=>{rangeStart??=clone(r);r[k]=Number($(k).value);queue()}
 $(k).onchange=()=>{if(rangeStart)remember(rangeStart);rangeStart=null;refresh()}
}
for(const b of all('[data-palette]'))b.onclick=()=>edit(()=>r.palette=b.dataset.palette)
for(const k of ['storybook','skirting','shutters','lining','ceiling',...finishes])$(k).onchange=()=>edit(()=>r[k]=$(k).type==='checkbox'?$(k).checked:$(k).value)
// Keep per-roof defaults in the existing Flashing inspector. On a branched
// roof the same panel also addresses individual, continuous ridge lines.
function ridgeControls(){
 const select=$('ridgeTarget'),last=select.value
 const lines=new Map()
 for(const f of data?.folds||[])if(f.ridgeId){
  const length=Math.hypot(f.b[0]-f.a[0],f.b[1]-f.a[1])
  lines.set(f.ridgeId,(lines.get(f.ridgeId)||0)+length)
 }
 const options=[new Option('All roofs','')]
 for(const [i,roof] of (data?.roofs||[]).entries()){
  const key=[roof.level,...roof.cells[0]].join('/')
  const matches=[...lines].filter(([id])=>id.startsWith('Ridge/'+key+'/'))
  if(!matches.length)continue
  options.push(new Option('Roof '+(i+1)+' · level '+roof.level+' · '+roof.cells.length*4+' m²','Flashing/'+key))
  if(matches.length>1||r.overrides[matches[0][0]])for(const [id,length] of matches){
   const [x,y,u,v]=id.split('/').slice(-4).map(Number)
   options.push(new Option('↳ '+length.toFixed(1)+' m · '+(x===u?'N–S':'E–W')+' · '+(x+u)/4+', '+(-(y+v)/4),id))
  }
 }
 select.replaceChildren(...options)
 select.value=options.some(o=>o.value===last)?last:''
 const id=select.value,local=r.overrides[id]||{}
 const map=$('ridgeMap'),cells=data?.roofs.flatMap(t=>t.cells)||[]
 map.style.display=options.length>2?'block':'none'
 if(options.length>2&&cells.length){
  const xs=cells.map(v=>v[0]*2),ys=cells.map(v=>v[1]*2)
  const box=[Math.min(...xs)-2,Math.min(...ys)-2,Math.max(...xs)-Math.min(...xs)+6,Math.max(...ys)-Math.min(...ys)+6]
  map.setAttribute('viewBox',box.join(' '))
  const roofs=cells.map(([x,y])=>'<rect fill="#c5d3c6" width="2.04" height="2.04" x="'+x*2+'" y="'+y*2+'"/>')
  const ridges=[...lines.keys()].map(key=>{
   const [x,y,u,v]=key.split('/').slice(-4).map(Number)
   const roof='Flashing/'+key.split('/').slice(1,4).join('/')
   const target=options.some(o=>o.value===key)?key:roof
   const color=key===id||roof===id?'#b64713':'#245646'
   const path='M'+x+' '+(-y)+'L'+u+' '+(-v)
   return '<g data-ridge="'+target+'" style="cursor:pointer"><path d="'+path+'" stroke="'+color+'" stroke-linecap="round" stroke-width="4" vector-effect="non-scaling-stroke"/><path d="'+path+'" stroke="transparent" stroke-width="14" vector-effect="non-scaling-stroke"/></g>'
  })
  map.innerHTML=roofs.join('')+ridges.join('')
 }
 const parent=id.startsWith('Ridge/')?r.overrides['Flashing/'+id.split('/').slice(1,4).join('/')]||{}:{}
 const style={...r,...parent,...local}
 $('trim').value=style.trim
 $('ridgeWidth').value=style.ridgeWidth??style.trimWidth
 $('ridgeWidthVal').textContent=$('ridgeWidth').value+' cm'
 $('ridgeInfo').textContent=style.ridgeWidth==null?'Follows cap width':id?(local.ridgeWidth==null?'Inherited width':'Local width'):'Other trim keeps its size'
 $('resetRidge').textContent=id?'Inherit':'Use cap width'
 $('resetRidge').disabled=id?local.trim==null&&local.ridgeWidth==null:r.ridgeWidth==null
}
function setRidge(values){
 const id=$('ridgeTarget').value
 const dest=id?(r.overrides[id]??={}):r
 for(const [k,v] of Object.entries(values))if(v===null)delete dest[k];else dest[k]=v
 if(id&&!Object.keys(dest).length)delete r.overrides[id]
}
$('ridgeMap').onclick=e=>{
 const id=e.target.closest('[data-ridge]')?.dataset.ridge
 $('ridgeTarget').value=id||''
 ridgeControls()
}
$('ridgeTarget').onchange=ridgeControls
$('trim').onchange=e=>edit(()=>setRidge({trim:e.target.value}))
$('ridgeWidth').oninput=e=>{rangeStart??=clone(r);setRidge({ridgeWidth:Number(e.target.value)});queue()}
$('resetRidge').onclick=()=>edit(()=>setRidge($('ridgeTarget').value?{trim:null,ridgeWidth:null}:{ridgeWidth:null}))
const entryKey=({x,y,side})=>[x,y,side].join('/')
const chosenEntry=()=>data?.doors.find(d=>entryKey(d)===$('doorTarget').value)
function entryDetail(){
 const d=chosenEntry()
 for(const b of all('[data-shape]')){
  b.hidden=b.dataset.shape==='college'&&!data?.levels[0].core
  b.disabled=!d
  select(b,b.dataset.shape===d?.style)
 }
 $('doorNote').textContent=!d?'Add a ground-floor entrance in Floor plan.':d.style==='college'?'Paired doors swing inward. Choose the college entrance in Walk to start on its landing.':d.style==='round'?'Two bays share a 2.30 m round opening. Changing shape restores the other bay.':'A round door replaces a neighbouring wall or window and uses two bays.'
}
$('doorTarget').onchange=entryDetail
for(const b of all('[data-shape]'))b.onclick=()=>{
 const d=chosenEntry()
 if(!d)return
 const styles=r.doorStyles.filter(t=>t.slice(0,3).join('/')!==entryKey(d))
 styles.push([d.x,d.y,d.side,b.dataset.shape])
 try{solvePlots({...r,doorStyles:styles})}catch(e){return note(e.message)}
 edit(()=>r.doorStyles=styles)
}
function styleControls(){
 for(const b of all('[data-family]'))select(b,r.family===b.dataset.family)
 $('shutters').disabled=r.windowShape!=='square'
 for(const k of ['storybook','skirting'])$(k).checked=r[k]
 for(const k of ['shutters','lining','ceiling',...finishes])$(k).value=r[k]
 for(const k in sizing)if(k!=='ridgeWidth'){$(k).value=r[k];$(k+'Val').textContent=r[k]+unitOf(k)}
 ridgeControls()
 for(const b of all('[data-palette]'))select(b,r.palette===b.dataset.palette)
 const old=$('doorTarget').value
 const options=(data?.doors||[]).map(d=>new Option(({N:'North',S:'South',E:'East',W:'West'})[d.side]+' · '+d.x+', '+d.y,entryKey(d)))
 $('doorTarget').replaceChildren(...options)
 if(options.some(o=>o.value===old))$('doorTarget').value=old
 entryDetail()
}
// Remove a style only when its entrance disappears or a new obstruction
// takes the neighbouring bay. Invalid drafts keep their settings for undo.
function trimEntrances(p){
 if(!p.doorStyles.length)return
 let base
 try{base=solvePlots({...p,doorStyles:[]}).buildings.flatMap(b=>b.doors)}catch{return}
 const keep=[]
 for(const t of p.doorStyles){
  if(!base.some(d=>entryKey(d)===t.slice(0,3).join('/')))continue
  try{solvePlots({...p,doorStyles:[...keep,t]});keep.push(t)}
  catch{note('The surround no longer fits. Restored the arched entrance.')}
 }
 p.doorStyles=keep
}
for(const s of ['door','window','oriel','fireplace','wall','brace','hatch','dormer','auto']){
 const b=document.createElement('button')
 b.textContent=s==='oriel'?'Bay window':s[0].toUpperCase()+s.slice(1);b.dataset.bay=s
 b.onclick=()=>{
  bay=s;showTools();draw()
  if(s==='dormer'){display.roof=true;if(display.mode==='cut')display.mode='orbit';presentation()}
 }
 $('bayPanel').append(b)
}
for(const s of ['N','E','S','W']){
 const b=document.createElement('button')
 b.textContent=({N:'↑ N',S:'↓ S',W:'← W',E:'→ E'})[s];b.dataset.dir=s
 b.onclick=()=>{direction=s;showTools()}
 $('directions').append(b)
}
$('auto').onclick=()=>edit(()=>r.stair='auto')
const isDormer=()=>tool==='roof'?cap==='dormer':tool==='bays'&&bay==='dormer'
const atEdge=()=>tool==='jet'||tool==='bays'||tool==='roof'
$('tallRise').onchange=e=>{brush=e.target.value;showTools()}
for(const b of all('[data-rise]'))b.onclick=()=>{brush=b.dataset.rise;showTools()}
for(const b of all('[data-cap]'))b.onclick=()=>{cap=b.dataset.cap;showTools();draw()}
function bridgeFrom(a,b){
 const axis=$('bridgeAxis').value,dx=1+Math.abs(a.x-b.x),dy=1+Math.abs(a.y-b.y)
 return {at:[Math.min(a.x,b.x),Math.min(a.y,b.y)],axis,length:axis==='X'?dx:dy,width:axis==='X'?dy:dx,
  floor:+$('bridgeFloor').value,style:$('bridgeStyle').value}
}
function spanPanel(){
 $('bridgePanel').hidden=tool!=='bridge'
 if(tool!=='bridge')return
 if(activeBridge>=r.bridges.length)activeBridge=-1
 const b=r.bridges[activeBridge]
 $('bridgeTarget').replaceChildren(new Option('+ New bridge',-1),...r.bridges.map((p,i)=>new Option('Bridge '+(i+1)+'  ·  '+(2*p.length)+' × '+2*(p.width||1)+' m',i)))
 $('bridgeTarget').value=activeBridge
 $('removeBridge').disabled=!b
 $('crossing').hidden=!b||!data
 if(b){
  $('bridgeAxis').value=b.axis
  $('bridgeStyle').value=b.style||'timber'
  $('bridgeFloor').value=b.floor||1
 }
}
$('bridgeTarget').onchange=e=>{activeBridge=+e.target.value;showTools();draw()}
$('removeBridge').onclick=()=>edit(()=>{r.bridges.splice(activeBridge,1);activeBridge=-1;clean()})
function visitSpan(route){
 const at=r.bridges[activeBridge]?.at
 if(!at||!data)return
 const i=buildings.findIndex(b=>bridgeAt(b.recipe,...at))
 if(i<0)return
 if(data!==buildings[i])focusBuilding(i)
 const local=data.recipe.bridges.indexOf(bridgeAt(data.recipe,...at))
 startWalk(route+':'+local)
}
$('walkUnder').onclick=()=>visitSpan('under')
$('walkOver').onclick=()=>visitSpan('over')
function setSpan(b,index){
 const trial={...r,floors:Math.max(r.floors,b.floor+1),bridges:r.bridges.slice()}
 trial.bridges[index]=b
 try{checkBridges(trial,(p,x,y)=>heightAt({...p,bridges:[]},x,y))}
 catch(e){note(e.message);showTools();draw();return}
 edit(()=>{
  activeBridge=index;r=trial
  clean()
  if(r.stair!=='auto'){
   const [x,y,s]=r.stair,[u,v]=dirs[s]
   if([-1,0,1,2].some(t=>bridgeAt(r,x+t*u,y+t*v)))r.stair='auto'
  }
 })
}
for(const id of ['bridgeStyle','bridgeFloor','bridgeAxis'])$(id).onchange=()=>{
 const b=r.bridges[activeBridge]
 if(!b)return
 const [x,y,u,v]=bounds(b)
 setSpan(bridgeFrom({x,y},{x:u-1,y:v-1}),activeBridge)
}
function showTools(){
 spanPanel()
 $('jetPanel').hidden=tool!=='jet'
 const pick=chosen()
 $('jetFace').textContent=pick?({W:'West',S:'South',E:'East',N:'North'})[pick.anchor[2]]+' · '+pick.edges.length*2+' m':'Select a face'
 $('jDepth').textContent=pick?pick.depth+' cm':''
 $('jSlider').disabled=!pick;$('jSlider').value=pick?.depth||0
 $('jReset').disabled=!pick||!r.jetties.some(it=>pick.edges.includes(it.slice(0,3).join('/')))
 $('brush').hidden=tool!=='build'
 $('roofs').hidden=tool!=='roof'
 if(fixedHeight(brush)>r.floors)brush='#'
 const high=r.floors>6
 $('tallRise').hidden=!high
 $('brush').querySelector('.seg').hidden=high
 if(high){
  $('tallRise').replaceChildren(new Option('Full','#'),...Array.from({length:r.floors},(_,i)=>new Option((i+1)+' '+(i?'storeys':'storey'),heights[i+1])))
  $('tallRise').value=brush
 }
 const bridgeFloor=$('bridgeFloor'),limit=r.stone?11:5
 while(bridgeFloor.options.length<limit){
  const i=bridgeFloor.options.length+1
  bridgeFloor.add(new Option(i+'th floor',i))
 }
 if(bridgeFloor.options.length>limit){
  if(+bridgeFloor.value>limit)bridgeFloor.value=1
  bridgeFloor.options.length=limit
 }
 for(const b of all('[data-rise]')){select(b,b.dataset.rise===brush);b.disabled=Number(b.dataset.rise)>r.floors}
 for(const b of all('[data-cap]'))select(b,b.dataset.cap===cap)
 for(const b of all('[data-tool]'))select(b,b.dataset.tool===tool)
 for(const b of all('[data-bay]'))select(b,b.dataset.bay===bay)
 for(const b of all('[data-dir]'))select(b,b.dataset.dir===direction)
 $('bayPanel').hidden=tool!=='bays';$('stairsPanel').hidden=tool!=='stair'
 $('guidance').textContent={
  bridge:'Drag the gap between full-height rooms, or drag through a house to open a lane. Click a blue span to edit it.',
  jet:r.floors===1?'Add an upper storey to project a wall.':'Select a blue wall, then set its depth. Adjacent jetties meet at a shared corner.',
  build:'Drag to paint rooms. Choose a number for a lower wing. Use Plan bend below to curve the house.',
  roof:cap==='turret'?'Click an exposed upper edge to add or remove a turret. Leave two rows of space outside.':isDormer()?'Click the middle of three matching bays to add or remove a dormer.':'Click a roof edge to switch the entire straight run between a hip and a gable.',
  erase:'Drag across squares to remove them. Bay edits on the removed edges are cleared.',
  bays:bay==='fireplace'?'Click the back edge of a hearth. Repeat on another storey to share the stack. Click again to remove it.':bay==='dormer'?'Click the middle of three outside bays to add or remove a dormer. Leave two rows of depth.':'Click an edge on this floor. Inside, use Door for a passage or Auto to remove the partition.',
  stair:'Choose the uphill direction and click the first stair square. Leave a clear square at each end.'
 }[tool]
}
for(const b of all('[data-tool]'))b.onclick=()=>{
 tool=b.dataset.tool
 if(tool==='bridge'&&activeBridge<0&&r.bridges.length)activeBridge=0
 showTools()
 if(tool==='jet'&&r.floors>1){
  display.level=1;$('level').value=1
  if(!chosen())selectedFace=available().find(f=>f.depth)?.edges[0]||available()[0]?.edges[0]||''
  showTools();presentation()
 }
 if(tool==='roof'){display.mode='orbit';display.roof=true;presentation()}
 if(tool==='bays'&&display.level===r.floors){display.level=r.floors-1;$('level').value=display.level;presentation()}
 draw()
 if(tool==='stair'&&r.floors===1&&!r.loft)note('Choose at least two storeys to add stairs.')
}
function setPaint(on){
 display.painting=on;hover=null
 if(on){
  page(false);display.flues=false;display.seams=false
  if(display.mode!=='plan')display.mode='cut'
  display.roof=false
 }
 presentation(true);draw()
}
$('paint3d').onclick=()=>setPaint(!display.painting)
addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||$('recipe').open||e.target.matches('input,textarea,select'))return
 if(e.key.toLowerCase()==='p')$('paint3d').click()
 if(e.key==='Escape'&&display.painting)setPaint(false)
})
function presentation(frame=false){
 if(['fly','walk','inside'].includes(display.mode))display.painting=false
 $('stage').classList.toggle('painting',display.painting)
 select($('paint3d'),display.painting)
 $('brushTag').hidden=!display.painting
 const n=data?.views.length||0
 $('viewInside').disabled=!n
 $('viewWalk').disabled=$('viewRoom').disabled=!data
 $('flues').hidden=!data?.stacks.length
 if(!data?.stacks.length)display.flues=false
 if(display.mode==='walk'&&(!data||!display.roof))display.mode='orbit'
 $('walkPanel').hidden=display.mode!=='walk'
 display.window=n?display.window%n:0
 if(display.mode==='inside'&&(!n||!display.roof))display.mode='orbit'
 $('lights').hidden=display.mode!=='inside'
 $('which').textContent='Dormer '+(display.window+1)+' / '+n
 $('sash').textContent=display.open.has(data?.views[display.window]?.edge)?'Close window':'Open window'

 for(const b of all('[data-view]'))select(b,b.dataset.view===display.mode)
 for(const [id,k] of Object.entries(states))select($(id),display[k])
 $('hint').textContent=display.painting?'Drag to paint  ·  Shift-drag to orbit or pan  ·  Scroll to zoom  ·  Esc to finish':display.mode==='fly'?'WASD to fly  ·  Q down / E up  ·  Shift for speed  ·  Drag to look  ·  Esc to exit':display.mode==='walk'?'WASD to move   ·   Drag to look   ·   Choose a starting point   ·   Esc to exit':display.flues?'Each colour follows one fireplace up to its own chimney outlet':display.mode==='inside'?'Drag to look around   ·   Scroll to step closer   ·   Use the arrows to visit each dormer':display.seams&&display.roof?'Roof lines   ·   Gold ridges   /   White hips   /   Cyan valleys':display.mode==='plan'?'North is up   ·   Drag to pan   ·   Scroll to zoom':'Drag to orbit   ·   Scroll to zoom   ·   Right-drag to pan'
 if(data||display.painting)view?.display(display,frame)
 view?.gridMode(r,display.painting,display.level,!!data,frame)
}
for(const b of all('[data-view]'))b.onclick=()=>{
 if(b.dataset.view==='walk')return startWalk('entry')
 display.flues=false;display.mode=b.dataset.view;display.roof=['orbit','inside','fly'].includes(display.mode);display.seams=false;presentation(display.painting)
}
for(const [button,key] of Object.entries(states))$(button).onclick=()=>{
 display[key]=!display[key]
 if(key==='flues'&&display.flues){display.mode='orbit';display.seams=false;display.roof=true}
 if(key==='seams')display.flues=false
 if(key==='seams'&&display.seams)display.roof=true
 if(display.mode==='cut'&&display.roof)display.mode='orbit'
 presentation()
}
$('prevLight').onclick=()=>{display.window+=data.views.length-1;presentation()}
$('nextLight').onclick=()=>{display.window++;presentation()}
function startWalk(location='entry'){
 const count=data?.stacks.reduce((n,s)=>n+s.fire.length,0)||0
 const span=/^(under|over):(\d+)$/.exec(location)
 const lookout=turretStops(data).find(stop=>'lookout:'+stop.id===location)
 const porch=/^porch:(\d+)$/.exec(location)
 const allowed=(porch&&data?.doors[+porch[1]]?.style==='college')||lookout||(location==='gatewalk'&&data?.gateApron?.beacon)||(location==='approach'&&data?.gateApron)||(location==='gallery'&&data?.levels[0].core?.gallery)||(location==='vault'&&data?.components.some(c=>c.kind==='Vault'))||(/^turret:\d+$/.test(location)&&data?.wells?.[0]?.turret&&+location.slice(7)<r.floors)||(/^deck:\d+$/.test(location)&&+location.slice(5)<r.floors+Number(r.loft))||['entry','room'].includes(location)||(span?data?.recipe.bridges[span[2]]:Number.isInteger(+location)&&+location>=0&&+location<count)
 if(!data||!allowed)throw Error('Choose an available walk location.')
 Object.assign(display,{location:String(location),mode:'walk',doors:true,seams:false,roof:true,flues:false})
 $('location').value=display.location
 if(lookout){$('lookoutRoom').value=lookout.id;$('lookoutUse').value=lookout.use}
 presentation();view?.resetWalk(display.location)
 return view?.position()
}
$('viewRoom').onclick=()=>startWalk('room')
$('location').onchange=e=>startWalk(e.target.value)
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('recipe').open&&['inside','walk','fly'].includes(display.mode))$('viewOrbit').click()})
function inspectDormer(index,open){
 const win=data?.views[index]
 if(!Number.isInteger(index)||!win)throw Error('Choose an existing dormer by its zero-based index.')
 if(open!==undefined&&typeof open!=='boolean')throw Error('Set open to true or false.')
 if(open===true)display.open.add(win.edge)
 if(open===false)display.open.delete(win.edge)
 display.mode='inside';display.flues=false;display.roof=true;display.seams=false;display.window=index
 presentation()
 return {edge:win.edge,open:display.open.has(win.edge)}
}
$('sash').onclick=()=>inspectDormer(display.window,!display.open.has(data.views[display.window].edge))
addEventListener('keydown',e=>{
 if(display.mode!=='inside'||$('recipe').open||e.target.matches('input,select,textarea'))return
 if(e.key==='ArrowRight')$('nextLight').click()
 if(e.key==='ArrowLeft')$('prevLight').click()
})
$('home').onclick=()=>display.mode==='fly'?$('viewOrbit').click():display.painting?presentation(true):view?.frame(true)
$('level').onchange=e=>{
 display.level=Number(e.target.value)
 if(display.mode!=='plan')display.mode='cut'
 display.roof=false;syncMasonry(data);presentation();draw()
}
for(const b of all('[data-f]'))b.onclick=()=>resizeFloors(Number(b.dataset.f))
function resizeFloors(count){edit(()=>{
 r.floors=count
 if(r.stone){
  if(r.floors>1&&r.storeyHeight>6)r.storeyHeight=5
  for(const k of Object.keys(r.turretRooms))if(+k.split(':')[1]>=count)delete r.turretRooms[k]
  for(const k of Object.keys(r.rooms))if(+k>=count)delete r.rooms[k]
 }
 r.rows=r.rows.map(row=>[...row].map(ch=>fixedHeight(ch)>r.floors?'#':ch).join(''))
 r.bridges=r.bridges.filter(b=>(b.floor||1)<r.floors)
 if(r.floors===1)r.jetty=0
 clean()
 r.bays=r.bays.filter(it=>it[0]<r.floors)
 if(r.floors===1)r.stair='auto'
})}
$('storeyHeight').onchange=()=>{
 const el=$('storeyHeight')
 if(!el.value||!el.checkValidity()){el.value=r.storeyHeight;return note('Choose a floor height of 3 to '+el.max+' m.')}
 edit(()=>r.storeyHeight=+el.value,true)
}
$('loft').onchange=()=>edit(()=>{r.loft=$('loft').checked;if(!r.loft&&r.floors===1)r.stair='auto'})
$('front').onchange=()=>edit(()=>r.front=$('front').value)
const override=()=>r.roofStyles.find(o=>o.at.join()===zone)
$('zone').onchange=e=>{zone=e.target.value;refresh()}
$('inherit').onclick=()=>edit(()=>r.roofStyles=r.roofStyles.filter(t=>t.at.join()!==zone))
const available=()=>data?.faces.filter(f=>!r.turrets.some(t=>f.edges.includes(t.join('/'))))||[]
const chosen=()=>available().find(f=>f.edges.includes(selectedFace))
function changeFace(cm){
 const face=chosen()
 if(!face)return
 r.jetties=r.jetties.filter(it=>!face.edges.includes(it.slice(0,3).join('/')))
 if(cm!=null)r.jetties.push([...face.anchor,cm])
}
$('jReset').onclick=()=>edit(()=>changeFace(null))
$('jSlider').oninput=e=>{rangeStart??=clone(r);changeFace(Number(e.target.value));queue()}
$('jSlider').onchange=()=>{if(rangeStart)remember(rangeStart);rangeStart=null;refresh()}
$('bendAxis').onchange=e=>edit(()=>r.bendAxis=e.target.value)
const profile=()=>data?.roofs.find(t=>(t.anchor||t.cells[0]).join()===zone)?.profile||data?.roofs.at(-1)?.profile
$('relative').onchange=e=>edit(()=>{
 const p=profile(),params={...r,...override()},relative=e.target.checked
 if(zone&&!override())r.roofStyles.push({at:zone.split(',').map(Number)})
 // Pinned controls retain their units when the house mode changes.
 if(!zone)for(const local of r.roofStyles){
  if(local.curve!=null||local.bow!=null)local.relative??=r.relative
 }
 const dest=zone?override():r
 if(p)for(const [k,scale] of [['curve',p.slope*.84],['bow',p.slope*p.maxD*.34]]){
  dest[k]=Math.min(100,Math.round(params[k]*(relative?1/scale:scale)))
 }
 dest.relative=relative
})
function paintProfile(){
 const p=profile(),plot=$('sectionLine')
 plot.innerHTML=''
 if(p){
  const {section,maxD,slope}=p
  const height=Math.max(...section.flatMap(t=>t.slice(1)))+.38*slope
  const line=k=>section.map(([x,...h],i)=>(i?'L':'M')+(7+(x+.38)/(maxD+.38)*96)+' '+(57-(h[k]+.38*slope)*49/height)).join('')
  plot.innerHTML='<path d="'+line(1)+'V58H7Z" fill="#cfded1"/><path d="'+line(0)+'" stroke="#aa6b40" stroke-dasharray="3 3"/><path d="'+line(1)+'" stroke="#295649" stroke-width="2.4" fill="none"/>'
  const lift=Math.round((section[0][2]-section[0][1])*100)
  $('shapeNote').textContent='Sweep flattens the lower slope. The eave is '+Math.abs(lift)+' cm '+(lift>=0?'above':'below')+' the straight pitch at midspan.'
 }
 const v=r.bend*1.5
 $('bendLine').innerHTML='<g transform="translate(55 32) rotate('+(r.bendAxis==='X'?0:-90)+') scale('+(r.bendAxis==='X'?1:.61)+')"><path d="M-46 -10Q0 '+(-10-v)+' 46 -10V10Q0 '+(10-v)+' -46 10Z" fill="#cfded1" stroke="#295649" stroke-width="2"/><path d="M-46 0H46" stroke="#aa6b40" stroke-dasharray="3 3"/></g>'
}
const sliders=['pitch','curve','bow','bias','jetty','wonk','bend']
for(const k of sliders){
 $(k).oninput=()=>{
  rangeStart??=clone(r)
  if(zone&&k!=='jetty'&&k!=='bend'){
   if(!override())r.roofStyles.push({at:zone.split(',').map(Number)})
   override()[k]=Number($(k).value)
  }else r[k]=Number($(k).value)
  queue()
 }
 $(k).onchange=()=>{if(rangeStart)remember(rangeStart);rangeStart=null;refresh()}
}
function queue(){
 if(!raf)raf=requestAnimationFrame(()=>{raf=null;refresh()})
}
function deckArea({polygon:p,half:[w,d]}){
 if(!p)return 4*w*d
 return Math.abs(p.reduce((s,[x,y],j)=>{
  const [u,v]=p[(j+1)%p.length]
  return s+x*v-y*u
 },0))/2
}
function refresh(frame=false){
 panels(inspecting?'piece':$('editStyle').classList.contains('on'))
 $('returnDesign').disabled=true

 display.level=Math.min(display.level,r.floors-1+Number(r.loft))
 $('level').replaceChildren(...Array.from({length:r.floors+Number(r.loft)},(_,i)=>new Option(i===r.floors?'Loft':floorNames[i]+' floor',i)))
 $('level').value=display.level
 $('size').value=r.rows.length
 $('undo').disabled=!previous.length;$('redo').disabled=!next.length
 const index=templates.findIndex(p=>JSON.stringify(normalise(p))===JSON.stringify(r))
 $('preset').value=index<0?'':index
 $('name').textContent=r.name==='ConcertHall'?'Concert Hall':r.name
 for(const b of all('[data-f]'))select(b,Number(b.dataset.f)===r.floors)
 let problem=''
 trimEntrances(r)
 try{
  buildings=plots(r).buildings
  data=buildings.find(b=>activeCell&&has(b.recipe.rows,...activeCell))||buildings[0]
  activeCell=data.cells[0]
  drawing=preview(buildings,data)
 }catch(e){data=null;drawing=null;buildings=[];problem=e.message}
 const multi=buildings.length>1
 $('lotPanel').hidden=!multi
 $('placeDesign').hidden=!!linked&&!multi
 $('placeDesign').textContent=multi?'Open '+buildings.length+' buildings in Layout ↗':'Place in a new layout ↗'
 $('returnDesign').hidden=!linked||multi
 if(multi){
  $('lotSelect').replaceChildren(...buildings.map((b,i)=>new Option('Building '+(i+1)+' · '+b.cells.length*4+' m²',i)))
  $('lotSelect').value=buildings.indexOf(data)
 }
 syncMasonry(data);styleControls();pieceControls()
 const truss=data?.roofs.filter(framed).sort((a,b)=>b.profile.frames.length-a.profile.frames.length||b.cells.length-a.cells.length)[0]
 $('gableTools').hidden=!truss||inspecting
 if(truss){
  $('gableSummary').textContent=(truss.profile.frames.length?Math.max(...truss.profile.frames.map(t=>t.span))+' m timber gable':'Gable timbers')
  $('editGable').dataset.target=trussId(truss)
 }
 if(data){
  const roofOptions=data.roofs.map((roof,i)=>{
   const at=roof.anchor||roof.cells[0]
   return new Option((roof.level===r.floors?'Main roof':'Wing '+(i+1))+' · '+roof.cells.length*4+' m²'+(roof.anchor?' *':''),at.join())
  })
  $('zone').replaceChildren(new Option('House defaults',''),...roofOptions)
  if(!roofOptions.some(el=>el.value===zone))zone=''
  $('zone').value=zone
  const labels=data.stacks.flatMap((st,j)=>st.fire.map(h=>'Hearth '+(j+1)+' · '+floorNames[h.floor]))
  $('location').replaceChildren(new Option('Entrance','entry'),new Option('Across the room','room'),...labels.map((s,i)=>new Option(s,String(i))))
  if(r.stone)for(let i=0;i<=data.last;i++)$('location').add(new Option(floorNames[i]+' floor','deck:'+i))
  for(const stop of turretStops(data))$('location').add(new Option('Turret '+stop.label,'lookout:'+stop.id))
  for(const [i,d] of data.doors.entries())if(d.style==='college')$('location').add(new Option('College entrance · '+d.side+' '+d.x+', '+d.y,'porch:'+i))
  if(data.gateApron?.beacon)$('location').add(new Option('West beacon','gatewalk'))
  if(data.gateApron)$('location').add(new Option('Gate approach','approach'))
  if(data.levels[0].core?.gallery)$('location').add(new Option('Upper gallery','gallery'))
  if(data.components.some(c=>c.kind==='Vault'))$('location').add(new Option('Beneath the vault','vault'))
  if(data.wells?.[0]?.turret)for(let f=0;f<data.recipe.floors;f++)$('location').add(new Option('Stair turret · '+floorNames[f],'turret:'+f))
  data.recipe.bridges.forEach((b,i)=>{
   $('location').add(new Option('Under bridge '+(i+1),'under:'+i))
   $('location').add(new Option('Across bridge '+(i+1),'over:'+i))
  })
  if(![...$('location').options].some(o=>o.value===display.location))display.location='entry'
  $('location').value=display.location
 }
 $('inherit').hidden=!override()
 const params={...r,...override()}
 for(const k of sliders)$(k).value=params[k]
 $('storeyHeight').value=r.storeyHeight;$('loft').checked=r.loft;$('front').value=r.front;$('jetty').disabled=r.floors===1
 $('relative').checked=params.relative
 $('bendAxis').value=r.bendAxis;$('bendVal').textContent=r.bend+'%'
 paintProfile()
 const unit=params.relative?'%':' cm'
 $('drop').textContent=params.bow+unit;$('weight').textContent=params.bias+'%'
 $('crook').textContent=params.wonk+'%';$('over').textContent=r.jetty+' cm'
 $('angle').textContent=params.pitch+'°';$('sweep').textContent=params.curve+unit
 showTools()
 const cells=data?buildings.flatMap(b=>b.cells):trace(mask(r,0)).cells
 const area=!multi&&data?.wells?.length?data.decks.filter(d=>d.floor===0).reduce((total,d)=>total+deckArea(d),0):4*cells.length
 $('area').textContent=cells.length+' squares  ·  '+Math.round(area)+' m² footprint'
 $('stage').classList.toggle('invalid',!data)
 $('returnDesign').disabled=!data||multi
 $('export').disabled=!data||!view
 $('message').hidden=!!data&&!loading
 if(!data){
  $('counts').textContent='Draft footprint'
  $('foot').textContent=''
  const strong=document.createElement('strong')
  strong.textContent=cells.length?'Check the plan':'Draw your house'
  $('message').replaceChildren(strong,document.createTextNode(problem))
 }else{
  if(!view)$('message').textContent='Preparing timber and slate…'
  const n=drawing.plan.reduce((sum,p)=>sum+(drawing.surfaces[p[1]]?.faces.length??modules[p[1]].faces.length),0)
  const count=data.folds.filter(f=>f.type==='valley'&&f.outer).length
  $('counts').textContent=r.floors+(r.floors===1?' storey':' storeys')+(r.loft?' + loft':'')+'   ·   '+(data.wells?.length?Math.round(data.decks.reduce((n,d)=>n+deckArea(d),0)):4*data.plan.filter(p=>p[1].startsWith('PlankFloor')||/^Chimney[0-9]+_Floor/.test(p[1])).length)+' m² floor panels   ·   '+count+(count===1?' valley':' valleys')+(r.hearths.length?'  ·  '+r.hearths.length+(r.hearths.length===1?' hearth':' hearths'):'')
  if(multi)$('counts').textContent=buildings.length+' buildings · '+Math.round(area)+' m² footprint · Inspecting building '+(buildings.indexOf(data)+1)
  $('foot').textContent=drawing.plan.length+' placements  /  '+n.toLocaleString('en-GB')+' triangles'+(data.shutterStops?.length?'  /  '+data.shutterStops.length+' shutter stops':'')
  view?.build(data,frame,drawing)
 }
 if(inspecting)view?.indicate(chosenId)
 presentation(frame);draw()
}
function draw(){
 const n=r.rows.length,size=n*32
 const outline=data?.decks?.filter(d=>!d.floor&&d.lookout==null&&d.polygon&&d.at.join()===data.origin?.join())||[]
 const edges=outline.map(({at:[x,y],polygon})=>polygon.map(([u,v])=>[(x+u)*16,-(y+v)*16]))
 const rooms=data?.levels?.[0].core?.lookouts||[]
 const turrets=rooms.map(q=>q.polygon.map(([u,v])=>[(data.origin[0]+u)*16,-(data.origin[1]+v)*16]))
 const gallery=data?.levels?.[0].core?.gallery
 if(gallery)edges.push(gallery.polygon.map(([u,v])=>[(data.origin[0]+u)*16,-(data.origin[1]+v)*16]))
 const coords=edges.concat(turrets).flat(),axis=k=>coords.map(p=>p[k])
 const left=Math.min(0,...axis(0)),top=Math.min(0,...axis(1))
 board.setAttribute('viewBox',[left,top,Math.max(size,...axis(0))+22-left,Math.max(size,...axis(1))+22-top].join(' '))
 board.setAttribute('aria-label','Editable '+n+' by '+n+' footprint, 2 m per square')
 $('brushTag').textContent=($('tools').querySelector('.on')?.textContent||'Build')+'   ·   '+$('level').selectedOptions[0].text+'   ·   '+(hover?'x '+hover.x+'   y '+hover.y+(atEdge()?'  '+hover.side:''):'2 m grid')
 const floor=Math.min(display.level,r.floors-1),whole=tool==='build'||tool==='erase'||tool==='roof'||isDormer()
 const rows=whole?mask(r,0):mask(r,floor),cells=trace(rows).cells
 let svg='<defs><pattern id="squares" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" stroke="#b7c2b6" stroke-width="1.1" fill="none"/></pattern></defs><g transform="translate(19 19)">'
 svg+='<rect width="'+size+'" height="'+size+'" fill="#f3f3e9" stroke="#c8cfc0"/>'
 for(let n=0;n<r.rows.length;n++){
  const t=n*32+16
  svg+='<g font-family="ui-monospace,monospace" font-size="11" fill="#697b72" text-anchor="middle"><text x="'+t+'" y="-6">'+n+'</text><text x="-11" y="'+(t+4)+'">'+n+'</text></g>'
 }
 for(const [x,y] of trace(r.rows).cells){
  const h=heightAt(r,x,y)
  const fill=buildings.length>1&&!has(data.recipe.rows,x,y)?'#d8d8cc':zone&&data?.roofs.some(q=>(q.anchor||q.cells[0]).join()===zone&&q.cells.some(p=>p[0]===x&&p[1]===y))?'#a9c7d2':!has(rows,x,y)?'#e7e6db':h===r.floors?'#ccdacb':h===1?'#edd1a4':'#becfdd'
  svg+='<rect x="'+x*32+'" y="'+y*32+'" width="32" height="32" fill="'+fill+'"/>'
  if(whole&&h!==r.floors)svg+='<text x="'+(x*32+16)+'" y="'+(y*32+19)+'" text-anchor="middle" fill="#875d37" font-family="system-ui" font-size="10">'+h+'</text>'
 }
 svg+='<rect width="'+size+'" height="'+size+'" fill="url(#squares)"/>'
 function drawSpan(b,i){
  const [x,y,u,v]=bounds(b),w=32*(u-x),h=32*(v-y),focus=tool==='bridge'&&i===activeBridge
  const color=i===-2?'#a74e18':focus?'#07587a':'#3a7992'
  const under=(whole?0:floor)<(b.floor||1)
  svg+='<g transform="translate('+32*x+' '+32*y+')"><rect x="2" y="2" width="'+(w-4)+'" height="'+(h-4)+'" rx="2" fill="'+color+'" fill-opacity="'+(under?.12:.27)+'" stroke="'+color+'" stroke-width="'+(focus?2.4:1.3)+'" '+(under?'stroke-dasharray="4 2"':'')+'/>'
  const n=(b.axis==='X'?w:h)/2-7
  svg+='<path transform="translate('+w/2+' '+h/2+') rotate('+(b.axis==='X'?0:90)+')" stroke="'+color+'" stroke-width="1.8" d="M-'+n+' 0H'+n+'m-4 -4l4 4-4 4M-'+n+' 0l4 -4m-4 4l4 4" fill="none"/></g>'
 }
 r.bridges.forEach(drawSpan)
 if(drag?.bridge)drawSpan(bridgeFrom(drag.start,drag.last),-2)
 for(const {a,b,kind,skip,style,portal,joint} of data?buildings.flatMap(b=>b.wall.filter(w=>w.f===(whole?0:floor))):trace(rows).edges){
  if(skip)continue
  const x=a[0]*16,y=-a[1]*16,rot=Math.atan2(a[1]-b[1],b[0]-a[0])*180/Math.PI
  svg+='<g transform="translate('+x+' '+y+') rotate('+rot+')"><path d="M0 0H32" stroke="#284d42" stroke-width="3.8"/>'
  if(portal)svg+='<path d="M0 0H'+(joint?64:32)+'" stroke="#c37b25" stroke-width="6"/>'
  else if(style==='round')svg+='<path d="M0 0H64" stroke="#284d42" stroke-width="3.8"/><path d="M14 0H50" stroke="#f4f3e9" stroke-width="5"/><path d="M14 0V-36A36 36 0 0 1 50 0" fill="#edbb6a70" stroke="#ab6631" stroke-width="1.7"/>'
  else if(kind==='door')svg+='<path d="M5 0H27" stroke="#f4f3e9" stroke-width="5"/><path d="M5 0V-22A22 22 0 0 1 27 0" fill="#edbb6a70" stroke="#ab6631" stroke-width="1.7"/>'
  if(kind==='window'||kind==='hatch')svg+='<path d="M7 0H25" stroke="'+(kind==='window'?'#eafbfc':'#eeb75c')+'" stroke-width="2.2"/><path d="M16 -2V2" stroke="#35594c" stroke-width="1.6"/>'
  if(kind==='oriel')svg+='<path d="M5 0L9 9H23L27 0Z" stroke="#285766" stroke-width="2" fill="#d5f0ed"/>'
  if(kind==='brace')svg+='<path d="M9 -4L16 -1L23 -4" stroke="#476356" stroke-width="1.45" fill="none"/>'
  svg+='<rect width="5" height="5" x="-2.5" y="-2.5" fill="#1e3b32"/></g>'
 }
 for(const roof of buildings.flatMap(b=>b.roofs))for(const e of roof.edges.filter(e=>e.gable)){
  svg+='<path d="M'+e.a[0]*16+' '+(-e.a[1]*16)+' L'+e.b[0]*16+' '+(-e.b[1]*16)+'" stroke="#a34025" stroke-width="4"/>'
 }
 if(data?.wells?.length){
  const w=data.wells[0],[x,y]=w.at
  const R=data.decks[0].half[0]*16
  if(!edges.length)edges.push([[-R,-R],[R,-R],[R,R],[-R,R]].map(([u,v])=>[x*16+u,-y*16+v]))
  for(const edge of edges){
   const balcony=gallery&&edge===edges.at(-1)
   svg+='<polygon points="'+edge.join(' ')+'" stroke="'+(balcony?'#9a561e':'#254e41')+'" stroke-width="3" fill="'+(balcony?'#eda953':'#deeadd')+'" fill-opacity=".35"/>'
  }
  for(const [i,points] of turrets.entries()){
   if(display.level<rooms[i].start||display.level>=r.floors)continue
   const q=rooms[i],[cx,cy]=q.center,u=(x+cx)*16,v=-(y+cy)*16
   svg+='<polygon points="'+points.join(' ')+'" stroke="#26615e" stroke-width="2.5" fill="#b0dcd0" fill-opacity=".72"><title>'+q.side+' turret room</title></polygon>'
   svg+='<path d="M'+u+' '+v+' l'+(-q.dx*(q.p+.42)*16)+' '+(q.dy*(q.p+.42)*16)+'" stroke="#28685d" stroke-width="6" stroke-linecap="round"/>'
   svg+='<circle cx="'+u+'" cy="'+v+'" r="9" fill="#24544c"/><text x="'+u+'" y="'+(v+4)+'" fill="#fff" font-size="12" text-anchor="middle">'+(i+1)+'</text>'
  }
  const angle=w.turret?-w.turret.roll:w.sign<0?180:0
  svg+='<g transform="translate('+x*16+' '+(-y*16)+') rotate('+angle+')"><rect x="'+w.x0*16+'" y="'+(-w.y2*16)+'" width="'+(w.x2-w.x0)*16+'" height="'+(w.y2-w.y0)*16+'" stroke="#536e62" fill="#fffaf0"/><path d="M'+w.x0*16+' '+(-w.y0*16)+' V'+(-w.y1*16)+'H'+w.x2*16+'V'+(-w.y0*16)+'" stroke="#99562d" fill="none" stroke-width="3"/></g>'
 }
 for(const [x,y,s] of r.dormers){
  const [u,v]=dirs[s]
  svg+='<g transform="translate('+(x*32+16+u*9)+' '+(y*32+16+v*9)+') rotate('+({S:0,W:90,N:180,E:-90})[s]+')"><path d="M-7 3V-2L0 -7L7 -2V3Z" fill="#42677a" stroke="#fffbee" stroke-width="1.1"/></g>'
 }
 for(const [x,y,s] of r.turrets){
  const [u,v]=dirs[s]
  svg+='<g transform="translate('+(x*32+16+u*32)+' '+(y*32+16+v*32)+')"><path d="M-12 -5L-5 -12H5L12 -5V5L5 12H-5L-12 5Z" fill="#dcc692" stroke="#855422" stroke-width="2"/><circle r="3" fill="#855422"/></g>'
 }
 for(const {x,y,side,fires} of buildings.flatMap(b=>b.stacks)){
  const [u,v]=dirs[side]
  svg+='<g transform="translate('+(x*32+16+u*7)+' '+(y*32+16+v*7)+')"><rect x="-9" y="-8" width="18" height="16" rx="2" fill="#783526"/><path d="M0 -6Q-9 4 0 6Q8 6 4 -1L2 2Z" fill="'+(fires.includes(floor)?'#ffbf54':'#c0a797')+'"/></g>'
 }
 for(const {x,y,s} of buildings.flatMap(b=>b.flights)){
  svg+='<g transform="translate('+(32*x+16)+' '+(32*y+16)+') rotate('+({N:0,S:180,E:90,W:-90})[s]+')"><rect x="-11" y="-46" width="22" height="60" stroke="#5c7566" fill="#f6eedb"/>'
  for(let i=-40;i<14;i+=6)svg+='<path d="M-11 '+i+'h22" stroke="#93a396"/>'
  const path=turns(r.storeyHeight)?'M-6 9V-37H6V9M2 2L6 9L10 2':'M0 9V-40M-5 -32L0 -40L5 -32'
  svg+='<path d="'+path+'" stroke-width="2" fill="none" stroke="#8c4c28"/></g>'
 }
 for(const face of available())if(tool==='jet'||face.depth&&floor>0){
  for(const key of face.edges){
   const {a,b,side}=data.levels[1].sides.get(key),[u,v]=dirs[side],d=face.depth*.16
   const color=tool==='jet'&&face===chosen()?'#bf682b':'#286d8c'
   svg+='<path d="M'+a[0]*16+' '+(-a[1]*16)+'l'+(u*d)+' '+(v*d)+'l'+((b[0]-a[0])*16)+' '+((a[1]-b[1])*16)+'l'+(-u*d)+' '+(-v*d)+'" stroke="'+color+'" stroke-width="'+(tool==='jet'?4:1.5)+'" fill="'+color+'" fill-opacity=".36"/>'
  }
 }
 if(hover){
  const {x,y,side}=hover
  if(atEdge()){
   const line={N:'M0 0H32',E:'M32 0V32',S:'M0 32H32',W:'M0 0V32'}[side]
   svg+='<path transform="translate('+32*x+' '+32*y+')" d="'+line+'" stroke="#df883b" stroke-width="6"/>'
  }else{
   for(const d of tool==='stair'?[0,1]:[0]){
    const ax=x+dirs[direction][0]*d,ay=y+dirs[direction][1]*d
    svg+='<rect x="'+ax*32+'" y="'+ay*32+'" width="32" height="32" fill="'+(tool==='erase'?'#b9514477':'#e4ab557d')+'" stroke="#964d24"/>'
   }
  }
 }
 view?.highlight(hover,tool,direction,isDormer(),data||display.painting?r:null)
 board.innerHTML=svg+'</g>'
 $('cursor').textContent=hover?'x '+hover.x+'   y '+hover.y+(atEdge()?'   '+hover.side:''):'North ↑'
}
function locate(e){
 const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(board.getScreenCTM().inverse())
 return cellAt([(pt.x-19)/32,(pt.y-19)/32])
}
function cellAt(uv){
 if(!uv)return null
 const [u,v]=uv,x=Math.floor(u),y=Math.floor(v)
 if(x<0||x>=r.rows.length||y<0||y>=r.rows.length)return null
 const distances=[v-y,x+1-u,y+1-v,u-x]
 return {x,y,side:['N','E','S','W'][distances.indexOf(Math.min(...distances))]}
}
function clean(){
 const upper=trace(mask(r,1)),occupied=new Set()
 r.jetties=r.jetties.filter(([x,y,s])=>{
  const e=upper.sides.get([x,y,s].join('/'))
  if(!e?.outer||occupied.has(e))return false
  const group=run(upper.edges,e),[u,v]=dirs[s]
  group.forEach(q=>occupied.add(q))
  return group.every(p=>!heightAt(r,p.x+u,p.y+v)&&[-1,1].every(j=>!heightAt(r,p.x+u+v*j,p.y+v-u*j)))
 })
 r.bays=r.bays.filter(([f,x,y,s,k])=>{
  const [u,v]=dirs[s],h=heightAt(r,x+u,y+v)
  if(!onFloor(r,f,x,y))return false
  if(bridgeAt(r,x+u,y+v)&&!onFloor(r,f,x+u,y+v))return ['wall','brace','window'].includes(k)
  if(['window','hatch','oriel'].includes(k))return !h||h<f
  return k!=='door'||!f||h>f
 })
 r.hearths=r.hearths.filter(([f,x,y])=>onFloor(r,f,x,y)&&!bridgeAt(r,x,y))
 r.turrets=r.turrets.filter(([x,y,s])=>!bridgeAt(r,x,y)&&heightAt(r,x,y)>1&&!heightAt(r,x+dirs[s][0],y+dirs[s][1]))
 const seen=new Set()
 r.roofStyles=r.roofStyles.filter(({at:[x,y]})=>{
  if(!heightAt(r,x,y)||seen.has(x+','+y))return false
  const queue=[[x,y]]
  for(const [a,b] of queue){
   if(seen.has(a+','+b))continue
   seen.add(a+','+b)
   for(const [i,j] of Object.values(dirs))if(heightAt(r,a+i,b+j)===heightAt(r,x,y))queue.push([a+i,b+j])
  }
  return true
 })
 r.dormers=r.dormers.filter(it=>canLight(r,it))
 const used=new Set()
 r.gables=r.gables.filter(([x,y,s])=>{
  const [u,v]=dirs[s],n=heightAt(r,x,y)
  if(!n||heightAt(r,x+u,y+v)>=n||used.has([x,y,s].join()))return false
  const es=trace(mask(r,n-1,true)).edges
  for(const p of es){const [a,b]=dirs[p.side];p.attach=heightAt(r,p.x+a,p.y+b)>n}
  const e=es.find(a=>a.x===x&&a.y===y&&a.side===s)
  if(!e)return false
  for(const q of run(es,e))used.add([q.x,q.y,s].join())
  return true
 })
}
function paint(x,y){
 if(bridgeAt(r,x,y)){note('Use Bridge to select or remove a span.');return}
 const ch=tool==='build'?brush:'.'
 if(r.rows[y][x]===ch)return
 const old=r.rows[y][x]
 r.rows[y]=r.rows[y].slice(0,x)+ch+r.rows[y].slice(x+1)
 r.bays=r.bays.filter(([f,a,b,s])=>{
  const [u,v]=dirs[s]
  if(a+u!==x||b+v!==y)return true
  return ((old==='#'?r.floors:fixedHeight(old))>f)===(heightAt(r,x,y)>f)
 })
 clean()
 if(ch!=='#')r.stair='auto'
}
function applyCell({x,y,side}){
 let s=side
 const rows=tool==='bays'&&!isDormer()||tool==='jet'?mask(r,display.level):r.rows.map((row,y)=>[...row].map((v,x)=>heightAt(r,x,y)?'#':'.').join(''))
 if(atEdge()&&!has(rows,x,y)){
  x+=dirs[s][0];y+=dirs[s][1];s=({N:'S',S:'N',E:'W',W:'E'})[s]
 }
 if(!has(rows,x,y))return note('Select a filled square on this storey.')
 if(tool==='jet'){
  const face=available().find(f=>f.edges.includes([x,y,s].join('/')))
  if(!face)return note('Choose a blue exterior face away from a lower roof or turret.')
  selectedFace=face.edges[0];showTools();draw();return
 }
 const trial=clone(r)
 if(tool==='stair'){
  if(r.floors<2&&!r.loft)return note('Add a second storey before placing stairs.')
  trial.stair=[x,y,direction]
 }else if(tool==='roof'&&cap==='turret'){
  const i=trial.turrets.findIndex(t=>t.join()===[x,y,s].join())
  if(i<0)trial.turrets.push([x,y,s])
  else trial.turrets.splice(i,1)
 }else if(tool==='bays'&&bay==='fireplace'){
  const f=display.level,i=trial.hearths.findIndex(t=>t.join()===[f,x,y,s].join())
  if(i<0)trial.hearths.push([f,x,y,s])
  else trial.hearths.splice(i,1)
 }else if(tool==='roof'&&cap==='gable'){
  const h=heightAt(r,x,y),es=trace(mask(r,h-1,true)).edges
  for(const e of es){const [u,v]=dirs[e.side];e.attach=heightAt(r,e.x+u,e.y+v)>h}
  const e=es.find(a=>a.x===x&&a.y===y&&a.side===s&&!a.attach)
  if(!e)return note('Select an exposed roof edge.')
  const group=run(es,e),inGroup=([a,b,c])=>group.some(q=>q.x===a&&q.y===b&&c===s)
  if(trial.gables.some(inGroup))trial.gables=trial.gables.filter(it=>!inGroup(it))
  else{
   trial.gables.push([x,y,s]);trial.dormers=trial.dormers.filter(it=>!inGroup(it))
  }
 }else if(isDormer()){
  const i=trial.dormers.findIndex(([a,b,k])=>a===x&&b===y&&s===k)
  if(i===-1)trial.dormers.push([x,y,s])
  else trial.dormers.splice(i,1)
 }else{
  const f=display.level
  if(f>=r.floors)return note('Choose a full storey for bays. Add loft windows with Roofs → Dormer.')
  trial.bays=trial.bays.filter(([l,i,j,t])=>id(l,i,j,t)!==id(f,x,y,s))
  if(bay!=='auto')trial.bays.push([f,x,y,s,bay])
 }
 trimEntrances(trial)
 try{plots(trial)}catch(err){if(data)return note(err.message)}
 edit(()=>r=trial)
}
function startStroke(e,cell){
 if(e.button!==0||drag)return
 hover=cell;if(!hover)return
 e.preventDefault()
 if(atEdge()||tool==='stair'){applyCell(hover);return}
 if(e.currentTarget===board)board.setPointerCapture(e.pointerId)
 if(tool==='bridge'){
  drag={bridge:true,start:hover,last:hover,pointer:e.pointerId}
  draw();return
 }
 drag={old:clone(r),last:hover,pointer:e.pointerId}
 paint(hover.x,hover.y);queue()
}
function moveStroke(e,cell){
 if(JSON.stringify(hover)===JSON.stringify(cell))return
 hover=cell
 if(drag&&cell&&drag.pointer===e.pointerId){
  if(drag.bridge){drag.last=cell;draw();return}
  let {x,y}=drag.last
  while(x!==cell.x||y!==cell.y){
   if(Math.abs(cell.x-x)>=Math.abs(cell.y-y))x+=Math.sign(cell.x-x)
   else y+=Math.sign(cell.y-y)
   paint(x,y)
  }
  drag.last=cell;queue()
 }else draw()
}
function endStroke(e){
 if(drag?.bridge&&drag.pointer===e.pointerId){
  const {start,last}=drag;drag=null
  if(e.type!=='pointerup'){draw();return}
  const hit=bridgeAt(r,start.x,start.y)
  if(hit){activeBridge=r.bridges.indexOf(hit);showTools();draw();return}
  setSpan(bridgeFrom(start,last),r.bridges.length);return
 }
 if(drag&&drag.pointer===e.pointerId){remember(drag.old);drag=null;refresh()}
}
board.onpointerdown=e=>startStroke(e,locate(e))
board.onpointermove=e=>moveStroke(e,locate(e))
board.onpointerup=board.onpointercancel=board.onlostpointercapture=endStroke
board.onpointerleave=()=>{hover=null;draw()}
$('json').onclick=()=>{
 $('source').value=JSON.stringify(r,null,2).replace(/\[\s*(\d+),\s*(\d+),\s*("[NESW]")\s*\]/g,'[$1, $2, $3]').replace(/\[\s*(\d+),\s*(\d+),\s*(\d+),\s*("[NESW]"),\s*("[a-z]+")\s*\]/g,'[$1, $2, $3, $4, $5]')
 $('result').textContent=''
 $('recipe').showModal()
}
$('close').onclick=()=>$('recipe').close()
$('load').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const file=e.target.files[0]
 if(file){$('source').value=await file.text();$('result').textContent='';e.target.value=''}
}
for(const k of ['apply','save'])$(k).onclick=async()=>{
 try{
  const input=JSON.parse($('source').value),spec=plots(input)
  if(k==='save'){await download(spec.recipe.name,spec.recipe,'json',spec);$('result').textContent='Recipe saved.';return}
  load(spec.recipe);$('recipe').close()
 }catch(e){$('result').textContent=e.message}
}
$('export').onclick=async()=>{
 if(!data)return
 $('export').disabled=true
 try{await download(r.name,r,'glb',data===buildings[0]?drawing:preview(buildings,buildings[0]));note(buildings.length>1?'Exported all buildings.':'Exported the complete building.')}
 catch(err){note(err.message)}
 finally{$('export').disabled=!data}
}
window.MedievalFloorPlanner=window.Alderwick=Object.freeze({
 // Match a saved view to a second renderer in the exported asset's coordinates.
 inspect({eye,target,fovY=60}){
  const point=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)
  if(!point(eye)||!point(target)||eye.every((v,i)=>v===target[i])||!Number.isFinite(fovY)||fovY<=0||fovY>=180)
   throw Error('Supply distinct eye and target points and a vertical field of view between 0 and 180 degrees.')
  if(!view||!data)throw Error('Open a valid plan before inspecting a view.')
  display.mode='fly';display.roof=true;display.flues=false;display.seams=false;presentation()
  return view.inspect([eye,target],fovY)
 },
 compile:compileDrawing,plots,inspectDormer,select:pick,patch,selection:()=>chosenId||null,walk:startWalk,position:()=>view?.position(),read:()=>clone(r),
 apply:input=>{const p=plots(input);load(p.recipe);return clone(r)}
})
refresh(true)
studio($('stage'),pick).then(scene=>{loading=false;view=scene
 view.bindGrid((e,p)=>startStroke(e,cellAt(p)),(e,p)=>moveStroke(e,cellAt(p)),endStroke,board.onpointerleave)
 refresh(true)
 if(Object.hasOwn(detailViews,detail)){
  display.mode='fly'
  presentation()
  view.inspect(detailViews[detail])
  if(detail==='HallTruss'&&Object.hasOwn(gableShapes,study)&&!shortcut){
   pick(studyFocus[detail])
   $('showPick').checked=false
   view.showPick(false)
  }
 }else{
  const stop=new URLSearchParams(location.search).get('walk')
  if(stop&&Array.from($('location').options).some(o=>o.value===stop))startWalk(stop)
 }
}).catch(e=>{
 $('message').textContent='3D view unavailable. '+e.message
 console.error(e)
})
