import {names,types,toPlan} from './masonry.cjs'
import {palettes} from './college.cjs'
import {styles as crownStyle} from './clock-tower.cjs'
import {styles as keepRoof} from './keep-roof.cjs'
import {styles as gateCourt} from './gate-court.cjs'
import {styles as gateFront} from './gate-front.cjs'
import {styles as hallFront} from './hall-front.cjs'
import {styles as wagon} from './wagon-vault.cjs'
import {uses as hallUse,finishes} from './hall-work.cjs'
import {defaults,options as towerSettings,supports,turretUses,turretStops} from './tower-profile.cjs'
import {uses} from './campus-rooms.cjs'

const settings={...towerSettings,...finishes,hallUse,hallFront,gateFront,gateCourt,crownStyle,keepRoof}
export const masonryPlans=Object.fromEntries(types.map(type=>[type,toPlan({type})]))
const $=id=>document.getElementById(id)
const options=(id,object)=>$(id).replaceChildren(...Object.entries(object).map(([id,label])=>new Option(label,id)))
export function masonryControls(current,display,edit,present,walk,resize,note){
 options('footprint',{plain:'Straight bays',...names})
 for(const [key,choices] of Object.entries(settings)){
  options(key,choices)
  $(key).onchange=e=>{
   const focus=({keepRoof:'seeKeep',crownStyle:'seeCrown',hallFront:'seeFront',gateCourt:'seeGate',gateFront:'seeGate'})[key]
   edit(()=>{
    const r=current().r
    r[key]=e.target.value
    if(key==='gateFront'){
     r.portal='carved'
     r.fortified=false
    }
    if(key==='hallFront'&&r[key]!=='classic')r.portal='carved'
   },!focus)
   if(focus&&display.mode==='orbit'&&!display.painting)$(focus).click()
  }
 }
 $('roomFloor').onchange=e=>{
  $('level').value=e.target.value
  $('level').dispatchEvent(new Event('change'))
 }
 $('walkCourt').onclick=()=>walk('gatewalk')
 $('walkGate').onclick=()=>walk('approach')
 $('seeGallery').onclick=()=>walk('gallery')
 $('seeVault').onclick=()=>walk('vault')
 options('lookoutUse',turretUses)
 const selected=()=>turretStops(current().data).find(s=>s.id===$('lookoutRoom').value)
 $('lookoutRoom').onchange=()=>$('lookoutUse').value=selected()?.use||'empty'
 $('lookoutUse').onchange=e=>{
  const room=selected(),use=e.target.value
  if(room)edit(()=>{
   const choices=current().r.turretRooms
   if(use==='empty')delete choices[room.key]
   else choices[room.key]=use
  })
 }
 $('walkLookout').onclick=()=>walk('lookout:'+$('lookoutRoom').value)
 $('walkTurret').onclick=()=>walk('turret:'+display.level)
 $('inRoom').onclick=()=>walk('deck:'+display.level)
 $('whole').onclick=()=>{display.roof=true;display.mode='orbit';present(true)}
 $('roomUse').onchange=e=>edit(()=>{
  const {r}=current()
  if(e.target.value)r.rooms[display.level]=e.target.value
  else delete r.rooms[display.level]
 })
 $('footprint').onchange=e=>edit(()=>{
  const {r}=current()
  r.type=e.target.value
  if(r.type!=='hall'&&Object.hasOwn(wagon,r.vault))r.vault='rib'
  if(!supports(r.type)&&r.towerWindows==='stacked')r.towerWindows='great'
 },true)
 $('towerFloors').onchange=e=>{
  const count=+e.target.value,r=current().r
  if(!Number.isInteger(count)||count<1||count>12||r.ports.some(p=>+p.split('-')[1]>=count)){
   e.target.value=r.floors
   return note('Use 1–12 storeys and keep all linked floors.')
  }
  resize(count)
 }
 $('stoneLoft').onchange=e=>edit(()=>{
  const r=current().r
  r.loft=e.target.checked
  if(r.loft&&r.storeyHeight>6)r.storeyHeight=5
 })
 $('towerFort').onchange=e=>edit(()=>current().r.fortified=e.target.checked)
 $('stoneStyle').onchange=e=>{
  const {r}=current(),stone=e.target.value
  if(!stone&&(r.floors>6||r.storeyHeight>6)){
   e.target.value=r.stone
   return note('Timber framing fits up to six storeys, each up to 6 m.')
  }
  edit(()=>{
   if(!stone){
    for(const k of ['type','stone','rooms','turretRooms','fortified','phase','facing',...Object.keys(settings)])delete r[k]
    r.doorStyles=r.doorStyles.filter(t=>t[3]!=='college')
    if(!r.ports.length){delete r.ports;delete r.abutments}
    return
   }
   if(!r.stone)Object.assign(r,defaults,{type:'plain',rooms:{},turretRooms:{},fortified:false,phase:0,facing:[1,-1],ports:r.ports||[],abutments:r.abutments||[],windowShape:'lancet',shutters:'none'})
   r.stone=stone
   r.palette=palettes[stone].frame
  })
 }
 return data=>{
  const {r}=current(),f=display.level
  $('stoneStyle').value=r.stone||''
  $('storeyHeight').max=r.stone&&r.floors===1&&!r.loft?16.6:6
  $('storeys').hidden=!!r.stone
  $('towerFort').parentNode.hidden=!['gate','drum','keep'].includes(r.type)
  if(!r.stone)return
  $('towerFort').checked=r.fortified
  $('footprint').value=r.type
  $('towerRules').hidden=!supports(r.type)
  options('vault',r.type==='hall'?{...towerSettings.vault,...wagon}:towerSettings.vault)
  for(const key of Object.keys(settings))$(key).value=r[key]??defaults[key]??'classic'
  for(const key of ['stairTurret','gallery'])for(const opt of $(key).options){
   const side=['S','E','N','W'].indexOf(opt.value)
   opt.disabled=side>=0&&(r.ports.some(p=>p.startsWith(side+'-'))||opt.value===r[key==='gallery'?'stairTurret':'gallery'])
  }
  const tower=supports(r.type)
  $('towerWindows').querySelector('option[value="stacked"]').disabled=!tower
  $('towerWindows').parentNode.hidden=!tower&&!(r.fortified&&['gate','keep'].includes(r.type))
  $('apex').parentNode.hidden=!['spire','dome'].includes(r.type)
  $('portal').parentNode.hidden=!tower&&!['gate','keep','hall'].includes(r.type)
  $('wingWindows').parentNode.hidden=r.type==='hall'
  $('hallUse').parentNode.hidden=r.type!=='hall'
  $('hallLight').parentNode.hidden=r.type!=='hall'
  $('ribFinish').parentNode.hidden=r.type!=='hall'||!['rib','star'].includes(r.vault)
  $('hallCrest').parentNode.hidden=r.type!=='hall'
  $('hallGable').parentNode.hidden=r.type!=='hall'||!r.hallFront||r.hallFront==='classic'||r.portal!=='carved'
  $('gateCourt').parentNode.hidden=r.type!=='gate'||r.gateFront!=='lantern'||r.fortified||r.portal!=='carved'
  $('gateFront').parentNode.hidden=r.type!=='gate'
  $('hallFront').parentNode.hidden=r.type!=='hall'
  $('keepRoof').parentNode.hidden=r.type!=='keep'
  $('crownStyle').parentNode.hidden=!['dome','orrery'].includes(r.type)
  $('vault').parentNode.hidden=!tower&&r.type!=='hall'
  const has=kind=>data?.components.some(c=>c.kind===kind)
  const messages=[]
  if(r.wingFit==='alcoves'&&data?.rooms.length)messages.push('Choose Bedchamber, Library or Observatory on the floor you want. Paint a solid wall in the middle of a 6 m outside run, with 4 m of clear wing behind it.')
  if(r.type==='hall'&&r.hallCrest&&r.hallCrest!=='classic'&&!data?.plan.some(([,key])=>key.endsWith('HallCrest')))
   messages.push('A ridge lantern needs a straight gabled roof at least 10 m wide and 14 m long. Keep the ridge free of chimneys and leave room above dormers.')
  if(tower&&r.towerWindows==='stacked')messages.push('Arches group two or three floors at a time. Doors, painted bays and bridges start a new group.')
  const fitted=data?.plan.filter(([,key])=>key.startsWith('Rose@'))||[]
  $('seeFront').disabled=!fitted.length
  if(r.type==='hall'&&r.hallFront&&r.hallFront!=='classic'){
   if(r.portal!=='carved')messages.push('Switch Entrance to Carved Gothic to restore '+hallFront[r.hallFront]+'.')
   else if(!fitted.some(([,key])=>key.includes(','+r.hallFront)))messages.push('Leave 18 m of automatic bays around a gabled door and set the wall height to at least 11.5 m. A narrower span keeps the classic rose.')
   else if(fitted.some(([,key])=>key.includes(',linked')))messages.push('A linked doorway uses the roof and floor of its crossing in place of the porch.')
  }
  $('seeKeep').disabled=!has('Citadel')
  if(r.type==='keep'&&r.keepRoof&&r.keepRoof!=='classic'&&!has('Pavilion'))
   messages.push('A keep roof needs a rectangular top at least 18 m each way, on walls at least 8 m high. Leave the roof free of gables, dormers, chimneys, loft, jetties and turrets.')
  $('seeCrown').disabled=!has('Zenith')&&!has('Cap')
  if(!$('crownStyle').parentNode.hidden){
   if($('seeCrown').disabled)messages.push('A crown needs an unobstructed top floor at least 8 m across. Clear the gables, attic and chimney.')
   else if(r.type==='orrery'&&!has('Zenith'))messages.push('The observatory uses a dome here. Paint a clear 16 × 16 m square on top to fit the clock.')
   else if(has('Zenith'))messages.push('The clock sits above the highest room. Choose Celestial for the brass rings or Gothic for stone pinnacles.')
  }
  if(r.type==='hall'&&r.hallUse&&r.hallUse!=='open'&&!has('Dais')&&!has('SuspendedOrrery'))messages.push('Furnishing needs a single storey at least 10 m high with a clear 18 × 20 m floor.')
  if(r.type==='hall'&&r.hallLight&&r.hallLight!=='classic'&&!has('Chandelier'))
   messages.push('Hanging lights need a clear 18 × 20 m room in a single storey at least 10 m high.')
  const lookouts=data?.levels[0].core?.lookouts||[]
  $('turretGlass').parentNode.hidden=!lookouts.length&&!(tower&&r.towerWindows==='stacked')
  $('lookoutViews').hidden=!lookouts.length
  $('turretLevels').parentNode.hidden=r.cluster==='none'
  const which=$('lookoutRoom').value,stops=turretStops(data)
  options('lookoutRoom',Object.fromEntries(stops.map(s=>[s.id,s.label])))
  if(stops.some(s=>s.id===which))$('lookoutRoom').value=which
  $('lookoutRoom').onchange()
  if(tower&&r.cluster&&r.cluster!=='none'){
   const count=lookouts.length,requested=r.cluster==='pair'?2:3
   messages.push(count+' of '+requested+' turrets · '+stops.length+' connected rooms.'+(lookouts.some(q=>q.start>q.target)?' Some rooms stop above occupied walls.':'')+(count<requested?' Leave more faces clear of wings, stairs and crossings.':''))
  }
  if(tower&&r.gallery&&r.gallery!=='none')messages.push(has('Loggia')?'Gallery on the highest floor.':'A gallery needs a fitted tower.')
  if(r.portal==='carved'&&!$('portal').parentNode.hidden&&!has('Archivolt')&&!has('Gatefront')&&r.type!=='hall')messages.push('Leave an automatic, unlinked entrance for the carved arch.')
  if(r.portal==='carved'&&r.type==='hall')messages.push('Stone gables follow the roof pitch. A gabled entrance at least 16 m wide frames the rose.')
  if(r.fortified&&r.type==='gate'&&!has('GateDrum'))messages.push('Gate drums need two full 5 m storeys, a centred rectangular footprint 12–24 m across and a free south front.')
  if(r.fortified&&r.type==='keep')messages.push('Fortified windows fit automatic walls at least 18 m wide. Full-height corners support the turrets.')
  $('seeGate').disabled=!(has('Gatefront')||has('Foregate'))
  if(r.type==='gate'&&r.gateFront==='lantern'){
   if(r.fortified||r.portal!=='carved')messages.push('Choose Carved Gothic and turn off Fortified stonework to restore the lantern towers.')
   else if(!has('Gatefront'))messages.push('Use two matching rectangular storeys, 12–24 m each way and 4.5–6 m high. Keep the south bays automatic and unlinked, with a clear roof.')
   else if(data.gateApron?.beacon)messages.push('The forecourt extends 16 m south. Walk under the west beacon or follow the middle path through the arch.')
   else messages.push('The lantern towers flank an open arch. The upper room is lit from the sides and court.')
  }else if(!r.fortified&&r.portal==='carved'&&r.type==='gate'&&!has('Gatefront'))messages.push('Twin spires need two full storeys, an automatic south front and no fortifications.')
  if(r.vault&&r.vault!=='none'&&!$('vault').parentNode.hidden)messages.push(has('Vault')?(tower?'Vault over the top floor.':Object.hasOwn(wagon,r.vault)?'Timber arches span the hall. Choose the fittings under Hall lighting.':'Vaults replace the hall ties.'):(tower?'Vaults need a fitted tower.':'Vaults need a clear rectangular hall at least 18 × 20 m and 10 m high.'))
  $('gothicFit').hidden=!messages.length
  $('gothicFit').textContent=messages.join(' ')
  $('seeGallery').hidden=!has('Loggia')
  $('seeVault').hidden=!has('Vault')
  $('walkCourt').disabled=!data?.gateApron?.beacon
  $('walkGate').hidden=!data?.gateApron
  $('gothicViews').hidden=!has('Loggia')&&!has('Vault')&&!data?.gateApron
  $('towerFloors').value=r.floors
  $('stoneLoft').checked=r.loft
  const room=data?.rooms?.[f]
  $('roomRow').hidden=!room
  $('wingFit').parentNode.hidden=!room
  if(room){
   options('roomFloor',Array.from({length:r.floors},(_,i)=>i?'Floor '+i:'Ground'))
   $('roomFloor').value=f
   options('roomUse',{'':'Auto · '+uses[room.defaultUse],...uses})
   $('roomUse').value=r.rooms[f]||''
  }
  const sides=['South','East','North','West'].filter((_,i)=>r.ports.includes(i+'-'+f))
  $('portInfo').textContent=sides.length?'Linked openings · '+sides.join(', '):''
  $('portInfo').hidden=!sides.length
  $('inRoom').disabled=!data
  $('walkTurret').hidden=!data?.wells?.[0]?.turret
  $('masonrySize').textContent=data?.wells?.length?
   (data.decks[0].half[0]*2)+' m '+({octagon:'octagonal',drum:'round',square:'square',chamfer:'clipped square'})[data.outline]+' tower · '+data.rooms.length+' furnished floors. '+(data.wells[0].turret?'Keep 9 m clear for the stair turret. ':'')+'Paint wings outside the outline. Bays fit the nearest face.':
   r.type==='hall'?fitted.length?
    (fitted.some(([,key])=>key.includes(',collegiate'))?'Collegiate lights':'Rose window')+' fitted. Paint outside the entrance to change the flanking bays.':
    'Allow 12 m of automatic bays around a gabled entrance and a wall height of at least 11.5 m for a rose window.':
   data?.roofs.some(q=>q.crowned)?'Crown fitted to the top floor. Add a gable or dormer to switch to a pitched roof.':
   r.type==='plain'?'Paint doors, partitions and windows with Bays.':
   'Grid stairs and straight walls. A furnished core needs a full-height square, 5 m storeys, automatic stairs and a clear roof.'
 }
}
