// Lanternfall — hand-in entrypoint for make.fun's "Make the best card game".
//
// What this program does when the scorer runs it:
//   1. Works out where the hand-in should land (the MAKEFUN_OUTPUT_DIR
//      environment variable, falling back to the container's /output).
//   2. Mirrors the playable game (game/) and its screenshots
//      (screenshots/, when present) into that directory.
//   3. Asks the vendored kit library to catalogue the result under the
//      scorer's size caps and stores that catalogue as dossier.json.
//
// To try it on your own machine from the repository root:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// then look inside out/ for game/, screenshots/ and dossier.json.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

// The limits the scorer enforces on a hand-in: how large text files may
// be, how many screenshots and how big each may be, and the overall
// file-count, total-size and path-length ceilings for the game itself.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function assembleHandIn(): string {
  const here = import.meta.dirname;
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

  mkdirSync(outDir, { recursive: true });

  // The game itself always ships; screenshots only when the repo has any.
  cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
  const shotsSource = join(here, 'screenshots');
  if (existsSync(shotsSource)) {
    const shotsTarget = join(outDir, 'screenshots');
    mkdirSync(shotsTarget, { recursive: true });
    cpSync(shotsSource, shotsTarget, { recursive: true });
  }

  const dossier = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, 'dossier.json'), JSON.stringify(dossier, null, 2));
  return outDir;
}

try {
  const writtenTo = assembleHandIn();
  console.log(`Lanternfall hand-in assembled in ${writtenTo}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`Lanternfall hand-in rejected: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
