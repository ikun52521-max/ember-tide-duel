// Ember & Tide — Lantern Duel: the match loop.
//
// One file owns the match: the state machine (title -> intro -> fight ->
// round end -> next round or match end), the fixed 60 Hz tick, keyboard
// input with edge detection, hitstop and screen shake, and the draw call
// that layers stage, fighters, particles, HUD and banners.
//
// The simulation is deterministic: it advances in fixed ticks, its only
// randomness is the match's seeded generator, and the clock never feeds
// the fight — performance.now only paces how fast ticks are consumed.
// `?demo=1` plays both fighters with a simple policy, so the live loop can
// be watched (and screenshotted) with no keyboard at all.

import { COLORS, FLOW, MOVES, STAGE } from './config.js';
import { makeMatchRng } from './random.js';
import { bodyBox, makeFighter, resetFighter, updateFighter } from './fighter.js';
import { drawStage, makeEmbers } from './stage.js';
import {
  drawBanner,
  drawHud,
  drawMatchEnd,
  drawTitle,
  drawFighter,
  drawParticles,
  spawnBlockFlash,
  spawnHitSparks,
  updateParticles,
} from './render.js';
import {
  sfxBell,
  sfxBlock,
  sfxCount,
  sfxJump,
  sfxKo,
  sfxPunch,
  sfxWin,
  toggleMute,
} from './audio.js';
import { applyShot, shotFromUrl } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const FIGHTERS = [
  { id: 'ember', name: 'Ember', title: 'the Lantern Brawler', colors: COLORS.ember },
  { id: 'tide', name: 'Tide', title: 'the Harbor Wave', colors: COLORS.tide },
];

const game = {
  phase: 'title', // title | intro | fight | end | matchEnd
  phaseTicks: 0,
  round: 1,
  timerTicks: STAGE.roundSeconds * 60,
  p1: makeFighter(FIGHTERS[0], -1),
  p2: makeFighter(FIGHTERS[1], 1),
  particles: [],
  hitstop: 0,
  shake: 0,
  winner: null,
  endReason: null,
  frame: 0,
  frozen: false,
  frozenFrame: 0,
  demo: false,
  rng: makeMatchRng(),
  embers: [],
};
game.embers = makeEmbers(game.rng);

// --- input ------------------------------------------------------------

const keysDown = new Set();
const keysEdge = new Set();

const GAME_KEYS = [
  'KeyA', 'KeyD', 'KeyW', 'KeyS', 'KeyF', 'KeyG',
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Comma', 'Period',
  'Enter', 'KeyR', 'KeyM', 'Space',
];

window.addEventListener('keydown', (e) => {
  if (!GAME_KEYS.includes(e.code)) return;
  e.preventDefault();
  if (!e.repeat) keysEdge.add(e.code);
  keysDown.add(e.code);
});
window.addEventListener('keyup', (e) => keysDown.delete(e.code));
window.addEventListener('blur', () => {
  keysDown.clear();
  keysEdge.clear();
});

canvas.addEventListener('mousedown', () => {
  if (game.phase === 'title') startMatch();
  else if (game.phase === 'matchEnd') rematch();
});

function readInput() {
  const p1 = {
    left: keysDown.has('KeyA'),
    right: keysDown.has('KeyD'),
    jump: keysEdge.has('KeyW'),
    block: keysDown.has('KeyS'),
    punch: keysEdge.has('KeyF'),
    kick: keysEdge.has('KeyG'),
  };
  const p2 = {
    left: keysDown.has('ArrowLeft'),
    right: keysDown.has('ArrowRight'),
    jump: keysEdge.has('ArrowUp'),
    block: keysDown.has('ArrowDown'),
    punch: keysEdge.has('Comma'),
    kick: keysEdge.has('Period'),
  };
  keysEdge.clear();
  return { p1, p2 };
}

