import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import modules from '../models/local-meshes.json'
const {images,materials}=DATA
const library={},maps={},textures=new T.TextureLoader()
const pom={value:1}
export function relief(enable){pom.value=enable?1:0}
async function map(name){
 if(!maps[name])maps[name]=textures.loadAsync('data:image/jpeg;base64,'+images[name]).then(t=>{
   t.name=name;t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
   if(name.endsWith('albedo'))t.colorSpace=T.SRGBColorSpace
   return t
 })
 return maps[name]
}
// Offset all sampled channels with the same ray. Distance and angle limit fill cost.
// The profile fades to ordinary normal mapping beyond 13 metres.
function parallax(mat,tex,amount){
 mat.customProgramCacheKey=()=> 'relief-v2'
 mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{reliefOn:pom,reliefDepth:{value:amount},heightField:{value:tex}})
   const code=`
    vec2 surfaceUV = vMapUv;
    vec2 dxUV=dFdx(vMapUv), dyUV=dFdy(vMapUv);
    vec3 rayDir=normalize(vViewPosition);
    vec3 N=normalize(vNormal);
    float incidence=dot(rayDir,N);
    float fade=reliefOn*(1.0-smoothstep(5.0,13.0,length(vViewPosition)))*smoothstep(.12,.39,incidence);
    #ifdef USE_TANGENT
      vec2 traverse=vec2(dot(rayDir,normalize(vTangent)),dot(rayDir,normalize(vBitangent)));
    #else
      mat3 tbnHeight=getTangentFrame(-vViewPosition,N,vMapUv);
      vec2 traverse=vec2(dot(rayDir,tbnHeight[0]), dot(rayDir,tbnHeight[1]));
    #endif
    if(fade>.002 && incidence<.998){
      float steps=mix(20.,8.,clamp(incidence,0.,1.));
      vec2 dUV=traverse*reliefDepth*fade/(steps*max(.26,incidence));
      float depth=0., stepZ=1./steps;
      float diff=1.-textureGrad(heightField,surfaceUV,dxUV,dyUV).r;
      for(int i=0;i<20;i++){
        if(diff<=0.)break;
        float prev=diff;
        surfaceUV-=dUV;depth+=stepZ;
        diff=1.-textureGrad(heightField,surfaceUV,dxUV,dyUV).r-depth;
        if(diff<0.)surfaceUV+=dUV*(-diff/max(prev-diff,.00001));
      }
    }
   `
   let src='uniform sampler2D heightField; uniform float reliefOn, reliefDepth;\n'+shader.fragmentShader
   for(const tag of ['map_fragment','normal_fragment_maps','roughnessmap_fragment','metalnessmap_fragment','aomap_fragment']){
    const chunk=T.ShaderChunk[tag].replace(/v(?:Map|NormalMap|RoughnessMap|MetalnessMap|AoMap)Uv/g,'surfaceUV')
    src=src.replace('#include <'+tag+'>',(tag==='map_fragment'?code:'')+chunk)
   }
   shader.fragmentShader=src
 }
}
export async function surface(m){
 const key=m.name
 if(library[key])return library[key]
 library[key]=m
 if(!(key in materials))return m
 const [color,normal,orm]=await Promise.all(['albedo','normal','orm'].map(k=>map(key+'-'+k)))
 m.map=color;m.normalMap=normal;m.roughnessMap=orm;m.aoMap=orm
 if(key==='Patina'){m.metalness=1;m.metalnessMap=orm}
 m.aoMapIntensity=.73
 m.normalScale.setScalar(materials[key])
 if(images[key+'-height'])parallax(m,await map(key+'-height'),({Patina:.006,RoyalSlate:.021,Limestone:.00285,Freestone:.00375,Quarry:.00405,Rubble:.013,Setts:.012,Flags:.009,Slates:.007,BlueTile:.014,ClayTile:.014,Fieldstone:.012})[key])
 m.needsUpdate=true
 return m
}
export async function prepare(){
 for(const name of ['Metal','Pigment'])library[name]??=new T.MeshStandardMaterial({name,vertexColors:true,metalness:name==='Metal'?.67:0,roughness:name==='Metal'?.44:.85,side:name==='Pigment'?T.DoubleSide:T.FrontSide})
 await Promise.all(Object.keys(materials).filter(key=>!library[key]).map(key=>{
  const m=new T.MeshStandardMaterial({name:key,vertexColors:true,metalness:0,roughness:1})
  return surface(m)
 }))
 for(const [name,opacity,rgb,intensity] of [
  ['JewelGlass',.82,[.015,.019,.032],.26],['ClearGlass',.18,[.03,.08,.12],.12],['HoneyGlass',.28,[1,.37,.046],1.05],['AmberGlass',.39,[1,.16,.012],.92]
 ]){
  library[name]=new T.MeshStandardMaterial({name,vertexColors:true,transparent:true,depthWrite:false,opacity,
   roughness:.23,emissive:new T.Color(...rgb),emissiveIntensity:intensity})
 }
 for(const [name,rgb,power] of [['Wick',[1,.31,.044],8],['Aether',[.028,.57,1.],2.1],['Amber',[1,.21,.018],1.25],['Honey',[1,.48,.052],2.35],['Ember',[1,.043,.003],.88],['Fire',[1,.142,.006],2.35],['Flame',[1,.53,.038],4.1]]){
  library[name]=new T.MeshStandardMaterial({name,vertexColors:true,emissive:new T.Color(...rgb),emissiveIntensity:power})
 }
}
export function swept(key,part,cache){
 const group=new T.Group()
 group.name=key;group.userData={part:key,triangles:part.faces.length}
 // A new course origin only changes specific materials. Reuse untouched
 // frames, glass and trim when the compiler shares the underlying faces.
 const previous=cache?.get(part.faces)
 const reusable=previous&&previous.verts===part.verts&&previous.materials===part.materials&&previous.smooth===part.smooth
 const reuse=new Map(reusable?previous.meshes:[])
 if(reusable)for(let j=0;j<part.faces.length;j++){
  if(part.uvs[j]!==previous.uvs[j]||part.tints[j]!==previous.tints[j])reuse.delete(part.materials[j])
 }
 const batches={}
 for(let j=0;j<part.faces.length;j++){
   const material=part.materials[j]
   if(reuse.has(material))continue
   const data=batches[material]??={v:[],c:[],uv:[],smooth:[]}
   const c=new T.Color('#'+part.tints[j])
   part.faces[j].forEach((vi,i)=>{
    const [x,y,z]=part.verts[vi],[u,v]=part.uvs[j][i]
    const n=part.smooth?.[vi]
    if(n)data.smooth.push([data.v.length/3,n[0],n[2],-n[1]])
    data.v.push(x,z,-y);data.c.push(c.r,c.g,c.b);data.uv.push(u,1-v)
   })
 }
 for(const [kind,geo] of reuse)batches[kind]={geo}
 for(const [kind,data] of Object.entries(batches)){
   const geo=data.geo||new T.BufferGeometry()
   if(!data.geo){
    geo.setAttribute('position',new T.Float32BufferAttribute(data.v,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(data.c,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2))
    geo.setIndex(Array.from({length:data.v.length/3},(_,i)=>i))
    geo.computeVertexNormals()
    for(const corner of data.smooth)geo.attributes.normal.setXYZ(...corner)
    geo.computeTangents()
   }
   const o=new T.Mesh(geo,library[kind])
   o.name=key+'_'+kind
   o.castShadow=o.receiveShadow=!kind.endsWith('Glass');o.userData.dynamic=true
   group.add(o)
 }
 if(cache&&!previous)cache.set(part.faces,{verts:part.verts,materials:part.materials,smooth:part.smooth,
  uvs:part.uvs,tints:part.tints,meshes:group.children.map(o=>[o.material.name,o.geometry])})
 return group
}
export function assemble(title,{params,recipe,plan,surfaces,components},base={}){
 const g=new T.Group(),groups={},variants={},cache=recipe?.kind==='campus'?new WeakMap():null
 params=params??recipe
 g.name=title;g.userData.parameters=params
 for(const [i,[key,name,x,y,z,rot]] of plan.entries()){
   let layer=groups[key]
   if(!layer){
    layer=groups[key]=new T.Group()
    layer.name=key;layer.userData.layer=key;g.add(layer)
   }
   const block=base[name]&&!surfaces[name]?base[name].children[0].clone():(variants[name]??=swept(name,surfaces[name]||modules[name],cache)).clone()
   if(components)block.userData.component=components[i].id
   if(components?.[i].hinge)block.userData.hinge=components[i].hinge
   if(name.includes('@'))block.userData.part=name.split('@')[0]
   block.position.set(x,z,-y);block.rotation.set(0,T.MathUtils.degToRad(rot),0)
   layer.add(block)
 }
 return g
}
export function dispose(g){g?.traverse(o=>{if(o.userData.dynamic)o.geometry.dispose();if(o.isInstancedMesh||o.isBatchedMesh)o.dispose()})}
export async function download(title,config,format,recipe,base){
 let data
 if(format==='json')data=!base?JSON.stringify(config,null,2):JSON.stringify({title,params:recipe.params,plan:recipe.plan,surfaces:recipe.surfaces},null,1)
 else {
  const g=assemble(title,recipe,base)
  try{
   const clean={}
   g.traverse(o=>{
    if(!o.isMesh)return
    const key=o.material.name
    if(!clean[key]){
      const m=clean[key]=o.material.clone()
      for(const slot of ['map','roughnessMap','metalnessMap','normalMap','aoMap'])m[slot]=null
      m.wireframe=false
    }
    o.material=clean[key]
   })
   data=addMaps(await new GLTFExporter().parseAsync(g,{binary:true,onlyVisible:false,trs:true}))
  } finally{dispose(g)}
 }
 const url=URL.createObjectURL(new Blob([data],{type:format==='json'?'application/json':'model/gltf-binary'}))
 const a=document.createElement('a')
 a.href=url;a.download=(!base?title.replace(/[^a-zA-Z0-9_-]+/g,'-'):title+'-'+config.width+'x'+config.depth)+'.'+format
 a.click()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
// Preserve the compressed source maps and share G/B roughness/metallic and
// R occlusion in the same texture. No canvas readback or PNG transcoding.
function addMaps(buffer){
 const header=new DataView(buffer),jsonLen=header.getUint32(12,true)
 const g=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,jsonLen)))
 let length=buffer.byteLength-28-jsonLen
 const chunks=[new Uint8Array(buffer,28+jsonLen,length)]
 g.textures=[];g.images=[]
 g.samplers=[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}]
 function put(key){
   const bytes=Uint8Array.from(atob(images[key]),c=>c.charCodeAt(0)),pad=(4-bytes.length%4)%4
   const bufferView=g.bufferViews.push({buffer:0,byteOffset:length,byteLength:bytes.length})-1
   chunks.push(bytes,new Uint8Array(pad));length+=bytes.length+pad
   const source=g.images.push({name:key,mimeType:'image/jpeg',bufferView})-1
   return g.textures.push({sampler:0,source})-1
 }
 for(const m of g.materials)if(m.name in materials){
   const orm=put(m.name+'-orm')
   const p=m.pbrMetallicRoughness??={}
   p.baseColorTexture={index:put(m.name+'-albedo')}
   p.metallicRoughnessTexture={index:orm}
   p.metallicFactor=m.name==='Patina'?1:0;p.roughnessFactor=1
   m.normalTexture={index:put(m.name+'-normal'),scale:materials[m.name]}
   m.occlusionTexture={index:orm,strength:.73}
 }
 g.buffers[0].byteLength=length
 const json=new TextEncoder().encode(JSON.stringify(g))
 const pad=new Uint8Array((4-json.length%4)%4).fill(32),len=json.length+pad.length
 const out=new Uint8Array(28+len+length)
 out.set(new Uint8Array(new Uint32Array([0x46546c67,2,out.length,len,0x4e4f534a]).buffer))
 out.set(json,20);out.set(pad,20+json.length)
 out.set(new Uint8Array(new Uint32Array([length,0x004e4942]).buffer),20+len)
 let i=28+len
 for(const b of chunks){out.set(b,i);i+=b.length}
 return out
}
// Instance repeated geometry per visibility layer. Doors keep independent pivots.
export function instance(g){
 g.updateMatrixWorld(true)
 for(const layer of g.children.filter(l=>l.userData.layer)){
   const bins=new Map()
   for(const o of layer.children){
     if(/Door$/.test(o.userData.part))continue
     o.traverse(child=>{
      if(!child.isMesh)return
      child.userData.component=o.userData.component
      const bin=bins.get(child.geometry)??[]
      bin.push(child)
      bins.set(child.geometry,bin)
     })
   }
   for(const [geo,bin] of bins)if(bin.length>1){
     const inst=new T.InstancedMesh(geo,bin[0].material,bin.length)
     inst.userData.ids=bin.map(child=>child.userData.component)
     inst.castShadow=bin[0].castShadow;inst.receiveShadow=bin[0].receiveShadow
     if(bin[0].userData.dynamic)inst.userData.dynamic=true
     bin.forEach((child,i)=>{
       inst.setMatrixAt(i,child.matrixWorld)
       // Detach geometry only. Preserve lamps parented to its transform.
       for(const c of [...child.children])layer.attach(c)
       child.removeFromParent()
     })
     layer.add(inst)
   }
 }
}
