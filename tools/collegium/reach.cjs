// Where a walker gets to: the campus is flooded from a place on foot, over the land and the upper faces of the solids, up
// steps no higher than UP and down no more than DOWN, through what is wide enough. Says of a place whether it was reached.
const STEP=.4,UP=.56,DOWN=.6,CELL=4,EPS=.02
function flood(one,solids,start,o={}){
 const r=o.r||.3,grid=new Map(),key=(i,j)=>i*100003+j,own=new Map()
 const all=solids.map(s=>{const a=s.yaw*Math.PI/180,p=(s.pitch||0)*Math.PI/180;return {c:Math.cos(a),s:Math.sin(a),cp:Math.cos(p),sp:Math.sin(p),X:s.at[0],Y:s.at[1],Z:s.at[2],w:s.size[0]/2,d:s.size[1]/2,h:s.size[2]/2,far:Math.hypot(...s.size)/2,pitch:!!s.pitch}})
 for(const q of all){const e=q.far+r;for(let i=Math.floor((q.X-e)/CELL);i<=Math.floor((q.X+e)/CELL);i++)for(let j=Math.floor((q.Y-e)/CELL);j<=Math.floor((q.Y+e)/CELL);j++){const k=key(i,j);grid.get(k)?.push(q)||grid.set(k,[q])}}
 const near=(x,y)=>grid.get(key(Math.floor(x/CELL),Math.floor(y/CELL)))||[]
 // The floors at a place, and whether a body whose feet are at z stands free there.
 const floors=(x,y)=>{const l=[one.land.height(x,y)];for(const q of near(x,y)){const u=(x-q.X)*q.c+(y-q.Y)*q.s,v=-(x-q.X)*q.s+(y-q.Y)*q.c;if(Math.abs(u)>q.w+EPS)continue;const Z=(q.h+v*q.sp)/q.cp;if(Math.abs(v*q.cp+Z*q.sp)<=q.d+EPS)l.push(q.Z+Z)}return l}
 const free=(x,y,z)=>{for(const q of near(x,y)){const u=(x-q.X)*q.c+(y-q.Y)*q.s;if(Math.abs(u)>=q.w+r)continue;const v=-(x-q.X)*q.s+(y-q.Y)*q.c,e=q.pitch?0:r;for(let h=.5;h<=1.7;h+=.3){const Z=z+h-q.Z;if(Math.abs(v*q.cp+Z*q.sp)<q.d+e&&Math.abs(Z*q.cp-v*q.sp)<q.h)return false}}return true}
 const seen=new Map(),list=[],from=[],add=(i,j,z,n)=>{const k=key(i,j),l=seen.get(k);if(l?.some(q=>Math.abs(q-z)<.3))return;l?l.push(z):seen.set(k,[z]);list.push([i,j,z]);from.push(n)}
 add(Math.round(start[0]/STEP),Math.round(start[1]/STEP),start[2],-1)
 for(let n=0;n<list.length;n++){const [i,j,z]=list[n];for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=(i+a)*STEP,y=(j+b)*STEP;for(const f of floors(x,y))if(f-z<=UP&&z-f<=DOWN&&f>(o.sea??-1e9)&&free(x,y,f))add(i+a,j+b,f,n)}}
 // The way there, place by place, as the flood came.
 const way=(x,y,z,within=1)=>{const n=list.findIndex(([i,j,q])=>Math.hypot(i*STEP-x,j*STEP-y)<within&&Math.abs(q-z)<.7),l=[];for(let k=n;k>=0;k=from[k])l.unshift([list[k][0]*STEP,list[k][1]*STEP,list[k][2]]);return l}
 return {size:list.length,way,floors,free,seen,reached:(x,y,z,within=1)=>{const n=Math.ceil(within/STEP),I=Math.round(x/STEP),J=Math.round(y/STEP);for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)if(seen.get(key(I+i,J+j))?.some(q=>Math.abs(q-z)<.7))return true;return false}}
}
module.exports={flood,STEP}
