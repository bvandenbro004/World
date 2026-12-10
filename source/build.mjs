// Bundles one region into a single self-contained HTML file in the repository root (ADR 0001).
//   npm run build -- flauma              ../flauma.html      (minified)
//   npm run build:dev -- flauma          ../flauma-dev.html  (readable, plus fly-through and dev stats)
//   npm run build:readable -- flauma     ../flauma.html      (readable, for debugging)
// The entry is src/regions/<region>/index.js; engine modules are imported from src/engine/. WGSL lives in
// /*wgsl*/ template literals (no ${} inside them) and is shrunk here before the JS is minified.
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, transformSync } from 'esbuild';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const region = args.find((a) => !a.startsWith('--')) || 'flauma';
const dev = args.includes('--dev'), readable = dev || args.includes('--readable');
const out = path.join(here, '..', dev ? `${region}-dev.html` : `${region}.html`);

const minWgsl = (s) => s.replace(/\/\/[^\n]*/g, '').replace(/\s+/g, ' ').replace(/ ?([{}()\[\];,:=+\-*\/<>&|!%@^~]) ?/g, '$1').trim();
const wgslPlugin = {
  name: 'wgsl',
  setup(b) {
    b.onLoad({ filter: /\.js$/ }, (a) => {
      let src = readFileSync(a.path, 'utf8');
      if (!readable) src = src.replace(/\/\*wgsl\*\/`([^`]*)`/g, (_, w) => '`' + minWgsl(w) + '`');
      return { contents: src, loader: 'js' };
    });
  },
};

const res = await build({
  entryPoints: [path.join(here, 'src', 'regions', region, 'index.js')],
  bundle: true, write: false, format: 'esm', target: 'es2022', minify: !readable, legalComments: 'none',
  define: { DEV: dev ? 'true' : 'false' }, plugins: [wgslPlugin], logLevel: 'warning',
});
let js = res.outputFiles[0].text.trim();
const tpl = readFileSync(path.join(here, 'src', 'regions', region, 'template.html'), 'utf8');
let html;
if (readable) html = tpl.replace('/*SCRIPT*/', () => js);
else {
  const css = (_, s) => '<style>' + transformSync(s, { loader: 'css', minify: true }).code.trim();
  html = tpl.replace(/<style>([^]*?)(?=<\/style>)/, css).replace(/>\s+</g, '><').replace('/*SCRIPT*/', () => js)
    .replace(/(<script[^>]*>)\s+/, '$1').replace(/\s+<\/script>/, '</script>');
}
writeFileSync(out, html);
const gz = gzipSync(Buffer.from(html), { level: 9 }).length;
console.log(`${path.basename(out)}: ${(html.length / 1024).toFixed(1)} kB${readable ? ' (readable)' : ''}, ${(gz / 1024).toFixed(1)} kB gzipped`);
