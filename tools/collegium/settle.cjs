'use strict'
// Faces that lie in one plane, look the same way and overlap flicker in a game: the depth of the two is the same.
// `settle` lifts the smaller of each such pair of a module by LIFT, so that one of them is clearly in front.
// Run by campus.cjs on every module as it is made; audit.cjs looks at the campus as it stands.
const GAP=.004,LEAST=.0005,LIFT=.006
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a)
// Leaves, petals and water are many thin cards: they are meant to cross.
const SOFT=new Set(['Leaf','Blossom','Ivy','Frond','Rime','Meadow','Petal','Fall','Water','Foliage','Kelp','Stalk','Fan','Coral','Brain'])
function cells(t,size,f){
 const b=[0,1,2].map(a=>[Math.floor((Math.min(t[0][a],t[1][a],t[2][a])-GAP)/size),Math.floor((Math.max(t[0][a],t[1][a],t[2][a])+GAP)/size)])
 for(let x=b[0][0];x<=b[0][1];x++)for(let y=b[1][0];y<=b[1][1];y++)for(let z=b[2][0];z<=b[2][1];z++)f(x+','+y+','+z)
}
// What two triangles of one plane share: its area and its middle.
function shared(a,b){
 const k=[0,1,2].sort((i,j)=>Math.abs(a.n[j])-Math.abs(a.n[i]))[0],u=(k+1)%3,v=(k+2)%3
 const flat=t=>{const q=t.map(p=>[p[u],p[v]]);return (q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0])<0?q.reverse():q}
 let p=flat(a.t);const q=flat(b.t)
 for(let i=0;i<3&&p.length;i++){
  const A=q[i],B=q[(i+1)%3],side=c=>(B[0]-A[0])*(c[1]-A[1])-(B[1]-A[1])*(c[0]-A[0]),out=[]
  for(let j=0;j<p.length;j++){const c=p[j],d=p[(j+1)%p.length],s=side(c),e=side(d);if(s>=0)out.push(c);if(s*e<0){const r=s/(s-e);out.push([c[0]+(d[0]-c[0])*r,c[1]+(d[1]-c[1])*r])}}
  p=out
 }
 if(p.length<3)return null
 let area=0;for(let i=1;i<p.length-1;i++)area+=(p[i][0]-p[0][0])*(p[i+1][1]-p[0][1])-(p[i][1]-p[0][1])*(p[i+1][0]-p[0][0])
 const mid=[0,1].map(i=>p.reduce((s,c)=>s+c[i],0)/p.length),at=[0,0,0];at[u]=mid[0];at[v]=mid[1]
 at[k]=a.t[0][k]-(a.n[u]*(mid[0]-a.t[0][u])+a.n[v]*(mid[1]-a.t[0][v]))/a.n[k]
 return {area:Math.abs(area)/2/Math.abs(a.n[k]),at}
}
const fight=(a,b)=>dot(a.n,b.n)>.9998&&Math.abs(dot(a.n,sub(b.t[0],a.t[0])))<=GAP
const alike=(a,b)=>a.mat===b.mat&&a.tint.every((v,k)=>Math.abs(v-b.tint[k])<.02)
function settle(b,rounds=4){
 let lifted=0
 for(let round=0;round<rounds;round++){
  const list=[],faces=[]
  for(const [mat,m] of b.parts){if(SOFT.has(mat))continue
   let face=null
   for(let i=0;i<m.idx.length;i+=3){
    const P=k=>m.pos.slice(k*3,k*3+3),t=[P(m.idx[i]),P(m.idx[i+1]),P(m.idx[i+2])],n=cross(sub(t[1],t[0]),sub(t[2],t[0])),l=len(n)
    // A face of core.cjs is a fan: its triangles share their first corner.
    if(!face||face.base!==m.idx[i]){face={m,base:m.idx[i],end:m.idx[i+2],area:0,n:null};faces.push(face)}
    face.end=m.idx[i+2];if(l<1e-7)continue
    face.area+=l/2;face.n??=n.map(v=>v/l);list.push({t,n:n.map(v=>v/l),mat,face,tint:m.col.slice(m.idx[i]*3,m.idx[i]*3+3)})
   }}
  const grid=new Map();list.forEach((t,i)=>cells(t.t,.5,k=>{let g=grid.get(k);if(!g)grid.set(k,g=[]);g.push(i)}))
  const lift=new Set()
  for(const g of grid.values())for(let i=0;i<g.length;i++)for(let j=i+1;j<g.length;j++){
   const a=list[g[i]],c=list[g[j]];if(a.face===c.face||!fight(a,c)||alike(a,c))continue
   const s=shared(a,c);if(!s||s.area<LEAST)continue
   const up=a.face.area<c.face.area||a.face.area===c.face.area&&g[i]>g[j]?a.face:c.face
   lift.add(up)
  }
  if(!lift.size)break
  for(const f of lift){for(let i=f.base;i<=f.end;i++)for(let k=0;k<3;k++)f.m.pos[i*3+k]+=f.n[k]*LIFT;lifted++}
 }
 return lifted
}
module.exports={GAP,SOFT,sub,dot,cross,len,cells,shared,fight,alike,settle}
