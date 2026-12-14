import type { ReactNode } from 'react';
import type { PortfolioStopId } from '@/lib/portfolio-tour';
import type { RoomTimeOfDay } from '../lighting/room-lighting';
import {
  BOARD_MOUNT,
  DINING,
  FIXTURES,
  LOUNGE,
  PLAYER,
  ROOM,
  resolvePlayerPosition,
} from '../room-layout';

type Point = [number, number, number];

type Exhibit = {
  label: string;
  marker: Point;
  stand: [x: number, z: number];
};

export type RoomPortfolioJump = { id: PortfolioStopId; sequence: number };

export type RoomPortfolioControls = {
  portfolioStop?: RoomPortfolioJump;
  onPortfolioStop?: (id: PortfolioStopId) => void;
  portfolioPaused?: boolean;
  timeOfDay?: RoomTimeOfDay;
  movementButtons?: boolean;
  tourControls?: ReactNode;
};

export const APP_TABLET: Point = [DINING.x - 0.34, 0.745, DINING.z];
export const HARDWARE_DISPLAY: Point = [
  LOUNGE.table.x + LOUNGE.table.w / 2 + 0.09,
  LOUNGE.table.h + 0.009,
  LOUNGE.table.z + LOUNGE.table.d / 2 - 0.05,
];
export const PUBLICATIONS_SHELF: Point = [6.62, 1.16, ROOM.depth - 0.16];

export const ROOM_EXHIBITS: Record<PortfolioStopId, Exhibit> = {
  intro: {
    label: 'Meet Ricky',
    marker: [FIXTURES.portrait2.x, FIXTURES.portrait2.y + 0.42, ROOM.depth - 0.15],
    stand: [FIXTURES.portrait2.x, 5.48],
  },
  'wired-home': {
    label: 'How this house was wired',
    marker: [0.12, BOARD_MOUNT.y + 0.035, BOARD_MOUNT.z],
    stand: [0.95, BOARD_MOUNT.z],
  },
  gallery: {
    label: 'Open project gallery',
    marker: [FIXTURES.tv.x, LOUNGE.cab.h + LOUNGE.tv.h + 0.21, ROOM.depth - 0.34],
    stand: [4.45, 5.68],
  },
  'electrician-management-app': {
    label: 'See the electrician app',
    marker: [APP_TABLET[0] - 0.12, APP_TABLET[1] + 0.24, APP_TABLET[2]],
    stand: [5.52, DINING.z],
  },
  'zegamame-pokedex': {
    label: 'See the Pokédex build',
    marker: [HARDWARE_DISPLAY[0] + 0.16, HARDWARE_DISPLAY[1] + 0.36, HARDWARE_DISPLAY[2]],
    stand: [4.05, 5.58],
  },
  publications: {
    label: 'Browse my publications',
    marker: [PUBLICATIONS_SHELF[0], PUBLICATIONS_SHELF[1] + 0.43, PUBLICATIONS_SHELF[2] - 0.1],
    stand: [6.62, 5.39],
  },
};

// The switchboard has its own working controls at this stop.
export const ROOM_EXHIBIT_IDS = (Object.keys(ROOM_EXHIBITS) as PortfolioStopId[]).filter(
  (id) => id !== 'wired-home'
);

// The board entry faces the -X wall. Start loading the furniture on the first
// ten degrees of a turn or the first step away from that viewing position.
const BOARD_FACING = -Math.cos(Math.PI / 18);
export function hasLeftBoardView(pose: { x: number; z: number; yaw: number }) {
  const [x, z] = ROOM_EXHIBITS['wired-home'].stand;
  return Math.sin(pose.yaw) > BOARD_FACING || pose.x > x + 0.12 || Math.abs(pose.z - z) > 0.12;
}

/** A tour stop moves the player to a walkable position, aimed at its existing exhibit. */
export function roomPortfolioPose(id: PortfolioStopId) {
  const { marker, stand } = ROOM_EXHIBITS[id];
  const { x, z } = resolvePlayerPosition(...stand);
  const dx = marker[0] - x;
  const dz = marker[2] - z;
  return {
    x,
    z,
    yaw: Math.atan2(dx, dz),
    pitch: Math.atan2(marker[1] - PLAYER.height, Math.hypot(dx, dz)),
    moving: false,
  };
}
