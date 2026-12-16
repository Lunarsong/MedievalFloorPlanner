// A component is a logical placement. Its ID belongs to the plan, never to a
// triangle index, export name, instance number or a position after bending.
const {turns}=require('./college-entry.cjs')
const knobs={
 gableWonk:['Gable wonkiness',0,100,'%'],
 roofLift:['Ridge lift',0,100,'%'],ridgeWidth:['Ridge width',18,180],trimWidth:['Cap width',18,42],trimBow:['Cap camber',-5,8],trimTwist:['Cap twist',-18,18,'°'],dormerRise:['Dormer rise',35,100,'%'],postWidth:['Post width',18,28],studWidth:['Stud width',8,21],girderWidth:['Girder width',16,36],joistWidth:['Joist width',7,18],
 postBend:['Vertical bow',-8,8],braceBend:['Brace curve',-24,24],beamBend:['Beam camber',-8,8],
 timberVariation:['Hand shaping',0,100,'%'],sillDepth:['Inside sill',10,32],shade:['Lightness',40,145,'%']
}
const edges={auto:'Follow ridge',lead:'Folded lead',copper:'Patinated copper',oak:'Oak',hewn:'Great timber',gilt:'Gilded seams'}
const choices={
 turretGlass:require('./tower-profile.cjs').options.turretGlass,
 palette:{natural:'Oak & slate',tudor:'Tudor lime',blue:'Painted lapis',clay:'Painted clay',heather:'Heather dusk',copper:'Sea glass'},
 windowShape:{square:'Square',arch:'Arched fanlight',round:'Rose window',lancet:'Stone lancet'},
 masonry:{plain:'Timber',dressed:'Dressed stone'},
 carving:{plain:'Plain',compass:'Carved compass'},
 porch:{plain:'Plain',hood:'Tiled hood',gable:'Gabled porch'},
 shutters:{open:'Open',closed:'Closed',folded:'Folded',none:'None'},
 glazing:{open:'Open lattice',clear:'Clear glass',amber:'Amber glass',lit:'Opaque glow'},
 cover:{auto:'Follow palette',slate:'Riven slate',royal:'Thick blue slate',plum:'Thick plum slate',lapis:'Rounded lapis',clay:'Rounded clay',heather:'Violet scales',copper:'Verdigris'},
 trim:{...edges,auto:'Follow palette',capped:'Ridge tiles'},
 hipTrim:{...edges,capped:'Ridge tiles'},valleyTrim:{...edges,channel:'Open channel'},edgeTrim:{...edges,capped:'Tile edging'},
 bands:{auto:'Metal only',none:'None',bound:'Bound with straps'},
 dressing:{plain:'Plain',ivy:'Trailing ivy',flowers:'Flower box'}
}
const families={
 village:{palette:'natural',storybook:false,pitch:48,relative:false,curve:20,bow:0,wonk:0,postWidth:23,studWidth:15,postBend:0,beamBend:0,braceBend:0,timberVariation:0,windowShape:'square',masonry:'plain',carving:'plain',roofLift:0,porch:'plain',glazing:'open',dressing:'plain',shutters:'open'},
 starfall:{palette:'blue',storybook:true,pitch:54,relative:true,curve:82,bow:57,wonk:41,postWidth:28,studWidth:18,postBend:3,beamBend:5,braceBend:19,timberVariation:84,windowShape:'arch',masonry:'dressed',carving:'compass',roofLift:85,porch:'gable',glazing:'amber',dressing:'ivy',shutters:'none'}
}
const defaults={hipTrim:'auto',valleyTrim:'auto',edgeTrim:'auto',bands:'auto',cover:'auto',trim:'auto',trimWidth:29,trimBow:1,trimTwist:0,dormerRise:72,windowShape:'square',masonry:'plain',carving:'plain',roofLift:0,porch:'plain',postBend:0,braceBend:0,beamBend:0,timberVariation:0,sillDepth:18,glazing:'open',dressing:'plain',shade:100}
const bayId=(part,f,x,y,side)=>[part,f,x,y,side].join('/')
function fields(part){
 const shape={
  CollegeEntry:['glazing'],Bay:['glazing'],Lookout:['glazing','turretGlass'],Mural:['glazing'],Keep:['glazing'],Gate:['glazing'],DrumLight:['glazing'],Lancet:['glazing'],Rose:['glazing'],
  UpperPost:['postWidth'],Clerestory:['glazing','studWidth'],UpperPanel:['studWidth'],
  Post:['postWidth','postBend','timberVariation'],Brace:['studWidth','postBend','braceBend','beamBend','timberVariation'],
  Wall:['studWidth','postBend','beamBend','timberVariation'],Knee:['studWidth','postBend','beamBend','timberVariation'],
  RoundFrame:['porch','carving','dressing'],ArchFrame:['porch','carving','dressing'],Doorway:['porch','carving','dressing'],
  Stonework:['masonry'],TurretRoom:['glazing','postWidth','studWidth','girderWidth','postBend','braceBend','beamBend','timberVariation'],
  Window:['windowShape','masonry','shutters','glazing','dressing','beamBend'],Oriel:['sillDepth','glazing','dressing','cover','trim','hipTrim','edgeTrim','bands','trimWidth'],
  Girder:['girderWidth','beamBend','timberVariation'],Joist:['joistWidth','beamBend','timberVariation'],
  Ridge:['trim','ridgeWidth'],Flashing:['ridgeWidth','carving','trim','hipTrim','valleyTrim','bands','trimWidth','trimBow','trimTwist'],Verge:['gableWonk','braceBend','postBend','beamBend','timberVariation','postWidth','studWidth','girderWidth','trim','edgeTrim','trimWidth','cover'],Canopy:['cover'],Dormer:['cover','carving','trim','valleyTrim','edgeTrim','bands','dormerRise','trimWidth','trimBow','trimTwist'],TurretSpire:['cover','trim'],Sash:['glazing']
 }
 if(part==='Ridge')return shape.Ridge
 return [...shape[part]||[],'palette','shade']
}
function validate(r){
 const check=(k,v)=>{
  if(Object.hasOwn(knobs,k)){
   const [,a,b]=knobs[k]
   if(Number.isFinite(v)&&v>=a&&v<=b)return
  }else if(Object.hasOwn(choices,k)&&typeof v==='string'&&Object.hasOwn(choices[k],v))return
  throw Error('Invalid setting for '+k+'.')
 }
 if(Object.hasOwn(r,'ridgeWidth'))check('ridgeWidth',r.ridgeWidth)
 for(const k of Object.keys(defaults))check(k,r[k])
 const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)
 if(!obj(r.overrides))throw Error('Use an object keyed by component ID for overrides.')
 for(const [id,patch] of Object.entries(r.overrides)){
  const kind=id.split('/')[0]
  if(!/^[A-Z][A-Za-z0-9]*(\/[A-Za-z0-9_.-]+)+$/.test(id)||id.length>116||!obj(patch))throw Error('Invalid component ID or override.')
  for(const [k,v] of Object.entries(patch)){
   if(!editable(r,kind).includes(k))throw Error(k+' cannot be changed on '+kind+'.')
   check(k,v)
  }
 }
}
const settings=(r,id)=>r.overrides[id]?{...r,...r.overrides[id]}:r
// Components stay in local space, whether placed alone or on a site.
function station(kind,layer,x,y,z,turn){
 return [kind,layer,...[x,y,z,turn].map(n=>+n.toFixed(4))].join('/')
}
function editable(r,kind){
 const keys=fields(kind)
 if(r.stone&&(kind==='Bay'||kind==='Mural'))keys.push('turretGlass')
 return r.kind==='building'?keys.filter(k=>k==='glazing'||k==='shade'):keys
}
function catalogue(r,plan,ids){
 const used=new Set()
 return plan.map(([layer,name,x,y,z,turn],i)=>{
  const id=ids[i]||station(name,layer,x,y,z,turn)
  if(used.has(id))throw Error('Duplicate component '+id)
  used.add(id)
  const kind=id.split('/')[0]
  const fields=editable(r,kind).filter(k=>k!=='turretGlass'||kind==='Lookout'||name.includes('@stacked,'))
  const swing=turns[kind]
  return {id,kind,layer,fields,...(swing?{hinge:{pivot:[x,y,z],closed:turn,swing}}:{})}
 })
}
module.exports={families,settings,validate,bayId,knobs,choices,defaults,station,fields,catalogue}
