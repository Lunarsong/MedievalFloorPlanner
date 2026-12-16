# Medieval Floor Planner surface sources

[Poly Haven CC0](https://polyhaven.com/license) scans at 1024 × 1024. Base colour is sRGB. OpenGL normals, packed occlusion / roughness / metalness and height are linear data. The kit tints the scans at the material level.

- **Oak** uses [Rough Wood](https://polyhaven.com/a/rough_wood) by Rob Tuytel.
- **Plaster** uses [White Plaster 02](https://polyhaven.com/a/white_plaster_02) by Rob Tuytel.
- **Slates** uses [Grey Roof Tiles 02](https://polyhaven.com/a/grey_roof_tiles_02) by Rob Tuytel.
- **Rubble** uses [Castle Wall Slates](https://polyhaven.com/a/castle_wall_slates) by Rob Tuytel.
- **Setts** uses [Cobblestone 01](https://polyhaven.com/a/cobblestone_01) by Rob Tuytel.
- **Stone** uses [Plastered Wall 03](https://polyhaven.com/a/plastered_wall_03) by Rob Tuytel.
- **Flags** uses [Cobblestone Floor 03](https://polyhaven.com/a/cobblestone_floor_03) by Rob Tuytel.
- **Earth** uses [Grass Path 3](https://polyhaven.com/a/grass_path_3) by Rob Tuytel.

## Generated surfaces

[paint.cjs](../tools/paint.cjs) generates Boards with staggered joints, nails and grain, plus Chestnut, Limewash, BlueTile, ClayTile and Fieldstone for painted houses. RoyalSlate uses a 1536 px pattern of broad slates with clipped corners. SlateEdge supplies the brush marks on the bevelled edge pieces and saddle caps. CutOak supplies the exposed end grain of the ridge beams.

[ashlar.cjs](../tools/ashlar.cjs) generates two seamless 3072 px stone sets with irregular courses, chipped arrises, tonal variation and normal, height and packed surface maps. Freestone has 24 courses per 10 m repeat for the stylized studies. Quarry has 30 for the more realistic studies. Limestone uses 20 close-jointed courses per 10 m at 2048 px, with pale faces and fine shell pockets. The generator offsets the texture across neighbouring bays and maps it in metres to preserve block size.

[patina.cjs](../tools/patina.cjs) generates the 768 px Patina maps for the academy domes. Streaks, oxidized patches, hammer marks and folded seams share a repeating height field. The colour map is sRGB. Normal, packed occlusion / roughness / metalness and height maps are linear.

**Parallax relief** in both editors uses the linear `-height.jpg` files. The [shader](../tools/surface.js) traces 8–20 steps in tangent space and applies the resulting UV displacement to colour, normal, occlusion and roughness. It fades between 5 m and 13 m and at grazing angles. The GLBs carry base colour, normal and packed maps. For a game renderer, import height as non-colour data with repeating UVs. Light pixels are high. Start with the depth values used by the viewer, expressed in UV units per texture repeat, such as 0.021 for RoyalSlate, 0.00285 for Limestone, 0.00375 for Freestone and 0.00405 for Quarry. Tune them for your shader’s units and height convention.

To regenerate these files before the Blender build, run the following in the repository root.

```sh
npm install --prefix tmp --no-fund --no-audit jpeg-js@0.4.4
DEPS=tmp/node_modules node tools/paint.cjs
DEPS=tmp/node_modules node tools/ashlar.cjs
node tools/patina.cjs
```
