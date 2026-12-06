// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred. Every picture is drawn by hand with
// canvas shapes — no image files, no network. Hotspots pulse gently so they look usable,
// and the hovered one glows gold with its name beside the pointer.

import { DIALOGUE, FIELD, FONT, FONT_UI, INVENTORY, PALETTE } from './config.js';
import { ITEM_KEY, ITEM_MATCHES, ITEM_OIL, ITEM_SPECTACLES, ITEM_NAMES, SCENE_COTTAGE, SCENE_LANTERN } from './state.js';
import { currentLine } from './dialogue.js';
import { hotspotsForScene, hotspotActive } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_ENDING = 'ending';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  let pulse = 0; // seconds, drives the hotspot shimmer

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, font) {
    const key = `${size}|${font ?? FONT}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font ?? FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align ?? 'left';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function ellipse(cx, cy, rx, ry) {
    context.beginPath();
    context.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    context.fill();
  }

  // ---- scenery pieces, each a small hand-painted drawing ----

  function drawStormWindow(x, y, w, h, rainT) {
    context.fillStyle = '#2a2118';
    context.fillRect(x - 8, y - 8, w + 16, h + 16);
    const grad = context.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, PALETTE.skyStormLight);
    grad.addColorStop(1, PALETTE.skyStorm);
    context.fillStyle = grad;
    context.fillRect(x, y, w, h);
    // rain streaks, drifting with time
    context.strokeStyle = 'rgba(200, 215, 240, 0.55)';
    context.lineWidth = 2;
    for (let i = 0; i < 14; i += 1) {
      const rx = x + ((i * 37 + rainT * 90) % w);
      const ry = y + ((i * 53 + rainT * 160) % h);
      context.beginPath();
      context.moveTo(rx, ry);
      context.lineTo(rx - 5, ry + 16);
      context.stroke();
    }
    // the Gull, a small dark ship on the horizon
    context.fillStyle = '#141a28';
    context.fillRect(x + w * 0.55, y + h * 0.72, w * 0.3, 7);
    context.fillRect(x + w * 0.66, y + h * 0.55, 4, h * 0.18);
    // window cross
    context.fillStyle = '#2a2118';
    context.fillRect(x + w / 2 - 4, y, 8, h);
    context.fillRect(x, y + h / 2 - 4, w, 8);
  }

  function drawFireplace(state, x, y, w, h) {
    context.fillStyle = PALETTE.stone;
    context.fillRect(x, y, w, h);
    context.fillStyle = PALETTE.stoneDark;
    context.fillRect(x + 14, y + 14, w - 28, 26);
    context.fillStyle = '#1a1210';
    context.fillRect(x + 40, y + 90, w - 80, h - 110);
    if (state.flags.lampLit) {
      // a lit fire after the lamp burns
      const flick = 0.8 + Math.sin(pulse * 7) * 0.2;
      context.fillStyle = `rgba(255, 150, 40, ${0.85 * flick})`;
      context.beginPath();
      context.moveTo(x + w / 2 - 34, y + h - 24);
      context.quadraticCurveTo(x + w / 2 - 10, y + h - 90, x + w / 2, y + h - 70);
      context.quadraticCurveTo(x + w / 2 + 12, y + h - 92, x + w / 2 + 34, y + h - 24);
      context.closePath();
      context.fill();
      context.fillStyle = '#3a2a18';
      context.fillRect(x + w / 2 - 44, y + h - 26, 88, 10);
    } else {
      context.fillStyle = '#2e2a26';
      context.beginPath();
      context.arc(x + w / 2 - 18, y + h - 26, 12, 0, Math.PI * 2);
      context.arc(x + w / 2 + 16, y + h - 26, 14, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = PALETTE.woodDark;
    context.fillRect(x - 10, y - 12, w + 20, 16); // mantel
  }

  function drawRug(state, x, y, w, h) {
    const lifted = !state.flags.keyFound;
    context.fillStyle = '#7d2e2e';
    context.fillRect(x, y, w, h);
    context.fillStyle = '#a34a2e';
    context.fillRect(x + 12, y + 8, w - 24, h - 16);
    context.fillStyle = '#d9a441';
    context.fillRect(x + 24, y + 14, w - 48, 4);
    context.fillRect(x + 24, y + h - 18, w - 48, 4);
    if (lifted) {
      // one corner curled up, hinting at something beneath
      context.fillStyle = '#5e1f1f';
      context.beginPath();
      context.moveTo(x + w - 40, y);
      context.lineTo(x + w, y - 16);
      context.lineTo(x + w, y + 12);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.brassLight;
      context.beginPath();
      context.arc(x + w - 26, y + 8, 5, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawChest(state, x, y, w, h) {
    context.fillStyle = PALETTE.wood;
    roundRect(x, y + 18, w, h - 18, 8);
    context.fill();
    context.fillStyle = PALETTE.woodDark;
    context.beginPath();
    context.ellipse(x + w / 2, y + 22, w / 2, 26, 0, Math.PI, 0);
    context.fill();
    context.fillStyle = '#3a3a3a';
    context.fillRect(x + 8, y + 18, 10, h - 18);
    context.fillRect(x + w - 18, y + 18, 10, h - 18);
    context.fillRect(x, y + h / 2, w, 10);
    if (state.flags.chestOpen) {
      context.fillStyle = '#120c06';
      context.fillRect(x + 20, y + 30, w - 40, 26);
    } else {
      context.fillStyle = PALETTE.brass;
      context.fillRect(x + w / 2 - 12, y + h / 2 - 8, 24, 26);
      context.fillStyle = '#6b4d12';
      context.beginPath();
      context.arc(x + w / 2, y + h / 2 + 2, 4, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawArmchair(state, x, y, w, h) {
    context.fillStyle = '#5e2f2a';
    roundRect(x, y, w, h * 0.55, 18);
    context.fill();
    context.fillStyle = '#6e3833';
    roundRect(x + 10, y + h * 0.5, w - 20, h * 0.42, 12);
    context.fill();
    context.fillStyle = '#4a2320';
    context.fillRect(x, y + h * 0.45, 18, h * 0.4);
    context.fillRect(x + w - 18, y + h * 0.45, 18, h * 0.4);
    if (!state.flags.spectaclesFound) {
      context.fillStyle = 'rgba(242, 201, 76, 0.9)';
      context.beginPath();
      context.arc(x + w / 2 + 18, y + h * 0.62, 4, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawOwl(state, x, y, w, h) {
    // perch branch
    context.strokeStyle = PALETTE.woodDark;
    context.lineWidth = 10;
    context.beginPath();
    context.moveTo(x - 20, y + h - 8);
    context.lineTo(x + w + 20, y + h - 8);
    context.stroke();
    const cx = x + w / 2;
    const cy = y + h / 2 + 10;
    // body
    context.fillStyle = PALETTE.owlBrown;
    ellipse(cx, cy, 34, 46);
    // belly
    context.fillStyle = PALETTE.owlCream;
    ellipse(cx, cy + 12, 22, 30);
    // ear tufts
    context.fillStyle = PALETTE.owlBrown;
    context.beginPath();
    context.moveTo(cx - 26, cy - 36);
    context.lineTo(cx - 34, cy - 58);
    context.lineTo(cx - 12, cy - 42);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(cx + 26, cy - 36);
    context.lineTo(cx + 34, cy - 58);
    context.lineTo(cx + 12, cy - 42);
    context.closePath();
    context.fill();
    // wings
    context.fillStyle = '#6e5334';
    ellipse(cx - 30, cy + 4, 10, 26);
    ellipse(cx + 30, cy + 4, 10, 26);
    // eyes: big, watchful; sleepy when the lamp is lit and the night is won
    const sleepy = state.flags.lampLit;
    context.fillStyle = '#fff';
    context.beginPath();
    context.arc(cx - 13, cy - 22, 11, 0, Math.PI * 2);
    context.arc(cx + 13, cy - 22, 11, 0, Math.PI * 2);
    context.fill();
    if (sleepy) {
      context.strokeStyle = '#2a2118';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(cx - 22, cy - 22);
      context.lineTo(cx - 4, cy - 22);
      context.moveTo(cx + 4, cy - 22);
      context.lineTo(cx + 22, cy - 22);
      context.stroke();
    } else {
      context.fillStyle = '#1a1210';
      context.beginPath();
      context.arc(cx - 13, cy - 22, 5, 0, Math.PI * 2);
      context.arc(cx + 13, cy - 22, 5, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#fff';
      context.beginPath();
      context.arc(cx - 11, cy - 24, 2, 0, Math.PI * 2);
      context.arc(cx + 15, cy - 24, 2, 0, Math.PI * 2);
      context.fill();
    }
    // beak
    context.fillStyle = '#d9a441';
    context.beginPath();
    context.moveTo(cx - 6, cy - 12);
    context.lineTo(cx + 6, cy - 12);
    context.lineTo(cx, cy - 2);
    context.closePath();
    context.fill();
    // spectacles, once Milo returns them
    if (state.flags.owlHelped) {
      context.strokeStyle = '#3a2a12';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(cx - 13, cy - 22, 13, 0, Math.PI * 2);
      context.arc(cx + 13, cy - 22, 13, 0, Math.PI * 2);
      context.moveTo(cx, cy - 22);
      context.lineTo(cx, cy - 22);
      context.stroke();
      context.beginPath();
      context.moveTo(cx - 26, cy - 22);
      context.lineTo(cx - 34, cy - 30);
      context.moveTo(cx + 26, cy - 22);
      context.lineTo(cx + 34, cy - 30);
      context.stroke();
    }
    // feet
    context.strokeStyle = '#d9a441';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(cx - 10, cy + 44);
    context.lineTo(cx - 10, y + h - 8);
    context.moveTo(cx + 10, cy + 44);
    context.lineTo(cx + 10, y + h - 8);
    context.stroke();
  }

  function drawDoor(x, y, w, h, label) {
    context.fillStyle = PALETTE.woodDark;
    roundRect(x, y, w, h, 10);
    context.fill();
    context.fillStyle = PALETTE.wood;
    roundRect(x + 10, y + 10, w - 20, h - 20, 6);
    context.fill();
    context.strokeStyle = PALETTE.woodDark;
    context.lineWidth = 3;
    for (let i = 1; i < 4; i += 1) {
      context.beginPath();
      context.moveTo(x + 10, y + (h * i) / 4);
      context.lineTo(x + w - 10, y + (h * i) / 4);
      context.stroke();
    }
    context.fillStyle = PALETTE.brass;
    context.beginPath();
    context.arc(x + w - 24, y + h / 2, 7, 0, Math.PI * 2);
    context.fill();
    if (label) text(label, x + w / 2, y - 14, 18, PALETTE.muted, 'center', FONT_UI);
  }

  // ---- the lantern room ----

  function drawGreatLamp(state, x, y, w, h) {
    const cx = x + w / 2;
    // stone pedestal
    context.fillStyle = PALETTE.stone;
    context.fillRect(x + 30, y + h - 60, w - 60, 60);
    context.fillStyle = PALETTE.stoneDark;
    context.fillRect(x + 30, y + h - 60, w - 60, 10);
    // brass base
    context.fillStyle = PALETTE.brass;
    context.fillRect(x + 50, y + h - 110, w - 100, 52);
    // glass dome
    const glass = context.createLinearGradient(x, y, x + w, y);
    glass.addColorStop(0, 'rgba(180, 210, 235, 0.35)');
    glass.addColorStop(0.5, 'rgba(220, 235, 250, 0.55)');
    glass.addColorStop(1, 'rgba(180, 210, 235, 0.35)');
    context.fillStyle = glass;
    context.beginPath();
    context.arc(cx, y + h - 110, w / 2 - 10, Math.PI, 0);
    context.closePath();
    context.fill();
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 5;
    context.beginPath();
    context.arc(cx, y + h - 110, w / 2 - 10, Math.PI, 0);
    context.stroke();
    // flame
    if (state.flags.lampLit) {
      const flick = 0.85 + Math.sin(pulse * 9) * 0.15;
      const glow = context.createRadialGradient(cx, y + h - 170, 10, cx, y + h - 170, 260);
      glow.addColorStop(0, `rgba(255, 220, 130, ${0.55 * flick})`);
      glow.addColorStop(1, 'rgba(255, 190, 70, 0)');
      context.fillStyle = glow;
      context.fillRect(cx - 260, y + h - 430, 520, 520);
      context.fillStyle = PALETTE.lampHot;
      context.beginPath();
      context.moveTo(cx - 14, y + h - 150);
      context.quadraticCurveTo(cx - 18, y + h - 188, cx, y + h - 196);
      context.quadraticCurveTo(cx + 18, y + h - 188, cx + 14, y + h - 150);
      context.closePath();
      context.fill();
      context.fillStyle = '#ff9a2e';
      context.beginPath();
      context.moveTo(cx - 7, y + h - 150);
      context.quadraticCurveTo(cx - 9, y + h - 176, cx, y + h - 182);
      context.quadraticCurveTo(cx + 9, y + h - 176, cx + 7, y + h - 150);
      context.closePath();
      context.fill();
    } else if (state.flags.lampOiled) {
      // a faint oiled sheen on the wick
      context.fillStyle = 'rgba(217, 164, 65, 0.8)';
      context.fillRect(cx - 4, y + h - 170, 8, 24);
    } else {
      context.fillStyle = '#4a4038';
      context.fillRect(cx - 4, y + h - 170, 8, 24);
    }
  }

  function drawTelescope(x, y, w, h) {
    context.fillStyle = '#3a2f22';
    context.fillRect(x + 20, y + h - 14, 12, 14);
    context.fillRect(x + w - 32, y + h - 14, 12, 14);
    context.save();
    context.translate(x + w / 2, y + h / 2);
    context.rotate(-0.35);
    context.fillStyle = PALETTE.brass;
    context.fillRect(-w / 2, -14, w * 0.55, 28);
    context.fillStyle = '#8a6a2a';
    context.fillRect(-w / 2 + w * 0.55, -18, w * 0.3, 36);
    context.fillStyle = '#1a2a44';
    context.beginPath();
    context.arc(w / 2 - 6, 0, 18, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawCrank(state, x, y, w, h) {
    context.fillStyle = PALETTE.stoneDark;
    context.fillRect(x + w / 2 - 8, y + 40, 16, h - 40);
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 8;
    context.beginPath();
    context.arc(x + w / 2, y + 40, 26, 0, Math.PI * 2);
    context.stroke();
    const angle = state.flags.crankTurned ? pulse * 0.8 : 0.6;
    context.beginPath();
    context.moveTo(x + w / 2, y + 40);
    context.lineTo(x + w / 2 + Math.cos(angle) * 26, y + 40 + Math.sin(angle) * 26);
    context.stroke();
    context.fillStyle = PALETTE.brass;
    context.beginPath();
    context.arc(x + w / 2 + Math.cos(angle) * 26, y + 40 + Math.sin(angle) * 26, 8, 0, Math.PI * 2);
    context.fill();
  }

  function drawBarrel(x, y, w, h) {
    context.fillStyle = PALETTE.wood;
    roundRect(x, y, w, h, 10);
    context.fill();
    context.fillStyle = '#3a3a3a';
    context.fillRect(x, y + 22, w, 8);
    context.fillRect(x, y + h - 30, w, 8);
    context.fillStyle = PALETTE.woodDark;
    context.beginPath();
    context.ellipse(x + w / 2, y + 6, w / 2, 8, 0, 0, Math.PI * 2);
    context.fill();
  }

  // ---- Milo, the young keeper ----

  function drawMilo(state) {
    const m = state.milo;
    const feetY = FIELD.groundY;
    const bob = m.walking ? Math.abs(Math.sin(m.bob)) * 4 : 0;
    const legSwing = m.walking ? Math.sin(m.bob) * 10 : 0;
    const cx = m.x;
    const top = feetY - 96 + bob;
    context.save();
    context.translate(cx, 0);
    context.scale(m.facing, 1);
    // soft shadow
    context.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ellipse(0, feetY + 2, 26, 6);
    // legs
    context.strokeStyle = '#2a2118';
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(-4, feetY - 34);
    context.lineTo(-4 + legSwing, feetY);
    context.moveTo(6, feetY - 34);
    context.lineTo(6 - legSwing, feetY);
    context.stroke();
    // cloak
    context.fillStyle = PALETTE.miloCloak;
    context.beginPath();
    context.moveTo(-16, top + 34);
    context.quadraticCurveTo(-22, feetY - 26, -14, feetY - 30);
    context.lineTo(16, feetY - 30);
    context.quadraticCurveTo(22, feetY - 26, 16, top + 34);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.miloCloakDark;
    context.fillRect(-16, top + 34, 32, 6);
    // scarf
    context.fillStyle = PALETTE.miloScarf;
    context.fillRect(-12, top + 30, 24, 9);
    context.fillRect(6, top + 38, 7, 16);
    // head
    context.fillStyle = PALETTE.miloSkin;
    context.beginPath();
    context.arc(0, top + 16, 13, 0, Math.PI * 2);
    context.fill();
    // hair
    context.fillStyle = '#3a2a18';
    context.beginPath();
    context.arc(0, top + 12, 13, Math.PI, 0);
    context.fill();
    // keeper's hat
    context.fillStyle = '#223852';
    context.beginPath();
    context.ellipse(0, top + 6, 22, 5, 0, 0, Math.PI * 2);
    context.fill();
    context.fillRect(-11, top - 8, 22, 14);
    context.fillStyle = PALETTE.brass;
    context.fillRect(-11, top + 2, 22, 3);
    // arm reaching forward when walking
    context.strokeStyle = PALETTE.miloCloak;
    context.lineWidth = 6;
    context.beginPath();
    context.moveTo(8, top + 44);
    context.lineTo(16 + (m.walking ? legSwing * 0.5 : 0), top + 56);
    context.stroke();
    context.restore();
  }

  // ---- item icons for the inventory strip ----

  function drawItemIcon(item, x, y, size) {
    const s = size;
    context.save();
    context.translate(x, y);
    if (item === ITEM_KEY) {
      context.strokeStyle = PALETTE.brassLight;
      context.lineWidth = 5;
      context.beginPath();
      context.arc(0, -s * 0.22, s * 0.2, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.moveTo(0, -s * 0.02);
      context.lineTo(0, s * 0.32);
      context.moveTo(0, s * 0.18);
      context.lineTo(s * 0.14, s * 0.18);
      context.moveTo(0, s * 0.3);
      context.lineTo(s * 0.14, s * 0.3);
      context.stroke();
    } else if (item === ITEM_OIL) {
      context.fillStyle = '#5e6b7d';
      roundRect(-s * 0.26, -s * 0.1, s * 0.52, s * 0.42, 6);
      context.fill();
      context.fillStyle = '#3a4556';
      context.fillRect(-s * 0.26, -s * 0.1, s * 0.52, 8);
      context.strokeStyle = PALETTE.brassLight;
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(s * 0.2, -s * 0.08);
      context.quadraticCurveTo(s * 0.36, -s * 0.2, s * 0.3, -s * 0.34);
      context.stroke();
      context.fillStyle = PALETTE.brassLight;
      context.fillRect(-s * 0.06, -s * 0.3, s * 0.12, s * 0.2);
    } else if (item === ITEM_SPECTACLES) {
      context.strokeStyle = '#d8c9a0';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(-s * 0.16, 0, s * 0.15, 0, Math.PI * 2);
      context.arc(s * 0.16, 0, s * 0.15, 0, Math.PI * 2);
      context.moveTo(-s * 0.01, 0);
      context.lineTo(s * 0.01, 0);
      context.stroke();
      context.beginPath();
      context.moveTo(-s * 0.31, -s * 0.02);
      context.lineTo(-s * 0.38, -s * 0.1);
      context.moveTo(s * 0.31, -s * 0.02);
      context.lineTo(s * 0.38, -s * 0.1);
      context.stroke();
    } else if (item === ITEM_MATCHES) {
      context.fillStyle = '#8a2f23';
      roundRect(-s * 0.2, -s * 0.28, s * 0.4, s * 0.56, 4);
      context.fill();
      context.fillStyle = '#f4ead8';
      context.fillRect(-s * 0.2, -s * 0.28, s * 0.4, s * 0.14);
      context.strokeStyle = '#e8dcc0';
      context.lineWidth = 3;
      for (let i = -1; i <= 1; i += 1) {
        context.beginPath();
        context.moveTo(i * s * 0.1, s * 0.05);
        context.lineTo(i * s * 0.1 + 2, s * 0.22);
        context.stroke();
      }
      context.fillStyle = '#c4552d';
      context.beginPath();
      context.arc(-s * 0.1, s * 0.02, 3, 0, Math.PI * 2);
      context.arc(0, s * 0.02, 3, 0, Math.PI * 2);
      context.arc(s * 0.1, s * 0.02, 3, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  // ---- scenes ----

  function drawCottage(state, showGlow) {
    // walls and floor
    context.fillStyle = PALETTE.cottageWall;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    context.fillStyle = PALETTE.cottageWallDark;
    for (let y = 60; y < FIELD.groundY; y += 80) context.fillRect(0, y, FIELD.width, 3);
    context.fillStyle = PALETTE.cottageFloor;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = PALETTE.cottageFloorDark;
    for (let x = 0; x < FIELD.width; x += 90) context.fillRect(x, FIELD.groundY, 3, FIELD.height - FIELD.groundY);
    // warm lamplight wash from the (unlit) lamp room above, subtle
    const wash = context.createRadialGradient(640, 100, 40, 640, 300, 700);
    wash.addColorStop(0, 'rgba(255, 190, 90, 0.07)');
    wash.addColorStop(1, 'rgba(255, 190, 90, 0)');
    context.fillStyle = wash;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);

    drawStormWindow(60, 80, 170, 170, pulse);
    drawFireplace(state, 40, 330, 220, 270);
    drawRug(state, 820, 565, 240, 45);
    drawOwl(state, 400, 150, 130, 150);
    drawChest(state, 800, 470, 170, 130);
    drawArmchair(state, 1010, 400, 160, 200);
    drawDoor(1170, 300, 100, 300, 'Upstairs');
    drawHotspotGlows(state, showGlow);
    drawMilo(state);
  }

  function drawLantern(state, showGlow) {
    // stone tower walls
    context.fillStyle = PALETTE.stone;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    context.fillStyle = PALETTE.stoneDark;
    let row = 0;
    for (let y = 70; y < FIELD.groundY; y += 90) {
      context.fillRect(0, y, FIELD.width, 4);
      const offset = row % 2 === 0 ? 0 : 55;
      for (let x = 45 + offset; x < FIELD.width; x += 110) {
        context.fillRect(x, y, 4, 90);
      }
      row += 1;
    }
    context.fillStyle = PALETTE.cottageFloor;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    // round windows onto the storm sea
    for (const wx of [180, 1100]) {
      context.fillStyle = '#2a2118';
      context.beginPath();
      context.arc(wx, 130, 62, 0, Math.PI * 2);
      context.fill();
      const sea = context.createLinearGradient(wx, 80, wx, 180);
      sea.addColorStop(0, PALETTE.skyStormLight);
      sea.addColorStop(1, PALETTE.sea);
      context.fillStyle = sea;
      context.beginPath();
      context.arc(wx, 130, 54, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#141a28';
      context.fillRect(wx - 20, 148, 40, 6);
    }
    drawGreatLamp(state, 540, 140, 200, 340);
    drawCrank(state, 300, 420, 120, 180);
    drawBarrel(830, 450, 110, 150);
    drawTelescope(1020, 330, 180, 120);
    drawDoor(50, 320, 120, 280, 'Downstairs');
    drawHotspotGlows(state, showGlow);
    drawMilo(state);
  }

  function drawHotspotGlows(state, showGlow) {
    const spots = hotspotsForScene(state.scene);
    for (const h of spots) {
      const active = hotspotActive(state, h);
      const hovered = state.hoverHotspot === h.id;
      if (!showGlow && !hovered && !active) continue;
      const glow = hovered ? 1 : 0.35 + Math.sin(pulse * 2.4 + h.rect.x) * 0.15;
      const r = h.rect;
      context.save();
      context.strokeStyle = `rgba(255, 215, 106, ${glow})`;
      context.lineWidth = hovered ? 4 : 2.5;
      context.setLineDash([10, 7]);
      context.lineDashOffset = -pulse * 24;
      roundRect(r.x - 6, r.y - 6, r.w + 12, r.h + 12, 12);
      context.stroke();
      context.restore();
      if (hovered) {
        // name tag beside the pointer
        const label = h.name;
        context.font = `15px ${FONT_UI}`;
        const tw = context.measureText(label).width;
        const lx = clamp(state.hoverX + 16, 8, FIELD.width - tw - 28);
        const ly = clamp(state.hoverY - 30, 8, FIELD.height - 34);
        context.fillStyle = 'rgba(20, 14, 8, 0.9)';
        roundRect(lx, ly, tw + 20, 26, 6);
        context.fill();
        context.fillStyle = PALETTE.hotspot;
        context.textAlign = 'left';
        context.fillText(label, lx + 10, ly + 18);
      }
    }
  }

  // ---- HUD: objective, narration, dialogue box, inventory ----

  function drawHud(state) {
    context.textBaseline = 'alphabetic';
    // objective, top centre
    context.fillStyle = 'rgba(13, 15, 26, 0.55)';
    roundRect(240, 8, 800, 30, 8);
    context.fill();
    text(state.objective, 640, 29, 17, PALETTE.text, 'center', FONT_UI);
    // narration, just above the dialogue box
    if (state.narration && state.elapsed < state.narrationUntil) {
      text(state.narration, 640, 478, 18, PALETTE.muted, 'center');
    }
  }

  function drawDialogue(state) {
    const line = currentLine(state);
    if (!line) return;
    const d = DIALOGUE;
    context.fillStyle = PALETTE.dialogueBg;
    roundRect(d.x, d.y, d.width, d.height, 12);
    context.fill();
    context.strokeStyle = PALETTE.dialogueBorder;
    context.lineWidth = 2;
    roundRect(d.x, d.y, d.width, d.height, 12);
    context.stroke();
    const speakerColor = line.speaker === 'Barnaby' ? '#c9a86a' : line.speaker === 'Milo' ? '#7fb2d9' : PALETTE.muted;
    text(line.speaker || '—', d.x + 28, d.y + 36, 20, speakerColor, 'left');
    // wrap the line to the box width
    context.font = `21px ${FONT}`;
    const words = line.text.split(' ');
    const lines = [];
    let current = '';
    for (const word of words) {
      const trial = current ? `${current} ${word}` : word;
      if (context.measureText(trial).width > d.width - 56 && current) {
        lines.push(current);
        current = word;
      } else current = trial;
    }
    if (current) lines.push(current);
    // only show the typed portion: count characters across wrapped lines
    const shown = Math.floor(state.dialogueShown);
    let remaining = shown;
    let y = d.y + 72;
    for (const wrapped of lines) {
      const take = Math.min(wrapped.length, remaining);
      text(wrapped.slice(0, take), d.x + 28, y, 21, PALETTE.text, 'left');
      remaining -= wrapped.length + 1;
      y += 30;
      if (remaining <= 0 && take < wrapped.length) break;
    }
    if (state.dialogueDone) {
      const blink = 0.5 + Math.sin(pulse * 4) * 0.5;
      text('▼ click to continue', d.x + d.width - 24, d.y + d.height - 14, 14, `rgba(185, 172, 147, ${blink})`, 'right', FONT_UI);
    }
  }

  function drawInventory(state) {
    const inv = INVENTORY;
    context.fillStyle = PALETTE.panel;
    context.fillRect(0, inv.y - 8, FIELD.width, inv.height + 8);
    context.fillStyle = '#3a2c18';
    context.fillRect(0, inv.y - 8, FIELD.width, 2);
    text('Inventory', 16, inv.y + 26, 15, PALETTE.muted, 'left', FONT_UI);
    for (let i = 0; i < 4; i += 1) {
      const x = 110 + i * (inv.slot + inv.gap);
      const y = inv.y;
      context.fillStyle = state.selectedItem && state.inventory[i] === state.selectedItem ? '#4a3a1e' : '#171008';
      roundRect(x, y, inv.slot, inv.slot, 8);
      context.fill();
      context.strokeStyle = state.selectedItem && state.inventory[i] === state.selectedItem ? PALETTE.hotspot : '#5a4630';
      context.lineWidth = state.selectedItem && state.inventory[i] === state.selectedItem ? 3 : 1.5;
      roundRect(x, y, inv.slot, inv.slot, 8);
      context.stroke();
      const item = state.inventory[i];
      if (item) {
        drawItemIcon(item, x + inv.slot / 2, y + inv.slot / 2 - 4, 40);
        text(ITEM_NAMES[item], x + inv.slot / 2, y + inv.slot - 5, 11, PALETTE.muted, 'center', FONT_UI);
      }
    }
    text('Click an item, then click something in the scene to use it.  Right-click a thing to look at it.', 480, inv.y + 32, 15, PALETTE.muted, 'left', FONT_UI);
    if (state.selectedItem) {
      text(`Using: ${ITEM_NAMES[state.selectedItem]} — click a hotspot, or press Esc to put it away.`, 480, inv.y + 56, 15, PALETTE.hotspot, 'left', FONT_UI);
    }
  }

  // ---- screens ----

  function drawTitle(state, best) {
    // painted lighthouse against the storm, behind the title
    const grad = context.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, '#1b2340');
    grad.addColorStop(0.6, PALETTE.skyStorm);
    grad.addColorStop(1, '#0d0f1a');
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // sea
    context.fillStyle = PALETTE.sea;
    context.fillRect(0, 560, FIELD.width, 160);
    context.strokeStyle = 'rgba(200, 215, 240, 0.3)';
    context.lineWidth = 2;
    for (let i = 0; i < 6; i += 1) {
      const y = 584 + i * 20;
      const x0 = 40 + (i % 3) * 70;
      context.beginPath();
      context.moveTo(x0, y);
      context.lineTo(x0 + 170, y);
      context.stroke();
    }
    // the lighthouse tower
    context.fillStyle = '#c9b8a0';
    context.beginPath();
    context.moveTo(600, 560);
    context.lineTo(618, 254);
    context.lineTo(662, 254);
    context.lineTo(680, 560);
    context.closePath();
    context.fill();
    context.fillStyle = '#8a2f23';
    context.fillRect(612, 330, 56, 40);
    context.fillRect(606, 450, 68, 40);
    // lamp room, dark until the game is won
    context.fillStyle = '#2a2118';
    context.fillRect(606, 200, 68, 54);
    context.fillStyle = '#f2c94c';
    context.fillRect(614, 208, 52, 38);
    const glow = context.createRadialGradient(640, 227, 8, 640, 227, 180);
    glow.addColorStop(0, 'rgba(255, 220, 130, 0.5)');
    glow.addColorStop(1, 'rgba(255, 190, 70, 0)');
    context.fillStyle = glow;
    context.fillRect(460, 50, 360, 360);
    // the Gull, waiting in the storm
    context.fillStyle = '#141a28';
    context.fillRect(920, 580, 130, 12);
    context.fillRect(978, 512, 6, 70);
    context.beginPath();
    context.moveTo(984, 518);
    context.lineTo(984, 560);
    context.lineTo(1030, 560);
    context.closePath();
    context.fill();
    context.fillStyle = '#ffe9a8';
    context.fillRect(928, 566, 8, 8);
    // title text
    context.textBaseline = 'alphabetic';
    text('THE LAST LIGHT', 640, 130, 72, PALETTE.text, 'center');
    text('a point & click tale of a keeper, an owl, and a storm', 640, 172, 22, PALETTE.muted, 'center');
    text('Click to begin', 640, 660, 24, PALETTE.brassLight, 'center', FONT_UI);
    if (best > 0) text(`Fastest lighting: ${best}s`, 640, 690, 16, PALETTE.muted, 'center', FONT_UI);
    text('Milo must light the lamp before the storm swallows the ship.', 640, 620, 18, PALETTE.text, 'center');
  }

  function drawEnding(state) {
    // the lit lamp room: warm gold over the storm
    const grad = context.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, '#3a2c14');
    grad.addColorStop(0.6, '#1d2a44');
    grad.addColorStop(1, '#0d0f1a');
    context.fillStyle = grad;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // sea first, so the ship sits in it, not above it
    context.fillStyle = PALETTE.sea;
    context.fillRect(0, 560, FIELD.width, 160);
    // sweeping beam
    const cx = 640;
    const cy = 300;
    state.beamAngle = pulse * 0.5;
    const beam = context.createLinearGradient(cx, cy, cx + 640, cy - 120);
    beam.addColorStop(0, 'rgba(255, 230, 160, 0.5)');
    beam.addColorStop(1, 'rgba(255, 230, 160, 0)');
    context.save();
    context.translate(cx, cy);
    context.rotate(Math.sin(state.beamAngle) * 0.5 - 0.15);
    context.fillStyle = beam;
    context.beginPath();
    context.moveTo(0, -30);
    context.lineTo(640, -140);
    context.lineTo(640, 80);
    context.lineTo(0, 30);
    context.closePath();
    context.fill();
    context.restore();
    // lamp
    drawGreatLamp({ ...state, flags: { ...state.flags, lampLit: true } }, 540, 140, 200, 340);
    // the Gull answering with three blinks
    context.fillStyle = '#141a28';
    context.fillRect(920, 580, 130, 12);
    context.fillRect(978, 512, 6, 70);
    context.beginPath();
    context.moveTo(984, 518);
    context.lineTo(984, 560);
    context.lineTo(1030, 560);
    context.closePath();
    context.fill();
    context.fillStyle = '#ffe9a8';
    for (let i = 0; i < 3; i += 1) {
      if (Math.floor(pulse * 2) % 4 > i) context.fillRect(930 + i * 30, 560, 10, 10);
    }
    text('THE LIGHT IS LIT', 640, 130, 64, PALETTE.text, 'center');
    text('The Gull answers with three blinks. She is coming home.', 640, 172, 22, PALETTE.muted, 'center');
    const seconds = Math.round(state.wonAt);
    text(`Lit in ${seconds}s · ${state.clicks} clicks`, 640, 640, 18, PALETTE.text, 'center', FONT_UI);
    text('Click to play again', 640, 680, 22, PALETTE.brassLight, 'center', FONT_UI);
  }

  /** Paint one frame: the scene, Milo, the HUD, the dialogue box and the inventory. */
  function draw(state, screen, best, showGlow) {
    pulse += 1 / 60;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    if (screen === SCREEN_ENDING) {
      drawEnding(state);
      return;
    }
    if (state.scene === SCENE_COTTAGE) drawCottage(state, showGlow);
    else drawLantern(state, showGlow);
    drawHud(state);
    drawDialogue(state);
    drawInventory(state);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, view };
}
