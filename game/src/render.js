// Ember & Tide — Lantern Duel: drawing the fighters, the HUD and the effects.
//
// Fighters are drawn from vector shapes, never from images: each one has a
// distinct silhouette and palette (Ember tall with a flame crest and a long
// scarf, Tide stockier with a wave crest and a sash), and every pose — idle
// bob, walk cycle, punch, kick, guard, reel, fall — is a variation of the
// same body plan. The HUD is drawn on the same canvas so a screenshot
// always shows the whole game: health bars, round pips, timer, names and
// banners. Particles (hit sparks, block flashes, K.O. rings) are plain
// objects the match updates; their motion is a pure function of their
// velocity and age, so a frozen screenshot frame renders the same pixels.

import { COLORS, MOVES, STAGE } from './config.js';

const TAU = Math.PI * 2;

// How far a limb is extended, 0 to 1, from an attack's frame data.
function limbExtension(f) {
  if (!f.attack) return 0;
  const move = MOVES[f.attack.kind];
  const t = f.attack.ticks;
  if (t < move.startup) return 0.15;
  if (t < move.startup + move.active) return 1;
  const back = (t - move.startup - move.active) / move.recovery;
  return Math.max(0, 1 - back);
}

export function drawFighter(ctx, f, frame) {
  const c = f.colors;
  const bob = f.pose === 'idle' ? Math.sin((frame + f.walkPhase * 20) * 0.08) * 2 : 0;
  const lean = f.pose === 'hit' ? -0.22 : f.pose === 'block' ? 0.08 : 0;
  const h = STAGE.fighterHeight;

  // Ground shadow, shrinking as the fighter jumps.
  const air = Math.max(0, STAGE.groundY - f.y);
  const shadowScale = Math.max(0.45, 1 - air / 320);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(f.x, STAGE.groundY + 10, 46 * shadowScale, 9 * shadowScale, 0, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.translate(f.x, f.y + bob);
  ctx.scale(-f.facing, 1); // draw facing right; flip for the left-facing fighter
  ctx.rotate(lean);

  if (f.pose === 'ko') {
    drawFallen(ctx, f, c);
    ctx.restore();
    return;
  }

  const legSwing = f.pose === 'walk' ? Math.sin(f.walkPhase * 2.4) * 16 : 0;
  const kickExt = f.attack?.kind === 'kick' ? limbExtension(f) : 0;
  const punchExt = f.attack?.kind === 'punch' ? limbExtension(f) : 0;
  const guard = f.pose === 'block';
  const hit = f.pose === 'hit';

  // Back leg.
  ctx.strokeStyle = c.clothDark;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -62);
  ctx.lineTo(-14 - legSwing * 0.5, 0);
  ctx.stroke();
  // Front leg (extended for a kick).
  ctx.beginPath();
  ctx.moveTo(6, -62);
  if (kickExt > 0) {
    ctx.lineTo(6 + kickExt * 74, -58 - kickExt * 26);
  } else {
    ctx.lineTo(14 + legSwing * 0.5, 0);
  }
  ctx.stroke();

  // Torso: a gi top with a sash.
  ctx.fillStyle = c.cloth;
  ctx.beginPath();
  ctx.moveTo(-20, -118);
  ctx.lineTo(20, -118);
  ctx.lineTo(24, -58);
  ctx.lineTo(-24, -58);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = c.trim;
  ctx.fillRect(-24, -72, 48, 7);
  // Belt knot.
  ctx.fillStyle = c.clothDark;
  ctx.fillRect(-4, -72, 9, 12);

  // Back arm.
  ctx.strokeStyle = c.clothDark;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(-8, -110);
  if (guard) ctx.lineTo(-26, -96);
  else if (hit) ctx.lineTo(-30, -136);
  else ctx.lineTo(-20 - legSwing * 0.3, -74);
  ctx.stroke();

  // Front arm (extended for a punch, raised for a guard).
  ctx.beginPath();
  ctx.moveTo(8, -110);
  if (punchExt > 0) {
    ctx.lineTo(8 + punchExt * 66, -106 - punchExt * 6);
  } else if (guard) {
    ctx.lineTo(26, -118);
  } else if (hit) {
    ctx.lineTo(28, -140);
  } else {
    ctx.lineTo(20 + legSwing * 0.3, -76);
  }
  ctx.stroke();
  // Fist.
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  if (punchExt > 0) ctx.arc(8 + punchExt * 66, -106 - punchExt * 6, 9, 0, TAU);
  else if (guard) ctx.arc(26, -118, 9, 0, TAU);
  else ctx.arc(20 + legSwing * 0.3, -76, 8, 0, TAU);
  ctx.fill();

  // Head.
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(2, -132, 17, 0, TAU);
  ctx.fill();
  // Eyes: determined glare, or swirls when knocked out (ko is drawn above).
  ctx.fillStyle = '#1a1026';
  ctx.beginPath();
  ctx.arc(10, -134, 2.6, 0, TAU);
  ctx.fill();
  // Hair crest: Ember's flame, Tide's wave.
  ctx.fillStyle = c.hair;
  if (f.id === 'ember') {
    ctx.beginPath();
    ctx.moveTo(-14, -138);
    ctx.quadraticCurveTo(-18, -166, -4, -158);
    ctx.quadraticCurveTo(0, -172, 6, -158);
    ctx.quadraticCurveTo(16, -162, 12, -140);
    ctx.quadraticCurveTo(4, -148, -14, -138);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-14, -136);
    ctx.quadraticCurveTo(-20, -158, 0, -152);
    ctx.quadraticCurveTo(16, -160, 14, -140);
    ctx.quadraticCurveTo(2, -146, -14, -136);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(16, -146, 6, 0, TAU);
    ctx.fill();
  }
  // Headband tails fluttering behind.
  ctx.strokeStyle = c.trim;
  ctx.lineWidth = 4;
  const flutter = Math.sin(frame * 0.15) * 4;
  ctx.beginPath();
  ctx.moveTo(-12, -138);
  ctx.quadraticCurveTo(-30, -132 + flutter, -40, -122 + flutter);
  ctx.stroke();

  // Ember's scarf, Tide's sash tail.
  ctx.strokeStyle = f.id === 'ember' ? c.trim : c.hair;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-14, -112);
  ctx.quadraticCurveTo(-34, -104 + flutter, -46, -92 + flutter * 1.4);
  ctx.stroke();

  ctx.restore();
}

