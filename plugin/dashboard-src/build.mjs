// Builds the dashboard into one self-contained page: plugin/strengths-hub/skills/dashboards/assets/hub.html
//   npm run build:plugin
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
const here = import.meta.dirname;
const root = path.resolve(here, '../..');
const out = await build({
  entryPoints: [path.join(here, 'main.tsx')],
  bundle: true, minify: true, write: false, outdir: 'out', format: 'iife', target: 'es2022', jsx: 'automatic',
  charset: 'utf8', legalComments: 'none', absWorkingDir: root,
  define: { 'process.env.NODE_ENV': '"production"' },
  alias: { 'next/link': path.join(here, 'shims/next-link.tsx'), unpdf: path.join(here, 'unpdf-stub.ts') },
});
const get = (ext) => out.outputFiles.find((f) => f.path.endsWith(ext)).text;
const icon = `data:image/png;base64,${fs.readFileSync(path.join(root, 'public/brand/pdx-icon.png')).toString('base64')}`;
const js = get('.js').replaceAll('/brand/pdx-icon.png', icon).replaceAll('</script', '<\\/script').replaceAll('<!--', '<\\!--');
const html = fs
  .readFileSync(path.join(here, 'page.html'), 'utf8')
  .replace('/*CSS*/', () => get('.css').replaceAll('</style', '<\\/style'))
  .replace('/*JS*/', () => js);
const to = path.join(here, '../strengths-hub/skills/dashboards/assets/hub.html');
fs.mkdirSync(path.dirname(to), { recursive: true });
fs.writeFileSync(to, html);
console.log(`hub.html ${(html.length / 1024).toFixed(0)} KB`);
