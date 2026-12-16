// In well coordinates +Y points outwards. The two normal stair flights
// end on a full-width apron beyond the pointed opening in the tower.
const {slab,world}=require('./campus-stair.cjs')
function footprint(R){
 return [[-2.24,R],[2.24,R],[2.24,R+7.39],[1.32,R+8.31],[-1.32,R+8.31],[-2.24,R+7.39]]
}
function build(out,s,r,{R}){
 const {K,put,deck}=out,{roll}=s.turret,trim=K.trim
 const poly=footprint(R),plan=poly.map(([x,y])=>world(s,x,y))
 for(let f=0;f<s.levels;f++){
  deck([0,0],[3,R+9],f,true,plan)
  put(f,'Apron@'+[R,f?f===s.levels-1?'top':'mid':'base'],0,0,f*5,roll,
   ()=>K.shape(g=>slab(g,s,'spire',R,f,K.C,trim,K.gold,poly,true)))
  for(let i=1;i<poly.length;i++){
   const a=plan[i],b=plan[(i+1)%plan.length],u=b[0]-a[0],v=b[1]-a[1]
   // A translated or rotated turret has the same panel lengths. Keep
   // round-off from the site transform out of both mesh and cache key.
   const w=Number(Math.hypot(u,v).toFixed(9))
   const side=w>5,end=w>2&&!side
   put(f,'Lancet@stair'+[w,!f],a[0]+u/2,a[1]+v/2,5*f,Math.atan2(v,u)*180/Math.PI,()=>K.shape(g=>{
    if(side)for(const j of [-1,1])g.lancet(j*w/4,0,0,w/2,5,.37,1.61,1.12,true)
    else if(end)g.lancet(0,0,0,w,5,.67,1.35,1.19,true)
    else g.wall([[-w/2,0],[w/2,0],[w/2,5],[-w/2,5]],0,.44)
    if(!f){
     g.box(0,.02,-.28,w,.71,.96,trim)
     g.box(0,-.073,.665,w,.62,.153,'e9d8ba')
    }
    g.box(0,.086,4.59,w,.64,.32,trim)
    g.box(0,-.153,4.89,w,.32,.103,K.gold,'Metal')
    if(side)g.drum(0,0,0,.289,.169,4.63,trim,'Stone',8)
    g.drum(w/2,0,0,.275,.201,4.69,trim,'Stone',8)
    g.band(w/2,0,4.56,.348,.45,trim,'Stone',8)
   }))
  }
 }
 // A short covered neck runs back into the parent wall. The roof of
 // the outer bay is independently shingled and follows the pitch slider.
 put('Roof','StairCrown@'+[R,r.pitch],0,0,s.levels*5,roll,()=>K.shape(g=>{
  g.loft(poly.map(p=>[...p,-.24]),poly.map(p=>[...p,.15]),'Stone',trim)
  g.box(0,R+2,.096,4.59,4,.4,trim)
  g.box(0,R+2,.462,4.81,4,.126,K.C.roof,K.C.tile)
  for(const side of [-1,1]){
   g.box(side*2.135,R+1.79,.49,.33,3.58,.55,trim)
   g.box(side*2.135,R+1.79,1,.46,3.58,.145,'ebd8ad')
  }
  const y=R+5.84
  g.band(0,y,.13,2.48,1.03,K.C.stone,K.C.rock,8,Math.PI/8)
  g.band(0,y,1.14,2.69,.275,trim,'Stone',8,Math.PI/8)
  for(let j=0;j<8;j++){
   const a=(j+.5)*Math.PI/4
   g.drum(Math.cos(a)*2.43,y+Math.sin(a)*2.43,.235,.126,.27,.916,trim,'Stone',6)
  }
 }))
 const [x,y]=world(s,0,R+5.84)
 put('Roof','Spire@stair'+r.pitch,x,y,s.levels*5+1.42,roll,
  ()=>K.crown('spire',2.24,7.08*r.pitch/47,false))
}
module.exports={build,footprint}
