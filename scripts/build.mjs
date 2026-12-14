import { mkdir, readdir, readFile, writeFile, copyFile, cp } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = path.join(root, 'public/comics');
const output = path.join(root, 'dist');
const names = await readdir(source);

async function describePage(name, label) {
  const bytes = await readFile(path.join(source, name));
  if (bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') throw new Error(`Invalid PNG: ${name}`);
  return { src: `comics/${name}`, label, width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

const sessions = [
  {
    opening: [['Iron-Lung-pre-Title.png', 'Pre-title page'], ['Iron-Lung-Cover.png', 'Cover']],
    numbered: /^Iron-Lung-Page-(\d+)\.png$/,
    manifest: 'pages.json',
  },
  {
    opening: [['Iron-Lung-Session-02-Title.png', 'Title page']],
    numbered: /^Iron-Lung-Session-02-Page-(\d+)\.png$/,
    manifest: 'pages-session-2.json',
  },
  {
    opening: [['Horror-Without-Numbers-Session-03-Page-01-Eden.png', 'Page 1']],
    numbered: /^Horror-Without-Numbers-Session-03-Page-(\d+)\.png$/,
    manifest: 'pages-session-3.json',
  },
  {
    opening: [],
    numbered: /^Horror-Without-Numbers-Session-04-Page-(\d+)\.png$/,
    manifest: 'pages-session-4.json',
  },
];
await mkdir(output, { recursive: true });
await cp(path.join(root, 'public'), output, { recursive: true });
for (const file of ['index.html', 'reader.html', 'styles.css', 'reader.js']) {
  await copyFile(path.join(root, file), path.join(output, file));
}
for (const { opening, numbered, manifest } of sessions) {
  const numberedPages = names.flatMap(name => {
    const match = name.match(numbered);
    return match ? [{ name, number: Number(match[1]) }] : [];
  }).sort((a, b) => a.number - b.number);
  const pages = await Promise.all([
    ...opening.map(([name, label]) => describePage(name, label)),
    ...numberedPages.map(({ name, number }) => describePage(name, `Page ${number}`)),
  ]);
  await writeFile(path.join(output, manifest), JSON.stringify(pages, null, 2));
}
console.log(`Built Rite of Spring with ${sessions.length} sessions.`);