// A simple policy for `?demo=1`: walk into range, swing, sometimes jump
// or guard. It runs on the seeded generator, so a demo fight is identical
// every time it is run.
function demoInput(f, foe, rng) {
  const gap = foe.x - f.x;
  const dist = Math.abs(gap);
  const toward = gap > 0 ? 'right' : 'left';
  const input = { left: false, right: false, jump: false, block: false, punch: false, kick: false };
  if (f.pose === 'attack' || f.pose === 'hit' || f.pose === 'block') return input;
  if (dist > 150) {
    input[toward] = true;
    if (rng() < 0.01) input.jump = true;
    return input;
  }
  if (dist > 95) {
    input[toward] = true;
    if (rng() < 0.05) input.punch = true;
    return input;
  }
  const roll = rng();
  if (roll < 0.1) input.kick = true;
  else if (roll < 0.3) input.punch = true;
  else if (roll < 0.36) input.block = true;
  else if (roll < 0.4) input.jump = true;
  return input;
}

// --- match flow ---------------------------------------------------------

function startMatch() {
  game.p1.wins = 0;
  game.p2.wins = 0;
  game.round = 1;
  startRound();
}

function startRound() {
  resetFighter(game.p1, -1);
  resetFighter(game.p2, 1);
  game.timerTicks = STAGE.roundSeconds * 60;
  game.particles.length = 0;
  game.winner = null;
  game.endReason = null;
  game.hitstop = 0;
  game.shake = 0;
  game.phase = 'intro';
  game.phaseTicks = 0;
  sfxCount();
}

function endRound(reason, winner) {
  game.phase = 'end';
  game.phaseTicks = 0;
  game.endReason = reason;
  game.winner = winner;
  if (winner) winner.wins++;
  if (reason === 'ko') sfxKo();
  else sfxBell();
}

function rematch() {
  startMatch();
}

function handleEvents(events) {
  for (const ev of events) {
    if (ev.type === 'hit') {
      const box = bodyBox(ev.defender);
      const heavy = ev.move.kind === 'kick';
      spawnHitSparks(game.particles, ev.defender.x - (ev.defender.x > ev.attacker.x ? 1 : -1) * 20, box.y + box.h * 0.35, heavy, game.rng);
      game.hitstop = ev.move.hitstop;
      game.shake = ev.move.shake;
      sfxPunch(heavy);
    } else if (ev.type === 'block') {
      const box = bodyBox(ev.defender);
      spawnBlockFlash(game.particles, ev.defender.x, box.y + box.h * 0.4);
      sfxBlock();
    } else if (ev.type === 'jump') {
      sfxJump();
    } else if (ev.type === 'ko') {
      endRound('ko', ev.attacker);
    }
  }
}

function update() {
  game.frame++;
  game.phaseTicks++;

  if (game.phase === 'title') {
    if (keysEdge.has('Enter') || keysEdge.has('Space')) startMatch();
    keysEdge.clear();
    return;
  }

  if (game.phase === 'matchEnd') {
    if (keysEdge.has('KeyR') || keysEdge.has('Enter') || keysEdge.has('Space')) rematch();
    keysEdge.clear();
    return;
  }

  if (game.phase === 'intro') {
    if (game.phaseTicks === FLOW.introTicks - FLOW.fightCryTicks) sfxBell();
    if (game.phaseTicks >= FLOW.introTicks) {
      game.phase = 'fight';
      game.phaseTicks = 0;
    }
    return;
  }

  if (game.phase === 'end') {
    updateParticles(game.particles);
    if (game.shake > 0) game.shake *= 0.85;
    if (game.phaseTicks >= FLOW.endTicks) {
      if (game.winner && game.winner.wins >= STAGE.roundsToWin) {
        game.phase = 'matchEnd';
        game.phaseTicks = 0;
        sfxWin();
      } else {
        game.round++;
        startRound();
      }
    }
    return;
  }

  // Fight phase.
  if (game.hitstop > 0) {
    game.hitstop--;
    return;
  }
  const input = game.demo
    ? { p1: demoInput(game.p1, game.p2, game.rng), p2: demoInput(game.p2, game.p1, game.rng) }
    : readInput();
  const events = [];
  updateFighter(game.p1, game.p2, input.p1, events);
  updateFighter(game.p2, game.p1, input.p2, events);
  // Fighters cannot pass through each other: keep a body's width apart.
  const minGap = STAGE.fighterWidth * 0.9;
  if (Math.abs(game.p1.x - game.p2.x) < minGap && !game.p1.ko && !game.p2.ko) {
    const mid = (game.p1.x + game.p2.x) / 2;
    const dir = game.p1.x < game.p2.x ? -1 : 1;
    game.p1.x = mid + dir * (minGap / 2);
    game.p2.x = mid - dir * (minGap / 2);
  }
  handleEvents(events);
  updateParticles(game.particles);
  if (game.shake > 0) game.shake *= 0.85;

  game.timerTicks--;
  if (game.timerTicks <= 0) {
    game.timerTicks = 0;
    const winner =
      game.p1.hp === game.p2.hp ? null : game.p1.hp > game.p2.hp ? game.p1 : game.p2;
    endRound('time', winner);
  }
}

