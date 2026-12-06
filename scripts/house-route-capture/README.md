# House scroll footage

The homepage scrubs rendered footage of the existing Three.js room. It loads the MP4 after scrolling begins, rather than downloading the interactive room's model and material library for every visitor. `lib/house-scroll-route.ts` defines the camera route and the document sections that meet its stops.

To regenerate the footage after a room or camera change:

1. Copy this directory's `page.tsx` and `render.tsx` into a temporary `app/house-route-capture/` directory.
2. Build and use the existing local preview server. Open `/house-route-capture`, wait for the room to load, then choose **Capture route**. The exporter renders 289 frames in each of three formats: landscape 1280×720, portrait 720×1280 and square 960×960. Each format uses its own lens framing around the board so changing the viewport's proportions does not crop its wiring. It deterministically opens the existing door and removes the inner cover during the approach, holds that exact wiring view, then continues through the house. Named groups identify the existing mechanical parts for capture; their interactive behavior is unchanged. Landscape and portrait board stills provide the reduced-motion fallback.
3. Choose **Download frames**. With Python's Pillow and imageio-ffmpeg packages available, run `python scripts/house-route-capture/encode.py <downloaded-json-path>` from this checkout. The encoder writes desktop and portrait H.264 MP4s, the static WebP fallback and both open-board images into `public/`.
4. Remove the temporary route from `app/` before the final build. The capture tool is not a public site page.

Every encoded video frame is a keyframe so both forward and backward seeking remain inexpensive. There is no audio or autoplay. The original panorama remains the opening; the route gradually takes over as the visitor scrolls toward the work.
