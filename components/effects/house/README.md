# Interactive home

The house owns the scene composition. `player/` handles movement, controls and the HUD.
`wall/`, `kitchen/`, `lighting/` and `portfolio/` group the room features with their tests.
The [switchboard](../switchboard) owns its enclosure, devices, circuit profiles and wiring.
Both use [scene](../scene) for input, hit testing, circuit tracing, material preparation and asset loading.

Walk around and use the fittings directly. The switchboard wall is open from the bottom plate to the ceiling,
showing the timber frame, TPS runs and both switch boxes. A short action hint appears
when you point at a reachable fitting.

**Inspect in 3D** opens the house facing the switchboard. With its door closed, click
a stud or choose **Finish wall** to see the plaster and skirting. Click the plaster
or choose **Reveal frame** to see the timber again. These actions preserve the
state of the house. Tap an exposed cable to follow its circuit.

Desktop supports WASD, arrow keys, drag to look, click fittings, F to use nearby
objects, Shift/wheel to zoom and Escape to step back. Touch supports a movement
stick, dragging and direct taps. Click or tap a kitchen handle, drag from it,
or aim at it and press F to open or close that door or drawer. The handle moves
with the panel, including on the island and media drawers. Click the switchboard
door to open or close it. Walking leaves the inspection view. Dragging pans across the board. Device toggles and
T (test) buttons have separate, non-overlapping targets. Drags, secondary-button
zooms and clicks beyond 2.4 m do not operate electrical fittings.

Action hints appear around reachable fittings. With the board open, use left and
right arrows to select a device, F to toggle it and T to run its test.
Escape closes the trace menu, zooms out, closes the board, clears the route
and leaves the house, one open layer at a time.

For a short tour, open **Trace wiring** and choose **Follow kitchen lights**.
Follow the highlighted cable with **View kitchen lights** and try the switch.
The lights share their state with the kitchen wall switch. **Back to board**
returns to the start. Use **Hide route** to resume exploring.

Direct 3D interactions use `roomPlayReducer`. Socket switches operate independently
of appliance controls and circuit supply. Supply loss stops active appliances;
restoration does not automatically restart them. Door and tap actions remain
mechanical. Downlights, pendants and task lights in the kitchen follow the
lighting switch. The lounge dimmer controls lounge fixtures. The walkthrough
starts at dusk. Use the lighting control or **Help** to switch to daylight
without changing the simulated circuits. At dusk, a locator illuminates the
switchboard if no room lighting is available, or marks an available switch.
Use **Trace wiring** from anywhere in the room to select a circuit and see its
supply state. The exposed cable highlights on the switchboard wall, and dashed
lines show the route through concealed space. The solid line follows the appliance
lead. **View appliance** and **View plug** show either end of the lead. The fridge
plugs into the overhead cupboard and the dishwasher plugs into the base cupboard
to its right. Tap a plug or choose **Switchboard** to return to its circuit at the
board. Each fridge door and freezer drawer opens independently. The interior light
requires a supplied socket and an open upper door.
With the switchboard door open, choose **Remove inner cover** or
tap the escutcheon to expose all connections. **Refit inner cover** restores the
panel. Tap the name on the fitted cover or the printed rating on a connected
breaker to zoom in. The same view is available through **Inspect this breaker**
in **Trace wiring**. Use **Zoom out** to return to the full row.

The model represents an **indoor distribution board supplied from an upstream
main switchboard**. The incoming active, neutral and protective earth are a
submain; the service, meter, main earthing electrode and MEN connection are
upstream and outside this room. There is deliberately no second MEN link here.
The local main isolator disconnects downstream active supply, not the incoming
active. An isolator is not an automatic protective device.

The outer door provides access to operating handles and test buttons. A separate
fixed escutcheon hides terminals in normal view. Circuit tracing inside the
enclosure uses a visual cutaway. Seven connected circuits have Type A, 30 mA RCBO
representations. Unused ways are labelled spare and start off. A test needs both
supply and a closed RCBO.

