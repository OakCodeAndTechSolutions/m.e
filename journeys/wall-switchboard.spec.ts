import { expect, test } from '@playwright/test';
import { PerspectiveCamera, Vector3 } from 'three';
import {
  CIRCUITS,
  circuitStripPosition,
  moduleBodyZ,
  rcboX,
  type Vec3,
} from '../components/effects/switchboard/circuit-data';
import { DIN_Z, MM } from '../components/effects/switchboard/din';
import {
  BOARD_TUB,
  FRAME,
  loomLanes,
} from '../components/effects/switchboard/learning-room/exposed-wall';
import {
  boardInspectCameraAnchor,
  playingCameraAnchor,
} from '../components/effects/switchboard/learning-room/player-motion';
import {
  BOARD_INSPECT,
  IDLE_CAMERA,
  boardLocalToWorld,
} from '../components/effects/switchboard/learning-room/room-layout';
import { roomPortfolioPose } from '../components/effects/switchboard/learning-room/room-portfolio';

test('the opening picture leads to a working wall, loom and fitted breaker row', async ({
  page,
  hasTouch,
}) => {
  test.setTimeout(180_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('link', { name: /Inspect in 3D/ }).click();
  const room = page.getByRole('dialog', { name: 'Explore the wired home' });
  const button = (name: string | RegExp) =>
    room.getByRole('button', { name, exact: typeof name === 'string' });
  await expect(button('Finish wall')).toBeVisible({ timeout: 100_000 });
  const canvas = room.locator('canvas');
  const bounds = (await canvas.boundingBox())!;
  const aspect = bounds.width / bounds.height;
  const pick = async (point: Vec3, open = false) => {
    await canvas.evaluate(
      () =>
        new Promise<void>((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => done()))
        )
    );
    const view = open
      ? boardInspectCameraAnchor(aspect)
      : playingCameraAnchor(roomPortfolioPose('wired-home'), 0);
    const lens = open ? BOARD_INSPECT.fov : aspect < 0.72 ? IDLE_CAMERA.portraitFov : 64;
    const camera = new PerspectiveCamera(lens, aspect, 0.04, 60);
    camera.position.set(view.posX, view.posY, view.posZ);
    camera.lookAt(view.lookX, view.lookY, view.lookZ);
    camera.updateMatrixWorld();
    const aim = new Vector3(...point).project(camera);
    const x = bounds.x + (bounds.width * (1 + aim.x)) / 2;
    const y = bounds.y + (bounds.height * (1 - aim.y)) / 2;
    if (hasTouch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
  };

  // Use the real trimmer beside the enclosure, then click the plaster at the same spot.
  const stud: Vec3 = [FRAME.front, 1.23, BOARD_TUB.z0 - FRAME.studW / 2];
  await pick(stud);
  await expect(button('Reveal frame')).toBeVisible();
  await pick(stud);
  await expect(button('Finish wall')).toBeVisible();
  const line = loomLanes().find((lane) => lane.id === 'kitchen-light')!;
  await pick([BOARD_TUB.entryX, 1.91, line.z]);
  await expect(button(/Trace wiring, .*kitchen light/i)).toBeVisible();
  await button('Hide route').click();

  await button('Open switchboard').click();
  const oven = CIRCUITS.find((c) => c.id === 'wall-oven')!;
  await pick(boardLocalToWorld(circuitStripPosition(oven.index)), true);
  await expect(button(/Trace wiring, .*oven/i)).toBeVisible();
  await button('Show whole switchboard').click();
  const pole = CIRCUITS.find((c) => c.id === 'fridge')!;
  await pick(boardLocalToWorld([rcboX(pole.index), 16.8 * MM, moduleBodyZ() + DIN_Z.nose]), true);
  await expect(button(/Trace wiring, .*fridge/i)).toBeVisible();
  await expect(button('Show whole switchboard')).toBeVisible();
  await expect(button('Remove inner cover')).toBeVisible();
  await button('Show whole switchboard').click();
  await button('Close switchboard').click();
  await expect(button('Finish wall')).toBeVisible();
  await button('Exit').click();
  await expect(room).toHaveCount(0);
});
