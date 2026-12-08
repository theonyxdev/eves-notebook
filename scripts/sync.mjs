// Pulls the two things this site shares with the channel repo: the character rig and the real lab.
// Their copies are committed, so the site repo builds on its own; run `npm run sync` after either changes upstream.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const channel = resolve(site, '../..');

const rig = join(channel, 'brand/alice-bob/rig/v3/out/pose-library.json');
copyFileSync(rig, join(site, 'src/world/pose-library.json'));

/** Episode number -> folder of its real lab in the channel repo. */
const LABS = { '01': 'tools/schnorr_lab' };
const LAB_FILES = ['index.html', 'protocol.js', 'frames.js', 'app.js', 'role.html', 'role.css', 'role.js', 'README.md', 'LICENSE'];

for (const [episode, folder] of Object.entries(LABS)) {
  const out = join(site, 'public', episode, 'lab');
  mkdirSync(out, { recursive: true });
  for (const file of LAB_FILES) copyFileSync(join(channel, folder, file), join(out, file));

  // The lab stays exactly as in the video; it only gains a way back to its page.
  const index = join(out, 'index.html');
  const html = readFileSync(index, 'utf8');
  if (html.split('<main>').length !== 2) throw new Error(`${index}: expected exactly one <main>`);
  const back = `<p style="margin:0 0 12px;font:600 14px system-ui,sans-serif"><a href="../../#/${episode}" style="color:#d6a24e">← Блокнот Евы · страница ${Number(episode)}</a></p>`;
  writeFileSync(index, html.replace('<main>', `<main>${back}`));
}

copyFileSync(join(channel, LABS['01'], 'LICENSE'), join(site, 'LICENSE'));
console.log('synced: rig, labs', Object.keys(LABS).join(', '));
