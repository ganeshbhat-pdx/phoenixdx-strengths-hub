// Builds the standalone demo into one HTML file: `npm run demo:build` writes demo/dist/index.html.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const root = import.meta.dirname;
const repo = path.resolve(root, '..');
const shim = (f: string) => path.resolve(root, 'shims', f);

/** Brand images are referenced by URL in the site; the demo carries them inside the page. */
const inlineBrand: Plugin = {
  name: 'inline-brand',
  enforce: 'pre',
  transform(code, id) {
    if (!/\.tsx$/.test(id) || !code.includes('"/brand/')) return;
    return code.replace(/"(\/brand\/[\w-]+\.png)"/g, (_, f) => `"data:image/png;base64,${readFileSync(path.join(repo, 'public', f)).toString('base64')}"`);
  },
};

/** Folds the built script and styles into index.html so it opens from a single file. */
const singleFile: Plugin = {
  name: 'single-file',
  enforce: 'post',
  generateBundle(_, bundle) {
    const html = bundle['index.html'];
    if (html?.type !== 'asset') return;
    let page = String(html.source).replace(/<script type="module"[^>]*><\/script>/g, '').replace(/<link rel="stylesheet"[^>]*>/g, '');
    for (const [name, f] of Object.entries(bundle)) {
      if (f.type === 'asset' && name.endsWith('.css')) page = page.replace('</head>', () => `<style>${f.source}</style></head>`);
      else if (f.type === 'chunk') page = page.replace('</body>', () => `<script type="module">${f.code.replace(/\b__VITE_PRELOAD__\w*/g, 'void 0').replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')}</script></body>`);
      else continue;
      delete bundle[name];
    }
    html.source = page;
  },
};

export default defineConfig({
  root,
  publicDir: false,
  plugins: [inlineBrand, singleFile],
  oxc: { jsx: { runtime: 'automatic' } },
  resolve: {
    alias: [
      { find: 'next/link', replacement: shim('next-link.tsx') },
      { find: 'next/navigation', replacement: shim('next-navigation.ts') },
      { find: 'firebase/auth', replacement: shim('firebase-auth.ts') },
      { find: '@/lib/firebase-client', replacement: shim('firebase-auth.ts') },
      { find: '@/lib/url', replacement: shim('router.ts') },
      { find: 'server-only', replacement: shim('empty.ts') },
      { find: '@', replacement: repo },
    ],
  },
  build: { outDir: 'dist', emptyOutDir: true, modulePreload: false, assetsInlineLimit: 1e7, chunkSizeWarningLimit: 1e4, rolldownOptions: { output: { codeSplitting: false } } },
});
