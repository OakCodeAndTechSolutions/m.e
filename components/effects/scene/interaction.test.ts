import { expect, it } from 'vitest';
import { isRoomShortcut } from './interaction';

const plain = {
  key: 'f',
  shiftKey: false,
  defaultPrevented: false,
  isComposing: false,
  altKey: false,
  ctrlKey: false,
  metaKey: false,
};

it('only handles keys available to the room', () => {
  expect(isRoomShortcut(plain)).toBe(true);
  expect(isRoomShortcut({ ...plain, key: 'Shift', shiftKey: true })).toBe(true);
  expect(isRoomShortcut({ ...plain, key: 'Escape', shiftKey: true })).toBe(false);
  for (const field of ['defaultPrevented', 'isComposing', 'altKey', 'ctrlKey', 'metaKey']) {
    expect(isRoomShortcut({ ...plain, [field]: true }), field).toBe(false);
  }
});
