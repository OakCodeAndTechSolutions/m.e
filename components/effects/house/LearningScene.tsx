'use client';

import { ROOM_LOADS } from '../switchboard/circuit-data';
import { Suspense, useCallback, useEffect, useMemo, type ReactNode } from 'react';
import { Switchboard } from '../switchboard/Switchboard';
import { useSwitchboard } from '../switchboard/SwitchboardContext';
import { AboutPortraits } from './portfolio/AboutPortraits';
import { Fixtures } from './Fixtures';
import { KitchenRun } from './kitchen/KitchenRun';
import { KitchenIsland } from './kitchen/KitchenIsland';
import { LearningRoom } from './LearningRoom';
import { LoungeLighting, LoungeRun } from './LoungeRun';
import { Player } from './player/Player';
import { ExposedWallWiring } from './wall/ExposedWallWiring';
import { BOARD_MOUNT, type RoomInteractId } from './room-layout';
import type { RoomLive } from '../scene/room-play';
import { useGameInput } from '../scene/GameInputContext';
import { CeilingLights } from './FinishedInterior';
import { ScenePerformance } from './ScenePerformance';
import { RoomGi, useDaylightReady } from './lighting/RoomGi';
import { RoomLighting } from './lighting/RoomLighting';
import { resolveRoomLighting } from './lighting/room-lighting';
import {
  ProjectRoomPortfolioMarkers,
  RoomPortfolioObjects,
  type PortfolioMarkerRefs,
} from './portfolio/RoomPortfolio';
import type { RoomPortfolioControls } from './portfolio/room-portfolio';

type Props = {
  controlsEnabled: boolean;
  children?: ReactNode;
  onNeedFurnishings?: () => void;
  furnish?: boolean;
  progressive?: boolean;
  onExit: () => void;
  onReady: () => void;
  onDprChange: (dpr: number) => void;
  markerElements?: PortfolioMarkerRefs;
} & Pick<RoomPortfolioControls, 'portfolioStop' | 'portfolioPaused' | 'timeOfDay'>;

// Each area can become interactive while another area is still loading its models.
function FurnishingArea({ progressive, children }: { progressive: boolean; children: ReactNode }) {
  return progressive ? <Suspense fallback={null}>{children}</Suspense> : children;
}

/** Commits only once the island, cabinets and appliances share a complete frame. */
function KitchenReady() {
  const { setKitchenReady } = useGameInput();
  useEffect(() => {
    setKitchenReady(true);
    return () => setKitchenReady(false);
  }, [setKitchenReady]);
  return null;
}

