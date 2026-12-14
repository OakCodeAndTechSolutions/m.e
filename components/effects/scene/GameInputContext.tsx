'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useReducer,
  useState,
  type ReactNode,
} from 'react';
import {
  INITIAL_ROOM_PLAY,
  roomPlayReducer,
  type RoomPlayState,
  type RoomPlayAction,
} from './room-play';
import { kitchenDestinations } from './circuit-trace';

export type MobileKeys = {
  forward: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
  turnLeft: boolean;
  turnRight: boolean;
  inspect: boolean;
  stickX: number;
  stickY: number;
};

export type MovementStep = 'forward' | 'back' | 'turnLeft' | 'turnRight';
type StepHandler = (step: MovementStep) => string;

export type GameInputApi = {
  wallFinished: boolean;
  toggleWall: () => void;
  traceCircuit: string;
  setTraceCircuit: (id: string) => void;
  traceDetail: boolean;
  setTraceDetail: (value: boolean) => void;
  circuitVisit: { id: string } | null;
  preparingKitchen: boolean;
  setKitchenReady: (ready: boolean) => void;
  visitCircuit: (id: string | null) => void;
  pointerHint: string | null;
  setPointerHint: (value: string | null) => void;
  setPointerHintsEnabled: (enabled: boolean) => void;
  play: RoomPlayState;
  dispatchRoom: React.Dispatch<RoomPlayAction>;
  mobileKeys: React.RefObject<MobileKeys>;
  takeStep: StepHandler;
  registerStepHandler: (handler: StepHandler) => () => void;
  actionPrompt: string | null;
  setActionPrompt: (prompt: string | null) => void;
  nearBoard: boolean;
  setNearBoard: (value: boolean) => void;
};

const defaultKeys = (): MobileKeys => ({
  forward: false,
  back: false,
  left: false,
  right: false,
  turnLeft: false,
  turnRight: false,
  inspect: false,
  stickX: 0,
  stickY: 0,
});

type HudState = Pick<GameInputApi, 'pointerHint' | 'actionPrompt' | 'nearBoard'>;
type SceneInput = Omit<GameInputApi, keyof HudState>;
const GameInputContext = createContext<SceneInput | null>(null);
const GameHudContext = createContext<HudState | null>(null);

export function GameInputProvider({ children }: { children: ReactNode }) {
  const [wallFinished, setWallFinished] = useState(false);
  const toggleWall = useCallback(() => setWallFinished((finished) => !finished), []);
  const [traceCircuit, setCircuit] = useState('');
  const [traceDetail, setTraceDetail] = useState(false);
  const [circuitVisit, setCircuitVisit] = useState<GameInputApi['circuitVisit']>(null);
  const [kitchenReady, setKitchenReady] = useState(false);
  const preparingKitchen =
    !kitchenReady && !!circuitVisit && kitchenDestinations.has(circuitVisit.id);
  const setTraceCircuit = useCallback((id: string) => {
    setCircuit(id);
    setCircuitVisit(null);
    if (!id) setTraceDetail(false);
  }, []);
  const visitCircuit = useCallback((id: string | null) => {
    // A new request can revisit the same stop after a visitor walks away.
    setCircuitVisit(id ? { id } : null);
  }, []);
  const [pointerHint, setPointerHintText] = useState<string | null>(null);
  const pointerHintsEnabled = useRef(true);
  const shownPointerHint = useRef<string | null>(null);
  const [play, dispatchRoom] = useReducer(roomPlayReducer, INITIAL_ROOM_PLAY);
  const mobileKeys = useRef<MobileKeys>(defaultKeys());
  const stepHandler = useRef<StepHandler | null>(null);
  const takeStep = useCallback<StepHandler>((step) => stepHandler.current?.(step) ?? '', []);
  const registerStepHandler = useCallback((handler: StepHandler) => {
    stepHandler.current = handler;
    return () => {
      if (stepHandler.current === handler) stepHandler.current = null;
    };
  }, []);
  const [actionPrompt, setActionPrompt] = useState<string | null>(null);
  const [nearBoard, setNearBoard] = useState(false);

  const setPointerHint = useCallback((value: string | null) => {
    const next = pointerHintsEnabled.current ? value : null;
    if (shownPointerHint.current === next) return;
    shownPointerHint.current = next;
    setPointerHintText(next);
  }, []);

  const setPointerHintsEnabled = useCallback(
    (enabled: boolean) => {
      pointerHintsEnabled.current = enabled;
      if (!enabled) setPointerHint(null);
    },
    [setPointerHint]
  );

  const value = useMemo(
    () => ({
      wallFinished,
      toggleWall,
      traceCircuit,
      setTraceCircuit,
      traceDetail,
      setTraceDetail,
      circuitVisit,
      preparingKitchen,
      setKitchenReady,
      visitCircuit,
      setPointerHint,
      setPointerHintsEnabled,
      play,
      dispatchRoom,
      mobileKeys,
      takeStep,
      registerStepHandler,
      setActionPrompt,
      setNearBoard,
    }),
    [
      wallFinished,
      toggleWall,
      traceCircuit,
      setTraceCircuit,
      traceDetail,
      circuitVisit,
      preparingKitchen,
      visitCircuit,
      play,
      takeStep,
      registerStepHandler,
      setPointerHint,
      setPointerHintsEnabled,
    ]
  );

  const hud = useMemo(
    () => ({ pointerHint, actionPrompt, nearBoard }),
    [pointerHint, actionPrompt, nearBoard]
  );
  return (
    <GameInputContext.Provider value={value}>
      <GameHudContext.Provider value={hud}>{children}</GameHudContext.Provider>
    </GameInputContext.Provider>
  );
}

export function useGameInput() {
  const ctx = useContext(GameInputContext);
  if (!ctx) throw new Error('useGameInput must be used inside GameInputProvider');
  return ctx;
}

/** Only the DOM HUD subscribes to transient hints; meshes keep their scene state. */
export function useGameHud() {
  const ctx = useContext(GameHudContext);
  if (!ctx) throw new Error('useGameHud must be used inside GameInputProvider');
  return ctx;
}
