# Medieval Floor Planner

Design a building on a two-metre grid, walk through the result and export the geometry. The companion layout editor places those same plans in a larger site. Both editors run offline.

## Start

Use a recent Node.js release with npm. To set up a new copy, run

```sh
git clone https://github.com/Lunarsong/MedievalFloorPlanner.git
cd MedievalFloorPlanner
npm ci
npm run build
```

Open **Plan.html** in a desktop browser with WebGL 2. Keep **Academy.html** beside it for round trips between buildings and layouts. If using the ready-to-run ZIP, extract it and open Start.html directly.

1. Choose **Moonwatch** in the building editor. Under **Stonework**, set **Tower cluster** and **Turret height**. Pick a numbered **Turret room**, choose its **Furnishings** and press **Enter**. Walk forward into the hall or turn around to see the desk. Use the location menu to jump between rooms.
2. Choose **Concert Hall** to compare a sequence of vaulted bays with the exposed timber roof. Choose **Belfry** for an octagonal stair hall with a painted library wing.
3. In **Academy.html**, select a building on the plan and choose **Edit building**. Return the edited design to the layout. Keep both tabs open for this operation.
4. Save a JSON recipe for future edits. Export GLB for a renderer. The browser includes parallax relief in its preview. See [surface sources and height maps](textures/README.md) for material credits and renderer settings.

Use **Walk** to follow floors and stairs or **Fly** to inspect joints. Drag to look, use WASD to move and press Escape to return to orbit. In Fly mode, Q and E change altitude.

### Separate buildings

Open **Twin Lodges** (`Plan.html#twinlodges`) or paint detached patches. **Inspect & walk** chooses the building for walking and detail edits. Global style controls apply to the drawing. **Recipe** and **Export GLB** include all the buildings.

- Use **Bridge** on the original grid to create a single building with an upper passage. In Twin Lodges, drag east across columns 5–8 along row 4. Remove the span to separate the lodges.
- Use **Open 2 buildings in Layout** for independent plans. Select the first building, choose **Connect**, pick **Paved walk** or **Skybridge**, then click the second building. Layout moves buildings when needed for grid alignment and roof clearance. Save the Layout recipe to keep independent edits and links.
- Each multi-storey footprint needs room for stairs. For a small detached shed, set the paint height to 1. Node tools can use `plots(input)` in [plots.cjs](tools/plots.cjs) to obtain the individual compiled buildings from one drawing.

### Layout preview detail

Change **Preview detail** in Layout to tune rendering for your screen. **Automatic** simplifies distant tree crowns and skips distant interior fittings. Move closer, hide the roofs or use a cutaway to see those fittings. **Performance** switches earlier and caps resolution at one render pixel per CSS pixel. **Full detail** keeps every piece at its original resolution. **In view** reports the triangles and draw calls for the current camera.

These settings affect the preview only. Saved plans and GLB exports retain the original detail.

### Larkspur House and the lantern court

Open **Plan.html#larkspur** or select **Larkspur** north of the five-arch crossing in Asterfell and choose **Edit building**. Its four-storey stair tower serves a three-storey west gable and a two-storey east wing. The paved walk at the back connects to Zenith.

- Choose **Walk → College entrance** and hold **W** to enter Larkspur’s ground-floor library. In Orbit, toggle **Open doors** to see both leaves swing inward beneath the fixed fanlight.
- To use the same entrance elsewhere, paint a ground-floor door on a straight masonry wing outside the tower core. Use a 5 m storey, leave a straight bay on either side and keep the door clear of links. In **Style → Entrances & windows**, select the door and choose **College**. Select the fanlight surround in **Piece** to override the glazing.
- In **Floor plan → Stonework**, try **Wing windows → Grouped tracery**. Automatic masonry bays combine in groups of two or three on walls at least 4 m high. A painted opening or a connection ends the group.
- Choose **Furnish wings → Beds and desks**. In a wing outside the tower, paint a solid wall at the centre of a clear three-by-two cell patch, with the long side along the wall. On a **Bedchamber** floor the bay gets a bed, bedside table and desk. **Library** and **Observatory** floors get a reading desk and globe. Repaint the wall as a window to release that bay.
- Open **Refectory** and change **Ridge lantern** to **Copper lantern** or **Unbroken ridge**. The lantern needs a straight gabled hall at least 10 m wide with a 14 m ridge. A loft, chimney, curved plan or obstructing dormer can prevent it fitting.
- In **Layout**, select a skybridge or wing at least 10 m long to change its own **Ridge lantern**. A multi-arch viaduct puts a pair over the central piers. Other spans get one. Under **Layout defaults**, enable **Gardens** and switch **Planting** between firs and a flowering orchard.

