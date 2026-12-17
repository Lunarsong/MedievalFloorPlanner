// The Collegium's materials and palette. `repeat` is the width in metres of one texture repeat.
// A material with `map` reads textures/collegium/<map>-{albedo,normal,orm}; `tint` is a factor
// over it. The geometry multiplies its own tint on top, so a roof texture is neutral and each
// building brings its colour.
const theme={
 stone:'ffffff',     // the ashlar's own cream
 trim:'fff6e2',
 shadow:'d9c4a0',
 gold:'f0b04a',
 bronze:'8a6234',
 iron:'3b4652',
 copper:'63c4a2',    // Great Hall, covered walk
 lagoon:'52b4ae',    // Meridian dome
 ember:'f09460',     // Ember Wing
 archive:'7ba2d2',   // Archive Wing
 faculty:'98a8d0',
 rowan:'9cc892',     // residences
 briar:'e2908a',
 wren:'b4a0e0',
 lark:'6ccab6',
 workshop:'dc8a60',
 violet:'5a2a86',
 teal:'1f7f83',
 wood:'ffffff'
}
const materials={
 Ashlar:{repeat:4,map:'Ashlar',roughness:.92},
 Trim:{repeat:2,map:'Trim',roughness:.85},
 Paving:{repeat:4,map:'Paving',roughness:.8},
 Marble:{repeat:4,map:'Marble',roughness:.28,tint:'fff0da'},
 Inlay:{repeat:2,color:'ffffff',roughness:.42,metallic:0},
 Seam:{repeat:4,map:'Seam',roughness:.55},
 Barrel:{repeat:4,map:'Barrel',roughness:.8},
 Slate:{repeat:6.4,map:'Slate',roughness:.7},
 Rock:{repeat:7,map:'Rock',roughness:.95},
 CliffA:{repeat:1,map:'CliffA',roughness:.9,plain:true},
 CliffB:{repeat:1,map:'CliffB',roughness:.9,plain:true},
 BoulderA:{repeat:1,map:'BoulderA',roughness:.9,plain:true},
 BoulderB:{repeat:1,map:'BoulderB',roughness:.9,plain:true},
 BoulderC:{repeat:1,map:'BoulderC',roughness:.9,plain:true},
 // Stone as it breaks, of a scanned face: what single rocks are made of.
 Crag:{repeat:3.4,map:'LandRock',roughness:.92},
 ShoreRock:{repeat:1,map:'ShoreRock',roughness:.9,plain:true},
 Grass:{repeat:7,map:'Grass',roughness:.95},
 Sand:{repeat:12,map:'Trim',roughness:1},
 Wood:{repeat:1.6,map:'Wood',roughness:.62},
 Plaster:{repeat:2,map:'Plaster',roughness:.9},
 Gold:{repeat:1,map:'Metal',tint:'ffbd55',roughness:.3,metallic:.95},
 Brass:{repeat:1,map:'Metal',tint:'eda949',roughness:.36,metallic:.9},
 // Gold let into a floor: less of a mirror than Gold, which under an open sky shows only the sky. `orm:false`: no map of it.
 Gilt:{repeat:.8,map:'Metal',tint:'ffb444',roughness:.38,metallic:.45,orm:false},
 Iron:{repeat:1,color:'ffffff',roughness:.55,metallic:.35},
 Paint:{repeat:1,color:'ffffff',roughness:.6},
 Cloth:{repeat:1,map:'Weave',roughness:.95,doubleSided:true},
 Banner:{repeat:1,map:'Banner',roughness:.85,doubleSided:true,plain:true},
 BannerStill:{repeat:1,map:'Banner',roughness:.85,doubleSided:true,plain:true},
 Runner:{repeat:1,map:'Runner',roughness:.9,plain:true},
 Scroll:{repeat:1,map:'Scroll',roughness:.95,plain:true},
 // Windows: lit from within by day and by night. Nits, with no say of the camera's exposure.
 Glow:{repeat:3,map:'Pane',glowMap:'Pane',roughness:.18,glow:'ffb850',nits:185,plain:true},
 GlowTeal:{repeat:3.2,map:'PaneTeal',glowMap:'PaneTeal',roughness:.14,glow:'ffffff',nits:60},
 Lamp:{repeat:1,color:'ffd9a0',roughness:.4,glow:'ffc163',nits:420},
 Ember:{repeat:1,color:'d8481a',roughness:.8,glow:'ff4206',nits:230},
 Rune:{repeat:1,color:'7fe8de',roughness:.4,glow:'38e0d2',nits:210},
 Petal:{repeat:1,color:'ffffff',roughness:.55,doubleSided:true},
 // Leaves that lie on the ground: their color is each one's own.
 Fallen:{repeat:1,color:'ffffff',roughness:.85,doubleSided:true},
 // One round of the map is the six faces of a stone: each takes the light in its own way.
 Crystal:{repeat:1,map:'Crystal',glowMap:'Crystal',roughness:.08,glow:'ffffff',nits:300},
 // The cap of a mushroom that shines a little, and the spots on it, which shine more.
 Glowcap:{repeat:1,color:'ffffff',roughness:.42,glow:'5f8cf0',nits:26},
 Pearl:{repeat:1,color:'f4fbff',roughness:.4,glow:'bfe8ff',nits:120},
 Aether:{repeat:1,color:'a6fff2',roughness:.15,glow:'4be8dc',nits:330},
 Glass:{repeat:1,color:'bfe9ea',roughness:.06,alpha:.2,blend:true,doubleSided:true},
 GlassTeal:{repeat:1,color:'7fd0cc',roughness:.08,alpha:.30,blend:true,doubleSided:true},
 // Leaded lights that are looked through, in the rooms that are walked in.
 Stained:{repeat:3,map:'Pane',glowMap:'Pane',roughness:.12,alpha:.62,blend:true,doubleSided:true,glow:'ffb850',nits:80,plain:true},
 StainedTeal:{repeat:3.2,map:'PaneTeal',glowMap:'PaneTeal',roughness:.1,alpha:.5,blend:true,doubleSided:true,glow:'ffffff',nits:26},
 GlassAmber:{repeat:1,color:'ffd184',roughness:.1,alpha:.3,blend:true,glow:'ffb955',nits:60},
 // A jelly of the air, which light goes through; the stone that flows; and the still water of a swamp.
 Jelly:{repeat:1,color:'bfeaff',roughness:.12,alpha:.45,blend:true,doubleSided:true,glow:'8fe8ff',nits:60},
 Ice:{repeat:1,color:'d8f2ff',roughness:.06,alpha:.6,blend:true,glow:'8fd0ff',nits:12},
 Glacier:{repeat:4,map:'Ice',roughness:.3,glow:'2f78b8',nits:3},
 Snow:{repeat:1,color:'ffffff',roughness:.85},
 JellyLight:{repeat:1,color:'a6fff2',roughness:.4,glow:'4be8dc',nits:260},
 Lava:{repeat:1,color:'ff7a2c',roughness:.9,glow:'ff5a14',nits:900},
 Bog:{repeat:3,color:'4a5a34',roughness:.08,alpha:.9,blend:true},
 Lake:{repeat:3,map:'Ripple',roughness:.05,color:'2f8fa0',plain:true},
 Water:{repeat:3,map:'Ripple',roughness:.05,glow:'1fb4ad',nits:38,plain:true},
 Fall:{repeat:2,map:'Fall',roughness:.2,mask:false,blend:true,glow:'5ff0e4',nits:70,doubleSided:true,plain:true},
 Leaf:{repeat:1,map:'Leaf',roughness:.9,mask:true,plain:true},
 Blossom:{repeat:1,map:'Blossom',roughness:.95,mask:true,plain:true},
 Ivy:{repeat:1,map:'Ivy',roughness:.85,mask:true,plain:true},
 // What grows in the sea (reef.cjs).
 Coral:{repeat:1,map:'Coral',roughness:.8},
 Brain:{repeat:1,map:'Brain',roughness:.8},
 Kelp:{repeat:1,map:'Kelp',roughness:.5,mask:true,plain:true},
 Stalk:{repeat:1,color:'ffffff',roughness:.6},
 Fan:{repeat:1,map:'Fan',roughness:.8,mask:true,plain:true},
 Shade:{repeat:1,color:'203018',roughness:1}, // what casts a tree's shadow in a wood, in place of its leaves: never drawn itself
 Rime:{repeat:1,map:'Rime',roughness:.8,mask:true,plain:true}, // boughs under snow
 Frond:{repeat:1,map:'Frond',roughness:.9,mask:true,plain:true},
 Meadow:{repeat:1,map:'Meadow',roughness:.85,mask:true,plain:true},
 Berry:{repeat:1,color:'ffffff',roughness:.32},
 Bark:{repeat:1.4,map:'Bark',roughness:.95},
 Foliage:{repeat:1,color:'ffffff',roughness:.95}
}
const repeats=Object.fromEntries(Object.entries(materials).map(([k,m])=>[k,m.repeat]))
module.exports={theme,materials,repeats}
