// The screenshot scenes behind ?shot=cover|dialogue|lantern|ending. Each one stages a real
// game state — the same state a player reaches by playing — then paints it twice and sets
// window.__shotReady, so a screenshot is a true render of the game's own code and the same
// shot always shows the same frame. The cover stages the cottage with Milo, three glowing
// hotspots, Barnaby speaking, and two items in the inventory.

import { ITEM_KEY, ITEM_MATCHES, ITEM_OIL, ITEM_SPECTACLES, SCENE_LANTERN, createGameState } from './state.js';
import { owlCoverLine } from './dialogue.js';
import { SCREEN_ENDING, SCREEN_PLAY } from './render.js';

/**
 * Set `state` to the named scene and return the screen to draw over it.
 * Any other name stages the cover.
 */
export function stageShot(name) {
  const state = createGameState();
  state.screen = 'play';
  if (name === 'dialogue') {
    // Milo has just returned Barnaby's spectacles; the owl hands over his matches.
    state.flags.keyFound = true;
    state.flags.chestOpen = true;
    state.flags.spectaclesFound = true;
    state.flags.owlHelped = true;
    state.flags.matchesGot = true;
    state.flags.metOwl = true;
    state.inventory = [ITEM_OIL, ITEM_MATCHES];
    state.milo.x = 940;
    state.milo.targetX = 940;
    state.milo.facing = -1;
    state.dialogue = [
      { speaker: 'Barnaby', text: 'You brought them back, just as you did when you were small. A keeper keeps his promises. Take my matches, lad.' },
    ];
    state.dialogueShown = 999;
    state.dialogueDone = true;
    state.objective = 'Take the oil and the matches up to the lamp.';
    return { state, screen: SCREEN_PLAY };
  }
  if (name === 'lantern') {
    // Up in the lamp room, the lamp oiled and waiting for a match.
    state.scene = SCENE_LANTERN;
    state.flags.keyFound = true;
    state.flags.chestOpen = true;
    state.flags.spectaclesFound = true;
    state.flags.owlHelped = true;
    state.flags.matchesGot = true;
    state.flags.metOwl = true;
    state.flags.lampOiled = true;
    state.inventory = [ITEM_MATCHES];
    state.milo.x = 420;
    state.milo.targetX = 420;
    state.milo.facing = 1;
    state.objective = 'Strike a match. Light the lamp!';
    state.narration = 'The wick glistens with oil. One match will do it.';
    state.narrationUntil = 999;
    return { state, screen: SCREEN_PLAY };
  }
  if (name === 'ending') {
    // The lamp is lit; the beam sweeps and the Gull answers.
    state.scene = SCENE_LANTERN;
    state.flags.keyFound = true;
    state.flags.chestOpen = true;
    state.flags.owlHelped = true;
    state.flags.matchesGot = true;
    state.flags.lampLit = true;
    state.flags.lampOiled = true;
    state.flags.lookedThroughTelescope = true;
    state.wonAt = 247;
    state.clicks = 31;
    state.screen = 'ending';
    state.objective = 'The light is lit. The Gull is safe.';
    return { state, screen: SCREEN_ENDING };
  }
  // cover: the cottage at first meeting — key and oil already found, Barnaby speaking,
  // hotspots glowing, two items in the inventory.
  state.flags.keyFound = true;
  state.flags.chestOpen = true;
  state.flags.metOwl = true;
  state.inventory = [ITEM_KEY, ITEM_OIL];
  state.milo.x = 940;
  state.milo.targetX = 940;
  state.milo.facing = -1;
  state.dialogue = owlCoverLine();
  state.dialogueShown = 999;
  state.dialogueDone = true;
  state.objective = 'Light the lamp before the storm swallows the ship.';
  return { state, screen: SCREEN_PLAY };
}
