#!/usr/bin/env node
'use strict'
// Looks for what an eye finds first: node tools/collegium/audit.cjs [--all]
//  fights  faces of the placed campus that lie in one plane (within 4 mm), look the same way and overlap: they flicker
//  holes   faces seen from behind, where nothing is drawn: inside out, or with no back
//  gaps    places on a solid floor with nothing drawn under the feet
//  tears   corners of a moving material (Banner) at one place with two normals: the wind pulls them apart
//  texels  how many texels of a map lie on a meter, by material
// Faces inside a solid are left out: from the face outwards, the first thing met shows its back.
const fs=require('fs'),path=require('path'),{build,scans}=require('./campus.cjs'),{materials}=require('./materials.cjs')
const {SOFT,sub,dot,cross,len,cells,shared,fight,alike}=require('./settle.cjs'),root=path.join(__dirname,'../..'),LEAST=.004,CELL=2
// The triangles of the campus as it stands, with either set of the hall's furniture.
function gather(one,set){
 const list=[]
 one.places.forEach((p,at)=>{
  const b=one.modules.get(p.name);if(!b||(p.set&&p.set!==set))return
  const c=Math.cos(p.yaw*Math.PI/180),s=Math.sin(p.yaw*Math.PI/180),k=p.scale||1
  for(const [mat,m] of b.parts){if(SOFT.has(mat)||mat==='Shade')continue
   const w=i=>{const x=m.pos[i*3]*k,y=m.pos[i*3+1]*k;return [p.at[0]+x*c-y*s,p.at[1]+x*s+y*c,p.at[2]+m.pos[i*3+2]*k]}
   for(let i=0;i<m.idx.length;i+=3){const t=[w(m.idx[i]),w(m.idx[i+1]),w(m.idx[i+2])],n=cross(sub(t[1],t[0]),sub(t[2],t[0])),l=len(n);if(l<1e-6)continue
    const j=m.idx[i]*3;list.push({t,n:n.map(v=>v/l),area:l/2,mat,name:p.name,at,way:p.way,tint:[m.col[j],m.col[j+1],m.col[j+2]]})}}
 })
 return list
}
function hit(o,d,t){const e=sub(t.t[1],t.t[0]),f=sub(t.t[2],t.t[0]),p=cross(d,f),det=dot(e,p);if(Math.abs(det)<1e-9)return 0;const s=sub(o,t.t[0]),u=dot(s,p)/det;if(u<0||u>1)return 0;const q=cross(s,e),v=dot(d,q)/det;return v<0||u+v>1?0:dot(f,q)/det}
function fights(list){
 const grid=new Map();list.forEach((t,i)=>cells(t.t,CELL,k=>{let g=grid.get(k);if(!g)grid.set(k,g=[]);g.push(i)}))
 // Seen from outside? Out along the normal (leaned a little), up to 12 meters.
 const open=(o,n)=>{let d=[n[0]+.031,n[1]+.047,n[2]+.023];const l=len(d);d=d.map(v=>v/l)
  for(let r=0;r<12;r+=CELL/2){const key=[0,1,2].map(a=>Math.floor((o[a]+d[a]*r)/CELL)).join();let best=null,near=1e9;for(const i of grid.get(key)||[]){const h=hit(o,d,list[i]);if(h>.006&&h<near){near=h;best=list[i]}}
   if(best&&near<=r+CELL)return dot(best.n,d)<0||near>1.5&&materials[best.mat].doubleSided}
  return true}
 const found=new Map(),done=new Set()
 for(const g of grid.values())for(let i=0;i<g.length;i++)for(let j=i+1;j<g.length;j++){
  const a=list[g[i]],b=list[g[j]]
  if(!fight(a,b))continue
  // Two ways of the dueling ring are never shown at once.
  if(a.way&&b.way&&a.way!==b.way)continue
  // One stone of one colour over itself does not show.
  if(a.at===b.at&&alike(a,b))continue
  const key=g[i]<g[j]?g[i]+':'+g[j]:g[j]+':'+g[i];if(done.has(key))continue;done.add(key)
  const s=shared(a,b);if(!s||s.area<LEAST)continue
  if(!open(s.at.map((v,k)=>v+a.n[k]*.005),a.n))continue
  const name=[a.name+' '+a.mat,b.name+' '+b.mat].sort().join(' | '),f=found.get(name)||{area:0,count:0,at:s.at,most:0};f.area+=s.area;f.count++;if(s.area>f.most){f.most=s.area;f.at=s.at};found.set(name,f)
 }
 return [...found].sort((a,b)=>b[1].area-a[1].area)
}
// Faces that are looked at from behind, where nothing is drawn: a moulding that is inside out, a wall with no back.
// From behind each face, rays go out level and up: where most reach the sky, a person sees through it.
function holes(list,land){
 const grid=new Map();list.forEach((t,i)=>cells(t.t,CELL,k=>{let g=grid.get(k);if(!g)grid.set(k,g=[]);g.push(i)}))
 const meets=(o,d,far)=>{let last='';for(let r=0;r<far;r+=CELL/3){const p=[0,1,2].map(a=>o[a]+d[a]*r);if(p[2]<land.height(p[0],p[1]))return true;const key=p.map(v=>Math.floor(v/CELL)).join();if(key===last)continue;last=key;for(const i of grid.get(key)||[])if(hit(o,d,list[i])>.004)return true}return false}
 const found=new Map()
 for(const t of list){if(t.area<.01||materials[t.mat].doubleSided)continue
  const o=[0,1,2].map(a=>(t.t[0][a]+t.t[1][a]+t.t[2][a])/3-t.n[a]*.003);if(o[2]<land.height(o[0],o[1])+.05)continue
  let out=0,all=0
  for(let i=0;i<9;i++){const a=i*2.4,z=.05+.1*i,k=Math.sqrt(1-z*z);let d=[k*Math.cos(a),k*Math.sin(a),z];if(dot(d,t.n)>-.15){d=d.map(v=>-v);if(d[2]<-.35||dot(d,t.n)>-.15)continue}all++;if(!meets(o,d,45))out++}
  if(all<2||out/all<.6)continue
  const name=t.name+' '+t.mat,f=found.get(name)||{area:0,count:0,at:o,most:0};f.area+=t.area;f.count++;if(t.area>f.most){f.most=t.area;f.at=o}found.set(name,f)
 }
 return [...found].sort((a,b)=>b[1].area-a[1].area)
}
// Places in a floor that a person can stand on (the top of a solid) with nothing drawn under the feet.
function gaps(one,list,land,step=.1){
 const ups=list.filter(t=>t.n[2]>.5),grid=new Map();for(const t of ups)for(let x=Math.floor(Math.min(...t.t.map(p=>p[0]))),X=Math.max(...t.t.map(p=>p[0]));x<=X;x++)for(let y=Math.floor(Math.min(...t.t.map(p=>p[1]))),Y=Math.max(...t.t.map(p=>p[1]));y<=Y;y++){const k=x+','+y;let g=grid.get(k);if(!g)grid.set(k,g=[]);g.push(t)}
 // Under a roof with no way in there is no floor, and nobody to miss it.
 list.roofs=grid
 const within=(s,x,y,z)=>{const a=-s.yaw*Math.PI/180,X=x-s.at[0],Y=y-s.at[1];return Math.abs(X*Math.cos(a)-Y*Math.sin(a))<s.size[0]/2&&Math.abs(X*Math.sin(a)+Y*Math.cos(a))<s.size[1]/2&&s.at[2]-s.size[2]/2<z+1.6&&s.at[2]+s.size[2]/2>z+.35}
 const floors=one.solids.filter(s=>!s.set&&!s.pitch&&s.size[0]>1.5&&s.size[1]>1.5&&s.size[2]<=2.2),walls=one.solids.filter(s=>!s.set),found=[]
 for(const s of floors){const z=s.at[2]+s.size[2]/2,near=walls.filter(w=>w!==s&&Math.hypot(w.at[0]-s.at[0],w.at[1]-s.at[1])<Math.hypot(w.size[0],w.size[1],s.size[0],s.size[1]))
  const a=s.yaw*Math.PI/180;let area=0,at=null;const bare=[],drawn=new Set(),slot=(u,v)=>Math.round(u/.5)+','+Math.round(v/.5)
  for(let u=-s.size[0]/2+step/2;u<s.size[0]/2;u+=step)for(let v=-s.size[1]/2+step/2;v<s.size[1]/2;v+=step){
   const x=s.at[0]+u*Math.cos(a)-v*Math.sin(a),y=s.at[1]+u*Math.sin(a)+v*Math.cos(a);if(land.height(x,y)>z-.3)continue
   let top=-1e9,roof=false;for(const t of grid.get(Math.floor(x)+','+Math.floor(y))||[]){const h=hit([x,y,z+3],[0,0,-1],t);if(h>0)top=Math.max(top,z+3-h)}
   for(const t of list.roofs.get(Math.floor(x)+','+Math.floor(y))||[])if(hit([x,y,z+3],[0,0,1],t)>0){roof=true;break}
   if(top>z-.3){drawn.add(slot(u,v));continue}
   if(!roof&&!near.some(w=>within(w,x,y,z)))bare.push([u,v,x,y])}
  // A gap lies beside a floor that is drawn; the ground under a closed house does not count.
  for(const [u,v,x,y] of bare)if([[0,0],[.5,0],[-.5,0],[0,.5],[0,-.5]].some(([i,j])=>drawn.has(slot(u+i,v+j)))){area+=step*step;at??=[x,y,z]}
  if(area>.03)found.push({area,at,size:s.size})
 }
 return found.sort((a,b)=>b.area-a.area)
}
// Corners of a material that the wind moves, at one place and with more than one normal.
function tears(one){let n=0;for(const b of one.modules.values())for(const mat of ['Banner','BannerStill']){const m=b.parts.get(mat);if(!m)continue;const seen=new Map();for(let i=0;i<m.pos.length;i+=3){const k=m.pos.slice(i,i+3).map(v=>Math.round(v*2e3)).join(),q=m.nor.slice(i,i+3),o=seen.get(k);if(o&&dot(o,q)<.9999)n++;else if(!o)seen.set(k,q)}}return n}
// Texels a meter: the middle one of all faces of the campus, by their area.
function texels(one){
 const all=new Map()
 for(const b of one.modules.values())for(const [mat,m] of b.parts){const map=materials[mat].map;if(!map)continue
  const file=['.jpg','.png'].map(e=>path.join(root,'textures/collegium',map+'-albedo'+e)).find(f=>fs.existsSync(f));if(!file)continue
  const wide=width(file),rows=all.get(mat)||{wide,rows:[]};all.set(mat,rows)
  for(let i=0;i<m.idx.length;i+=3){const [a,c,d]=[0,1,2].map(k=>m.idx[i+k]),P=k=>m.pos.slice(k*3,k*3+3),U=k=>m.uv.slice(k*2,k*2+2),A=len(cross(sub(P(c),P(a)),sub(P(d),P(a)))),u=U(a),v=U(c),w=U(d),B=Math.abs((v[0]-u[0])*(w[1]-u[1])-(v[1]-u[1])*(w[0]-u[0]));if(A>1e-5)rows.rows.push([Math.sqrt(B/A)*wide,A])}}
 return [...all].map(([mat,{wide,rows}])=>{rows.sort((a,b)=>a[0]-b[0]);const sum=rows.reduce((s,r)=>s+r[1],0),q=f=>{let s=0;for(const r of rows){s+=r[1];if(s>=sum*f)return Math.round(r[0])}};return {mat,wide,least:q(.05),middle:q(.5)}}).sort((a,b)=>a.middle-b.middle)
}
function width(f){const b=fs.readFileSync(f);if(b[0]===0x89)return b.readUInt32BE(16);for(let i=2;i<b.length;){const m=b[i+1],l=b.readUInt16BE(i+2);if(m>=0xc0&&m<=0xc3)return b.readUInt16BE(i+7);i+=2+l}}
module.exports={gather,fights,holes,gaps,tears,texels}
if(require.main===module){
 const one=build(JSON.parse(fs.readFileSync(path.join(root,'examples/collegium/Tideglass.json')))),all=process.argv.includes('--all')
 for(const set of ['dining','assembly']){const list=gather(one,set),f=fights(list);console.log(`${set}: ${list.length} triangles, ${f.length} pairs that fight, ${f.reduce((s,r)=>s+r[1].area,0).toFixed(2)} m2`);for(const [n,r] of f.slice(0,all?1e9:30))console.log(`  ${r.area.toFixed(3)} m2  x${r.count}  ${n}  at ${r.at.map(v=>v.toFixed(2)).join(', ')}`)
  if(set==='assembly')continue
  const h=holes(list,one.land);console.log(`seen from behind: ${h.reduce((s,r)=>s+r[1].area,0).toFixed(1)} m2`);for(const [n,r] of h.slice(0,all?1e9:40))console.log(`  ${r.area.toFixed(2)} m2  x${r.count}  ${n}  at ${r.at.map(v=>v.toFixed(2)).join(', ')}`)
  const g=gaps(one,list,one.land);console.log(`floors with a gap: ${g.length}`);for(const r of g.slice(0,20))console.log(`  ${r.area.toFixed(2)} m2 at ${r.at.map(v=>v.toFixed(2)).join(', ')} of ${r.size.map(v=>v.toFixed(1))}`)}
 console.log('corners that tear: '+tears(one));console.table(texels(one))
}
