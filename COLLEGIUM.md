# The collegium family

A bright, slightly stylized magical academy: cream ashlar, round-arched amber windows, teal iron and
glass, gilt finials, roofs in their own colours, pale blocky cliffs and lilac trees. It stands beside
the Gothic family and shares no code with it, so neither changes the other.

```sh
node tools/collegium/paint.cjs                    # paints textures/collegium (only after a change of it)
npm run collegium                                 # examples/collegium/Tideglass.json -> output/tideglass
npm run collegium -- <recipe.json> <folder> --textures         # models with one shared folder of pictures beside them
npm run collegium -- <recipe.json> <folder> --textures=embed   # each model carries its own pictures (large)
npm run check:collegium                           # valid, deterministic, the walker's ways open, nothing that flickers or tears
npm run audit:collegium                           # names each pair of faces in one plane, and the texels a meter of each material
```

The output is one GLB a module and `campus.json`: where each stands, the boxes that stop a walker,
the lamps, the rooms and the materials. Axes are the kit's: x east, y north, z up, meters.

| File | Holds |
| --- | --- |
| `materials.cjs` | **The palette** (`theme`) and every material: start here to change a colour |
| `paint.cjs` | The painted textures: banners, runners, panes, water, crystal |
| `surfaces.cjs` | Stone, paving, roofs, wood, metal, cloth: our layouts, the grain of CC0 scans (`node tools/collegium/surfaces.cjs <downloads>`, needs `sharp`) |
| `sprays.cjs`, `scans.cjs` | Cards of leaves and flowers, rocks and grounds, from CC0 pictures and scans (`<downloads>` as above) |
| `rocks.cjs` | Where the scanned rocks stand along the shores, what grows on their ledges, the woods of the far isles |
| `land.cjs`, `gardens.cjs` | The heights and paths of the isles and the colors of their ground for the engine's terrain; the garden and the plants of each isle |
| `core.cjs`, `glb.cjs` | The mesh builder and the GLB writer |
| `settle.cjs`, `audit.cjs` | Lifts the smaller of two flush faces of a module by 6 mm as it is made; looks at the placed campus for what is left |
| `parts.cjs` | Walls with round-arched openings, glazing, columns, roofs, balustrades, banners, lamps |
| `flora.cjs`, `furnish.cjs`, `terrain.cjs` | Plants; furniture, the golem and the crane; cliffs, isles, causeway |
| `buildings.cjs`, `wings.cjs`, `hall.cjs` | Observatory, faculty, the court with its pool that seven steps go down to, skywalk; the residences with their rooms; the Great Hall |
| `ember.cjs`, `archive.cjs` | The two wings about the court: a tall west wing that bends into a north arm, a lower south wing, and a range that closes a small court behind the arm, about one great dueling ring; terraces, a tower, a roof deck and the library on three floors |
| `works.cjs`, `palmhouse.cjs`, `beasts.cjs` | The artificers' workshop with the hall of the colossus; the glasshouse; the isle of the magical beasts |
| `habitats.cjs` | The ground of the five great habitats far out: high meadow, fire mountain, old forest, frozen peak and lantern marsh, each about six hundred meters across; an outline, a landform, and rain that carves it; level places for what is built, trails that find their own way, and what lies and grows where |
| `country.cjs` | What stands in the habitats: the landmarks on their level places, lakes, ice and fire, boards over the marsh, the woods tree by tree and the leaves that fell from them |
| `wilds.cjs` | The landmarks themselves, each made once: the hollow tree, the glade, the den, the hut and the rest |
| `tram.cjs` | The tide tram: a line on the sea bed round by the beasts' isle and the habitats, its viaduct, six stops and the car |
| `reef.cjs` | The gardens of the sea beside the line: kelp, corals, plates, sponges, fans, anemones and lilies of glass |
| `cells.cjs` | Cuts what is spread over a whole isle (planting, a green rim) into pieces that an engine can leave out or draw simpler one by one |
| `campus.cjs` | The layout of Tideglass Collegium |

The Great Hall has two sets of furniture, `dining` and `assembly`: each place and box of one carries
`set`, and the game shows the set of the hour. Recipe fields: `name`, `seed` and `hall`,
the set that a still picture shows. The dueling ring's lights are modules of their own, one for each way of using it,
so that a game can show one and hide the others.

The plan is drawn in units of 1.5 m (`UNIT` in `campus.cjs`; `unit` in `campus.json`), so the campus can grow
without a new plan; doors, rails, steps and furniture keep their size for a person. Residences have rooms:
a common room with its hearth and gallery, a study, a games room, a lounge, beds above and under the roof.
Doors are modules of their own: `doors` in `campus.json` gives each leaf its hinge, its turn and whether it
stands open, and the shut box that stops a walker.

## Rules

- **Two faces never share a plane.** Floors that overlap differ by 8 mm or more; an underside stops where the
  reveal of a wall begins; two modules that meet differ a little in height. `settle` mends what is left within a
  module, `check` refuses a campus with 1 m2 or more.
- **What the wind moves has one normal at a place** (`Banner`), rows enough to bend, and `uv.y` 0 where it is held.
  A cloth in a room is `BannerStill`.
- **A leaf's foot is the lower edge of its quarter of the sheet**: the game moves a spray by its `uv.y`.
- Parts join by overlap (2 cm or more), not edge to edge: no seam opens when a part moves or rounds.
- **A normal map's green goes up the picture** (OpenGL, as glTF asks). glTF counts v downward, so the bitangent of
  a right tangent points against growing v. `check` holds every mapped module to it.
- **Every room is reached on foot**: `reach.cjs` floods the campus from the causeway as a walker goes (steps, slopes, gaps as
  wide as a body), and `check` names each hall, floor, terrace and garden that it did not come to. A library with no floor
  under it was found like this.
- **Openings may stand one over the other**: `P.wall` draws such a wall in courses. Openings of one course must not overlap.
- **A way is walked, slopes too**: `check` tests each way against the boxes in their own turn and pitch, and proves
  itself first on a way that is blocked on purpose.

## Sources

Photographed surfaces, plants and rocks are [Poly Haven CC0](https://polyhaven.com/license), by these names there:
aerial_beach_01, bark_brown_02, boulder_01, coast_rocks_05, concrete_wall_008, fern_02, flower_empodium, flower_gazania,
gravel_floor, green_metal_rust, jacaranda_tree, large_floor_tiles_02, leafy_grass, marble_01, namaqualand_boulder_02,
namaqualand_boulder_03, namaqualand_cliff_01, namaqualand_cliff_02, oak_veneer_01, painted_plaster_wall, periwinkle_plant,
rock_face_03, rough_linen, sandstone_blocks_04, sandstone_cracks, shrub_03. The rest is painted by `paint.cjs`.
