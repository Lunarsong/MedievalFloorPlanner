// Writes a Builder as a GLB, with no library. One mesh; its primitives are in the order of their materials' names, so that a
// scene can name a part by its number. A part that is spread wide is several of them (cells.cjs): `pieces` says which.
// Axes: the kit is X east, Y north, Z up. The file is turned so that an importer that mirrors X
// into a left handed world (X east, Y up, Z north) puts every thing where the kit has it.
const fs=require('node:fs'),path=require('node:path')
const {materials}=require('./materials.cjs'),{srgb}=require('./core.cjs'),{cells}=require('./cells.cjs')
const turn=(x,y,z)=>[-x,z,y]
function compact(p){
 // Corners that are the same in every channel are written once.
 const seen=new Map(),out={pos:[],nor:[],uv:[],col:[],idx:[]},q=x=>Math.round(x*2e4)
 for(const i of p.idx){
  const k=[p.pos[i*3],p.pos[i*3+1],p.pos[i*3+2],p.uv[i*2],p.uv[i*2+1]].map(q).join()+'|'+[p.nor[i*3],p.nor[i*3+1],p.nor[i*3+2],p.col[i*3],p.col[i*3+1],p.col[i*3+2]].map(x=>Math.round(x*500)).join()
  let j=seen.get(k)
  if(j===undefined){
   seen.set(k,j=out.pos.length/3);out.pos.push(...turn(p.pos[i*3],p.pos[i*3+1],p.pos[i*3+2]));out.nor.push(...turn(p.nor[i*3],p.nor[i*3+1],p.nor[i*3+2]))
   out.uv.push(p.uv[i*2],1-p.uv[i*2+1]);out.col.push(p.col[i*3],p.col[i*3+1],p.col[i*3+2])
  }
  out.idx.push(j)
 }
 return out
}
function tangents(p){
 const n=p.pos.length/3,T=new Float64Array(n*3),B=new Float64Array(n*3),out=new Float32Array(n*4)
 for(let i=0;i<p.idx.length;i+=3){
  const [a,b,c]=[p.idx[i],p.idx[i+1],p.idx[i+2]],e=[],f=[]
  for(let k=0;k<3;k++){e.push(p.pos[b*3+k]-p.pos[a*3+k]);f.push(p.pos[c*3+k]-p.pos[a*3+k])}
  const u1=p.uv[b*2]-p.uv[a*2],v1=p.uv[b*2+1]-p.uv[a*2+1],u2=p.uv[c*2]-p.uv[a*2],v2=p.uv[c*2+1]-p.uv[a*2+1],d=u1*v2-u2*v1
  if(Math.abs(d)<1e-12)continue
  for(let k=0;k<3;k++){const t=(e[k]*v2-f[k]*v1)/d,s=(f[k]*u1-e[k]*u2)/d;for(const j of [a,b,c]){T[j*3+k]+=t;B[j*3+k]+=s}}
 }
 for(let i=0;i<n;i++){
  const N=[0,1,2].map(k=>p.nor[i*3+k]),t=[0,1,2].map(k=>T[i*3+k]),d=N[0]*t[0]+N[1]*t[1]+N[2]*t[2]
  let r=t.map((x,k)=>x-N[k]*d),l=Math.hypot(...r)
  if(l<1e-9){r=Math.abs(N[1])<.9?[N[2],0,-N[0]]:[1,0,0];l=Math.hypot(...r)}
  r=r.map(x=>x/l)
  // glTF's bitangent is cross(N, T) times w, and its relief maps have green up. v runs down the picture, so the bitangent
  // points against v: `c` is compared with B, the way in which v grows, and the opposite sign is written.
  const c=[N[1]*r[2]-N[2]*r[1],N[2]*r[0]-N[0]*r[2],N[0]*r[1]-N[1]*r[0]]
  const w=c[0]*B[i*3]+c[1]*B[i*3+1]+c[2]*B[i*3+2]<0?-1:1
  out.set([...r,-w],i*4)
 }
 return out
}
const names=b=>[...b.parts.keys()].filter(k=>b.parts.get(k).idx.length).sort()
const cut=new WeakMap(),pieces=b=>{if(!cut.has(b))cut.set(b,names(b).flatMap(key=>cells(b.parts.get(key)).map(p=>({key,p}))));return cut.get(b)},forget=b=>cut.delete(b)
function write(file,b,name,o={}){
 const views=[],accessors=[],chunks=[];let at=0
 const push=(arr,target)=>{const buf=Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength),pad=(4-buf.length%4)%4;views.push({buffer:0,byteOffset:at,byteLength:buf.length,...target&&{target}});chunks.push(buf,Buffer.alloc(pad));at+=buf.length+pad;return views.length-1}
 const acc=(view,type,count,componentType,more={})=>{accessors.push({bufferView:view,type,count,componentType,...more});return accessors.length-1}
 const primitives=[],mats=[],images=[],textures=[]
 const picture=f=>{
  // Only for a file that stands alone: the pictures go in with it.
  const i=images.findIndex(q=>q.name===f);if(i>=0)return i
  if(o.textures==='shared'){images.push({name:f,uri:'textures/'+f});textures.push({source:images.length-1,sampler:0});return images.length-1}
  const d=fs.readFileSync(path.join(__dirname,'../../textures/collegium',f));images.push({name:f,mimeType:f.endsWith('png')?'image/png':'image/jpeg',bufferView:push(new Uint8Array(d))});textures.push({source:images.length-1,sampler:0});return images.length-1
 }
 const has=f=>fs.existsSync(path.join(__dirname,'../../textures/collegium',f))
 // An importer may join primitives that share a material into one mesh again: a piece of a part that was cut has a material of
 // its own, alike in all but its number.
 const own=new Map(),many=new Map();for(const {key} of pieces(b))many.set(key,(many.get(key)||0)+1)
 for(const {key,p:raw} of pieces(b)){if(many.get(key)>1)own.delete(key)
  const p=compact(raw),n=p.pos.length/3,m=materials[key]
  const lo=[1/0,1/0,1/0],hi=[-1/0,-1/0,-1/0];for(let i=0;i<p.pos.length;i++){lo[i%3]=Math.min(lo[i%3],Math.fround(p.pos[i]));hi[i%3]=Math.max(hi[i%3],Math.fround(p.pos[i]))}
  const col=new Uint16Array(n*4);for(let i=0;i<n;i++){for(let k=0;k<3;k++)col[i*4+k]=Math.round(p.col[i*3+k]*65535);col[i*4+3]=65535}
  primitives.push({attributes:{POSITION:acc(push(new Float32Array(p.pos),34962),'VEC3',n,5126,{min:lo,max:hi}),NORMAL:acc(push(new Float32Array(p.nor),34962),'VEC3',n,5126),
   ...o.textures&&{TANGENT:acc(push(tangents(p),34962),'VEC4',n,5126)},TEXCOORD_0:acc(push(new Float32Array(p.uv),34962),'VEC2',n,5126),COLOR_0:acc(push(col,34962),'VEC4',n,5123,{normalized:true})},
   indices:n<65536?acc(push(new Uint16Array(p.idx),34963),'SCALAR',p.idx.length,5123):acc(push(new Uint32Array(p.idx),34963),'SCALAR',p.idx.length,5125),material:own.get(key)??mats.length})
  if(own.has(key))continue
  own.set(key,mats.length)
  const base=m.color?srgb(m.color):[1,1,1],g={name:key,pbrMetallicRoughness:{baseColorFactor:[...base,m.alpha??1],metallicFactor:m.metallic||0,roughnessFactor:m.roughness??.8},doubleSided:!!m.doubleSided}
  if(m.blend)g.alphaMode='BLEND';if(m.mask){g.alphaMode='MASK';g.alphaCutoff=.45}
  if(m.glow){const e=srgb(m.glow),k=(m.nits||100)/110;g.emissiveFactor=e.map(x=>Math.min(1,x*Math.min(k,1)))}
  if(o.textures&&m.map){
   const f=['jpg','png'].map(x=>m.map+'-albedo.'+x).find(has);g.pbrMetallicRoughness.baseColorTexture={index:picture(f)}
   if(has(m.map+'-normal.jpg'))g.normalTexture={index:picture(m.map+'-normal.jpg')}
   if(m.orm!==false&&has(m.map+'-orm.jpg')){g.pbrMetallicRoughness.metallicRoughnessTexture={index:picture(m.map+'-orm.jpg')};g.pbrMetallicRoughness.roughnessFactor=1}
   if(m.glowMap)g.emissiveTexture={index:picture(m.glowMap+'-glow.jpg')}
  }
  mats.push(g)
 }
 const json={asset:{version:'2.0',generator:'Medieval Floor Planner, Collegium family'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,name}],meshes:[{name,primitives}],materials:mats,accessors,bufferViews:views,buffers:[{byteLength:at}]}
 if(images.length)Object.assign(json,{images,textures,samplers:[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}]})
 let head=Buffer.from(JSON.stringify(json));head=Buffer.concat([head,Buffer.alloc((4-head.length%4)%4,32)])
 const bin=Buffer.concat(chunks),top=Buffer.alloc(20),mid=Buffer.alloc(8)
 top.write('glTF');top.writeUInt32LE(2,4);top.writeUInt32LE(28+head.length+bin.length,8);top.writeUInt32LE(head.length,12);top.write('JSON',16);mid.writeUInt32LE(bin.length);mid.write('BIN\0',4)
 fs.writeFileSync(file,Buffer.concat([top,head,mid,bin]))
}
module.exports={write,names,pieces,forget,turn,compact,tangents}