The [paired entrance](tools/college-entry.cjs) occupies a 2 m bay. In local metres the origin is the threshold centre, X runs along the wall, Y goes inward and Z goes up. The leaf pivots are at (±0.626, 0.253, 0). GLB nodes carry `extras.hinge` with a pivot in plan coordinates (metres, Z up) and `closed` and `swing` angles in degrees. Plan Studio exports closed leaves. Layout places them open. Use the angles as absolute and relative values respectively to avoid opening a leaf twice.

### Shaping Asterfell

Open **Academy.html** and choose **Approach**. Follow the six arches to Dawn Gate. The smaller gabled hall on the left and the vaulted Refectory on the right use the same floor plan rules. Select either one and choose **Edit building**.

- **Sunlit limestone** — In **Style → Wall construction**, choose **Sunlit limestone** for pale close-jointed masonry, violet and teal standards, and open stone rails on projecting galleries. In Layout, **Materials** sets the default for new buildings and the shared bridge stonework. Buildings with saved plans keep their own finish.
- **Gate front** — Open Dawngate. Under **Floor plan → Stonework**, choose **Lantern towers** or **Classic spires**. Both choices turn on Carved Gothic and turn off Fortified stonework. **View gate** frames the full front. **Walk through gate** starts 15 m outside the lantern gate. Use W to pass under the arch. The flanking beacons are decorative. The stair and the room above the gate are inside the main block. For lantern towers, use two matching rectangular storeys, each 12–24 m in both directions and 4.5–6 m high. Keep the south bays automatic, the roof clear and 6 m free in front. A custom bay or crossing takes priority. A side link leaves a solid panel behind its roof.
- **Hall front** — Open Refectory or Warden. Choose **Floor plan → Stonework → Hall front** and try **Radiant rose** for an eight-petal wheel with paired flying buttresses, or **Collegiate lights** for three graduated windows and a single flight. Both turn on Carved Gothic. Leave 18 m of automatic bays centred on a gabled entrance and use a wall at least 11.5 m high. A narrower opening falls back to simpler stonework. **View front** frames the free end. A linked end leaves the porch off to make room for the crossing. Change **Piece → Rose → Glazing** to edit one end. **Classic rose** restores the earlier treatment.
- **Hall arrangement** — In **Floor plan → Stonework**, choose Dining hall, Assembly seating, Central orrery or Open floor. Furnishing follows the largest clear rectangle at least 18 × 20 m in a single-storey hall 10 m high or taller. Dining and Assembly leave the cross aisle open. A north doorway makes the orrery hang from the roof.
- **Roof proportions** — Open **Style → Ridges**. Choose **All roofs**, a roof or a single ridge under **Apply to**. On a branched roof, click a line on the diagram to select it. Try **Great timber** and **112 cm** on the Refectory. **Ridge width** accepts 18–180 cm, independently of **Cap width** on the smaller trim. **Inherit** clears the local finish and width. **Use cap width** restores the building’s original sizing rule.
- **Gothic fronts** — In **Floor plan**, set **Entrance** to **Carved Gothic**. Give a tall hall a clear gabled entrance at least 16 m wide for the rose and projecting stonework. On an unfortified gate, leave the automatic south entrance unlinked and use two 5 m storeys with a clear 12–24 m frontage. The flanking pinnacles are decorative. The arch remains open for walking.
- **Observatories** — Open **Zenith**. Under **Floor plan → Stonework**, use **Crown finish** and **View crown**. **Celestial** adds an armillary and a crystal above four clock faces. **Gothic** keeps the stone belfry, pinnacles and pennant. The clock needs a clear 16 × 16 m square. A smaller top floor can carry a dome down to 8 × 8 m. The rooms end below the decorative crown.
- **Domes** — Try **Astrology**. Change **Tower outline**, **Roof peak** and pitch to reshape the drum and ribbed copper roof. Both new finishes add an arcaded drum with individual glazed openings. **Classic** preserves the earlier finish on both building types. Recipes use `crownStyle` with `astral`, `gothic` or `classic` as the default when omitted.
- **Stacked tracery** — Set **Gothic windows** to **Stacked tracery** on a fitted tower. Wide, uninterrupted faces share a pointed arch across two or three floors. A painted bay, door or crossing interrupts that run. Each floor still has its own window in **Piece**.
- **Inner court** — In Layout, choose **Armillary garden** for an astronomical instrument, **Formal garden** for flower beds and cypresses or **Lantern walk** for a clear parade ground. Choose **Walk to… → Inner court** for the eye-level view. A centred, open north arch behind the south gate and at least 12 m of free walk are required. The walk shortens as you bring buildings closer. Projecting rooms and links take priority over planting and the instrument. **Automatic** preserves the earlier layout, including the route to an aligned hall or keep.
- **Gate bridge** — In Layout choose **No bridge** or **4**, **6** or **8** arches. Each span adds 11 m. Choose **Processional** under **Bridge detail** for carved balusters, alternating lantern piers and a compass inlay. Choose **Gate** to start walking. This crossing requires a clear south gate. The skybridges between buildings remain separate links.

