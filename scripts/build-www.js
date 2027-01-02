// Copies standalone web assets into www/ for Capacitor Android packaging
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'www');

const FILES = [
  'index.html',
  'styles.css',
  'audio.js',
  'meta.js',
  'multiplayer.js',
  'game.js',
  'manifest.json',
  'icon.svg',
  'icon-192.png',
  'icon-512.png',
  'icon-1024.png',
  'og-banner.jpg',
  'privacy.html',
];

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

for (const f of FILES) {
  const src = path.join(ROOT, f);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(OUT, f));
  }
}

console.log(`Bundled ${FILES.length} files into www/`);
