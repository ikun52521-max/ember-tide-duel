// Ember & Tide — Lantern Duel: the stage.
//
// Everything behind the fighters is drawn, never loaded: a dusk sky, a low
// moon, two layers of rooftop silhouettes, a string of glowing paper
// lanterns, and the wooden rooftop floor the fight happens on. Drifting
// embers float up from the lanterns; their positions come from the match's
// seeded generator and their drift is a pure function of the frame count,
// so the stage looks alive yet renders identically every run.

import { COLORS, STAGE } from './config.js';

const EMBER_COUNT = 46;

// Fixed ember spawn points, seeded once per match.
export function makeEmbers(rng) {
  const embers = [];
  for (let i = 0; i < EMBER_COUNT; i++) {
    embers.push({
      x: rng() * STAGE.width,
      y: STAGE.groundY - rng() * 420,
      size: 1.5 + rng() * 2.5,
      speed: 0.25 + rng() * 0.55,
      sway: rng() * Math.PI * 2,
      hue: rng() < 0.7 ? '255, 170, 70' : '255, 110, 60',
    });
  }
  return embers;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawStage(ctx, frame, embers) {
  const c = COLORS.stage;
  const { width, height, groundY } = STAGE;

  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, c.skyTop);
  sky.addColorStop(0.55, c.skyMid);
  sky.addColorStop(1, c.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, groundY + 2);

  // Low moon with a soft halo.
  const halo = ctx.createRadialGradient(1020, 150, 10, 1020, 150, 130);
  halo.addColorStop(0, 'rgba(255, 233, 176, 0.5)');
  halo.addColorStop(1, 'rgba(255, 233, 176, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(880, 10, 280, 280);
  ctx.fillStyle = c.moon;
  ctx.beginPath();
  ctx.arc(1020, 150, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(214, 164, 90, 0.55)';
  ctx.beginPath();
  ctx.arc(1002, 136, 10, 0, Math.PI * 2);
  ctx.arc(1036, 164, 13, 0, Math.PI * 2);
  ctx.arc(1024, 128, 7, 0, Math.PI * 2);
  ctx.fill();

  // Far rooftops, with lit windows.
  ctx.fillStyle = c.roofFar;
  const far = [
    [0, 430, 210, 182],
    [180, 470, 260, 142],
    [410, 440, 190, 172],
    [640, 480, 240, 132],
    [850, 445, 220, 167],
    [1060, 475, 220, 137],
  ];
  for (const [x, y, w, h] of far) {
    ctx.fillRect(x, y, w, h);
    ctx.beginPath();
    ctx.moveTo(x - 12, y);
    ctx.lineTo(x + w / 2, y - 34);
    ctx.lineTo(x + w + 12, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 205, 110, 0.85)';
  for (const [x, y] of [[60, 480], [300, 510], [470, 490], [700, 520], [920, 495], [1130, 515]]) {
    ctx.fillRect(x, y, 14, 18);
  }

  // Near rooftops.
  ctx.fillStyle = c.roofNear;
  const near = [
    [0, 520, 300, 92],
    [260, 545, 320, 67],
    [560, 525, 300, 87],
    [830, 548, 260, 64],
    [1070, 530, 210, 82],
  ];
  for (const [x, y, w, h] of near) {
    ctx.fillRect(x, y, w, h);
    ctx.beginPath();
    ctx.moveTo(x - 10, y);
    ctx.lineTo(x + w / 2, y - 26);
    ctx.lineTo(x + w + 10, y);
    ctx.closePath();
    ctx.fill();
  }

  // Lantern string across the sky, swaying gently with the frame count.
  const sway = Math.sin(frame * 0.012) * 4;
  ctx.strokeStyle = 'rgba(20, 10, 30, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 210);
  ctx.quadraticCurveTo(640, 300, 1280, 196);
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9;
    const x = t * 1280;
    const y = 210 + (300 - 210) * 2 * t * (1 - t) * 2 - 34 + Math.sin(frame * 0.012 + i) * 2;
    const bob = Math.sin(frame * 0.02 + i * 1.7) * 3;
    const lx = x + sway * 0.3;
    const ly = y + 26 + bob;
    const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 46);
    glow.addColorStop(0, COLORS.stage.lanternGlow);
    glow.addColorStop(1, 'rgba(255, 190, 80, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 46, ly - 46, 92, 92);
    ctx.fillStyle = c.lantern;
    roundRect(ctx, lx - 13, ly - 17, 26, 34, 10);
    ctx.fill();
    ctx.fillStyle = '#c33d1e';
    ctx.fillRect(lx - 13, ly - 6, 26, 4);
    ctx.fillRect(lx - 13, ly + 6, 26, 4);
    ctx.fillStyle = '#7a2a12';
    ctx.fillRect(lx - 3, ly - 21, 6, 5);
  }

  // Rooftop floor: wooden planks with a warm edge where the lanterns hit it.
  ctx.fillStyle = c.floor;
  ctx.fillRect(0, groundY, width, height - groundY);
  ctx.fillStyle = c.floorLine;
  for (let x = 0; x < width; x += 86) ctx.fillRect(x, groundY, 3, height - groundY);
  ctx.fillRect(0, groundY + 34, width, 3);
  ctx.fillRect(0, groundY + 72, width, 3);
  const warm = ctx.createLinearGradient(0, groundY, 0, height);
  warm.addColorStop(0, 'rgba(255, 170, 80, 0.14)');
  warm.addColorStop(1, 'rgba(255, 170, 80, 0)');
  ctx.fillStyle = warm;
  ctx.fillRect(0, groundY, width, height - groundY);

  // Drifting embers rising from the lanterns.
  for (const e of embers) {
    const rise = (frame * e.speed + e.y) % 440;
    const y = STAGE.groundY - rise;
    const x = e.x + Math.sin(frame * 0.015 + e.sway) * 14;
    const alpha = Math.max(0, 0.75 - rise / 560);
    ctx.fillStyle = `rgba(${e.hue}, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, e.size, 0, Math.PI * 2);
    ctx.fill();
  }
}
