// The stone and the green of the shores: scanned rocks (CC0; scans.cjs) that stand as models of their own and that the campus
// only places, along the cliffs of the isles, on the rocks of the near sea and round the isles on the horizon; and what
// grows on their ledges.
const fs=require('node:fs'),path=require('node:path')
const {random,lerp,hash,PI,TAU}=require('./core.cjs'),F=require('./flora.cjs'),R=require('./terrain.cjs'),L=require('./land.cjs')
const {sin,cos,abs,max,min,round,floor,hypot,atan2,sqrt}=Math,{isles,SEA}=L
const scans={CliffA:{wide:8.3,high:4.9},CliffB:{wide:20.2,high:7.2},BoulderA:{wide:2.5,high:.9},BoulderB:{wide:2.5,high:1.5},BoulderC:{wide:1.3,high:1},ShoreRock:{wide:4,high:1.3}}

// The middles of a scan's faces that look up, in the kit's axes, and its corners.
const read={}
function shape(name){
 if(read[name])return read[name]
 const f=fs.readFileSync(path.join(__dirname,'../../models/collegium',name+'.glb')),l=f.readUInt32LE(12),g=JSON.parse(f.subarray(20,20+l)),data=f.subarray(28+l),p=g.meshes[0].primitives[0]
 const a=g.accessors[p.attributes.POSITION],v=g.bufferViews[a.bufferView],at=(v.byteOffset||0)+(a.byteOffset||0),step=v.byteStride||12,corners=Array.from({length:a.count},(_,i)=>{const o=at+i*step;return [-data.readFloatLE(o),data.readFloatLE(o+8),data.readFloatLE(o+4)]})
 const x=g.accessors[p.indices],w=g.bufferViews[x.bufferView],from=(w.byteOffset||0)+(x.byteOffset||0),index=i=>x.componentType===5125?data.readUInt32LE(from+i*4):data.readUInt16LE(from+i*2),tops=[]
 for(let i=0;i<x.count;i+=3){
  const [A,B,C]=[0,1,2].map(k=>corners[index(i+k)]),e=B.map((q,k)=>q-A[k]),h=C.map((q,k)=>q-A[k]),n=[e[1]*h[2]-e[2]*h[1],e[2]*h[0]-e[0]*h[2],e[0]*h[1]-e[1]*h[0]]
  if(abs(n[2])>.8*hypot(...n))tops.push(A.map((q,k)=>(q+B[k]+C[k])/3))
 }
 return read[name]={corners,tops}
}
const stand=(p,q)=>{const a=p.yaw*PI/180,c=cos(a),s=sin(a);return [p.at[0]+p.scale*(q[0]*c-q[1]*s),p.at[1]+p.scale*(q[0]*s+q[1]*c),p.at[2]+p.scale*q[2]]}

