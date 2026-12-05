'use client';

import { useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { ArrowUpRight } from 'lucide-react';
import { Vector3 } from 'three';
import type { PortfolioStopId } from '@/lib/portfolio-tour';
import { useSwitchboard } from '../SwitchboardContext';
import { HouseModel } from './HouseModel';
import {
  APP_TABLET,
  HARDWARE_DISPLAY,
  PUBLICATIONS_SHELF,
  ROOM_EXHIBIT_IDS,
  ROOM_EXHIBITS,
} from './room-portfolio';

export type PortfolioMarkerRefs = RefObject<Partial<Record<PortfolioStopId, HTMLButtonElement>>>;

/** HTML buttons keep the exhibit controls usable by keyboard, mouse and touch. */
export function RoomPortfolioMarkers({
  active,
  elements,
  onSelect,
}: {
  active: boolean;
  elements: PortfolioMarkerRefs;
  onSelect: (id: PortfolioStopId) => void;
}) {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-[6]"
      aria-label="Room exhibits"
      hidden={!active}
      inert={!active}
    >
      {ROOM_EXHIBIT_IDS.map((id) => (
        <button
          key={id}
          ref={(button) => {
            if (button) elements.current[id] = button;
            else delete elements.current[id];
          }}
          data-room-exhibit={id}
          type="button"
          aria-haspopup="dialog"
          onClick={() => onSelect(id)}
          style={{ visibility: 'hidden' }}
          className="pointer-events-auto absolute left-0 top-0 flex min-h-11 w-max max-w-44 items-center gap-1.5 rounded-full border border-[#ecd4a2]/55 bg-[#161a16]/90 px-3 text-left text-xs font-semibold leading-tight text-[#fff4d9] shadow-lg touch-manipulation hover:border-[#fff4d9] hover:bg-[#29342e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          {ROOM_EXHIBITS[id].label}
          <ArrowUpRight className="h-4 w-4 shrink-0 text-[#ebc782]" aria-hidden />
        </button>
      ))}
    </div>
  );
}

/** Position the DOM controls from the same camera used by the room. No React update per frame. */
export function ProjectRoomPortfolioMarkers({
  elements,
  activeStop,
}: {
  elements: PortfolioMarkerRefs;
  activeStop?: PortfolioStopId;
}) {
  const point = useRef(new Vector3());
  const projected = useRef(ROOM_EXHIBIT_IDS.map((id) => ({ id, x: 0, y: 0, rank: Infinity })));
  const placed = useRef<typeof projected.current>([]);
  const { coverOpen, coverPromptOpen } = useSwitchboard();

  useFrame(({ camera, size }) => {
    const positions = projected.current;
    camera.updateMatrixWorld();
    for (const candidate of positions) {
      const position = point.current.set(...ROOM_EXHIBITS[candidate.id].marker);
      const distance = position.distanceToSquared(camera.position);
      position.project(camera);
      const x = ((position.x + 1) * size.width) / 2;
      const y = ((1 - position.y) * size.height) / 2;
      candidate.x = x;
      candidate.y = y;
      const onScreen =
        !coverOpen &&
        !coverPromptOpen &&
        distance < 16 &&
        position.z > -1 &&
        position.z < 1 &&
        x >= 86 &&
        x <= size.width - 86 &&
        y >= 84 &&
        y <= size.height - 92;
      const priority =
        candidate.id === activeStop || elements.current[candidate.id] === document.activeElement;
      candidate.rank = onScreen ? (priority ? -1 : distance) : Infinity;
    }
    // Keep nearby or selected exhibits visible where pill labels would otherwise overlap.
    placed.current.length = 0;
    positions.sort((a, b) => a.rank - b.rank);
    for (const candidate of positions) {
      const { id, x, y, rank } = candidate;
      const button = elements.current[id];
      if (!button) continue;
      const visible =
        Number.isFinite(rank) &&
        !placed.current.some((other) => Math.abs(other.x - x) < 172 && Math.abs(other.y - y) < 47);
      const visibility = visible ? 'visible' : 'hidden';
      if (visible) {
        placed.current.push(candidate);
        const transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0px) translate(-50%, -50%)`;
        if (button.style.transform !== transform) button.style.setProperty('transform', transform);
      }
      if (button.style.visibility !== visibility)
        button.style.setProperty('visibility', visibility);
    }
  });

  return null;
}

/** Small exhibit props use the room's existing furniture and do not replace its electrical controls. */
export function RoomPortfolioObjects() {
  return (
    <>
      <HouseModel asset="portfolio-tablet" at={APP_TABLET} yaw={-Math.PI / 2 + 0.15} />
      <HouseModel asset="portfolio-hardware" at={HARDWARE_DISPLAY} yaw={-0.24} />
      <HouseModel asset="publications-shelf" at={PUBLICATIONS_SHELF} />
    </>
  );
}
