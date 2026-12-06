// Pointer and keyboard input. The pointer is converted from screen pixels to the game's
// logical 1280x720 coordinates (the renderer owns the scale), hovered hotspots are tracked
// for the cursor and the name tag, and clicks are reported once, with their position, so
// the main loop can decide what they mean: advance dialogue, pick an inventory item, use
// an item on a hotspot, walk to a hotspot, examine it, or just walk.

import { FIELD, INVENTORY } from './config.js';
import { hotspotAt } from './world.js';

export const CLICK_LEFT = 0;
export const CLICK_RIGHT = 2;

export function createInput(canvas, view) {
  let clicks = [];
  let hover = { x: -1, y: -1 };
  let keys = [];

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left - view.x / (window.devicePixelRatio || 1)) / (view.scale / (window.devicePixelRatio || 1)),
      y: (event.clientY - rect.top - view.y / (window.devicePixelRatio || 1)) / (view.scale / (window.devicePixelRatio || 1)),
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    hover = toLogical(event);
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event);
    clicks.push({ button: event.button, x: point.x, y: point.y });
    event.preventDefault();
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (['Space', 'Enter', 'Escape', 'KeyM'].includes(event.code)) {
      keys.push(event.code);
      event.preventDefault();
    }
  });
  window.addEventListener('blur', () => {
    hover = { x: -1, y: -1 };
  });

  return {
    /** The pointer's logical position, or (-1, -1) when it is off the canvas. */
    hover() {
      return hover;
    },
    /** The clicks since the last call, each { button, x, y }. */
    takeClicks() {
      const taken = clicks;
      clicks = [];
      return taken;
    },
    /** The key presses since the last call, as event.code strings. */
    takeKeys() {
      const taken = keys;
      keys = [];
      return taken;
    },
  };
}

/** The inventory slot (0..3) at logical (x, y), or -1 when the point is not in the strip. */
export function inventorySlotAt(state, x, y) {
  if (y < INVENTORY.y || y > INVENTORY.y + INVENTORY.slot) return -1;
  for (let i = 0; i < 4; i += 1) {
    const sx = 110 + i * (INVENTORY.slot + INVENTORY.gap);
    if (x >= sx && x <= sx + INVENTORY.slot) return i;
  }
  return -1;
}

/**
 * What a left click at logical (x, y) means, given the state: { kind, hotspot?, slot? }.
 * kind is 'inventory', 'hotspot' or 'floor'.
 */
export function classifyClick(state, x, y) {
  const slot = inventorySlotAt(state, x, y);
  if (slot !== -1) return { kind: 'inventory', slot };
  const hotspot = hotspotAt(state, x, y);
  if (hotspot) return { kind: 'hotspot', hotspot };
  return { kind: 'floor', x: Math.max(40, Math.min(FIELD.width - 40, x)) };
}
