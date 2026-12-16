# Matched views of Dawngate and Larkspur House

Open **Plan.html#dawngate** and choose **Floor plan → Stonework → Forecourt**. The gate needs the **Lantern towers** front, a carved portal and a free south approach. Asterfell starts with **Vaulted galleries**. **Twin beacons** leaves the two domed pavilions free-standing. **Open approach** restores the earlier space in front of the towers. Existing plans that omit `gateCourt` keep the open approach.

**Walk arcade** puts you under the west beacon. Walk forward to the blind lancet, then turn right through a side arch to rejoin the main path. In Layout, select Dawngate and use **Edit building** to change the same plan. The court reserves 16 metres south of the gate. A link or a manual bay on that face takes precedence. If the court would overlap another building, move the building or choose the open approach.

For **Larkspur House**, open **Plan.html#larkspur**. The six cameras in `tools/larkspur-views.json` cover the approach, gallery, library, study and two bedchamber views.

## Capture a plan

Run from the repository root with the Node dependencies and Chrome installed. Use a new output folder for each study.

```sh
npm run build
node tools/preview-capture.cjs examples/buildings/Dawngate.json tools/dawngate-views.json GateStudy
node tools/engine-preview.cjs GateStudy/Dawngate.glb GateStudy/Engine GateStudy/Dawngate.json

node tools/preview-capture.cjs examples/buildings/Larkspur.json tools/larkspur-views.json HouseStudy
node tools/engine-preview.cjs HouseStudy/Larkspur.glb HouseStudy/Engine HouseStudy/Larkspur.json
```

The first tool drives Plan Studio offline. It saves the editable plan, a PNG from each view, camera metadata and the normal GLB export with named perspective cameras. It checks the look direction and projection and preserves the GLB binary chunk. For another building, replace both input files. Use one building per study.

The view file maps each shot name to `eye` and `target` arrays in metres in the planner's Z-up frame. X runs east and Y runs north. An optional `fovY` sets the vertical field of view in degrees and defaults to 60. The same object works with `await MedievalFloorPlanner.inspect(view)` in the loaded editor. Positions in Cameras.json and the GLB use glTF axes.

## Replay in the game editor

The second tool makes a static preview of the planner export. It applies instance transforms, batches indexed triangles by material, keeps the texture maps and tangent frames and validates the resulting GLB. The optional plan argument adds the lights at their compiled positions using the daylight study's intensity scale. Use the corresponding plan with the same geometry and orientation.

1. Copy the contents of **Engine/Assets** into the Assets directory of a separate preview project. Keep Models and Scenes together.
2. Open **Scenes/Dawngate.scene** or **Scenes/Larkspur.scene**. Hide gizmos. Set a perspective viewport with the recorded aspect and vertical field of view.
3. Use the named `look_at` objects in **Engine/Views.json** as arguments to the editor's camera command. They account for the importer's reflected X axis. For a visual comparison, check the eye position, field of view and aspect with `get_camera` before capturing the viewport.

The scene is a rendering aid. Keep the plan JSON for editing. Walking, procedural rules and the planner's parallax shader stay in the planner. Exposure, glass, sky and shadows can look different even with the cameras matched.
