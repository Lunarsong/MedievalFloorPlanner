// The offline editors consume the same local part data as the CLI compiler.
const fs=require('node:fs'),path=require('node:path')
process.chdir(path.resolve(__dirname,'..'))
const read=p=>fs.readFileSync(p,'utf8')
const root=path.resolve(process.env.DEPS||'node_modules')
const esbuild=require(path.join(root,'esbuild'))
const materials={Patina:.85,CutOak:.86,SlateEdge:.83,RoyalSlate:1.21,Limestone:.91,Freestone:1.08,Quarry:1.05,Boards:.68,Chestnut:.56,Limewash:.45,Fieldstone:.88,BlueTile:1.03,ClayTile:1.03,Oak:.76,Plaster:.67,Slates:1.24,Rubble:1.24,Stone:.75,Setts:1.29,Flags:.96,Earth:.84}
const images={}
for(const key of Object.keys(materials))for(const slot of ['albedo','normal','orm','height']){
 const name=key+'-'+slot,file='textures/'+name+'.jpg'
 if(slot!=='height'||fs.existsSync(file))images[name]=fs.readFileSync(file).toString('base64')
}
const data='const DATA='+JSON.stringify({images,materials})+';'
for(const [src,dest] of [['studio','Plan'],['academy','Academy']]){
 const {outputFiles}=esbuild.buildSync({entryPoints:['tools/'+src+'.js'],write:false,minify:true,nodePaths:[root],bundle:true})
 const js='/* '+read(root+'/three/LICENSE')+' */\n'+data+outputFiles[0].text
 let html=read('tools/'+src+'.html').replace('<!--MARK-->',read('tools/mark.svg').trim())
 if(!fs.existsSync('Review.html'))html=html.replace('href="Review.html"','href="Plan.html"').replace('Medieval Floor Planner studies','Medieval Floor Planner')
 fs.writeFileSync(dest+'.html',html.replace('/*BUNDLE*/',()=>js.replaceAll('</script>','<\\/script>')))
 console.log('Built',dest+'.html')
}