// Places every rock: `where` is the isle, 'sea' or 'far'.
function rocks(land,atBridge,culverts){
 const go=random(4711),list=[],put=(where,name,x,y,z,yaw,scale)=>list.push({where,name,at:[x,y,z],yaw,scale}),pick=l=>l[floor(go()*l.length)]
 const shut=(k,x,y)=>atBridge(x,y,5.5)||(k==='main'&&y<-50&&(abs(x)<8.5||culverts.some(c=>abs(x-c[0])<c[1]/2+2.6)))||(k==='gate'&&abs(x)<8.5&&y>-166)||(k==='workshop'&&x>L.dock[0]-6&&abs(y-L.dock[1])<6.5)
 // Where the ground has fallen to half way, going out from a place on the shore.
 const face=(x,y,n,top)=>{for(let t=-2;t<14;t+=.4)if(land.height(x+n[0]*t,y+n[1]*t)<(top+SEA)/2)return t;return 3}
 for(const k in isles){
  const s=isles[k],p=s.shore,len=[0];for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];len.push(len[i]+hypot(c[0]-a[0],c[1]-a[1]))}
  const all=len.at(-1),at=u=>{u=((u%all)+all)%all;let i=len.findIndex(q=>q>u)-1;const a=p[i],c=p[(i+1)%p.length],t=(u-len[i])/(len[i+1]-len[i]),l=hypot(c[0]-a[0],c[1]-a[1]);return {x:lerp(a[0],c[0],t),y:lerp(a[1],c[1],t),n:[(c[1]-a[1])/l,(a[0]-c[0])/l]}}
  const ccw=R.area(p)>0?1:-1,high=s.z-SEA+1.6
  // Two rows of cliffs: one to the lawn, one at the water before it.
  for(const row of [0,1])for(let u=row*5;u<all;){
   const big=go()<(row?.3:.45),name=big?'CliffB':'CliffA',m=scans[name],k1=(row?.58:1)*high*(.92+.3*go())/m.high*(big?.82:1),w=m.wide*k1,q=at(u+w/2);u+=w*(big?.55:.6)
   const n=q.n.map(v=>v*ccw);if([0,.36,-.36].some(e=>shut(k,q.x-n[1]*w*e,q.y+n[0]*w*e)))continue
   const t=face(q.x,q.y,n,s.z),out=row?t+2.2+1.6*go():t+(big?.1:.5)*k1-.2,yaw=atan2(n[1],n[0])*180/PI-90+16*(go()-.5)
   const X=q.x+n[0]*out,Y=q.y+n[1]*out,z=row?SEA-1.2+(go()-.5)*1.4:s.z-m.high*k1*.93+(go()-.62)*.9
   // Beside a garden that is cut level the top stays under the lawn: else it comes up through the beds.
   const bed=!row&&(land.greens||[]).some(([gx,gy,r])=>hypot(X-gx,Y-gy)<r+w*.75);put(k,name,X,Y,bed?min(z,s.z-m.high*k1-.25):z,yaw,k1)
  }
  // Blocks that have fallen to the water: a great one, and smaller ones about it that grow fewer on the way out.
  for(let u=0;u<all;u+=3.4+3.6*go()){
   const q=at(u),n=q.n.map(v=>v*ccw);if(shut(k,q.x,q.y))continue
   const t=face(q.x,q.y,n,s.z)+2.4+3.4*go()**1.4,few=go()<.35?1:go()<.7?2:3
   for(let i=0;i<few;i++){
    const a=go()*TAU,d=i?1.6+1.8*go():0,x=q.x+n[0]*(t+abs(cos(a))*d)-n[1]*sin(a)*d,y=q.y+n[1]*(t+abs(cos(a))*d)+n[0]*sin(a)*d,name=i?pick(['BoulderB','BoulderA','BoulderC']):pick(['BoulderA','BoulderB','BoulderC','ShoreRock','BoulderB']),m=scans[name]
    const size=(i?1+1.5*go():2+3.8*go()**1.5)/m.wide*(name==='ShoreRock'?1.7:1);put(k,name,x,y,max(land.height(x,y),SEA-1.2)-.24*m.high*size,go()*360,size)
   }
  }
 }
 // Rocks in the near sea: slabs that lean together about the middle, blocks at their feet.
 for(const [x,y,r,h] of L.skerries){
  const turn=go()*TAU,n=r<4?3:r<6?4:6
  for(let i=0;i<n;i++){const a=turn+TAU*(i+.35*(go()-.5))/n,m=scans.CliffA,k1=(h+2.2)*(i?.55+.3*go():1.08)/m.high,d=r*(i%2?.50:.30)+.5*k1;put('sea','CliffA',x+d*cos(a),y+d*sin(a),SEA-1.3,a*180/PI-90+20*(go()-.5),k1)}
  for(let i=0;i<round(2+r*.8);i++){const a=i*2.4+turn,d=r*(.50+.42*go()),name=pick(['BoulderA','BoulderB','BoulderB','BoulderC']),m=scans[name],size=(1+.30*r*go())/m.wide,X=x+d*cos(a),Y=y+d*sin(a);put('sea',name,X,Y,max(land.height(X,Y),SEA-.7)-.2*m.high*size,go()*360,size)}
 }
 // The isles on the horizon stand in a ring of cliffs as high as the ground behind them.
 for(const [x,y,r,h] of L.far)for(let a=go()*TAU,end=a+TAU;a<end;){
  let d=r*1.7;while(d>r*.3&&land.height(x+d*cos(a),y+d*sin(a))<SEA+1)d-=1
  const top=land.height(x+(d-9)*cos(a),y+(d-9)*sin(a))-SEA,big=go()<.6,name=big?'CliffB':'CliffA',m=scans[name],k1=max(5,top*(.92+.3*go()))/m.high,w=m.wide*k1
  put('far',name,x+(d-.5*k1)*cos(a),y+(d-.5*k1)*sin(a),SEA-.10*m.high*k1,a*180/PI-90+22*(go()-.5),k1);a+=w*(big?.62:.72)/d
 }
 return list
}

