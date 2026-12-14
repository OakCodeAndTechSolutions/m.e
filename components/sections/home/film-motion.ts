/** Critically damped camera follow with all distances measured in film frames. */
const FOLLOW = 15;
/** A page jump skips the intervening rooms and glides the last second into place. */
const GLIDE = 22;

export type FilmCamera = { frame: number; speed: number; settled: boolean };

export function followFilmCamera(
  previous: FilmCamera | undefined,
  target: number,
  elapsed: number
): FilmCamera {
  let frame = previous?.frame ?? target;
  let speed = previous?.speed ?? 0;
  if (Math.abs(target - frame) > GLIDE * 2.5) {
    frame = target - Math.sign(target - frame) * GLIDE;
    speed = 0;
  }
  const step = Math.min(0.05, elapsed);
  const offset = frame - target;
  const decay = Math.exp(-FOLLOW * step);
  const pull = (speed + FOLLOW * offset) * step;
  speed = (speed - FOLLOW * pull) * decay;
  frame = target + (offset + pull) * decay;
  if (Math.abs(frame - target) < 0.3 && Math.abs(speed) < 8) {
    return { frame: target, speed: 0, settled: true };
  }
  return { frame, speed, settled: false };
}

const clamp = (value: number) => Math.max(0, Math.min(1, value));
export const smooth = (value: number) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};
const between = (value: number, [from, to]: readonly [number, number]) =>
  to > from ? smooth((value - from) / (to - from)) : value >= to ? 1 : 0;

export function chapterOpacity(
  scroll: number,
  enter: readonly [number, number],
  leave: readonly [number, number]
) {
  return between(scroll, enter) * (1 - between(scroll, leave));
}
