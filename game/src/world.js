// The world: the two scenes, their hotspots, and what happens when Milo reaches one.
// Puzzles come from the story, never from combining everything with everything: a key
// opens a chest, spectacles earn a favour, oil then fire light a lamp. Each hotspot knows
// where Milo must stand, what it looks like, and what it does on examine, on plain click
// and on use-with-item. step() only moves Milo and fires a pending action when he arrives.

import { FIELD, WALK_SPEED } from './config.js';
import { ITEM_KEY, ITEM_MATCHES, ITEM_OIL, ITEM_SPECTACLES, SCENE_COTTAGE, SCENE_LANTERN, giveItem, hasItem, refreshObjective, takeItem } from './state.js';
import { owlGreetingLines, owlHelpedLines, say } from './dialogue.js';

export const EVENT_PICKUP = 1;
export const EVENT_UNLOCK = 2;
export const EVENT_TALK = 4;
export const EVENT_SUCCESS = 8;
export const EVENT_WIN = 16;
export const EVENT_ERROR = 32;

/** A hotspot: { id, name, scene, rect, walkX, visible, examine, use, click }. */
function hotspot(id, name, scene, rect, walkX, handlers) {
  return { id, name, scene, rect, walkX, ...handlers };
}

function narrate(state, text) {
  state.narration = text;
  state.narrationUntil = state.elapsed + 4;
}

// ---- The cottage: fireplace, window, rug, chest, armchair, Barnaby, stair door. ----

const COTTAGE_HOTSPOTS = [
  hotspot('window', 'Storm Window', SCENE_COTTAGE, { x: 60, y: 80, w: 170, h: 170 }, 160, {
    examine(state) {
      narrate(state, 'Rain hammers the glass. Out in the black water, the Gull waits for a light that is not there.');
      return 0;
    },
  }),
  hotspot('fireplace', 'Cold Fireplace', SCENE_COTTAGE, { x: 40, y: 330, w: 220, h: 270 }, 150, {
    examine(state) {
      if (state.flags.lampLit) {
        narrate(state, 'The fire crackles now. The whole cottage smells of woodsmoke and safety.');
      } else {
        narrate(state, 'Cold ash. No fire has burned here since the lamp went dark.');
      }
      return 0;
    },
    use(state, item) {
      if (item === ITEM_MATCHES) {
        narrate(state, 'Not yet. The lamp comes first — the ship is waiting. The fire can wait for morning.');
        return EVENT_ERROR;
      }
      return 0;
    },
  }),
  hotspot('rug', 'Worn Rug', SCENE_COTTAGE, { x: 820, y: 565, w: 240, h: 45 }, 940, {
    examine(state) {
      narrate(state, state.flags.keyFound ? 'The rug lies flat again. Nothing else hides under it.' : 'A rug your mother wove. One corner curls up, as if something was slipped beneath it.');
      return 0;
    },
    click(state) {
      if (state.flags.keyFound) {
        narrate(state, 'Nothing else under the rug.');
        return 0;
      }
      state.flags.keyFound = true;
      giveItem(state, ITEM_KEY);
      say(state, [{ speaker: 'Milo', text: 'Under the rug — the brass key! Mother always hid it here when father lost his.' }]);
      refreshObjective(state);
      return EVENT_PICKUP;
    },
  }),
  hotspot('chest', 'Iron-Bound Chest', SCENE_COTTAGE, { x: 800, y: 470, w: 170, h: 130 }, 885, {
    examine(state) {
      narrate(state, state.flags.chestOpen ? 'The chest stands open. It smells of oil and old rope.' : 'An iron-bound chest. Locked tight, and the keyhole is shaped like a small brass star.');
      return 0;
    },
    click(state) {
      if (state.flags.chestOpen) {
        narrate(state, 'Empty now, except for a coil of rope and a lifetime of dust.');
        return 0;
      }
      narrate(state, 'Locked tight. It needs the brass key.');
      return EVENT_ERROR;
    },
    use(state, item) {
      if (item !== ITEM_KEY) {
        narrate(state, 'That will not open the chest.');
        return EVENT_ERROR;
      }
      if (state.flags.chestOpen) return 0;
      state.flags.chestOpen = true;
      takeItem(state, ITEM_KEY);
      giveItem(state, ITEM_OIL);
      say(state, [
        { speaker: 'Milo', text: 'The key turns! Inside — the last can of lamp oil. Enough for one long night.' },
      ]);
      refreshObjective(state);
      return EVENT_UNLOCK | EVENT_PICKUP;
    },
  }),
  hotspot('armchair', 'Old Armchair', SCENE_COTTAGE, { x: 1010, y: 400, w: 160, h: 200 }, 1090, {
    examine(state) {
      narrate(state, state.flags.spectaclesFound ? 'The armchair sighs where Barnaby used to nap. Nothing left in the cushions.' : 'Barnaby’s favourite chair. Something glints between the cushions.');
      return 0;
    },
    click(state) {
      if (state.flags.spectaclesFound) {
        narrate(state, 'Just dust and old feathers in the cushions now.');
        return 0;
      }
      state.flags.spectaclesFound = true;
      giveItem(state, ITEM_SPECTACLES);
      say(state, [{ speaker: 'Milo', text: 'Barnaby’s spectacles, lost in the cushions all winter! He will be glad to see again.' }]);
      refreshObjective(state);
      return EVENT_PICKUP;
    },
  }),
  hotspot('owl', 'Barnaby the Owl', SCENE_COTTAGE, { x: 400, y: 150, w: 130, h: 150 }, 470, {
    examine(state) {
      narrate(state, state.flags.owlHelped ? 'Barnaby sits tall on his perch, spectacles shining, watching the storm like a captain.' : 'Barnaby, the old owl. He has lived in this lighthouse longer than Milo has been alive — and his eyes have gone cloudy.');
      return 0;
    },
    click(state) {
      state.flags.metOwl = true;
      say(state, owlGreetingLines(state));
      return EVENT_TALK;
    },
    use(state, item) {
      if (item !== ITEM_SPECTACLES) {
        narrate(state, 'Barnaby blinks at it. “That is not my spectacles, boy.”');
        return EVENT_ERROR;
      }
      if (state.flags.owlHelped) return 0;
      state.flags.owlHelped = true;
      state.flags.matchesGot = true;
      takeItem(state, ITEM_SPECTACLES);
      giveItem(state, ITEM_MATCHES);
      say(state, owlHelpedLines());
      refreshObjective(state);
      return EVENT_TALK | EVENT_PICKUP;
    },
  }),
  hotspot('door', 'Stair Door', SCENE_COTTAGE, { x: 1170, y: 300, w: 100, h: 300 }, 1200, {
    examine(state) {
      narrate(state, 'The stair door, worn smooth by a hundred years of keepers’ hands. It leads up to the lamp room.');
      return 0;
    },
    click(state) {
      state.scene = SCENE_LANTERN;
      state.milo.x = 120;
      state.milo.targetX = 120;
      state.milo.facing = 1;
      narrate(state, 'Up the winding stair, where the great lamp waits in the dark.');
      return 0;
    },
  }),
];

