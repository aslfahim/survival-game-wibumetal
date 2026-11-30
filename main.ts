import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

/* Tidebound hand-in: copy game/ and screenshots/ into the output directory
   and write the dossier the kit library builds from them. */

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const gameDir = join(here, 'game');
const shotsDir = join(here, 'screenshots');

if (!existsSync(gameDir)) throw new Error(`no game/ directory at ${gameDir}`);
if (!existsSync(shotsDir)) throw new Error(`no screenshots/ directory at ${shotsDir}`);

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
cpSync(gameDir, join(outDir, 'game'), { recursive: true });
cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

// Sanity-check the hand-in before reporting success: the grader reads
// exactly these three entries, so a missing one must fail loudly here.
for (const entry of ['game', 'screenshots', 'dossier.json']) {
  if (!existsSync(join(outDir, entry))) {
    throw new Error(`hand-in incomplete: ${entry} missing from ${outDir}`);
  }
}
console.log(`Tidebound hand-in written to ${outDir} (dossier ${dossier.length} bytes)`);