The board is true size and flush-mounted: an 18 mm pole pitch, a flush tub in
the stud cavity and a frame and door just proud of the studs, centred at
1.5 m. The whole board is one Blender model in `scripts/blender/switchboard/`,
dimensioned in millimetres by `layout.py` and the shared `din-profile.json` and
`enclosure-profile.json` files. `circuit-profile.json` supplies the poles, ratings, cable
dimensions and wall entries to Blender and the browser. Tests compare the exported
chassis with the wall cable positions. The landing film renders the same model at full detail.

| Export          | Contents                                                                                     |
| --------------- | -------------------------------------------------------------------------------------------- |
| `board-shell`   | White tub and flush surround, knockouts, cable grommets and bonding stud                     |
| `board-door`    | Crowned, fluted door about its hinge, oval latch, and the circuit schedule                   |
| `board-cover`   | Lift-off front plate, quarter-turn fasteners and the circuit strip                           |
| `board-devices` | RCBO and main switch mouldings, both levers and the test key                                 |
| `board-chassis` | Black DIN frame, rail, links, MAXBAR comb and every conductor, named `wire:<circuit>:<core>` |

Ratings, labels and the schedule are typeset on one sheet, `board-prints.webp`, by
`scripts/blender/switchboard/prints.py`. Occlusion is baked into vertex colours with all the
parts fitted. Rebuild with:

```powershell
python scripts/blender/switchboard/prints.py
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' -b --factory-startup --python-exit-code 1 --python scripts/blender/build_switchboard.py
```

The board follows Clipsal's MAX9 range: the MX9SB113F enclosure, MX9R31xx slim RCBOs, the
single-pole main switch and the MAXBAR. Levers are up for ON and down for OFF, green on RCBOs
and red on the main switch. `O.OFF` and `I.ON` are printed on the barrel and turn with it.
The sub-main feeds the bottom of the isolator and the comb leaves its top. Load
conductors run in two tied looms, one down each side of the rail, and each pair peels
off below its own pole. The earths drop behind their link and loop up into its tunnels.

This is an illustrative simulation, not an AS/NZS 3000 compliance certification
or an installation design. Ratings are examples; cable sizing, protective-device
coordination, fault impedance and trip-time calculations are not simulated.

Public references checked for the representation:

