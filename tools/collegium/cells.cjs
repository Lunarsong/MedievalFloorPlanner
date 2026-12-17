// A part that is spread over a wide place is written as several meshes, each of what stands close together. An engine
// decides for a mesh as a whole whether it is in view and how much of its detail is drawn: a wreath round an isle would be
// in view, and near, wherever one stands on it.
const WIDE=24,FEW=700 // metres across that a mesh may be, and triangles below which it is not worth a mesh of its own
// The pieces of a part that hold together: the faces that share a corner's place. Each has its triangles and its box.
function whole(p){
 const n=p.pos.length/3,at=new Map(),up=new Int32Array(n).map((_,i)=>i),root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},join=(a,b)=>{a=root(a);b=root(b);if(a!==b)up[Math.max(a,b)]=Math.min(a,b)}
 for(let i=0;i<n;i++){const k=[0,1,2].map(a=>Math.round(p.pos[i*3+a]*500)).join(),j=at.get(k);j===undefined?at.set(k,i):join(i,j)}
 for(let t=0;t<p.idx.length;t+=3){join(p.idx[t],p.idx[t+1]);join(p.idx[t],p.idx[t+2])}
 const own=new Map();for(let t=0;t<p.idx.length;t+=3){const r=root(p.idx[t]);let q=own.get(r);if(!q)own.set(r,q={t:[],lo:[1/0,1/0,1/0],hi:[-1/0,-1/0,-1/0]});q.t.push(t);for(let k=0;k<3;k++)for(let a=0;a<3;a++){const v=p.pos[p.idx[t+k]*3+a];if(v<q.lo[a])q.lo[a]=v;if(v>q.hi[a])q.hi[a]=v}}
 return [...own.values()]
}
const box=l=>{const lo=[1/0,1/0,1/0],hi=[-1/0,-1/0,-1/0];for(const q of l)for(let a=0;a<3;a++){lo[a]=Math.min(lo[a],q.lo[a]);hi[a]=Math.max(hi[a],q.hi[a])}return {lo,hi,size:hi.map((v,a)=>v-lo[a])}}
const count=l=>l.reduce((s,q)=>s+q.t.length,0)
// Halves what is too wide across its longer side, where the halves weigh the same, until it is not. What is itself wide (a
// cornice, a floor) is kept together, apart from the rest: cutting it would open its seams where two levels of detail meet.
function halve(l,out){
 const b=box(l),n=count(l);if(n<2*FEW||Math.max(...b.size)<=WIDE)return out.push(l)
 const a=b.size.indexOf(Math.max(...b.size)),mid=q=>q.lo[a]+q.hi[a],s=l.slice().sort((x,y)=>mid(x)-mid(y));let k=0,m=0;while(k<s.length-1&&m+s[k].t.length<=n/2)m+=s[k++].t.length
 if(!k||m<FEW||n-m<FEW)return out.push(l);halve(s.slice(0,k),out);halve(s.slice(k),out)
}
function cells(p){
 if(p.idx.length/3<2*FEW)return [p]
 let X=[1/0,1/0,1/0],Y=[-1/0,-1/0,-1/0];for(let i=0;i<p.pos.length;i++){X[i%3]=Math.min(X[i%3],p.pos[i]);Y[i%3]=Math.max(Y[i%3],p.pos[i])}
 if(Math.max(...Y.map((v,a)=>v-X[a]))<=WIDE)return [p]
 const all=whole(p),long=q=>Math.max(...q.hi.map((v,a)=>v-q.lo[a]))>WIDE*.8;let wide=all.filter(long),near=all.filter(q=>!long(q)),out=[]
 if(wide.length&&count(wide)<FEW){near=all;wide=[]}if(wide.length)out.push(wide);if(near.length)halve(near,out);if(out.length<2)return [p]
 // Each with the corners it uses, in the order of the part.
 return out.map(l=>{const q={pos:[],nor:[],uv:[],col:[],idx:[]},seen=new Map();for(const t of l.flatMap(c=>c.t).sort((a,b)=>a-b))for(let k=0;k<3;k++){const i=p.idx[t+k];let j=seen.get(i);if(j===undefined){seen.set(i,j=q.pos.length/3);for(const [c,w] of [['pos',3],['nor',3],['uv',2],['col',3]])for(let a=0;a<w;a++)q[c].push(p[c][i*w+a])}q.idx.push(j)}return q})
}
module.exports={cells,WIDE}
