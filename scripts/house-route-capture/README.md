# House scroll footage

The homepage scrubs rendered footage of the existing Three.js room. It loads the MP4 after scrolling begins, rather than downloading the interactive room's model and material library for every visitor. `lib/house-scroll-route.ts` defines the camera route and the document sections that meet its stops.

To regenerate the footage after a room or camera change:

1. Copy this directory's `page.tsx` and `render.tsx` into a temporary `app/house-route-capture/` directory.
2. Build and use the existing local preview server. Open `/house-route-capture`, wait for the room to load, then choose **Capture route**. The exporter renders 181 frames at 1280×720 directly from the existing room. It does not alter the room or its interactions.
3. Choose **Download frames**. With Python's Pillow and imageio-ffmpeg packages available, run `python scripts/house-route-capture/encode.py <downloaded-json-path>` from this checkout. The encoder writes desktop and mobile H.264 MP4s and the static WebP fallback into `public/`.
4. Remove the temporary route from `app/` before the final build. The capture tool is not a public site page.

Every encoded video frame is a keyframe so both forward and backward seeking remain inexpensive. There is no audio or autoplay. The original panorama remains the opening; the route gradually takes over as the visitor scrolls toward the work.
