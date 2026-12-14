'use client';

import { use, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils } from 'three';
import { useMediaQuery } from '@/lib/hooks';
import {
  applyRoomGi,
  composeRoomGi,
  loadGiLayer,
  loadRoomReflection,
  type GiLayer,
  type GiWeights,
} from './room-gi';
import { DAYLIGHT_LEVEL, DUSK_BESIDE_LAMPS, roomExposure, roomLightWeights } from './room-lighting';

const EVENING: readonly GiLayer[] = ['dusk', 'kitchen', 'lounge'];
const DAYLIGHT: readonly GiLayer[] = ['daylight', 'kitchen', 'lounge'];

async function loadLight(hour: 'evening' | 'daylight') {
  const names = hour === 'evening' ? EVENING : DAYLIGHT;
  const [reflection, ...layers] = await Promise.all([
    loadRoomReflection(hour),
    ...names.map((name) => loadGiLayer(name)),
  ]);
  return { reflection, layers: new Map(names.map((name, i) => [name, layers[i]!])) };
}

type HourLight = Awaited<ReturnType<typeof loadLight>>;
const hours = new Map<'evening' | 'daylight', Promise<HourLight>>();
function hourLight(hour: 'evening' | 'daylight') {
  let light = hours.get(hour);
  if (!light) {
    light = loadLight(hour);
    light.catch(() => hours.delete(hour));
    hours.set(hour, light);
  }
  return light;
}

/** The evening bake arrives with the room. Hold the previous hour until the daylight one is here. */
export function useDaylightReady(wanted: boolean) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!wanted || ready) return;
    let current = true;
    hourLight('daylight').then(
      () => current && setReady(true),
      () => undefined
    );
    return () => {
      current = false;
    };
  }, [wanted, ready]);
  return ready;
}

const REFLECTED: Record<'evening' | 'daylight', GiWeights> = {
  // The panorama already contains the original lamp spectrum. Use the capture weights
  // as the reference so the camera balance also reaches the specular highlights.
  evening: { dusk: DUSK_BESIDE_LAMPS, kitchen: [1, 1, 1], lounge: [1, 1, 1] },
  daylight: { daylight: [DAYLIGHT_LEVEL, DAYLIGHT_LEVEL, DAYLIGHT_LEVEL] },
};

function HourOfLight({
  hour,
  kitchenOn,
  loungeLevel,
}: {
  hour: 'evening' | 'daylight';
  kitchenOn: boolean;
  loungeLevel: number;
}) {
  const get = useThree((state) => state.get);
  const invalidate = useThree((state) => state.invalidate);
  const { reflection, layers } = use(hourLight(hour));
  const daylight = hour === 'daylight';
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const exposure = roomExposure({ daylight, kitchenOn, loungeLevel });
  const settled = useRef(false);

  useLayoutEffect(() => {
    composeRoomGi(roomLightWeights({ daylight, kitchenOn, loungeLevel }), REFLECTED[hour], layers);
    invalidate();
  }, [daylight, hour, kitchenOn, loungeLevel, layers, invalidate]);

  useLayoutEffect(() => {
    const { scene } = get();
    const previous = scene.environment;
    const intensity = scene.environmentIntensity;
    scene.environment = reflection;
    scene.environmentIntensity = hour === 'daylight' ? DAYLIGHT_LEVEL : 1;
    return () => {
      scene.environment = previous;
      scene.environmentIntensity = intensity;
    };
  }, [get, reflection, hour]);

  // Open up over half a second when the lights go out, as an eye or a camera would.
  useFrame(({ gl }, delta) => {
    const current = gl.toneMappingExposure;
    if (Math.abs(current - exposure) < exposure * 0.004) return;
    const jump = !settled.current || reducedMotion;
    settled.current = true;
    gl.toneMappingExposure = jump
      ? exposure
      : Math.exp(
          MathUtils.damp(
            Math.log(current),
            Math.log(exposure),
            current > exposure ? 9 : 2.6,
            Math.min(delta, 0.1)
          )
        );
    invalidate();
  });
  return null;
}

/** Baked bounce light, reflections and exposure for the current hour and switched circuits. */
export function RoomGi(props: { daylight: boolean; kitchenOn: boolean; loungeLevel: number }) {
  const get = useThree((state) => state.get);
  useLayoutEffect(() => {
    const { scene } = get();
    const previous = scene.onBeforeRender;
    // Models stream in behind their own boundaries. A finish joins the bake before its first draw.
    scene.onBeforeRender = function (...args) {
      previous.call(this, ...args);
      applyRoomGi(scene, true);
    };
    applyRoomGi(scene);
    return () => {
      scene.onBeforeRender = previous;
    };
  }, [get]);
  return (
    <HourOfLight
      hour={props.daylight ? 'daylight' : 'evening'}
      kitchenOn={props.kitchenOn}
      loungeLevel={props.loungeLevel}
    />
  );
}
