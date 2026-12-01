// Kebun Senja — the entry program (Node 22, standard library only).
//
// The game is plain static files under game/: index.html and its ES modules, no
// library and no network request. This program hands it in: it copies game/ and
// screenshots/ from beside this file to /output and writes /output/dossier.json,
// the summary the judge reads, with the vendored make.fun library.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: game/ holds at most 993 files and directories and 48 MiB,
// index.html at most 1 MiB, screenshots/ at most 4 images of 256 KiB each, and the
// dossier text at most 160 KiB. The program refuses before the grader does.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('Kebun Senja: dossier.json written to', out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('Kebun Senja: no dossier.json written — buildDossier refuses this entry:');
  for (const line of listRefusals(out)) console.error(`  ${line}`);
  console.error(`(buildDossier stopped at the first it met: ${err.message})`);
  process.exitCode = 1;
}

// ---- refusal list: every reason buildDossier would refuse, one line each ----

/**
 * Walk /output the way buildDossier walks it and list each broken cap or rule:
 * a missing game/ or screenshots/, too many files or bytes, a path too long, a
 * screenshot too big or not a PNG or JPEG, an index.html too big. It reads only
 * directory listings, file sizes and each screenshot's first 8 bytes.
 */
function listRefusals(dir: string): string[] {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  const isDir = (path: string): boolean => {
    try {
      return lstatSync(path).isDirectory();
    } catch {
      return false;
    }
  };

  if (!isDir(gameDir)) {
    found.push('dossier: game/ is missing or not a directory (it holds the playable game)');
  } else {
    let entries = 0;
    let bytes = 0;
    const stack: string[] = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      let listing;
      try {
        listing = readdirSync(rel === '' ? gameDir : join(gameDir, rel), { withFileTypes: true });
      } catch {
        found.push(`dossier: game/${rel} cannot be read`);
        continue;
      }
      for (const entry of listing) {
        const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
        entries += 1;
        if (Buffer.byteLength(path) > 1000) found.push(`dossier cap: game/${path} is a path over 1000 bytes`);
        const st = lstatSync(join(gameDir, path));
        if (st.isDirectory()) stack.push(path);
        else if (st.isFile()) bytes += st.size;
        else found.push(`dossier: game/${path} is a symbolic link or special file (plain files only)`);
      }
    }
    if (entries > 993) found.push(`dossier cap: game/ has ${entries} files and directories (max 993)`);
    if (bytes > 50331648) found.push(`dossier cap: game/ comes to ${bytes} bytes (max 50331648)`);
    const indexSize = (() => {
      try {
        return lstatSync(join(gameDir, 'index.html')).size;
      } catch {
        return -1;
      }
    })();
    if (indexSize === -1) found.push('dossier: game/index.html is missing (the page a browser opens)');
    else if (indexSize > 1048576) found.push(`dossier cap: game/index.html is ${indexSize} bytes (max 1048576)`);
  }

  if (!isDir(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory (it holds the game screenshots)');
  } else {
    const names = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (names.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (names.length > 4) found.push(`dossier cap: screenshots/ has ${names.length} files (max 4)`);
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of names) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters`);
      }
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > 262144) found.push(`dossier cap: screenshots/${name} is ${size} bytes (max 262144)`);
      const head = Buffer.alloc(8);
      const fd = openSync(join(shotsDir, name), 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  if (found.length === 0) found.push('dossier: buildDossier refused, but no cap or rule above explains it');
  return found;
}
