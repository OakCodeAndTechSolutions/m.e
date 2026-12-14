'use client';

import { useMemo } from 'react';
import { Bloom, EffectComposer, N8AO } from '@react-three/postprocessing';
import { Effect } from 'postprocessing';
import { Uniform, type WebGLRenderer } from 'three';
import { useSwitchboard } from '../../switchboard/SwitchboardContext';
import { FILM_TONE_MAPPING } from './room-tone-mapping';

/** The direct renderer's film transform, applied after the desktop effects. */
class FilmEffect extends Effect {
  constructor() {
    super(
      'RoomFilm',
      `uniform float exposure;
      ${FILM_TONE_MAPPING}
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        outputColor = vec4(roomFilm(inputColor.rgb * exposure), inputColor.a);
      }`,
      { uniforms: new Map([['exposure', new Uniform(1)]]) }
    );
  }
  override update(renderer: WebGLRenderer) {
    this.uniforms.get('exposure')!.value = renderer.toneMappingExposure;
  }
}

/**
 * Fine contact shading for seams, handles and moving doors. The room's broad shadows and
 * bounce come from the Cycles bake, so the radius stays below that bake's resolution.
 */
export function RoomPostFx() {
  const { coverOpen } = useSwitchboard();
  const film = useMemo(() => new FilmEffect(), []);
  return (
    <EffectComposer multisampling={4} enableNormalPass={false}>
      <N8AO
        halfRes
        aoRadius={coverOpen ? 0.04 : 0.12}
        distanceFalloff={coverOpen ? 0.25 : 0.5}
        intensity={coverOpen ? 1.6 : 1.5}
        color="#120c07"
        quality="medium"
      />
      <Bloom
        mipmapBlur
        luminanceThreshold={1.6}
        luminanceSmoothing={0.6}
        intensity={0.22}
        radius={0.68}
      />
      <primitive object={film} dispose={null} />
    </EffectComposer>
  );
}
