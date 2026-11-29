// Ember & Tide — Lantern Duel: the fighters.
//
// A fighter is a small state machine. Each tick it is in exactly one pose
// (idle, walk, jump, attack, block, hit, ko) and the pose decides what it
// can do and how it is drawn. Attacks run on frame data from config.js:
// startup ticks, then active ticks where the hitbox is live, then recovery.
// A hit lands once per swing, on the first active tick the hitbox touches
// the foe's body. Blocking (hold the guard key) turns a clean hit into a
// chip hit with a pushback instead of a stun.
//
// Facing: -1 means facing right on screen, 1 means facing left. A fighter
// always faces the foe while free to act. Movement input is screen
// relative: left moves left, right moves right.

import { BLOCK, HITSTUN, MOVES, STAGE } from './config.js';

export function makeFighter(def, side) {
  // side -1 starts on the left, side +1 on the right.
  const startX = side === -1 ? 380 : 900;
  return {
    id: def.id,
    name: def.name,
    title: def.title,
    colors: def.colors,
    x: startX,
    y: STAGE.groundY,
    vx: 0,
    vy: 0,
    facing: side === -1 ? -1 : 1,
    hp: 100,
    wins: 0,
    pose: 'idle',
    poseTicks: 0,
    attack: null, // { kind, ticks, hitDone }
    stunTicks: HITSTUN.punch,
    blocking: false,
    airborne: false,
    ko: false,
    walkPhase: 0,
  };
}

export function resetFighter(f, side) {
  const wins = f.wins;
  const fresh = makeFighter({ id: f.id, name: f.name, title: f.title, colors: f.colors }, side);
  fresh.wins = wins;
  Object.assign(f, fresh);
}

// The body box the foe's attacks test against.
export function bodyBox(f) {
  const w = STAGE.fighterWidth;
  const crouch = f.pose === 'block' ? 0.82 : 1;
  return {
    x: f.x - w / 2,
    y: f.y - STAGE.fighterHeight * crouch,
    w,
    h: STAGE.fighterHeight * crouch,
  };
}

// The live hitbox of a swinging attack, or null when it is not active.
// It starts at the fighter's front edge and reaches out by the move's reach.
export function attackBox(f) {
  if (!f.attack) return null;
  const move = MOVES[f.attack.kind];
  const t = f.attack.ticks;
  if (t < move.startup || t >= move.startup + move.active) return null;
  const front = f.x - (f.facing * STAGE.fighterWidth) / 2;
  return {
    x: f.facing === -1 ? front : front - move.reach,
    y: f.y - STAGE.fighterHeight * 0.78,
    w: move.reach,
    h: move.height,
  };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function setPose(f, pose) {
  if (f.pose !== pose) {
    f.pose = pose;
    f.poseTicks = 0;
  }
}

// One tick of a fighter. `input` is {left, right, jump, block, punch, kick}
// with jump/punch/kick edge-triggered (true only on the tick the key went
// down). `events` collects {type:'hit'|'block'|'ko'|'jump', ...} for the
// match to turn into sparks, shake, sound and score.
export function updateFighter(f, foe, input, events) {
  if (f.ko) {
    setPose(f, 'ko');
    f.poseTicks++;
    return;
  }
  f.poseTicks++;

  // Face the foe whenever free to act.
  if (f.pose === 'idle' || f.pose === 'walk' || f.pose === 'block') {
    f.facing = foe.x >= f.x ? -1 : 1;
  }

  // An attack in progress runs its frame data and cannot be cancelled.
  if (f.attack) {
    const move = MOVES[f.attack.kind];
    f.attack.ticks++;
    setPose(f, 'attack');
    if (f.attack.ticks >= move.startup + move.active + move.recovery) {
      f.attack = null;
      setPose(f, 'idle');
    } else if (!f.attack.hitDone) {
      const ab = attackBox(f);
      const bb = bodyBox(foe);
      if (ab && bb && boxesOverlap(ab, bb) && !foe.ko) {
        f.attack.hitDone = true;
        landHit(f, foe, move, events);
      }
    }
    applyPhysics(f);
    return;
  }

  // Hitstun: the fighter reels and cannot act.
  if (f.pose === 'hit') {
    if (f.poseTicks >= f.stunTicks) setPose(f, 'idle');
    applyPhysics(f);
    return;
  }

  // Blocking: hold the guard, shrink the body, stay put.
  f.blocking = Boolean(input.block) && !f.airborne;
  if (f.blocking) {
    setPose(f, 'block');
    f.vx = 0;
    applyPhysics(f);
    return;
  }
  f.blocking = false;

  // Start a swing.
  if (input.punch) {
    f.attack = { kind: 'punch', ticks: 0, hitDone: false };
    f.vx = 0;
    setPose(f, 'attack');
    return;
  }
  if (input.kick) {
    f.attack = { kind: 'kick', ticks: 0, hitDone: false };
    f.vx = 0;
    setPose(f, 'attack');
    return;
  }

  // Jump, once, from the ground.
  if (input.jump && !f.airborne) {
    f.vy = -STAGE.jumpSpeed;
    f.airborne = true;
    setPose(f, 'jump');
    events.push({ type: 'jump', fighter: f });
  }

  // Walk, screen relative.
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (dir !== 0 && !f.airborne) {
    f.vx = dir * STAGE.walkSpeed;
    setPose(f, 'walk');
    f.walkPhase += 0.28;
  } else if (!f.airborne) {
    f.vx = 0;
    setPose(f, 'idle');
  }

  applyPhysics(f);
}

function applyPhysics(f) {
  f.x += f.vx;
  // Knockback slides and decays; walking sets vx fresh every tick.
  if (f.pose === 'hit') {
    f.vx *= 0.82;
    if (Math.abs(f.vx) < 0.4) f.vx = 0;
  }
  if (f.airborne) {
    f.y += f.vy;
    f.vy += STAGE.gravity;
    if (f.y >= STAGE.groundY) {
      f.y = STAGE.groundY;
      f.vy = 0;
      f.airborne = false;
      if (f.pose === 'jump') setPose(f, 'idle');
    }
  }
  f.x = Math.max(STAGE.wallLeft, Math.min(STAGE.wallRight, f.x));
}

// Away from the attacker, in screen space: +1 pushes right, -1 left.
function awayFrom(attacker, defender) {
  return defender.x >= attacker.x ? 1 : -1;
}

function landHit(attacker, defender, move, events) {
  const blocked = defender.blocking && !defender.airborne;
  if (blocked) {
    defender.hp = Math.max(0, defender.hp - move.chip);
    defender.x = Math.max(
      STAGE.wallLeft,
      Math.min(STAGE.wallRight, defender.x + awayFrom(attacker, defender) * BLOCK.pushback),
    );
    setPose(defender, 'block');
    events.push({ type: 'block', attacker, defender, move });
    return;
  }
  defender.hp = Math.max(0, defender.hp - move.damage);
  defender.attack = null; // a counter-hit stops the foe's swing
  defender.vx = awayFrom(attacker, defender) * move.knock;
  defender.stunTicks = move.kind === 'kick' ? HITSTUN.kick : HITSTUN.punch;
  defender.pose = 'hit';
  defender.poseTicks = 0;
  events.push({ type: 'hit', attacker, defender, move });
  if (defender.hp <= 0) {
    defender.ko = true;
    defender.pose = 'ko';
    defender.poseTicks = 0;
    events.push({ type: 'ko', attacker, defender });
  }
}
