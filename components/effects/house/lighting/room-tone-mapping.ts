import { ShaderChunk } from 'three';

/**
 * The landing film is graded with Blender's "AgX - Medium High Contrast". This is the same
 * transform for the browser: AgX primaries, then one curve fitted to Blender's own output
 * for that look (mean error 0.006 over saturated and neutral colours).
 *
 * three.js's built-in AgX approximates an older, flatter curve without the look.
 */
export const FILM_TONE_MAPPING = /* glsl */ `
vec3 roomFilm(vec3 color) {
  const mat3 toFilm = mat3(
    0.856627153315983, 0.137318972929847, 0.11189821299995,
    0.0951212405381588, 0.761241990602591, 0.0767994186031903,
    0.0482516061458583, 0.101439036467562, 0.811302368396859);
  const mat3 fromFilm = mat3(
    1.1271005818144368, -0.1413297634984383, -0.14132976349843826,
    -0.11060664309660323, 1.157823702216272, -0.11060664309660294,
    -0.016493938717834573, -0.016493938717834257, 1.2519364065950405);
  const mat3 toWide = mat3(
    0.6274, 0.0691, 0.0164, 0.3293, 0.9195, 0.0880, 0.0433, 0.0113, 0.8956);
  const mat3 fromWide = mat3(
    1.6605, -0.1246, -0.0182, -0.5876, 1.1329, -0.1006, -0.0728, -0.0083, 1.1187);
  vec3 x = log2(max(toFilm * (toWide * color), 1e-10));
  x = clamp((x + 12.47393) / 16.5, 0.0, 1.0);
  x = -14.3799 + x * (107.468 + x * (-417.026 + x * (827.31 + x * (-777.349 + x * 280.966))));
  x = 1.0 / (1.0 + exp(-x));
  x = pow(max(fromFilm * x, 0.0), vec3(2.2));
  return clamp(fromWide * x, 0.0, 1.0);
}
`;

// `CustomToneMapping` is three.js's slot for an application's own transform. Only this
// canvas selects it, and materials read the chunk when their first program is built.
ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  `${FILM_TONE_MAPPING}
vec3 CustomToneMapping( vec3 color ) { return roomFilm( color * toneMappingExposure ); }`
);