Recipes may omit `ridgeWidth` to inherit `trimWidth`. A roof's `Flashing` override applies to its ridges before the individual `Ridge` overrides. A run is keyed to its roof and endpoints in plan coordinates. Pitch and palette edits keep the selection. After changing the footprint or moving a ridge endpoint, check the diagram and reapply any local settings on the new run. Layout stores the number of gate bridge spans in `approach` and assumes four for older recipes. The optional `approachStyle` is `processional` or `solid` (default). The limestone finish uses `stone: "ivory"` on a plan and `palette: "ivory"` in a layout.


### Cloisters and skybridges

In **Academy.html**, choose **Walk to… → Viaduct court** to see Asterfell’s central arcade at eye level. Select **Walk below** and follow the aisle between the paired piers or walk across it through any of the five arches. Choose **Skybridge** to walk along the vaulted gallery 15 m above. In **Highmere**, the same rules give the ashlar crossings stone pinnacles and a quieter finish.

Select the line between two buildings on the map. The **Arcade** setting changes just this connection.

- **Plain** keeps the original gallery and a clear span below a raised walk.
- **Carved Gothic** adds pointed arches, clustered shafts, mouldings and pinnacles. Raised walks also have open stone rails. Choose this for a long bridge without ground piers.
- **Gothic viaduct** adds a second tier of arches beneath a skybridge. Spans under 18 m have one arch. Longer spans use an odd number to leave the centre open, with a clear route between the supports underneath. The arch count and upper bays adjust as you drag a building. Use **Walk below** to check the clearance.

Layout saves the choice in each link’s `arcadeStyle`. A missing value means `plain`. Both `arcade` and `bridge` accept `carved`. Only `bridge` accepts `viaduct`. Use **Edit building** to change either end in the floor planner. The layout refits the crossing on return.

### Castle courts

Open **Academy.html#gloamkeep** for a red-roofed citadel with an offset keep and an open route through the gate to Emberhall. Try **Academy.html#greyhaven** for slate roofs, narrow windows and a long dining hall in the east wall. Select a building and choose **Edit building** to change its plan.

- In **Style → Wall construction**, turn on **Fortified stonework** for a gatehouse or square keep. Under **Floor plan**, choose **Gothic windows** to change the automatic openings. **Carved Gothic** adds a recessed entrance. In Layout, **Fortified walls and defaults** applies to the connecting walls and default designs. Saved plans keep their own settings.
- For two flanking drums, give the gatehouse a centred rectangular footprint 12–24 m in each direction, two matching 5 m storeys and a clear automatic south frontage. Keep 8 m clear in front for the projections. A custom bay or Layout link on that face takes priority. The drums are solid ornaments. The gate passage, stairs and upper chamber remain walkable.
- Give a keep automatic walls at least 18 m long. At an uninterrupted corner the planner fits a stone pier and a projecting turret. Paint a window at that corner to remove the pier and its turret together. Choose a separate tower with **Tower cluster** for furnished turret rooms.

In **Plan.html**, append `#fortressgate`, `#highkeep`, `#emberhall` or `#oakhall` to edit a single example. In the dining halls, watch the lighting and orrery adjust as you change the hall depth and open or close the north doorway.

### Inspection views

Append a suffix to the address of Plan.html to open a specific view.