- [Queensland Electrical Safety Office: safety switches](https://www.electricalsafety.qld.gov.au/electrical-safety-home/safety-switches)
- [Clipsal MAX9 slim RCBO photos and dimensions](https://www.clipsal.com/products/circuit-protection/max9/residual-current-breaker-with-overcurrent-protection-rcbo-1pn-20a-30ma-c-curve-6000a-a-type-mx9r3120?itemno=MX9R3120)
- [Energy Safe Victoria: MEN continuity and duplicate MEN connections](https://www.energysafe.vic.gov.au/industry-guidance/electrical/electrical-technical-information/eis-004-battery-installation-neutral-continuity-and-men-connection)

Existing CC-BY product models and CC0 textures retain their credits under
`public/models/learning-room/CREDITS.md`. The Blender assets use the existing CC0 surface maps.

## Rendering and assets

A guided jump to a kitchen fitting waits for the kitchen models to mount. The board and
lounge remain usable while they load. Hiding the trace cancels a pending jump.

The preview renders on demand; walking renders continuously, and hidden pages pause.
Entering fullscreen moves a persistent portal host rather than recreating WebGL.
HUD hints have a separate context so they do not reconcile the house while walking.
Shadow maps refresh after asset arrivals and door changes. Sustained slow frames
gradually lower pixel density without replacing the lighting or recompiling the scene.

Run `npm run check:room-assets` to decode and repack the source models and textures
in memory and verify that their output paths exist. CI uses the same read-only check.
Run `node scripts/optimize-room-assets.mjs` to rebuild those files under
`public/models/learning-room/optimized/`. All sources and linked textures must
decode before the first write. The script caps textures at 1024 px and removes
unused GLB data, preserving geometry, names and hinge coordinates.

The input list covers switchgear, product models and oak veneer. Blender exports
and finished textures such as the marble maps have separate sources and remain
untouched. Original assets and attribution stay in their existing locations.

## Light

The room's sky, bounce and fitted lamps are path-traced in Blender, in the same set and
grade as the landing film. `scripts/blender/bake_room_gi.py` writes four layers to
`public/models/learning-room/optimized/gi/`: daylight, dusk, the kitchen circuit and the
lounge circuit. Each has an irradiance volume (an ambient cube every 200 mm) and an atlas
for the floor, ceiling, walls, dining table, island and kitchen bench. Two reflection panoramas accompany them. Everything
together is about 360 KB.

`room-gi.ts` adds the layers that are switched on into one volume and one atlas, then
patches every standard finish in the scene to read them. A wall switch, the dimmer and
the breakers therefore still change the room, and lamps cost nothing per pixel. A finish
lying on the floor, ceiling or a wall sets `userData.roomSurface` to read the atlas.
`RoomGi.tsx` loads the current hour and opens the exposure as circuits go out.

Only the afternoon sun and one guide at the switchboard are drawn as live lights with
shadow maps. `room-tone-mapping.ts` reproduces Blender's "AgX - Medium High Contrast" for
both the direct renderer and the desktop effects. Daylight has its own layers, which
download when a visitor first chooses it.

Re-bake after moving furniture, changing large finishes or replacing the switchboard:

1. Export the live scene to `.cache/house-film/room.blend` as described in
   `scripts/house-film/README.md`.
2. Run the bake from the repository root. It takes ten to twenty minutes on an RTX 3060.
3. Increase `VERSION` in `room-gi.ts` so browsers fetch the new files.

```powershell
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background --factory-startup --python-exit-code 1 --python scripts/blender/bake_room_gi.py
```

`-- --only surfaces --layer kitchen --samples 128` limits it to one quick preview, and
`-- --only encode` rewrites the browser's files from the light kept in `.cache/house-film/gi`.

The camera applies a 3250 K evening balance to the 3700 K lamp captures. The board
entry light uses `gi/board-window.webp`, a projection of the Blender branches and window,
and clears that pattern for the inspection view. Rebuild it with
`blender -b --factory-startup --python scripts/house-film/board_shadow.py`.

The curtains, frames and sashes have 3D geometry. The garden uses a full photographic
panorama projected onto the exterior ground at the capture height.

Both phones and desktops start at up to 1.5× pixel density, and reduce it after a
sustained drop in frame rate. Desktop adds half-resolution contact shading and a slight
bloom on the lamps while the frame budget allows it. Touch devices render directly.

## Blender house kit

The island, switchboard and portfolio exhibits are original
meshes built in Blender at room scale. The current furniture and light fittings
include licensed models fitted by `scripts/blender/build_reference_assets.py`.
Photo references and licenses are in `public/models/learning-room/CREDITS.md`.
From the repository root, run Blender
5.2 to rebuild the runtime models and an editable, packed scene. Run
`node scripts/fetch-room-materials.mjs` first to prepare the CC0 wool and flooring maps.

```powershell
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background --factory-startup --python-exit-code 1 --python scripts/blender/build_learning_house.py
```

The builder writes GLBs to `public/models/learning-room/optimized/house/` and an
editable file to `.cache/learning-house/learning-house.blend`. The GLBs have meshes
batched by material for the browser. In Blender, the parts stay separate for editing.
To rebuild just the exhibits, pass `-- --asset portfolio-tablet --asset portfolio-hardware
--asset publications-shelf`. The opening uses `window-joinery` and `window-curtain`, with profiled skirtings and cornices in `room-mouldings`.
A partial run saves its editable scene as `learning-house-selected.blend`.
The browser decodes Meshopt-compressed assets locally.
`build_reference_assets.py` exports the fitted assets to `optimized/reference/`.
Furniture shadows on the floor and rug come from the light bake above.
It reads Poly Haven's 1K glTF downloads from `.cache/room-reference/`. The files
are already exported for the site. Rebuild just the refrigerator with
`blender --background --python-exit-code 1 --python scripts/blender/build_refrigerator.py`.
The original sink, mixer and hinged dishwasher are included in the house builder. Rebuild those fittings with `-- --asset sink-mixer --asset dishwasher`.
The editable file at `.cache/room-reference/fridge-rig.blend` contains the cabinet,
both door assemblies and both complete drawers. The runtime GLB consolidates each
section separately so its modelled hinge or slide origin remains available.
The loading picture is the landing film's still of the stop the visitor launched from, and the
room opens on that still's camera (`lib/room-entry.ts`). After changing the room, rebuild the film
with `scripts/house-film/README.md` so the two stay identical.