// A knocked-out fighter lying flat on the rooftop, stars circling.
function drawFallen(ctx, f, c) {
  const dir = f.facing === -1 ? 1 : -1; // head away from the winner
  ctx.fillStyle = c.cloth;
  ctx.beginPath();
  ctx.ellipse(0, -12, 52, 16, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(dir * 58, -14, 16, 0, TAU);
  ctx.fill();
  ctx.fillStyle = c.hair;
  ctx.beginPath();
  ctx.arc(dir * 58, -24, 12, 0, TAU);
  ctx.fill();
  // Dizzy stars.
  ctx.fillStyle = '#ffe9b0';
  for (let i = 0; i < 3; i++) {
    const a = f.poseTicks * 0.12 + (i * TAU) / 3;
    ctx.beginPath();
    ctx.arc(dir * 58 + Math.cos(a) * 22, -40 + Math.sin(a) * 8, 3.5, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = c.clothDark;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-dir * 46, -10);
  ctx.lineTo(-dir * 84, -4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-dir * 40, -16);
  ctx.lineTo(-dir * 78, -22);
  ctx.stroke();
}

// --- particles -------------------------------------------------------

export function spawnHitSparks(particles, x, y, heavy, rng) {
  const n = heavy ? 16 : 10;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rng() * 0.5;
    const speed = (heavy ? 7 : 5) * (0.5 + rng() * 0.8);
    particles.push({
      kind: 'spark',
      x,
      y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed - 1,
      life: 0,
      maxLife: heavy ? 16 : 11,
      size: heavy ? 3.4 : 2.4,
      color: heavy ? '#ffb03a' : '#ffe9b0',
    });
  }
  particles.push({ kind: 'ring', x, y, life: 0, maxLife: 10, size: 6, color: '#ffffff' });
}

export function spawnBlockFlash(particles, x, y) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    particles.push({
      kind: 'spark',
      x,
      y,
      vx: Math.cos(a) * 3,
      vy: Math.sin(a) * 3,
      life: 0,
      maxLife: 8,
      size: 2,
      color: '#7fe3ff',
    });
  }
}

