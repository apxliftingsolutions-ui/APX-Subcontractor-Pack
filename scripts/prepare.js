// Copies PDF libraries and fonts from node_modules into www/ so the app works fully offline.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const nm = p => path.join(root, 'node_modules', p);
const copy = (from, to, required) => {
  const src = nm(from), dst = path.join(root, 'www', to);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  if (fs.existsSync(src)) { fs.copyFileSync(src, dst); console.log('  copied', to); }
  else if (required) { console.error('  MISSING', from, '- run "npm install" first'); process.exitCode = 1; }
  else console.warn('  skipped', to, '(font not found, system font will be used)');
};
console.log('Preparing www/ ...');
copy('pdf-lib/dist/pdf-lib.min.js', 'vendor/pdf-lib.min.js', true);
copy('pdfjs-dist/build/pdf.min.js', 'vendor/pdf.min.js', true);
copy('pdfjs-dist/build/pdf.worker.min.js', 'vendor/pdf.worker.min.js', true);
[['barlow-condensed', [600, 700]], ['ibm-plex-sans', [400, 500, 600]], ['ibm-plex-mono', [400, 500]]].forEach(([fam, ws]) =>
  ws.forEach(w => copy(`@fontsource/${fam}/files/${fam}-latin-${w}-normal.woff2`, `fonts/${fam}-latin-${w}-normal.woff2`, false)));
// Build the worker edition page from the APX Job Pack source
require('./make-worker.js');