// --- drawing -------------------------------------------------------------

function render() {
  const frame = game.frozen ? game.frozenFrame : game.frame;
  ctx.save();
  ctx.clearRect(0, 0, STAGE.width, STAGE.height);
  if (game.shake > 0.4) {
    const dx = Math.sin(frame * 12.9898) * game.shake;
    const dy = Math.cos(frame * 7.233) * game.shake * 0.6;
    ctx.translate(dx, dy);
  }
  drawStage(ctx, frame, game.embers);
  if (game.phase !== 'title') {
    drawFighter(ctx, game.p2, frame);
    drawFighter(ctx, game.p1, frame);
    drawParticles(ctx, game.particles);
    drawHud(ctx, game);
  } else {
    drawFighter(ctx, game.p2, frame);
    drawFighter(ctx, game.p1, frame);
  }
  if (game.phase === 'intro') {
    if (game.phaseTicks < FLOW.introTicks - FLOW.fightCryTicks) {
      drawBanner(ctx, `ROUND ${game.round}`, '', Math.min(1, game.phaseTicks / 20));
    } else {
      drawBanner(ctx, 'FIGHT!', '', Math.min(1, (game.phaseTicks - (FLOW.introTicks - FLOW.fightCryTicks)) / 8));
    }
  } else if (game.phase === 'end') {
    if (game.endReason === 'ko') {
      drawBanner(ctx, 'K.O.!', game.winner ? `${game.winner.name} takes the round` : '', Math.min(1, game.phaseTicks / 20));
    } else {
      drawBanner(
        ctx,
        'TIME UP',
        game.winner ? `${game.winner.name} takes the round` : 'A draw — the round is replayed',
        Math.min(1, game.phaseTicks / 20),
      );
    }
  }
  if (game.phase === 'title') drawTitle(ctx, game, frame);
  if (game.phase === 'matchEnd') drawMatchEnd(ctx, game, frame);
  ctx.restore();
}

// --- boot -----------------------------------------------------------------

function fitCanvas() {
  const scale = Math.min(window.innerWidth / STAGE.width, window.innerHeight / STAGE.height);
  canvas.style.width = `${Math.floor(STAGE.width * scale)}px`;
  canvas.style.height = `${Math.floor(STAGE.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

try {
  const params = new URLSearchParams(window.location.search);
  game.demo = params.get('demo') === '1';
  const shot = shotFromUrl();
  if (shot) {
    applyShot(shot, game);
    if (shot === 'title') {
      // Title shot keeps the fighters posed; nothing else to do.
    }
  }
} catch {
  // No URL to read (file:// in an old browser): the game still boots.
}

if (game.demo && game.phase === 'title') startMatch();

let last = performance.now();
let acc = 0;
function loop(now) {
  requestAnimationFrame(loop);
  if (game.frozen) {
    render();
    return;
  }
  acc += Math.min(100, now - last);
  last = now;
  let steps = 0;
  while (acc >= 1000 / 60 && steps < 5) {
    update();
    acc -= 1000 / 60;
    steps++;
  }
  if (steps === 5) acc = 0;
  render();
}
requestAnimationFrame(loop);

// Mute is a global key, handled outside the tick input.
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM' && !e.repeat) toggleMute();
});
