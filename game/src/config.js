// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// The art direction is a dusky storybook palette: deep indigo storm light outside, warm
// amber lamplight inside, hand-painted wood and stone.

export const FIELD = { width: 1280, height: 720, groundY: 600 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Milo walks at this speed in logical pixels per second. */
export const WALK_SPEED = 340;

/** Where the dialogue box sits (above the inventory strip). Narrow on purpose: the
 * right-hand side of the scene — Milo and the chest — stays visible while talking. */
export const DIALOGUE = { x: 40, y: 492, width: 760, height: 140 };

/** Where the inventory strip sits, at the bottom of the screen. */
export const INVENTORY = { x: 16, y: 644, slot: 64, gap: 10, height: 68 };

export const PALETTE = {
  backdrop: '#0d0f1a',
  cottageWall: '#4a3423',
  cottageWallDark: '#3a2818',
  cottageFloor: '#5d4128',
  cottageFloorDark: '#4a3320',
  stone: '#6b6f7d',
  stoneDark: '#54586a',
  skyStorm: '#2c3550',
  skyStormLight: '#46587e',
  sea: '#22344f',
  wood: '#7a5230',
  woodDark: '#5e3d22',
  brass: '#d9a441',
  brassLight: '#f2c94c',
  lampGlow: '#ffbf47',
  lampHot: '#ffe9a8',
  text: '#f4ead8',
  muted: '#b9ac93',
  dialogueBg: '#1d150c',
  dialogueBorder: '#8a6a3b',
  panel: '#241a10',
  hotspot: '#ffd76a',
  miloCloak: '#2e4a6b',
  miloCloakDark: '#223852',
  miloSkin: '#e8b98a',
  miloScarf: '#c4552d',
  owlBrown: '#8a6b42',
  owlCream: '#e8dcc0',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best (fastest) finish is kept between visits (this browser only). */
export const BEST_KEY = 'the-last-light.best-seconds';
