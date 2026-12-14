# Alderwick Plan Studio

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

1. Choose **Starspire** in Plan Studio. Under **Stonework**, set the tower outline, stairs, gallery, cluster, peak, entrance and vault. Choose **Twin turrets** or **Stepped trio** under **Tower cluster**. The top floor shows numbered rooms on the plan. Pick a **Turret room**, press **Enter** and walk forward through the arch into the tower. Use the location menu to jump between rooms.
2. Choose **Concert Hall** to compare a sequence of vaulted bays with the exposed timber roof. Choose **Belfry** for an octagonal stair hall with a painted library wing.
3. In **Academy.html**, select a building on the plan and choose **Design in Plan Studio**. Return the edited design to the layout. Keep both tabs open for this operation.
4. Save a JSON recipe for future edits. Export GLB for a renderer. The browser includes parallax relief in its preview. See [surface sources and height maps](textures/README.md) for material credits and renderer settings.

Use **Walk** to follow floors and stairs or **Fly** to inspect joints. Drag to look, use WASD to move and press Escape to return to orbit. In Fly mode, Q and E change altitude.

### Inspection views

Append a suffix to the address of Plan.html to open a specific view.

| Suffix | View |
| --- | --- |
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

- A fitted tower needs at least two 5 m storeys, automatic stairs and a clear upper core of at least 6 × 6 cells. Larger keeps and observatories require more space. A plan outside the fit rules uses the grid walls and stair rules. The editor reports which features fit.
- The projecting gallery occupies one clear cardinal face on the top floor. It must clear wings, stair turrets and crossing points.
- [Satellite turrets](tools/lookout.cjs) add one octagonal room apiece on the top floor. They share an open arch and level threshold with the main tower. The bells and spires above are decorative. The fitter uses only clear faces, so an occupied wall, a painted opening or a nearby wing can reduce the count. Keep enough clearance in Layout for the projecting rooms.
- Choose **Turret glass** for all the rooms or select an individual window under **Piece**. Azure and ruby patterns combine leadwork and coloured glass with amber centres. Open windows have no glass or leadwork.
- Rib and star vaults fit a tower's upper room or a clear single-storey rectangular great hall at least 18 × 20 m and 10 m high. The regular roof can still be hidden for inspection.
- Timber plans support up to six storeys. Masonry supports up to twelve. A single tall hall can rise to 16.6 m. Check the examples in [plans](examples/plans), [buildings](examples/buildings) and [layouts](examples/campuses).

## Checks and export

```sh
npm test
npm run check:browser
node tools/compile.cjs examples/buildings/Starspire.json --check
node tools/compile.cjs examples/buildings/Starspire.json output/Starspire.glb
node tools/compile.cjs examples/buildings/Starspire.json output/Starspire.blend
```

The browser check uses Chrome through Playwright after the build. Set `BROWSER=chromium` to use an installed Playwright Chromium. Additional browser tests cover editing, layout transfers and GLB validation in `tools/test-*-editor.cjs`.

The command-line GLB and Blender exports use Blender 5. Set `BLENDER` to the executable when it is outside the usual macOS application path or the shell path. The browser build uses the included [local part cache](models/local-meshes.json). Regenerate it after editing the [part generator](tools/plan_parts.py) or [material routing](tools/materials.py).

```sh
blender -b --factory-startup --python-exit-code 1 --python tools/modules.py
npm run build
node tools/render-details.cjs Starspire StarVault TurretRoom TurretArch TurretCrown GalleryLight
```

Generated pages, renders, exports and local dependencies stay outside Git. The repository contains the editable recipes, generators, part data, texture inputs and tests.
