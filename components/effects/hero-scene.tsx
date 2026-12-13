'use client';

import { Component, Suspense, useEffect, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { cn } from '@/lib/utils';
import { RoomPoster } from './room-poster';
import type { PortfolioStopId } from '@/lib/portfolio-tour';
import type { RoomPortfolioControls } from './switchboard/learning-room/room-portfolio';

function LoadingRoom() {
  return (
    <div className="absolute inset-0">
      <p
        role="status"
        className="absolute bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+3rem)] left-1/2 w-44 -translate-x-1/2 text-center text-sm font-medium text-white [text-shadow:0_1px_6px_rgb(0_0_0/0.75)]"
      >
        Opening the house…
      </p>
    </div>
  );
}

const HeroSceneCanvas = dynamic(() => import('./hero-scene-canvas'), {
  ssr: false,
  loading: LoadingRoom,
});

class SceneErrorBoundary extends Component<
  {
    children: ReactNode;
    stop?: PortfolioStopId;
    onBrowseWork?: (opener: HTMLElement) => void;
  },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="absolute inset-0">
        <RoomPoster stop={this.props.stop} />
        <div className="absolute inset-0 grid place-content-center overflow-auto bg-black/65 p-6 text-center text-white">
          <p role="status" className="text-base font-semibold">
            The 3D room couldn’t load.
          </p>
          {this.props.onBrowseWork && (
            <button
              type="button"
              aria-haspopup="dialog"
              className="mx-auto mt-3 min-h-11 rounded-lg bg-amber-200 px-4 py-2 text-sm font-semibold text-stone-950 outline-offset-4 hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
              onClick={(event) => this.props.onBrowseWork?.(event.currentTarget)}
            >
              View selected work
            </button>
          )}
          <button
            type="button"
            className="mx-auto mt-3 min-h-11 rounded-md px-4 underline underline-offset-4"
            onClick={() => window.location.reload()}
          >
            Reload page
          </button>
        </div>
      </div>
    );
  }
}

interface HeroSceneProps extends RoomPortfolioControls {
  className?: string;
  controlsEnabled?: boolean;
  onExit?: () => void;
  onBrowseWork?: (opener: HTMLElement) => void;
}

export function HeroScene({
  className,
  controlsEnabled = false,
  onExit,
  onBrowseWork,
  portfolioStop,
  portfolioPaused,
  timeOfDay,
  movementButtons,
  onPortfolioStop,
}: HeroSceneProps) {
  const [pageVisible, setPageVisible] = useState(true);

  useEffect(() => {
    const sync = () => setPageVisible(!document.hidden);
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);

  return (
    <div
      // Look-drags cross the HUD; they must never start a text selection.
      className={cn('absolute inset-0 max-w-full select-none overflow-hidden', className)}
      aria-hidden={!controlsEnabled}
      style={{ pointerEvents: controlsEnabled ? 'auto' : 'none' }}
    >
      {/* The film dissolves to its own still while the live room prepares the same view. */}
      <RoomPoster
        stop={portfolioStop?.id}
        className="duration-300 animate-in fade-in motion-reduce:animate-none"
      />
      <SceneErrorBoundary stop={portfolioStop?.id} onBrowseWork={onBrowseWork}>
        <Suspense fallback={<LoadingRoom />}>
          <HeroSceneCanvas
            active={pageVisible && controlsEnabled}
            controlsEnabled={controlsEnabled}
            onExit={onExit}
            portfolioStop={portfolioStop}
            portfolioPaused={portfolioPaused}
            timeOfDay={timeOfDay}
            movementButtons={movementButtons}
            onPortfolioStop={onPortfolioStop}
          />
        </Suspense>
      </SceneErrorBoundary>
    </div>
  );
}
