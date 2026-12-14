# Optimized runtime assets

Run `npm run check:room-assets` for a read-only check of the inputs and output paths
for the switchgear, product models and oak veneer. Rebuild these with
`node scripts/optimize-room-assets.mjs`. Textures are resized and unused GLB buffer
data is removed while geometry and node transforms stay intact.

The optimizer leaves Blender exports, lighting and finished textures such as
the marble maps untouched.

Original authors, licences, source links and attribution: [CREDITS.md](../CREDITS.md).
