// Ember & Tide — Lantern Duel: screenshot presets.
//
// The screenshots are real renders of the game's own code in a browser.
// `?shot=<name>` puts the game into a frozen, deterministic scene and
// stops the loop from advancing it, so the frame the browser captures is
// the same every time:
//
//   title — the title screen, both fighters standing on the rooftop.
//   intro — the "ROUND 2" banner, Ember one round up, full health.
//   fight — mid-fight: Ember's punch landing on Tide's guard, sparks out.
//   ko    — the knockout: Tide down, "K.O.!" up, Ember standing over him.
//
// A frozen scene renders with a fixed frame number, so the lantern sway,
// the embers and the fighters' idle bob are identical on every capture.
// Nothing here is a picture: every pixel comes from stage.js and
// render.js drawing the live game state.

import { MOVES, STAGE } from './config.js';
import { spawnBlockFlash, spawnHitSparks } from './render.js';

export const SHOTS = ['title', 'intro', 'fight', 'ko'];

export function shotFromUrl() {
  try {
    const shot = new URLSearchParams(window.location.search).get('shot');
    return SHOTS.includes(shot) ? shot : null;
  } catch {
    return null;
  }
}

// Freeze the game on one frame number so every render is identical.
function freeze(game, frame) {
  game.frozen = true;
  game.frozenFrame = frame;
  game.frame = frame;
}

export function applyShot(shot, game) {
  const { p1, p2 } = game;
  game.particles.length = 0;

  if (shot === 'title') {
    game.phase = 'title';
    game.phaseTicks = 0;
    // Stand clear of the control cards so both fighters show fully.
    p1.x = 170;
    p2.x = 1110;
    p1.y = STAGE.groundY;
    p2.y = STAGE.groundY;
    freeze(game, 90);
    return;
  }

  if (shot === 'intro') {
    game.phase = 'intro';
    game.phaseTicks = 52; // mid-banner: "ROUND 2" fully popped in
    game.round = 2;
    p1.wins = 1;
    p2.wins = 0;
    p1.hp = 100;
    p2.hp = 100;
    p1.x = 380;
    p2.x = 900;
    p1.y = STAGE.groundY;
    p2.y = STAGE.groundY;
    p1.pose = 'idle';
    p2.pose = 'idle';
    freeze(game, 120);
    return;
  }

  if (shot === 'fight') {
    game.phase = 'fight';
    game.phaseTicks = 0;
    game.round = 1;
    game.timerTicks = 47 * 60;
    p1.hp = 78;
    p2.hp = 64;
    p1.x = 560;
    p2.x = 640;
    p1.y = STAGE.groundY;
    p2.y = STAGE.groundY;
    // Ember mid-punch, arm fully out; Tide reeling from the hit.
    p1.attack = { kind: 'punch', ticks: MOVES.punch.startup, hitDone: true };
    p1.pose = 'attack';
    p1.poseTicks = MOVES.punch.startup;
    p2.pose = 'hit';
    p2.poseTicks = 4;
    p2.stunTicks = 12;
    p2.vx = 2;
    spawnHitSparks(game.particles, 648, STAGE.groundY - 96, false, game.rng);
    freeze(game, 150);
    return;
  }

  if (shot === 'ko') {
    game.phase = 'end';
    game.phaseTicks = 60; // "K.O.!" banner fully popped in
    game.round = 2;
    game.endReason = 'ko';
    game.winner = p1;
    game.timerTicks = 23 * 60; // the knockout landed with 23 seconds left
    p1.wins = 1;
    p2.wins = 0;
    p1.hp = 34;
    p2.hp = 0;
    p1.x = 590;
    p2.x = 700;
    p1.y = STAGE.groundY;
    p2.y = STAGE.groundY;
    p1.pose = 'idle';
    p1.poseTicks = 30;
    p2.ko = true;
    p2.pose = 'ko';
    p2.poseTicks = 46;
    spawnBlockFlash(game.particles, 700, STAGE.groundY - 120);
    freeze(game, 200);
  }
}
