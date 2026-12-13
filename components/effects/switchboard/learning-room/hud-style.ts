/** One control style for everything laid over the room. Blur is left to larger screens. */
export const HUD_PILL =
  'pointer-events-auto inline-flex min-h-11 touch-manipulation items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-[#15110d]/75 px-4 text-sm font-medium text-white transition-colors hover:bg-[#15110d]/90 active:bg-[#2a211a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:backdrop-blur-md';
/** Safe-area inset shared by every edge of the HUD. */
export const HUD_TOP = 'top-[max(0.75rem,env(safe-area-inset-top))]';
export const HUD_BOTTOM = 'bottom-[max(0.75rem,env(safe-area-inset-bottom))]';
