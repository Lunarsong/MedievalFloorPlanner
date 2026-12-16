// Isolate each geometry suite to release the large campus meshes.
const {spawnSync}=require('node:child_process')
const {join}=require('node:path')
const suites=[
 'plan','plots','components','craft','bridges','details','hearth','join','polish',
 'framing','roof-finish','masonry-plans','hall-work','wagon','hall-fronts','gate-fronts','courts','paths','casework','castles','towers','crowns','stairs','gothic','lookouts','depth','unified','campus','arcades','academy','larkspur','college-entry'
]
for(const name of suites){
 const p=spawnSync(process.execPath,[join(__dirname,'test-'+name+'.cjs')],{stdio:'inherit'})
 if(p.error)throw p.error
 if(p.status!==0)process.exit(p.status||1)
}
console.log(suites.length+' geometry and layout suites passed')
