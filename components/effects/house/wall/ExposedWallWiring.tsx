'use client';

import { Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, type ComponentRef } from 'react';
import { useMediaQuery } from '@/lib/hooks';
import {
  Matrix4,
  MeshStandardMaterial,
  Vector3,
  type BufferGeometry,
  type Group,
  type Material,
} from 'three';
import { saddleGeometry, tieBandGeometry } from '../../switchboard/wiring/cable-geometry';
import { sampleRoute } from '../../switchboard/wiring/cable-route';
import { Cable, useCableMaterials } from '../../switchboard/wiring/Cable';
import { useGameInput } from '../../scene/GameInputContext';
import { installationFor } from './circuit-installation';
import {
  APPLIANCE_CONNECTIONS,
  CABINET_INSPECTION_DISTANCE,
} from '../kitchen/appliance-connections';
import {
  BOARD_TUB,
  BRANCH_Y,
  CABLE_SIZE,
  DIMMER_BOX,
  DROP_SADDLES,
  FRAME,
  LOOM_TIES,
  SWITCH_BOX,
  SWITCHED_RETURN_X,
  WALL_BOX,
  exposedCables,
  loomEntries,
  loomLanes,
  switchFeedX,
} from './exposed-wall';

const ROOMWARD = new Vector3(1, 0, 0);
const UP = new Vector3(0, 1, 0);

/** Place a part whose local Y points away from the surface it sits on and Z along the cable. */
function placed(at: Vector3, out: Vector3, along: Vector3) {
  const x = new Vector3().crossVectors(out, along).normalize();
  return new Matrix4().makeBasis(x, out, along).setPosition(at);
}

function Part({
  geometry,
  matrix,
  material,
}: {
  geometry: BufferGeometry;
  matrix: Matrix4;
  material: Material;
}) {
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh
      geometry={geometry}
      material={material}
      matrix={matrix}
      matrixAutoUpdate={false}
      castShadow
      receiveShadow
    />
  );
}

/**
 * The circuits leaving the board, as an electrician dresses them in an open wall: up out
 * of grommets in the top of the tub into a tied loom, through the head noggin and the
 * top plate into the ceiling. The two lighting circuits peel off under the plate, run
 * through the studs and drop down a stud face to their switch boxes.
 */
