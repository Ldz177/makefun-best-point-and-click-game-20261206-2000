// The game's state, with no drawing and no browser in it: where Milo is, what he carries,
// what the player has already done (the flags Barnaby the owl remembers), which scene is
// showing, and the dialogue queue. Everything the world and the renderer read lives here.

export const SCENE_COTTAGE = 'cottage';
export const SCENE_LANTERN = 'lantern';

export const ITEM_KEY = 'brass-key';
export const ITEM_OIL = 'oil-can';
export const ITEM_SPECTACLES = 'spectacles';
export const ITEM_MATCHES = 'matches';

export const ITEM_NAMES = {
  [ITEM_KEY]: 'Brass Key',
  [ITEM_OIL]: 'Oil Can',
  [ITEM_SPECTACLES]: 'Spectacles',
  [ITEM_MATCHES]: 'Matches',
};

/** A fresh state: a new game, or the state a screenshot scene stages from. */
export function createGameState() {
  return {
    scene: SCENE_COTTAGE,
    screen: 'title', // title | play | ending
    milo: {
      x: 640,
      y: 600,
      targetX: 640,
      facing: -1, // -1 left, 1 right
      walking: false,
      bob: 0, // walk-cycle phase
    },
    inventory: [],
    selectedItem: null,
    // What the player has done. Barnaby reads these to remember the player.
    flags: {
      metOwl: false,
      keyFound: false,
      chestOpen: false,
      spectaclesFound: false,
      owlHelped: false,
      matchesGot: false,
      lampOiled: false,
      lampLit: false,
      lookedThroughTelescope: false,
      crankTurned: false,
    },
    // The action Milo is walking toward: { hotspotId, itemId } or null.
    pending: null,
    // Dialogue queue: [{ speaker, text }]; the box shows the first line, typed out.
    dialogue: [],
    dialogueShown: 0, // characters of the current line revealed by the typewriter
    dialogueDone: false,
    narration: '', // one-line narration shown under the objective, fades with time
    narrationUntil: 0,
    objective: 'Light the lamp before the storm swallows the ship.',
    elapsed: 0, // seconds of play (not counting the title screen)
    clicks: 0,
    wonAt: 0,
    beamAngle: 0, // ending-screen lamp beam sweep
    hoverHotspot: null, // hotspot id under the pointer, or null
    hoverX: 0,
    hoverY: 0,
    muted: false,
  };
}

/** True when the player already carries the item. */
export function hasItem(state, item) {
  return state.inventory.includes(item);
}

/** Give the player an item (once) and announce it as narration. */
export function giveItem(state, item) {
  if (!hasItem(state, item)) state.inventory.push(item);
  state.narration = `Picked up: ${ITEM_NAMES[item]}.`;
  state.narrationUntil = state.elapsed + 4;
}

/** Take an item away (it was used up). */
export function takeItem(state, item) {
  const index = state.inventory.indexOf(item);
  if (index !== -1) state.inventory.splice(index, 1);
  if (state.selectedItem === item) state.selectedItem = null;
}

/** The objective line follows the story: it always names the next thing to do. */
export function refreshObjective(state) {
  const f = state.flags;
  if (f.lampLit) state.objective = 'The light is lit. The Gull is safe.';
  else if (f.lampOiled) state.objective = 'Strike a match. Light the lamp!';
  else if (f.matchesGot) state.objective = 'Take the oil and the matches up to the lamp.';
  else if (f.owlHelped) state.objective = 'Barnaby gave you his matches. Now the lamp needs oil.';
  else if (f.chestOpen) state.objective = 'The lamp needs oil — and fire. Barnaby may know where the matches are.';
  else if (f.keyFound) state.objective = 'The chest is locked. The key should fit it.';
  else state.objective = 'Light the lamp before the storm swallows the ship.';
}