export function updateParticles(particles) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life++;
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.25;
    if (p.life >= p.maxLife) particles.splice(i, 1);
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const fade = 1 - p.life / p.maxLife;
    if (p.kind === 'ring') {
      ctx.strokeStyle = `rgba(255, 255, 255, ${(fade * 0.9).toFixed(3)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size + p.life * 4, 0, TAU);
      ctx.stroke();
      continue;
    }
    ctx.fillStyle = p.color;
    ctx.globalAlpha = fade;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

// --- HUD -------------------------------------------------------------

function healthBar(ctx, x, y, w, h, frac, flip) {
  const c = COLORS.hud;
  ctx.fillStyle = c.barBack;
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.strokeStyle = c.barBorder;
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
  const fill = Math.max(0, Math.min(1, frac));
  const fw = Math.round(w * fill);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, '#ffe45e');
  grad.addColorStop(1, fill < 0.3 ? '#ff5a3c' : '#ffd23e');
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
  // A white tick where the last hit landed is implied by the fill itself.
}

function roundPips(ctx, cx, y, wins, color) {
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc(cx + i * 24, y, 8, 0, TAU);
    ctx.fillStyle = i < wins ? color : 'rgba(255, 243, 214, 0.25)';
    ctx.fill();
    ctx.strokeStyle = COLORS.hud.barBorder;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

export function drawHud(ctx, game) {
  const c = COLORS.hud;
  const { p1, p2 } = game;
  ctx.textBaseline = 'alphabetic';

  // Names.
  ctx.fillStyle = c.text;
  ctx.font = '700 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(p1.name.toUpperCase(), 48, 46);
  ctx.textAlign = 'right';
  ctx.fillText(p2.name.toUpperCase(), 1232, 46);

  // Health bars.
  healthBar(ctx, 48, 56, 480, 22, p1.hp / 100, false);
  healthBar(ctx, 752, 56, 480, 22, p2.hp / 100, true);

  // Round pips under each bar.
  roundPips(ctx, 48, 100, p1.wins, COLORS.ember.glow);
  roundPips(ctx, 1184, 100, p2.wins, COLORS.tide.glow);

  // Timer in a medallion.
  const t = Math.max(0, Math.ceil(game.timerTicks / 60));
  ctx.fillStyle = '#241a2e';
  ctx.beginPath();
  ctx.arc(640, 66, 34, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = c.barBorder;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = t <= 10 ? '#ff5a3c' : c.timer;
  ctx.font = '700 34px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(t), 640, 78);

  // Round label under the timer.
  ctx.fillStyle = c.text;
  ctx.font = '700 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`ROUND ${game.round}`, 640, 126);

  // Controls footer while fighting.
  if (game.phase === 'fight' || game.phase === 'intro') {
    ctx.fillStyle = 'rgba(255, 243, 214, 0.75)';
    ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      'P1  A/D move · W jump · S block · F punch · G kick      P2  ←/→ move · ↑ jump · ↓ block · , punch · . kick      M mute',
      640,
      706,
    );
  }
}

// Big center banner text with a dark outline and a pop-in scale.
export function drawBanner(ctx, text, sub, progress) {
  const scale = progress < 0.25 ? 0.6 + (progress / 0.25) * 0.4 : 1;
  ctx.save();
  ctx.translate(640, 300);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = '900 92px "Trebuchet MS", Verdana, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(26, 16, 38, 0.9)';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = '700 30px "Trebuchet MS", Verdana, sans-serif';
    ctx.lineWidth = 7;
    ctx.strokeText(sub, 0, 52);
    ctx.fillStyle = '#fff3d6';
    ctx.fillText(sub, 0, 52);
  }
  ctx.restore();
}

// The title screen: the game's name, both fighters' controls, and the
// fighters themselves standing on the rooftop.
export function drawTitle(ctx, game, frame) {
  ctx.fillStyle = 'rgba(26, 16, 38, 0.55)';
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '900 84px "Trebuchet MS", Verdana, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(26, 16, 38, 0.85)';
  ctx.strokeText('EMBER & TIDE', 640, 190);
  ctx.fillText('EMBER & TIDE', 640, 190);
  ctx.fillStyle = '#ffb03a';
  ctx.font = '900 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.strokeText('— LANTERN DUEL —', 640, 248);
  ctx.fillText('— LANTERN DUEL —', 640, 248);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('A two-player fighting game on one keyboard. First to win 2 rounds takes the duel.', 640, 300);

  // Control cards.
  const card = (x, title, lines, accent) => {
    ctx.fillStyle = 'rgba(26, 16, 38, 0.72)';
    ctx.beginPath();
    ctx.roundRect(x, 340, 300, 150, 14);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.font = '700 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 22, 374);
    ctx.fillStyle = '#fff3d6';
    ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
    lines.forEach((line, i) => ctx.fillText(line, x + 22, 404 + i * 26));
  };
  card(300, 'PLAYER 1 — EMBER', ['A / D — move    W — jump', 'S — block', 'F — punch    G — kick'], COLORS.ember.glow);
  card(680, 'PLAYER 2 — TIDE', ['← / → — move    ↑ — jump', '↓ — block', ', — punch    . — kick'], COLORS.tide.glow);

  const blink = 0.75 + Math.sin(frame * 0.06) * 0.25;
  ctx.fillStyle = `rgba(255, 243, 214, ${blink.toFixed(3)})`;
  ctx.font = '700 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press ENTER or click to start', 640, 540);
  ctx.fillStyle = 'rgba(255, 243, 214, 0.7)';
  ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('M — mute sound', 640, 572);
}

// The match-end screen: the winner's name and the rematch prompt.
export function drawMatchEnd(ctx, game, frame) {
  ctx.fillStyle = 'rgba(26, 16, 38, 0.6)';
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  const winner = game.winner;
  ctx.textAlign = 'center';
  ctx.fillStyle = winner.colors.glow;
  ctx.font = '900 76px "Trebuchet MS", Verdana, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(26, 16, 38, 0.85)';
  ctx.strokeText(`${winner.name.toUpperCase()} WINS!`, 640, 300);
  ctx.fillText(`${winner.name.toUpperCase()} WINS!`, 640, 300);
  ctx.fillStyle = '#fff3d6';
  ctx.font = '22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`${winner.name} takes the duel ${winner.wins} — ${winner === game.p1 ? game.p2.wins : game.p1.wins}.`, 640, 350);
  const blink = 0.75 + Math.sin(frame * 0.06) * 0.25;
  ctx.fillStyle = `rgba(255, 243, 214, ${blink.toFixed(3)})`;
  ctx.font = '700 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Press R or ENTER for a rematch', 640, 420);
}
