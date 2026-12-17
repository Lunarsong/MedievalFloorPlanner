#!/usr/bin/env node
// Brings photographed surfaces (CC0, Poly Haven) to the academy's palette.
//   node tools/collegium/scans.cjs <downloads> [name...]
// <downloads>/<slug>/{diff,nor_gl,arm}.jpg become textures/collegium/<name>-{albedo,normal,orm}.jpg.
// Needs the package `sharp`, found next to the downloads (NODE_PATH) or here.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const out=path.join(__dirname,'../../textures/collegium')
// `mean` is the colour that the whole picture comes to, in sRGB; `keep` how much of the picture's own
// hue stays; `soft` lowers its contrast (1 leaves it); `size` the width in pixels.
const looks={
 LandGrass:{from:'leafy_grass',mean:'83a043',keep:.3,soft:.8,size:2048},
 LandRock:{from:'rock_face_03',mean:'c9b48f',keep:.35,soft:.85,size:2048},
 LandGravel:{from:'gravel_floor',mean:'d8bd8c',keep:.4,soft:.8,size:2048},
 LandSand:{from:'aerial_beach_01',mean:'ecd6a6',keep:.4,soft:1,size:2048},
 Bark:{from:'bark_brown_02',mean:'a98d6c',keep:.25,soft:.9,size:2048},
 // Rocks: whole models (models/collegium), so their pictures fit nothing else.
 CliffA:{from:'namaqualand_cliff_01',diff:'namaqualand_cliff_01_diff_2k.jpg',nor:'namaqualand_cliff_01_nor_gl_2k.jpg',arm:'namaqualand_cliff_01_arm_2k.jpg',mean:'cdb993',keep:0.3,soft:.85,size:2048},
 CliffB:{from:'namaqualand_cliff_02',diff:'namaqualand_cliff_02_diff_2k.jpg',nor:'namaqualand_cliff_02_nor_gl_2k.jpg',arm:'namaqualand_cliff_02_arm_2k.jpg',mean:'cfbb96',keep:0.3,soft:.85,size:2048},
 BoulderA:{from:'namaqualand_boulder_02',diff:'namaqualand_boulder_02_diff_2k.jpg',nor:'namaqualand_boulder_02_nor_gl_2k.jpg',arm:'namaqualand_boulder_02_arm_2k.jpg',mean:'c8b48e',keep:0.3,soft:.85,size:2048},
 BoulderB:{from:'namaqualand_boulder_03',diff:'namaqualand_boulder_03_diff_2k.jpg',nor:'namaqualand_boulder_03_nor_gl_2k.jpg',arm:'namaqualand_boulder_03_arm_2k.jpg',mean:'cfba92',keep:0.3,soft:.85,size:2048},
 BoulderC:{from:'boulder_01',diff:'boulder_01_diff_2k.jpg',nor:'boulder_01_nor_gl_2k.jpg',arm:'boulder_01_arm_2k.jpg',mean:'c6b28d',keep:0.3,soft:.85,size:2048},
 ShoreRock:{from:'coast_rocks_05',diff:'coast_rocks_05_diff_2k.jpg',nor:'coast_rocks_05_nor_gl_2k.jpg',arm:'coast_rocks_05_arm_2k.jpg',mean:'c2ae88',keep:0.45,soft:.85,size:2048}
}
const rgb=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16))
async function tone(file,o){
 const {data,info}=await sharp(file).resize(o.size,o.size).removeAlpha().raw().toBuffer({resolveWithObject:true}),m=[0,0,0],n=data.length/3
 for(let i=0;i<data.length;i+=3)for(let k=0;k<3;k++)m[k]+=data[i+k]/n
 const grey=m[0]*.3+m[1]*.59+m[2]*.11,to=rgb(o.mean)
 for(let i=0;i<data.length;i+=3){
  const g=(data[i]*.3+data[i+1]*.59+data[i+2]*.11)/grey
  for(let k=0;k<3;k++){const own=data[i+k]/m[k],q=g*(1-o.keep)+own*o.keep;data[i+k]=Math.max(0,Math.min(255,Math.round(to[k]*(1+(q-1)*o.soft))))}
 }
 return sharp(data,{raw:{width:info.width,height:info.height,channels:3}})
}
async function bring(down,name,o){
 const d=path.join(down,o.from),q={quality:90,chromaSubsampling:'4:4:4'}
 await (await tone(path.join(d,o.diff||'diff.jpg'),o)).jpeg(q).toFile(path.join(out,name+'-albedo.jpg'))
 await sharp(path.join(d,o.nor||'nor_gl.jpg')).resize(o.size,o.size).jpeg(q).toFile(path.join(out,name+'-normal.jpg'))
 await sharp(path.join(d,o.arm||'arm.jpg')).resize(o.size/2,o.size/2).jpeg({quality:88}).toFile(path.join(out,name+'-orm.jpg'))
 console.log(name,'from',o.from)
}
module.exports={looks,bring,tone}
if(require.main===module)(async()=>{const [down,...names]=process.argv.slice(2);for(const n of names.length?names:Object.keys(looks))await bring(down,n,looks[n])})()