// ---- The lantern room: the great lamp, the telescope, the crank, the barrel, the stairs. ----

const LANTERN_HOTSPOTS = [
  hotspot('stairs', 'Stairs Down', SCENE_LANTERN, { x: 50, y: 320, w: 120, h: 280 }, 110, {
    examine(state) {
      narrate(state, 'The stairs wind down to the cottage, where Barnaby keeps watch.');
      return 0;
    },
    click(state) {
      state.scene = SCENE_COTTAGE;
      state.milo.x = 1200;
      state.milo.targetX = 1200;
      state.milo.facing = -1;
      narrate(state, 'Back down to the warm cottage.');
      return 0;
    },
  }),
  hotspot('lamp', 'The Great Lamp', SCENE_LANTERN, { x: 540, y: 140, w: 200, h: 340 }, 640, {
    examine(state) {
      const f = state.flags;
      if (f.lampLit) narrate(state, 'The great lamp burns bright, and its beam sweeps the storm like a slow, sure hand.');
      else if (f.lampOiled) narrate(state, 'The wick glistens with oil. One match, and the night will have a lighthouse again.');
      else narrate(state, 'The great lamp. Its wick is dry as bone, and the glass is cold. It needs oil first — then fire.');
      return 0;
    },
    click(state) {
      const f = state.flags;
      if (f.lampLit) {
        narrate(state, 'It burns. It burns!');
        return 0;
      }
      if (!f.lampOiled) {
        narrate(state, 'The wick is dry. Pour in the oil first.');
        return EVENT_ERROR;
      }
      narrate(state, 'The wick is oiled and waiting. Strike a match against it.');
      return EVENT_ERROR;
    },
    use(state, item) {
      const f = state.flags;
      if (f.lampLit) return 0;
      if (item === ITEM_OIL) {
        if (f.lampOiled) {
          narrate(state, 'The lamp is oiled already.');
          return EVENT_ERROR;
        }
        f.lampOiled = true;
        takeItem(state, ITEM_OIL);
        say(state, [{ speaker: 'Milo', text: 'Oil in the lamp. The wick drinks it up, dark and ready.' }]);
        refreshObjective(state);
        return EVENT_SUCCESS;
      }
      if (item === ITEM_MATCHES) {
        if (!f.lampOiled) {
          say(state, [
            { speaker: 'Milo', text: 'The match flares — and dies. The wick is bone dry. It needs oil first.' },
          ]);
          return EVENT_ERROR;
        }
        f.lampLit = true;
        state.wonAt = state.elapsed;
        state.screen = 'ending';
        refreshObjective(state);
        return EVENT_WIN;
      }
      narrate(state, 'That will not light the lamp.');
      return EVENT_ERROR;
    },
  }),
  hotspot('telescope', 'Brass Telescope', SCENE_LANTERN, { x: 1020, y: 330, w: 180, h: 120 }, 1100, {
    examine(state) {
      narrate(state, 'A brass telescope, polished by generations of keepers.');
      return 0;
    },
    click(state) {
      state.flags.lookedThroughTelescope = true;
      if (state.flags.lampLit) {
        say(state, [{ speaker: 'Milo', text: 'Through the glass — the Gull! Her lanterns answer ours, three blinks. She sees the light. She is coming home.' }]);
      } else {
        say(state, [{ speaker: 'Milo', text: 'Through the glass — the Gull, riding out the storm, her lamps dark. She is waiting for our light.' }]);
      }
      return EVENT_TALK;
    },
  }),
  hotspot('crank', 'Lens Crank', SCENE_LANTERN, { x: 300, y: 420, w: 120, h: 180 }, 360, {
    examine(state) {
      narrate(state, 'The crank that turns the great lens. It groans, but it still turns.');
      return 0;
    },
    click(state) {
      state.flags.crankTurned = true;
      if (state.flags.lampLit) {
        narrate(state, 'The lens turns, and the beam sweeps the sea — slow, sure, alive.');
        return EVENT_SUCCESS;
      }
      narrate(state, 'The lens turns with a groan. It will mean nothing until the lamp burns.');
      return 0;
    },
  }),
  hotspot('barrel', 'Oil Barrel', SCENE_LANTERN, { x: 830, y: 450, w: 110, h: 150 }, 885, {
    examine(state) {
      narrate(state, hasItem(state, ITEM_OIL) || state.flags.lampOiled ? 'The barrel is empty now. The last of the oil is in the lamp — or in your can.' : 'An oil barrel. Empty — the last can is downstairs in the chest.');
      return 0;
    },
  }),
];

