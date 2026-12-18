// Local dossier builder for the Lanternfall hand-in (Node 22, stdlib only).
//
// NOTE: this is a fresh, minimal implementation written for local testing.
// Before submitting, verify it against the official make.fun kit for this
// round and replace it with the kit's library if the format differs.
//
// buildDossier(outDir, caps) validates the copied game/ + screenshots/
// tree in outDir and returns the dossier.json text: game text files (up to
// the text cap), file metadata, and the screenshots as base64.

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

export const DOSSIER_MAX_IMAGES = 4;
export const DOSSIER_MAX_BYTES = 262144; // 256 KiB per screenshot

export class DossierError extends Error {}

export interface DossierCaps {
  text_max_bytes: number;
  screenshots?: { max: number; max_bytes: number };
  game_max_files?: number;
  game_max_bytes?: number;
  game_path_max_bytes?: number;
}

interface TreeEntry { path: string; bytes: number }

function walk(root: string, dir: string, out: TreeEntry[]): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(root, full, out);
    else if (entry.isFile()) out.push({ path: relative(root, full), bytes: statSync(full).size });
    else throw new DossierError(`dossier: ${full} is a symbolic link or special file`);
  }
}

const TEXT_EXT = /\.(html|css|js|mjs|ts|json|md|txt|svg)$/i;
const PNG_HEAD = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export function buildDossier(outDir: string, caps: DossierCaps): string {
  const gameDir = join(outDir, 'game');
  const shotsDir = join(outDir, 'screenshots');

  const gameFiles: TreeEntry[] = [];
  try { walk(gameDir, gameDir, gameFiles); }
  catch (err) {
    if (err instanceof DossierError) throw err;
    throw new DossierError('dossier: game/ cannot be read');
  }
  if (!gameFiles.some(f => f.path === 'index.html'))
    throw new DossierError('dossier: game/index.html is missing');
  if (caps.game_max_files !== undefined && gameFiles.length > caps.game_max_files)
    throw new DossierError(`dossier cap: game/ has ${gameFiles.length} files (max ${caps.game_max_files})`);
  const gameBytes = gameFiles.reduce((n, f) => n + f.bytes, 0);
  if (caps.game_max_bytes !== undefined && gameBytes > caps.game_max_bytes)
    throw new DossierError(`dossier cap: game/ is ${gameBytes} bytes (max ${caps.game_max_bytes})`);
  if (caps.game_path_max_bytes !== undefined)
    for (const f of gameFiles)
      if (Buffer.byteLength(f.path) > caps.game_path_max_bytes)
        throw new DossierError(`dossier cap: game/${f.path} path is too long`);

  let shotNames: string[];
  try {
    shotNames = readdirSync(shotsDir, { withFileTypes: true })
      .filter(e => e.isFile() && !e.name.startsWith('.'))
      .map(e => e.name).sort();
  } catch { throw new DossierError('dossier: screenshots/ is missing or not a directory'); }
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (shotNames.length === 0) throw new DossierError('dossier: screenshots/ holds no image');
  if (shotNames.length > maxShots)
    throw new DossierError(`dossier cap: screenshots/ has ${shotNames.length} files (max ${maxShots})`);

  const screenshots = shotNames.map(name => {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name))
      throw new DossierError(`dossier: screenshots/${name}: invalid name`);
    const data = readFileSync(join(shotsDir, name));
    if (data.length > maxShotBytes)
      throw new DossierError(`dossier cap: screenshots/${name} is over 256 KiB`);
    const isPng = data.subarray(0, 8).equals(PNG_HEAD);
    const isJpeg = data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
    if (!isPng && !isJpeg)
      throw new DossierError(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
    return { name, bytes: data.length, base64: data.toString('base64') };
  });

  let textBudget = caps.text_max_bytes;
  const files = gameFiles.sort((a, b) => a.path.localeCompare(b.path)).map(f => {
    const entry: { path: string; bytes: number; text?: string; truncated?: boolean } =
      { path: f.path, bytes: f.bytes };
    if (TEXT_EXT.test(f.path) && textBudget > 0) {
      const raw = readFileSync(join(gameDir, f.path));
      const slice = raw.subarray(0, textBudget);
      entry.text = slice.toString('utf8');
      if (slice.length < raw.length) entry.truncated = true;
      textBudget -= slice.length;
    }
    return entry;
  });

  return JSON.stringify({ version: 1, game: { files, total_bytes: gameBytes }, screenshots }, null, 2);
}
