import { HOUSE_ROUTE_FPS, houseFrameSeconds } from '@/lib/house-scroll-route';

type NetworkNavigator = Navigator & {
  connection?: { saveData?: boolean; effectiveType?: string };
};
/** Visitors who limit data keep the stills, which change with each chapter. */
export function filmAllowed() {
  const { connection } = navigator as NetworkNavigator;
  return !connection?.saveData && !/(^|-)2g$/.test(connection?.effectiveType ?? '');
}

const halfFrame = 0.5 / HOUSE_ROUTE_FPS;

/** Own one native player. A decode failure needs a fresh video element on WebKit. */
export function createFilmPlayer(
  video: HTMLVideoElement,
  wake: () => void,
  onError: (canRetry: boolean) => void
) {
  let source = '';
  let requestedTime = -1;
  let primedFor = -1;
  let seekAttempts = 0;
  let waitingForSeek = false;
  let seekTimeout = 0;

  function load(url: string) {
    source = url;
    video.preload = 'auto';
    video.src = url;
  }

  function release() {
    source = '';
    window.clearTimeout(seekTimeout);
    requestedTime = -1;
    primedFor = -1;
    seekAttempts = 0;
    waitingForSeek = false;
    if (!video.hasAttribute('src')) return;
    video.pause();
    video.removeAttribute('src');
    video.preload = 'none';
    video.load();
  }

  function onMediaError() {
    if (!source || !video.error) return;
    onError(video.error.code === MediaError.MEDIA_ERR_DECODE);
  }

  function onSeeked() {
    window.clearTimeout(seekTimeout);
    waitingForSeek = false;
    wake();
  }

  function checkPendingSeek() {
    if (!waitingForSeek) return;
    if (!video.seeking) {
      onSeeked();
      return;
    }
    // Allow slow connections to finish downloading the requested frame.
    const buffered = video.buffered;
    for (let i = 0; !document.hidden && i < buffered.length; i++) {
      if (buffered.start(i) <= requestedTime && requestedTime <= buffered.end(i)) {
        onError(true);
        return;
      }
    }
    seekTimeout = window.setTimeout(checkPendingSeek, 3000);
  }

  /** True once the decoder has delivered the requested frame and can replace the still. */
  function present(frame: number, settled: boolean) {
    if (
      !source ||
      waitingForSeek ||
      video.seeking ||
      video.readyState < 2 ||
      !Number.isFinite(video.duration) ||
      !video.currentSrc.endsWith(source)
    )
      return false;

    const desiredTime = houseFrameSeconds(frame, video.duration);
    const distance = Math.abs(video.currentTime - desiredTime);
    if (requestedTime === desiredTime && distance <= halfFrame) return true;
    // Approach a distant resting picture from the previous frame. A newly loaded
    // player can report seeked at zero, so confirm that frame before advancing.
    const neighbour = desiredTime - 1 / HOUSE_ROUTE_FPS;
    const priming = primedFor === desiredTime;
    const prime =
      settled &&
      (priming
        ? Math.abs(video.currentTime - neighbour) > halfFrame
        : requestedTime !== desiredTime && distance > 6 / HOUSE_ROUTE_FPS && neighbour >= 0);
    const next = prime ? neighbour : desiredTime;
    if (next !== requestedTime) seekAttempts = 0;
    if (seekAttempts >= 3) {
      onError(true);
      return false;
    }
    requestedTime = next;
    primedFor = prime ? desiredTime : -1;
    if (!priming && distance <= halfFrame) return true;
    seekAttempts++;
    waitingForSeek = true;
    video.currentTime = requestedTime;
    // A resize during decoding can suppress seeked on some native players.
    seekTimeout = window.setTimeout(checkPendingSeek, 3000);
    return false;
  }

  // Some phones only deliver the first picture after a muted play request.
  function prime() {
    if (source && video.readyState === 1 && video.paused) {
      video
        .play()
        .then(() => video.pause())
        .catch(() => undefined);
    }
  }

  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  video.addEventListener('loadeddata', wake, options);
  video.addEventListener('error', onMediaError, options);
  video.addEventListener('timeupdate', wake, options);
  video.addEventListener('seeked', onSeeked, options);

  return {
    get source() {
      return source;
    },
    load,
    present,
    prime,
    release,
    dispose() {
      listeners.abort();
      release();
    },
  };
}
