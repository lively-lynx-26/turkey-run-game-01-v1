// Pepper's Great Escape — the hand-in program (Node 22, standard library only).
// The game is this directory's game/ folder, plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library and no
// network request), and the program hands it in: it copies game/ and
// screenshots/ from beside this file to the output directory and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library.
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));

/**
 * Where the hand-in goes: the directory the grader names, or /output when it
 * names none. The directory is probed for writability first (a probe file is
 * written and removed); when it cannot be written, the repository's own
 * output/ is used instead, so the program still finishes with a hand-in.
 */
function pickOutputDir() {
  const wanted = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  try {
    mkdirSync(wanted, { recursive: true });
    const probe = join(wanted, '.makefun-write-probe');
    writeFileSync(probe, 'ok');
    rmSync(probe);
    return wanted;
  } catch {
    const fallback = join(here, 'output');
    mkdirSync(fallback, { recursive: true });
    return fallback;
  }
}

const out = pickOutputDir();
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one over
// 256 KiB; more than 993 files in game/ or 48 MiB of game files, in all, or a
// path under game/ over 1000 bytes: game/ counts beside /output's own
// 1000-entry cap, its screenshots/ and dossier.json).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
