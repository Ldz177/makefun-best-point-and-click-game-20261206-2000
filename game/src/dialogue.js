// Dialogue: the queue, the typewriter, and every line Barnaby the owl speaks. Barnaby
// remembers what the player has done — his lines change with the flags in state, so a
// scene is worth re-reading after each step of the story.

/** Seconds per typed character; a click finishes the line at once. */
export const TYPE_SPEED = 0.028;

/** Queue lines [{ speaker, text }] in the dialogue box. */
export function say(state, lines) {
  state.dialogue.push(...lines);
  state.dialogueShown = 0;
  state.dialogueDone = false;
}

/** True while a dialogue line is on screen. */
export function dialogueOpen(state) {
  return state.dialogue.length > 0;
}

/**
 * Advance the typewriter by dt seconds. Returns true when a line has just finished typing.
 */
export function updateDialogue(state, dt) {
  if (state.dialogue.length === 0) return false;
  const line = state.dialogue[0];
  if (state.dialogueDone) return false;
  state.dialogueShown += dt / TYPE_SPEED;
  if (state.dialogueShown >= line.text.length) {
    state.dialogueShown = line.text.length;
    state.dialogueDone = true;
    return true;
  }
  return false;
}

/**
 * A click while dialogue is open: finish the typing line, or move to the next line.
 * Returns true when the click was consumed by the dialogue box.
 */
export function advanceDialogue(state) {
  if (state.dialogue.length === 0) return false;
  const line = state.dialogue[0];
  if (!state.dialogueDone) {
    state.dialogueShown = line.text.length;
    state.dialogueDone = true;
    return true;
  }
  state.dialogue.shift();
  state.dialogueShown = 0;
  state.dialogueDone = false;
  return true;
}

/** The line currently showing, with how much of it the typewriter has revealed. */
export function currentLine(state) {
  if (state.dialogue.length === 0) return null;
  const line = state.dialogue[0];
  return { speaker: line.speaker, text: line.text.slice(0, Math.floor(state.dialogueShown)) };
}

// ---- Barnaby's lines: one set per memory, so he answers differently each time. ----

/** Talking to Barnaby: he greets a stranger, then a friend, then a keeper he trusts. */
export function owlGreetingLines(state) {
  const f = state.flags;
  if (f.owlHelped) {
    return [
      { speaker: 'Barnaby', text: 'There she burns in my mind already, boy. Light it, Milo. The Gull is out there in the storm.' },
    ];
  }
  if (f.spectaclesFound) {
    return [
      { speaker: 'Barnaby', text: 'Those spectacles in your hand... are they mine? My eyes have been foggy for a whole winter.' },
      { speaker: 'Milo', text: 'Found them in the armchair, old friend. Here — try them on.' },
    ];
  }
  if (f.metOwl) {
    if (f.chestOpen) return [{ speaker: 'Barnaby', text: 'Oil in your hand and no fire to light it with? Matches, boy. I keep mine close — but my eyes are too weak to find them myself.' }];
    return [{ speaker: 'Barnaby', text: 'Still here, Milo? The lamp will not light itself, and neither will I find my spectacles by sitting.' }];
  }
  return [
    { speaker: 'Barnaby', text: 'Who goes there? ... Milo? Is that you, boy? My eyes are not what they were.' },
    { speaker: 'Milo', text: 'It is me, Barnaby. The storm is coming, and the lamp is dark. I need fire.' },
    { speaker: 'Barnaby', text: 'Fire, he says. I have matches, but I cannot see my own feet. Find my spectacles first, and we shall talk.' },
  ];
}

/** Giving Barnaby his spectacles back: the moment he remembers the player. */
export function owlHelpedLines() {
  return [
    { speaker: 'Barnaby', text: 'Ah! The world comes back! The rug, the chest, your mother’s face — I can see them all again.' },
    { speaker: 'Barnaby', text: 'You brought them back, just as you did when you were small. A keeper keeps his promises. Take my matches, lad.' },
    { speaker: 'Milo', text: 'Thank you, old friend. I will light the lamp — for you, and for the Gull.' },
  ];
}

/** The cover shot's line: Barnaby meeting Milo for the first time tonight. */
export function owlCoverLine() {
  return [{ speaker: 'Barnaby', text: 'Who goes there? ... Milo? Is that you, boy? My eyes are not what they were.' }];
}