export function ExposedWallWiring() {
  const { traceCircuit } = useGameInput();
  const highlights = useRef<Group>(null);
  const lineRefs = useRef<Array<ComponentRef<typeof Line> | null>>([]);
  const sweepStart = useRef<number | null>(null);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const hiddenRun = useMemo(() => {
    const installation = installationFor(traceCircuit);
    if (!installation) return undefined;
    const connection = installation.appliance && APPLIANCE_CONNECTIONS[installation.appliance];
    return {
      outlet: connection ? new Vector3(...connection.outlet) : null,
      applianceView: connection ? installation.view.stand : null,
      // Appliance endpoints already have a physical plate and gland. A marker would enclose the plug.
      endpoints: installation.endpoints.filter(
        (p) =>
          !connection || (p !== connection.entry && !p.every((v, i) => v === connection.outlet[i]))
      ),
      runs: installation.runs.map((run) => {
        const flex = !!connection && run === connection.flex;
        const plug = !!connection && run === connection.throughPlug;
        return {
          flex,
          plug,
          points: flex
            ? connection.samples.points
            : sampleRoute(run, { radius: 0.085, step: 0.1 }).points,
        };
      }),
    };
  }, [traceCircuit]);
  useLayoutEffect(() => {
    sweepStart.current = hiddenRun && !reducedMotion ? performance.now() : null;
    for (const line of lineRefs.current) {
      if (line) line.geometry.instanceCount = sweepStart.current === null ? Infinity : 0;
    }
  }, [hiddenRun, reducedMotion]);

  useFrame(({ camera }) => {
    if (sweepStart.current !== null && hiddenRun) {
      // Reveal the existing line segments in installation order, from the board to the load.
      const progress = Math.min(1, (performance.now() - sweepStart.current) / 750);
      const segments = hiddenRun.runs.reduce((sum, run) => sum + run.points.length - 1, 0);
      let remaining = Math.ceil(segments * progress);
      hiddenRun.runs.forEach((run, index) => {
        const count = run.points.length - 1;
        const line = lineRefs.current[index];
        if (line) line.geometry.instanceCount = Math.min(count, Math.max(0, remaining));
        remaining -= count;
      });
      if (progress === 1) sweepStart.current = null;
    }
    if (highlights.current) {
      // Keep cabinet inspections and the appliance handle view clear of the x-ray overlay.
      const aisle = hiddenRun?.applianceView;
      const inspectingAppliance =
        aisle && Math.hypot(camera.position.x - aisle[0], camera.position.z - aisle[1]) < 0.75;
      highlights.current.visible =
        !inspectingAppliance &&
        (!hiddenRun?.outlet ||
          camera.position.distanceToSquared(hiddenRun.outlet) > CABINET_INSPECTION_DISTANCE ** 2);
    }
  });
  const materials = useCableMaterials();
  const traceMaterial = useMemo(
    () =>
      new MeshStandardMaterial({
        color: '#ffc05b',
        emissive: '#f28b23',
        emissiveIntensity: 0.65,
        roughness: 0.55,
      }),
    []
  );
  useEffect(() => () => traceMaterial.dispose(), [traceMaterial]);
  const runs = useMemo(
    () =>
      exposedCables().map((c, i) => {
        const size = CABLE_SIZE[c.kind];
        return {
          ...c,
          size,
          samples: sampleRoute(c.corners, { radius: size.w * 5, step: 0.03, seed: i }),
        };
      }),
    []
  );

  const ties = useMemo(() => {
    const lanes = loomLanes();
    return LOOM_TIES.map((y) => {
      const present = lanes.filter(
        (l) => y < BRANCH_Y - 0.06 || (l.id !== 'kitchen-light' && l.id !== 'lounge-light')
      );
      const lo = Math.min(...present.map((l) => l.z - CABLE_SIZE[l.kind].w / 2));
      const hi = Math.max(...present.map((l) => l.z + CABLE_SIZE[l.kind].w / 2));
      const t = Math.max(...present.map((l) => CABLE_SIZE[l.kind].t));
      return {
        y,
        geometry: tieBandGeometry(hi - lo, t),
        matrix: placed(new Vector3(BOARD_TUB.entryX, y, (lo + hi) / 2), ROOMWARD, UP),
      };
    });
  }, []);

  const grommets = useMemo(
    () =>
      loomEntries().map((e) => {
        const { w, t } = CABLE_SIZE[e.kind];
        return {
          id: e.id,
          geometry: tieBandGeometry(w + 0.0009, t + 0.0009, 0.0045, 0.0022, false),
          matrix: placed(new Vector3(BOARD_TUB.entryX, BOARD_TUB.y1 + 0.001, e.z), ROOMWARD, UP),
        };
      }),
    []
  );

  const saddles = useMemo(() => {
    const out: { key: string; geometry: BufferGeometry; matrix: Matrix4 }[] = [];
    const { w, t } = CABLE_SIZE.light;
    for (const box of [SWITCH_BOX, DIMMER_BOX]) {
      const away = new Vector3(0, 0, box.side);
      for (const y of DROP_SADDLES) {
        for (const x of [switchFeedX(box), SWITCHED_RETURN_X]) {
          out.push({
            key: `${box.z}-${y}-${x}`,
            geometry: saddleGeometry(w, t),
            matrix: placed(new Vector3(x, y, box.studFace), away, UP),
          });
        }
      }
    }
    return out;
  }, []);

  return (
    <group>
      {runs.map((r) => (
        <Cable
          key={r.id}
          circuitId={r.circuitId}
          samples={r.samples}
          width={r.size.w}
          thickness={r.size.t}
          material={r.circuitId === traceCircuit ? traceMaterial : materials[r.kind]}
        />
      ))}
      <group ref={highlights}>
        {hiddenRun?.runs.map(({ points, flex, plug }, index) => (
          <Line
            key={index}
            ref={(line) => {
              lineRefs.current[index] = line;
            }}
            points={points}
            color={flex || plug ? '#ffe2a9' : '#efae5d'}
            lineWidth={flex || plug ? 2.5 : 2}
            dashed={!flex && !plug}
            dashSize={0.085}
            gapSize={0.039}
            depthTest={flex || plug}
            depthWrite={false}
            renderOrder={25}
            transparent
            opacity={plug ? 0.45 : 0.86}
          />
        ))}
        {hiddenRun?.endpoints.map(([x, y, z]) => (
          <mesh key={`${x}-${y}-${z}`} position={[x, y, z]} renderOrder={26} raycast={() => null}>
            <sphereGeometry args={[0.023, 12, 8]} />
            <meshBasicMaterial
              color="#ffe1a4"
              depthTest={false}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>
      {ties.map((tie) => (
        <Part key={tie.y} geometry={tie.geometry} matrix={tie.matrix} material={materials.tie} />
      ))}
      {grommets.map((g) => (
        <Part key={g.id} geometry={g.geometry} matrix={g.matrix} material={materials.grommet} />
      ))}
      {saddles.map((s) => (
        <Part key={s.key} geometry={s.geometry} matrix={s.matrix} material={materials.saddle} />
      ))}
      {[SWITCH_BOX, DIMMER_BOX].map((box) => (
        <mesh
          key={box.z}
          position={[FRAME.plasterLine - WALL_BOX.d / 2, box.y, box.z]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[WALL_BOX.d, WALL_BOX.h, WALL_BOX.w]} />
          <meshStandardMaterial color="#dcdad3" roughness={0.55} metalness={0} />
        </mesh>
      ))}
    </group>
  );
}
