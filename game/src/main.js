// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps, and the renderer paints what is there. The game moves between three screens:
// title, play and ending. Clicks mean what a point & click game means: click a thing to
// walk to it and use it, click the floor to walk there, click an inventory item and then
// a thing to use the item on it, right-click a thing to look at it.
//
// ?shot=cover|dialogue|lantern|ending stages that scene instead of running the loop,
// paints it twice and sets window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createGameState, hasItem } from './state.js';
import { advanceDialogue, dialogueOpen, updateDialogue } from './dialogue.js';
import { EVENT_ERROR, EVENT_PICKUP, EVENT_SUCCESS, EVENT_TALK, EVENT_UNLOCK, EVENT_WIN, examineHotspot, hotspotAt, stepWorld } from './world.js';
import { CLICK_RIGHT, classifyClick, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_ENDING, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best time then lasts this visit only.
  }
}

function runShot(name) {
  const { state, screen } = stageShot(name);
  // Paint many frames before signalling readiness: the lamp beam sweeps, the rain falls
  // and the Gull's answering lights blink into view, as they do in live play.
  let painted = 0;
  function paint() {
    renderer.draw(state, screen, 0, true);
    painted += 1;
    if (painted < 100) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.view);
  const state = createGameState();
  // A read-only window into the live state, for playtesting and debugging only.
  window.__debug = {
    state,
    get screen() {
      return screen;
    },
  };
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let stepSoundAt = 0;

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function playEvents(events) {
    if (events & EVENT_WIN) audio.win();
    else if (events & EVENT_SUCCESS) audio.success();
    else if (events & EVENT_UNLOCK) audio.unlockSound();
    else if (events & EVENT_PICKUP) audio.pickup();
    else if (events & EVENT_TALK) audio.talk();
    else if (events & EVENT_ERROR) audio.error();
  }

  function startGame() {
    const fresh = createGameState();
    Object.assign(state, fresh);
    state.screen = 'play';
    screen = SCREEN_PLAY;
    accumulator = 0;
    announce('Playing. Light the lamp before the storm swallows the ship.');
  }

  function endGame() {
    screen = SCREEN_ENDING;
    state.screen = 'ending';
    const seconds = Math.round(state.wonAt);
    if (best === 0 || seconds < best) {
      best = seconds;
      saveBest(best);
    }
    announce(`The light is lit. Finished in ${seconds} seconds.`);
  }

  /** Walk Milo to a hotspot, then do the action when he arrives. */
  function goToHotspot(hotspot, itemId) {
    state.milo.targetX = hotspot.walkX;
    state.pending = { hotspotId: hotspot.id, itemId: itemId ?? null };
    audio.click();
  }

  function handleClick(click) {
    state.clicks += 1;
    audio.unlock();
    if (screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screen === SCREEN_ENDING) {
      startGame();
      return;
    }
    if (dialogueOpen(state)) {
      advanceDialogue(state);
      audio.talk();
      return;
    }
    const action = classifyClick(state, click.x, click.y);
    if (action.kind === 'inventory') {
      const item = state.inventory[action.slot];
      if (!item) return;
      state.selectedItem = state.selectedItem === item ? null : item;
      audio.click();
      return;
    }
    if (action.kind === 'hotspot') {
      if (click.button === CLICK_RIGHT) {
        examineHotspot(state, action.hotspot.id);
        audio.click();
        return;
      }
      if (state.selectedItem) {
        const item = state.selectedItem;
        goToHotspot(action.hotspot, item);
        return;
      }
      goToHotspot(action.hotspot, null);
      return;
    }
    // Clicked the floor: just walk there, dropping any pending action.
    state.pending = null;
    state.milo.targetX = action.x;
    audio.step();
  }

  function handleKeys() {
    for (const code of input.takeKeys()) {
      if (code === 'KeyM') {
        state.muted = !state.muted;
        audio.setMuted(state.muted);
        announce(state.muted ? 'Muted.' : 'Sound on.');
      } else if (code === 'Escape') {
        if (state.selectedItem) state.selectedItem = null;
        else if (dialogueOpen(state)) advanceDialogue(state);
      } else if ((code === 'Space' || code === 'Enter')) {
        if (screen === SCREEN_TITLE || screen === SCREEN_ENDING) startGame();
        else if (dialogueOpen(state)) advanceDialogue(state);
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    // Hover: the cursor and the name tag follow the pointer.
    const hover = input.hover();
    if (screen === SCREEN_PLAY && !dialogueOpen(state)) {
      const h = hover.x >= 0 ? hotspotAt(state, hover.x, hover.y) : null;
      state.hoverHotspot = h ? h.id : null;
      state.hoverX = hover.x;
      state.hoverY = hover.y;
      canvas.style.cursor = h ? 'pointer' : 'default';
    } else {
      state.hoverHotspot = null;
      canvas.style.cursor = screen === SCREEN_TITLE || screen === SCREEN_ENDING ? 'pointer' : 'default';
    }

    handleKeys();
    for (const click of input.takeClicks()) handleClick(click);

    if (screen === SCREEN_PLAY) {
      state.elapsed += Math.min(accumulator, MAX_FRAME);
      while (accumulator >= STEP) {
        updateDialogue(state, STEP);
        const events = stepWorld(state, STEP);
        playEvents(events);
        if (events & EVENT_WIN) endGame();
        if (state.milo.walking && state.elapsed - stepSoundAt > 0.32) {
          stepSoundAt = state.elapsed;
          audio.step();
        }
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(state, screen, best, false);
  }

  // Leaving the tab pauses nothing (the game waits for clicks), but the wind stops
  // complaining: the loop simply keeps drawing the same frame.
  announce('The Last Light. Click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