| Suffix | View |
| --- | --- |
| `#moonwatch` | Three turrets with six furnished rooms |
| `?walk=lookout:0:1#moonwatch` | First floor of the southwest turret |
| `?detail=ReadingNook`, `?detail=HerbRoom` or `?detail=StarChart` | Inspect individual fittings |
| `?detail=Dawngate` | Dawngate’s flared arch, layered stonework and lantern towers |
| `?detail=RoseHall` or `?detail=WardenFront` | Refectory’s wheel window and Warden’s graduated lights |
| `?detail=ClockTower` or `?detail=CopperLantern` | Zenith’s clock and Astrology’s copper dome |
| `?detail=DiningHall` or `?detail=AssemblyHall` | Asterfell’s Refectory and the Concert Hall in Vesper Court |
| `?detail=NorthStep`, `?detail=NorthJoin` or `?detail=NorthWeb` | Starspire’s threshold, capital and vault springing |
| `#starspire` | Editable tower study |
| `?walk=lookout:2#starspire` | Start on foot in Starspire’s north turret, facing the entrance to the tower |
| `?detail=TurretRoom`, `?detail=TurretArch` or `?detail=TurretCrown` | Stained glass and vault, connecting arch or exterior bell lanterns |
| `?detail=SouthGallery` | Arcade, balustrade and canopy |
| `?detail=CarvedGate` | Recessed Gothic entrance |
| `?detail=StarVault` or `?detail=HighVault` | Tower or hall ceiling |
| `?detail=LibraryWing` | Approach from the library |
| `?detail=LibraryReturn` or `?detail=LibraryOriel` | Inside corner or bay window |
| `?detail=GalleryLight`, `?detail=GalleryRail` or `?detail=GalleryHearth` | Starfall glazing, stair joinery or chimney courses |

### How the rules fit together

[Plan compilation](tools/plan.cjs) resolves the occupied cells, edges, floors and roof regions. [Masonry](tools/masonry.cjs) fits the core, openings and ornament to that solution. [Layout](tools/campus.cjs) compiles individual recipes with their connection points and adds shared crossings, paths and landscape. Compact masonry presets expand into editable grid recipes before compilation. The [schema](tools/plan.schema.json) describes individual plans. The compiler also checks spatial constraints.

- A fitted tower needs at least two 5 m storeys, automatic stairs and a clear upper core of at least 6 × 6 cells. Keeps require 10 × 10 cells. Observatories with the original automatic outline and classic finish require 9 × 9 cells. A plan outside the fit rules uses the grid walls and stair rules. The editor reports which features fit.
- The projecting gallery occupies one clear cardinal face on the top floor. It must clear wings, stair turrets and crossing points.
- [Satellite turrets](tools/lookout.cjs) can occupy the top floor, top two floors, stepped stacks of three, two and one, or every floor down to ground. The fitter reserves access through the main hall on each floor and stops above occupied walls. Painted openings, links, wings and stairs may reduce the available rooms. The bells and spires are decorative.
- [Furnishings](tools/turret-rooms.cjs) are saved by turret number and floor in `turretRooms`, both counted from zero. For example, `{"0:1":"reading"}` adds a reading desk on the first floor of turret 1. The numbered slot follows its turret when the roof peak changes sides. Unavailable slots keep their settings until restored or their floor is deleted.
- [Vault webs](tools/rib-vault.cjs) use the curved distance between springings for the plaster texture. Wall ribs follow the inside of the masonry. The same geometry and normals feed the live preview and Blender.
- Choose **Tower glass** for the satellite rooms and stacked windows or select an individual window under **Piece**. Azure and ruby patterns combine leadwork and coloured glass with amber centres. Open windows have no glass or leadwork.
- Rib and star vaults fit a tower's upper room or a clear single-storey rectangular great hall at least 18 × 20 m and 10 m high. The regular roof can still be hidden for inspection.
- Timber plans support up to six storeys. Masonry supports up to twelve. A single tall hall can rise to 16.6 m. Check the examples in [plans](examples/plans), [buildings](examples/buildings) and [layouts](examples/campuses).

The bright collegium family (Tideglass Collegium) has its own page: [COLLEGIUM.md](COLLEGIUM.md).

## Checks and export

```sh
npm test
npm run check:browser
node tools/test-plots-editor.cjs
node tools/test-ridge-editor.cjs
node tools/compile.cjs examples/buildings/Starspire.json --check
node tools/compile.cjs examples/buildings/Starspire.json output/Starspire.glb
node tools/compile.cjs examples/buildings/Starspire.json output/Starspire.blend
```

The browser check uses Chrome through Playwright after the build. Set `BROWSER=chromium` to use an installed Playwright Chromium. Additional browser tests cover editing, layout transfers and GLB validation in `tools/test-*-editor.cjs`.

The command-line GLB and Blender exports use Blender 5. Set `BLENDER` to the executable when it is outside the usual macOS application path or the shell path. The browser build uses the included [local part cache](models/local-meshes.json). Regenerate it after editing the [part generator](tools/plan_parts.py) or [material routing](tools/materials.py).

```sh
blender -b --factory-startup --python-exit-code 1 --python tools/modules.py
npm run build
node tools/render-details.cjs Moonwatch ReadingNook StarVault NorthStep NorthJoin NorthWeb
```

Generated pages, renders, exports and local dependencies stay outside Git. The repository contains the editable recipes, generators, part data, texture inputs and tests.
