// Volcano Island Kart GP — make.fun hand-in program (Node 22.18+, standard library only).
// Resolves every path from this file's own location (import.meta.url), never from process.cwd().
// It copies game/ and screenshots/ from this repository beside main.ts to the output directory
// (/output, or MAKEFUN_OUTPUT_DIR outside the grader) and writes dossier.json with the vendored
// make.fun library, refusing anything the scorer would refuse before it copies.

import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier, DossierError,
  type DossierCaps, DOSSIER_MAX_IMAGES,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const gameSource = join(repoRoot, 'game');
const shotsSource = join(repoRoot, 'screenshots');
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function stop(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function preflight(): string[] {
  if (!existsSync(gameSource) || !lstatSync(gameSource).isDirectory()) stop('game/ is missing beside main.ts');
  if (!existsSync(join(gameSource, 'index.html'))) stop('game/index.html is missing beside main.ts');
  if (!existsSync(shotsSource) || !lstatSync(shotsSource).isDirectory()) stop('screenshots/ is missing beside main.ts');
  const shots = readdirSync(shotsSource, { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  const maxShots = Math.min(CAPS.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  if (shots.length < 3 || shots.length > maxShots) {
    stop(`screenshots/ holds ${shots.length} images; exactly 3 or 4 real renders are required`);
  }
  for (const name of shots) {
    if (!/\.(png|jpe?g)$/i.test(name)) stop(`screenshots/${name} is not a PNG or JPEG`);
    const size = lstatSync(join(shotsSource, name)).size;
    const cap = CAPS.screenshots?.max_bytes ?? 262144;
    if (size > cap) stop(`screenshots/${name} is ${size} bytes (max ${cap})`);
  }
  const html = readFileSync(join(gameSource, 'index.html'), 'utf8');
  if (!html.includes('Volcano Island Kart GP')) stop('game/index.html does not name the game');
  return shots;
}

function main(): void {
  const shots = preflight();

  // Fresh output tree: remove only what this program writes, so repeated runs are identical.
  mkdirSync(outputDir, { recursive: true });
  rmSync(join(outputDir, 'game'), { recursive: true, force: true });
  rmSync(join(outputDir, 'screenshots'), { recursive: true, force: true });
  rmSync(join(outputDir, 'dossier.json'), { force: true });

  cpSync(gameSource, join(outputDir, 'game'), { recursive: true, dereference: false });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  for (const name of shots) cpSync(join(shotsSource, name), join(outputDir, 'screenshots', name));

  try {
    const dossier = buildDossier(outputDir, CAPS);
    writeFileSync(join(outputDir, 'dossier.json'), dossier);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exit(1);
  }
  console.log(`Volcano Island Kart GP: handed in ${shots.length} screenshots and game/ -> ${outputDir}`);
}

main();