// The ledges of the rocks that lie open to the sky: [{at, where}], at most `each` on a rock.
function ledges(land,list,each=2){
 const CELL=.5,top=new Map(),key=(x,y)=>floor(x/CELL)*8192+floor(y/CELL),out=[],go=random(977)
 const near=list.filter(p=>p.where!=='far');for(const p of near)for(const c of shape(p.name).corners){const q=stand(p,c),k=key(q[0],q[1]);if(!(top.get(k)>q[2]))top.set(k,q[2])}
 for(const p of near){
  const cliff=p.name.startsWith('Cliff');if(!cliff&&p.where!=='sea')continue
  const tops=shape(p.name).tops;let left=cliff?each:go()<.4?1:0
  for(let i=0;i<60&&left>0;i++){
   const q=stand(p,tops[floor(go()*tops.length)]),crown=p.where==='sea'?1e9:isles[p.where].z-.9
   if(q[2]<SEA+1.15||q[2]>crown||q[2]<land.height(q[0],q[1])-.1||q[2]<top.get(key(q[0],q[1]))-.35||out.some(o=>hypot(o.at[0]-q[0],o.at[1]-q[1])<1.2))continue
   out.push({at:q,where:p.where});left--
  }
 }
 return out
}
// Cushions, trails and now and then a bush in flower on the ledges.
function green(b,list,tints){
 list.forEach(({at:[x,y,z]},i)=>{const e=hash(round(x*7),round(y*7)),h=.55+.55*hash(i,round(x*3))
  if(e>.82)F.ivy(b,x,y-.1,z+.1,1.5+h,1.2+1.6*h,i+1500,{n:14})
  if(e<.16)F.blooms(b,x,y,z-.08,h*.8,i+1300,tints[i%tints.length])
  else F.clump(b,x,y,z+h*.12,[h*1.5,h*1.5,h*.7],e<.6?22:15,i+1400,{size:h*.95,up:.7,least:-.35,droop:.34,tint:['eef8c4','dcecb0','fff8c8','e2f0a8'][i%4]})})
}
// A wood as it is seen from far: round crowns, close together, with no stems.
function wood(b,seed){
 const go=random(seed*401),n=8
 for(let i=0;i<n;i++){const a=i*2.4+go(),d=5.6*sqrt(i/n),r=2+1.5*go(),bloom=go()<.13;F.clump(b,d*cos(a),d*sin(a),r*.85,[r,r,r*.85],26,seed*31+i,{mat:bloom?'Blossom':'Leaf',size:r*.95,up:.6,least:-.5,tint:bloom?['e9b4ff','ffb4d4'][i%2]:['f4ffd0','e6f2b8','d8e0a8','ffffd8'][i%4]})}
}
module.exports={scans,rocks,ledges,green,wood}
