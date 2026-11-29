// Ember & Tide — Lantern Duel: hand-in program.
//
// Runs on Node 22 with the standard library only. It copies the playable
// game (game/) and its screenshots (screenshots/) from this repository into
// the grader's output directory, then writes /output/dossier.json with
// buildDossier from vendor/makefun-game.ts, the kit's library file.
//
// The grader runs it as `node /bot/main.ts` with a read-only /bot (this
// repository at the submitted commit), a writable /output, no network and a
// 10 second wall budget. Outside the grader, MAKEFUN_OUTPUT_DIR stands in
// for /output. It writes the same bytes on every run: the copy is a plain
// recursive copy and buildDossier is deterministic, so the two graded runs
// match byte for byte.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const gameSrc = join(repoRoot, 'game');
const shotsSrc = join(repoRoot, 'screenshots');
if (!existsSync(gameSrc)) throw new Error('game/ is missing from the repository');
if (!existsSync(shotsSrc)) throw new Error('screenshots/ is missing from the repository');

mkdirSync(outDir, { recursive: true });
cpSync(gameSrc, join(outDir, 'game'), { recursive: true });
cpSync(shotsSrc, join(outDir, 'screenshots'), { recursive: true });

writeFileSync(
  join(outDir, 'dossier.json'),
  buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);

console.log('handed in game/, screenshots/ and dossier.json to ' + outDir);
