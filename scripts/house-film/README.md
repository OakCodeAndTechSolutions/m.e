# The landing film

The homepage scrubs a path-traced film of the walkthrough's own room. Three cameras are
rendered, one per screen shape: portrait (720×1440), square (960×960) and landscape
(1600×900). `lib/house-scroll-route.ts` holds the camera for every stop, so the film, the
page chapters and the live room's opening view stay on the same poses.

The evening is a story told by the light. The last sun is on the closed board, the door
opens and the inner cover comes away, the close-ups are in blue dusk, and the main switch
brings up the house. `EVENING` in `film.py` sets the sun, sky, lamps, exposure and white
balance along the route.

To rebuild the portfolio’s matching clay and wireframe views, run
`blender -b .cache/house-film/window-light.blend --python-exit-code 1 --python scripts/house-film/structure.py`
after building the set and exporting the route. Both use the landscape camera at the open-board stop.

## Photographic references

- [AJD Electrical Solutions, Melbourne installations](https://ajdelectricalsolutions.com.au/switchboard-upgrades-melbourne) informed the neutral white cover, the darker screw wells and the variation in metal reflections.
- [Heritage House, photographed by Martina Gemmola](https://www.cantileverinteriors.com/kitchen-design-inspiration-blog/heritagehouse-wholehomerenovation) guided the balance between timber, pale joinery and warm light, and the scale of objects on the worktops.
- [Clipsal's MX9SB113F enclosure](https://www.clipsal.com/products/circuit-protection/max9/switchboard-enclosure-1-row-13-ways-flush-mount-mx9sb113f?itemno=MX9SB113F) guided the moulding, flutes and recessed latch. The [Rexel front view](https://www.rexel.com.au/are/p/14304732) and [AGM angled view](https://agmelectrical.com.au/clipsal-schneider-special-order-in-only-products/max9/product-4769.html) informed the face printing, handles and test buttons.
- [Barwon Timber's framing pine](https://barwontimber.com.au/collections/pine-building-products) and [Kangaroo Site Supplies' 90 × 35 stock](https://www.kangaroositesupplies.com.au/products/pine-mgp10-untreated-90-x-35mm) guided the grain and mill stamps. [Melbourne inspection photos](https://www.inspectdirect.com.au/new-house-inspection) provided examples of timber joints, fixings and surface marks.

These photographs are visual references. The film renders the room geometry, including the
[credited scans](../../public/models/learning-room/CREDITS.md) and original stoneware in
`tableware.glb`. The browser loads that same model with the dining furniture. The board
door receives shadows from branches outside the window in `window_light.py`. Run
`blender -b --factory-startup --python scripts/house-film/board_shadow.py` after changing
the canopy or sun direction to update the projected light in the live room.

## Rebuild

Run `node scripts/bake-framing-pine.mjs` after changing the pine texture source. Rebuild
the [interactive board](../../components/effects/house/README.md)
before exporting the room whenever the board model or printing changes.

Blender 5.2 and a GPU are assumed. Everything intermediate is kept in `.cache/house-film`.

1. **Export the room.** Copy `export-page.tsx` to `app/scene-export/page.tsx`, start the dev
   server, open `/scene-export` and wait for `ready`. In the console run `__openBoard()`, then
   `__removeCover()`, then `await __exportScene()`. Save the download as
   `.cache/house-film/room.glb` and remove the route again. It is not a page of the site.
2. **Import it once**: `blender -b --factory-startup --python scripts/house-film/import-room.py`
3. **Print the board labels**: `python scripts/blender/switchboard/prints.py` (Pillow, Windows fonts)
4. **Write the camera frames**: `node scripts/house-film/export-route.mjs`
5. **Dress the set**: `blender -b --factory-startup --python scripts/house-film/film.py -- set`
6. **Check the framing** before a long render:
   `blender -b .cache/house-film/window-light.blend --python scripts/house-film/film.py -- check portrait`
7. **Render** each framing with `-- render portrait 0 401`, and its sharp stills with
   `-- stills portrait`. Repeat for `landscape` and `square`. The renderer resumes from
   `.cache/house-film/out/window-light/`. Use a fresh output directory after changing
   a camera, material or light to avoid mixing old frames with new ones.
8. **Encode**: `python scripts/house-film/encode.py` (Pillow and imageio-ffmpeg). It writes
   `public/videos/house-film-*.mp4` and `public/images/house-film/*.webp`.

A change to the camera needs steps 4 and 6–8. A change to the switchboard also needs step 5 and
`scripts/blender/build_switchboard.py`, which exports the same model for the live room.
When changing the bench, island or table, rebuild the live light maps with
`blender -b --factory-startup --python scripts/blender/bake_room_gi.py`. The three tops
share unused space on the room's surface atlas. Their clip heights and projections
in `room-gi.ts` follow the receiver planes in the bake.

## Encoding

The files are silent H.264 with no B-frames and a short keyframe interval (four frames on
phones), which bounds the work of a reverse seek. Both pictures beside every resting camera are
keyframes. The stills are rendered at 1.5 times the film's size and replace the decoded frame
while the page is at rest.
