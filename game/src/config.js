// Ember & Tide — Lantern Duel: tuning constants.
//
// One place for every number the fight runs on, so balancing is editing
// data, never logic. All speeds are per 60 Hz tick; all ranges are in
// stage pixels (the stage is 1280 x 720).

export const STAGE = {
  width: 1280,
  height: 720,
  groundY: 612, // top of the rooftop floor the fighters stand on
  wallLeft: 70, // fighters cannot walk past these
  wallRight: 1210,
  roundSeconds: 60,
  roundsToWin: 2,
  walkSpeed: 4.6,
  jumpSpeed: 14.5,
  gravity: 0.75,
  fighterWidth: 62, // body hitbox width
  fighterHeight: 148, // body hitbox height
};

// A move: how many ticks it spends winding up (startup), hitting
// (active) and recovering, how far its hitbox reaches from the fighter's
// front, how much damage it does, and how far it shoves the foe.
export const MOVES = {
  punch: {
    name: 'Ember Jab',
    startup: 4,
    active: 3,
    recovery: 8,
    reach: 78,
    height: 46,
    damage: 6,
    chip: 1,
    knock: 3.5,
    hitstop: 3,
    shake: 2,
  },
  kick: {
    name: 'Lantern Kick',
    startup: 9,
    active: 4,
    recovery: 14,
    reach: 112,
    height: 52,
    damage: 11,
    chip: 2,
    knock: 9,
    hitstop: 6,
    shake: 5,
  },
};

// Blocked hits still sting a little (chip) and push the defender back.
export const BLOCK = {
  chipScale: 1, // chip damage is the move's own chip value
  pushback: 4,
  stunTicks: 6,
};

export const HITSTUN = {
  punch: 12,
  kick: 20,
};

// Round flow, in ticks.
export const FLOW = {
  introTicks: 110, // "ROUND 1" banner, then "FIGHT!"
  fightCryTicks: 32, // how long "FIGHT!" stays up
  endTicks: 150, // "K.O.!" / "TIME UP" banner before the next round
  winTicks: 240, // winner banner before returning to the title
};

// Colours. Ember is fire: orange, ember red, gold. Tide is water: teal,
// deep blue, foam white. The stage is a dusk rooftop strung with lanterns.
export const COLORS = {
  ember: {
    skin: '#f2b28a',
    cloth: '#e2482e',
    clothDark: '#8f1f14',
    trim: '#ffb03a',
    hair: '#ff7a1a',
    glow: '#ff9a3d',
  },
  tide: {
    skin: '#e8c9a8',
    cloth: '#1f7fa8',
    clothDark: '#0d4258',
    trim: '#7fe3ff',
    hair: '#2fb7d9',
    glow: '#54d4f2',
  },
  stage: {
    skyTop: '#1d1440',
    skyMid: '#5b2a63',
    skyLow: '#c65b4e',
    moon: '#ffe9b0',
    roofFar: '#2a1b3d',
    roofNear: '#1a1026',
    floor: '#3a2418',
    floorLine: '#5a3a26',
    lantern: '#ffcf5e',
    lanternGlow: 'rgba(255, 190, 80, 0.35)',
  },
  hud: {
    barBack: '#241a2e',
    barBorder: '#f5e9c8',
    hpFull: '#ffd23e',
    hpLow: '#ff5a3c',
    timer: '#f5e9c8',
    text: '#fff3d6',
    shadow: 'rgba(0, 0, 0, 0.45)',
  },
};
