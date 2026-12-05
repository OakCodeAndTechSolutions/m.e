'use client';

import { EffectComposer, N8AO, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { useSwitchboard } from '../SwitchboardContext';

/** Live contact shading complements the baked surface visibility as doors and drawers move. */
export function RoomPostFx() {
  const { coverOpen } = useSwitchboard();
  return (
    <EffectComposer multisampling={2} enableNormalPass={false}>
      <N8AO
        halfRes
        aoRadius={coverOpen ? 0.05 : 0.21}
        distanceFalloff={coverOpen ? 0.25 : 0.65}
        intensity={coverOpen ? 1.4 : 1.35}
        color="#231a12"
        quality="medium"
      />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
    </EffectComposer>
  );
}
