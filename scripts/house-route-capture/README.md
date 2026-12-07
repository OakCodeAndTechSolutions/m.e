# House scroll footage

The opening uses a cylindrical projection of the six room images in `public/images/room-panorama`. After changing those captures, run `python scripts/house-route-capture/stitch-panorama.py` with Pillow and NumPy installed to rebuild `room-pan.webp`.

The homepage scrubs rendered footage of the existing Three.js room. It loads the MP4 after scrolling begins, rather than downloading the interactive room's model and material library for every visitor. `lib/house-scroll-route.ts` defines the camera route and the document sections that meet its stops.

To regenerate the footage after a room or camera change:

1. Copy this directory's `page.tsx` and `render.tsx` into a temporary `app/house-route-capture/` directory.
2. Build and use the existing local preview server. Open `/house-route-capture`, wait for the room to load, then choose **Capture route**. The exporter renders 36 frames per route segment and a final frame in landscape (1280×720), portrait (720×1280) and square (960×960). Each format has its own board framing. The door opens and the escutcheon lifts away before the camera moves from the whole assembly to the breaker faces. After the inspection hold it continues through the house. Landscape and portrait stills show the full assembly for visitors using reduced motion.
3. Choose **Download frames**. With Python's Pillow and imageio-ffmpeg packages available, run `python scripts/house-route-capture/encode.py <downloaded-json-path>` from this checkout. The encoder writes all three H.264 MP4s, the room poster and both open-board stills into `public/`.
4. Remove the temporary route from `app/` before the final build. The capture tool is not a public site page.

The H.264 exports use a maximum six-frame keyframe interval at 24 fps (four frames on phones) and no B-frames. This bounds the decoding needed for reverse seeks and leaves more of the file budget for fine details. The portrait encode downsamples the capture to 576×1024. The footage is silent and follows native scrolling.