export function LearningScene({
  controlsEnabled,
  children,
  onNeedFurnishings,
  furnish = true,
  progressive = false,
  onExit,
  onReady,
  onDprChange,
  portfolioStop,
  portfolioPaused,
  timeOfDay = 'dusk',
  markerElements,
}: Props) {
  const { liveById, mainOn } = useSwitchboard();
  const { play, dispatchRoom: dispatch } = useGameInput();

  const lightingLive = liveById[ROOM_LOADS.lighting] ?? false;
  const powerLive = liveById[ROOM_LOADS.power] ?? false;
  const fridgeLive = !!liveById[ROOM_LOADS.fridge] && play.fridgeSocketOn;
  const ovenLive = liveById[ROOM_LOADS.oven] ?? false;
  const inductionLive = liveById[ROOM_LOADS.induction] ?? false;
  const loungePowerLive = liveById[ROOM_LOADS.loungePower] ?? false;
  const loungeLightLive = liveById[ROOM_LOADS.loungeLight] ?? false;
  const hobLive = inductionLive && play.isolatorOn;
  const light = resolveRoomLighting({
    exploring: controlsEnabled,
    timeOfDay,
    mainOn,
    kitchenCircuit: lightingLive,
    loungeCircuit: loungeLightLive,
    kitchenSwitch: play.lightSwitchOn,
    loungeDimmer: play.loungeDimmer,
  });
  const daylightReady = useDaylightReady(light.daylight);
  const daylight = light.daylight && daylightReady;
  const circuits = { daylight, kitchenOn: light.kitchenOn, loungeLevel: light.loungeLevel };
  const live = useMemo<RoomLive>(
    () => ({ powerLive, hobLive, loungePowerLive }),
    [powerLive, hobLive, loungePowerLive]
  );

  // The active entry view is ready when its enclosing Suspense boundary commits.
  useEffect(onReady, [onReady]);

  useEffect(() => {
    if (!powerLive) dispatch({ type: 'power-cut' });
  }, [powerLive, dispatch]);

  useEffect(() => {
    if (!hobLive) dispatch({ type: 'hob-cut' });
  }, [hobLive, dispatch]);

  useEffect(() => {
    if (!loungePowerLive) dispatch({ type: 'lounge-power-cut' });
  }, [loungePowerLive, dispatch]);

  const onInteract = useCallback(
    (id: RoomInteractId) => {
      dispatch({ type: 'interact', id, live });
    },
    [live, dispatch]
  );

  const furnishings = (
    <>
      <FurnishingArea progressive={progressive}>
        <KitchenIsland openById={play.openById} onToggle={onInteract} />
        <KitchenRun
          powerLive={powerLive}
          dishwasherLive={powerLive && play.dishwasherSocketOn}
          socketOn={play.kitchenSocketOn}
          onToggleSocket={() => onInteract('gpoDouble')}
          lightsOn={light.kitchenOn}
          fridgeLive={fridgeLive}
          ovenLive={ovenLive}
          hobLive={hobLive}
          isolatorOn={play.isolatorOn}
          fridgeOpen={play.fridgeOpen}
          toasterPop={play.toasterPop}
          dishwasherRunning={play.dishwasherRunning}
          sinkOn={play.sinkOn}
          boiling={play.boiling}
          openById={play.openById}
          onToggle={onInteract}
          onToggleToaster={() => onInteract('toaster')}
          onToggleIsolator={() => onInteract('cookIsolator')}
          onToggleSink={() => onInteract('sink')}
          onToggleBoil={() => onInteract('cooktop')}
        />
        <KitchenReady />
        {/* The tableware includes a bowl and chopping board on the kitchen benches. */}
        {children}
      </FurnishingArea>
      <FurnishingArea progressive={progressive}>
        <LoungeRun
          powerLive={loungePowerLive}
          socketOn={play.loungeSocketOn}
          onToggleSocket={() => onInteract('tvGpo')}
          tvOn={play.tvOn}
          onToggleTv={() => onInteract('tv')}
          onToggleDrawer={onInteract}
        />
      </FurnishingArea>
      <Suspense fallback={null}>
        <AboutPortraits />
      </Suspense>
      {markerElements && (
        <Suspense fallback={null}>
          <RoomPortfolioObjects />
        </Suspense>
      )}
    </>
  );

  return (
    <>
      <ScenePerformance daylight={daylight} onDprChange={onDprChange} />
      <RoomLighting
        mode={light.mode}
        daylight={daylight}
        boardEntry={!furnish}
        guideKitchen={light.guideKitchen}
        guideLounge={light.guideLounge}
      />
      <RoomGi {...circuits} />
      <LearningRoom furnish={furnish} light={circuits} />
      <group
        position={[BOARD_MOUNT.x, BOARD_MOUNT.y, BOARD_MOUNT.z]}
        rotation={[0, BOARD_MOUNT.rotY, 0]}
        scale={BOARD_MOUNT.scale}
      >
        <Switchboard />
      </group>
      <ExposedWallWiring />
      <CeilingLights {...circuits} />
      <Fixtures lightSwitchOn={play.lightSwitchOn} onToggleSwitch={() => onInteract('switch')} />
      <LoungeLighting
        lightLive={loungeLightLive}
        dimmer={play.loungeDimmer}
        onCycle={() => onInteract('loungeDimmerA')}
      />
      {furnish && furnishings}
      <Player
        onNeedFurnishings={onNeedFurnishings}
        enabled={controlsEnabled}
        onExit={onExit}
        play={play}
        portfolioStop={portfolioStop}
        portfolioPaused={portfolioPaused}
      />
      {markerElements && controlsEnabled && !portfolioPaused && (
        <ProjectRoomPortfolioMarkers elements={markerElements} activeStop={portfolioStop?.id} />
      )}
    </>
  );
}
