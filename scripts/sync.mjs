// Pulls the character rig from the channel repo. The copy is committed, so the site repo builds on its own;
// run `npm run sync` from tools/alice-bob-site in the channel repo after the rig changes.
import { copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const channel = resolve(site, '../..');

copyFileSync(join(channel, 'brand/alice-bob/rig/v3/out/pose-library.json'), join(site, 'src/world/pose-library.json'));
console.log('synced: rig');