export const ALL_HOTSPOTS = [...COTTAGE_HOTSPOTS, ...LANTERN_HOTSPOTS];

/** The hotspots of the scene the player is in, in draw order (left to right). */
export function hotspotsForScene(scene) {
  return ALL_HOTSPOTS.filter((h) => h.scene === scene);
}

/** The hotspot whose rectangle holds (x, y) in logical coordinates, or null. */
export function hotspotAt(state, x, y) {
  for (const h of hotspotsForScene(state.scene)) {
    const r = h.rect;
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return h;
  }
  return null;
}

/** A hotspot is interactive right now (its click or use would do something new). */
export function hotspotActive(state, h) {
  if (h.id === 'rug') return !state.flags.keyFound;
  if (h.id === 'chest') return !state.flags.chestOpen;
  if (h.id === 'armchair') return !state.flags.spectaclesFound;
  if (h.id === 'owl') return true;
  return true;
}

/**
 * Run what a hotspot does when Milo reaches it. `itemId` is the selected inventory item,
 * or null for a plain click. Returns an EVENT_* bitmask for sound and feedback.
 */
export function interact(state, hotspotId, itemId) {
  const h = ALL_HOTSPOTS.find((spot) => spot.id === hotspotId);
  if (!h) return 0;
  if (itemId && h.use) return h.use(state, itemId);
  if (h.click) return h.click(state);
  if (h.examine) return h.examine(state);
  return 0;
}

/** Right-click (or Shift-click) examines a hotspot from where Milo stands. */
export function examineHotspot(state, hotspotId) {
  const h = ALL_HOTSPOTS.find((spot) => spot.id === hotspotId);
  if (!h || !h.examine) return 0;
  return h.examine(state);
}

/** One fixed step: walk Milo toward his target, then fire a pending action on arrival. */
export function stepWorld(state, dt) {
  const milo = state.milo;
  const dx = milo.targetX - milo.x;
  if (Math.abs(dx) > 4) {
    const move = Math.sign(dx) * Math.min(Math.abs(dx), WALK_SPEED * dt);
    milo.x += move;
    milo.facing = Math.sign(dx);
    milo.walking = true;
    milo.bob += dt * 11;
  } else {
    milo.x = milo.targetX;
    milo.walking = false;
    if (state.pending) {
      const pending = state.pending;
      state.pending = null;
      return interact(state, pending.hotspotId, pending.itemId);
    }
  }
  return 0;
}

/** Is (x, y) on the walkable floor of the current scene? */
export function onFloor(x, y) {
  return y >= FIELD.groundY - 90 && y <= FIELD.height && x >= 30 && x <= FIELD.width - 30;
}
