'use client';

import { useEffect, useMemo } from 'react';
import { CanvasTexture, MeshStandardMaterial, SRGBColorSpace } from 'three';
import { CIRCUITS, circuitNumber, type Vec3 } from './circuit-data';
import { useRoomTarget } from './learning-room/use-room-target';
import { useGameInput } from './learning-room/GameInputContext';
import { BOARD_METRES_PER_UNIT, MM } from './din';
import type { SwitchboardMaterials } from './materials';
import { useEarthStripeTexture } from './textures';
import { CABLE_COLOR, CABLE_SIZE } from './wiring/board-cables';
import { tieBandGeometry } from './wiring/cable-geometry';
import { Cable } from './wiring/Cable';
import { sampleRoute } from './wiring/cable-route';
import { buildWirePaths } from './wiring/wire-paths';

const FACE: Vec3 = [0, 0, 1];

function sample(points: Vec3[], radius: number) {
  return sampleRoute(
    points.map((at) => ({ at, face: FACE })),
    {
      radius,
      step: 0.058,
      wander: 0,
    }
  );
}

/** A small identification tag wrapped around each jacket immediately inside the entry. */
function JacketTag({
  at,
  id,
  width,
  circuitId,
}: {
  at: Vec3;
  id: string;
  width: number;
  circuitId: string;
}) {
  const { setTraceCircuit, setTraceDetail } = useGameInput();
  const name =
    CIRCUITS.find((c) => c.id === circuitId)
      ?.label.replace(/^PROTECTED /, '')
      .toLowerCase() ?? 'incoming supply';
  const target = useRoomTarget({
    prompt: 'Trace ' + name,
    activate: () => {
      setTraceDetail(false);
      setTraceCircuit(circuitId);
    },
  });
  const map = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    ctx.fillStyle = '#f3eee0';
    ctx.fillRect(0, 0, 256, 96);
    ctx.fillStyle = '#30332e';
    ctx.fillRect(0, 0, 256, 9);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 43px "Segoe UI", sans-serif';
    ctx.fillText(id, 128, 56, 235);
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    return t;
  }, [id]);
  useEffect(() => () => map.dispose(), [map]);

  return (
    <group position={at}>
      <mesh raycast={() => null}>
        <planeGeometry args={[width, 4.4 * MM]} />
        <meshStandardMaterial map={map} roughness={0.72} />
      </mesh>
      <mesh visible={false} {...target}>
        <boxGeometry args={[width + 5 * MM, 17 * MM, 3 * MM]} />
      </mesh>
    </group>
  );
}

export function Wiring({
  materials,
  traceCircuit,
}: {
  materials: SwitchboardMaterials;
  traceCircuit: string;
}) {
  const earthMap = useEarthStripeTexture();
  const earth = useMemo(() => {
    const mat = materials.wireEarth.clone();
    mat.color.set('#ffffff');
    mat.map = earthMap;
    return mat;
  }, [materials.wireEarth, earthMap]);
  useEffect(() => () => earth.dispose(), [earth]);

  const insulation = useMemo(() => {
    const active = materials.wireActive;
    const neutral = materials.wireNeutral;
    const physical = { active, neutral, earth };
    const selected = {
      active: active.clone(),
      neutral: neutral.clone(),
      earth: earth.clone(),
    };
    for (const mat of Object.values(selected)) {
      mat.emissive.set('#d88328');
      mat.emissiveIntensity = 0.17;
    }
    return { physical, selected };
  }, [materials.wireActive, materials.wireNeutral, earth]);
  useEffect(
    () => () => Object.values(insulation.selected).forEach((mat) => mat.dispose()),
    [insulation]
  );

  const sheath = useMemo(() => {
    const plastic = (color: string) => new MeshStandardMaterial({ color, roughness: 0.48 });
    const trace = plastic('#ffc05b');
    trace.emissive.set('#f28b23');
    trace.emissiveIntensity = 0.65;
    return {
      light: plastic(CABLE_COLOR.light),
      power: plastic(CABLE_COLOR.power),
      cooking: plastic(CABLE_COLOR.cooking),
      submain: plastic(CABLE_COLOR.submain),
      trace,
    };
  }, []);
  useEffect(() => () => Object.values(sheath).forEach((mat) => mat.dispose()), [sheath]);

  const { looms, links, ties } = useMemo(() => {
    const paths = buildWirePaths();
    const sampleCore = (core: (typeof paths.links)[number]) => ({
      ...core,
      samples: sample(core.points, core.diameter * 3),
    });
    const looms = [paths.source, ...paths.circuits].map(({ circuitId, kind, jacket, cores }) => {
      const { w, t } = CABLE_SIZE[kind];
      const width = w / BOARD_METRES_PER_UNIT;
      const thickness = t / BOARD_METRES_PER_UNIT;
      const [x, y, z] = jacket[0]!;
      const tag = CIRCUITS.find((c) => c.id === circuitId);
      return {
        circuitId,
        kind,
        width,
        thickness,
        tag: tag ? circuitNumber(tag).padStart(2, '0') : 'SUB',
        tagAt: [x, y - 0.052, z + thickness / 2 + 0.005] as Vec3,
        samples: sample(jacket, width * 2.5),
        cores: cores.map(sampleCore),
      };
    });
    const loadCores = paths.circuits.flatMap(({ cores }) => cores.slice(0, 2));
    const ties = [-1, 1].map((side) => {
      const trunk = loadCores.filter((core) => Math.sign(core.points[2][0]) === side);
      const left = Math.min(...trunk.map((c) => c.points[2][0] - c.diameter / 2));
      const right = Math.max(...trunk.map((c) => c.points[2][0] + c.diameter / 2));
      const thickness = Math.max(...trunk.map((c) => c.diameter));
      const x = (left + right) / 2;
      const y = side < 0 ? 0.53 : 0.62;
      const z = trunk[0].points[2][2];
      const band = tieBandGeometry(
        (right - left) * BOARD_METRES_PER_UNIT,
        thickness * BOARD_METRES_PER_UNIT,
        0.0025,
        0.0007
      );
      band
        .rotateX(Math.PI / 2)
        .scale(1 / BOARD_METRES_PER_UNIT, 1 / BOARD_METRES_PER_UNIT, 1 / BOARD_METRES_PER_UNIT);
      band.translate(x, y, z);
      return { side, band };
    });
    return { looms, links: paths.links.map(sampleCore), ties };
  }, []);

  useEffect(() => () => ties.forEach(({ band }) => band.dispose()), [ties]);
  return (
    <group>
      {ties.map(({ side, band }) => (
        <mesh key={side} geometry={band} material={materials.plasticDark} receiveShadow />
      ))}
      {looms.map(({ circuitId, kind, cores, samples, width, thickness, tag, tagAt }) => {
        const highlighted = circuitId === traceCircuit;
        return (
          <group key={circuitId}>
            <Cable
              samples={samples}
              width={width}
              thickness={thickness}
              material={highlighted ? sheath.trace : sheath[kind]}
            />
            <JacketTag circuitId={circuitId} id={tag} at={tagAt} width={width + 0.6 * MM} />
            {cores.map((core) => (
              <Cable
                key={core.kind}
                samples={core.samples}
                width={core.diameter}
                thickness={core.diameter}
                material={insulation[highlighted ? 'selected' : 'physical'][core.kind]}
              />
            ))}
          </group>
        );
      })}
      {links.map((core) => (
        <Cable
          key={core.kind}
          samples={core.samples}
          width={core.diameter}
          thickness={core.diameter}
          material={insulation.physical[core.kind]}
        />
      ))}
    </group>
  );
}
