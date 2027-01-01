// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';

import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://livewebstudios.com',
  // Flat .html files at root (e.g. /work.html) so relative asset paths
  // (images/logoRGB.png) resolve from every page per the LWS path rule.
  // Netlify serves these at clean /work URLs. inlineStylesheets 'always'
  // keeps CSS inside each page: no /_astro/*.css root-relative <link>s,
  // which would break the path rule on a host move.
  build: { format: 'file', inlineStylesheets: 'always' },
  // CSS minifier targets. Without these the minifier assumes a modern-only
  // baseline and collapses a `backdrop-filter` / `-webkit-backdrop-filter`
  // pair down to whichever of the two came LAST in the source, because to it
  // they are the same property declared twice. That silently shipped a
  // webkit-only backdrop-filter for months: Chrome does not implement
  // `-webkit-backdrop-filter` at all, so every glass surface on the site
  // (hero panels, .glass cards, the nav and mega panels) rendered flat in
  // Chrome while looking correct in `astro dev`, which does not minify.
  // Naming safari15 makes the minifier emit the prefix itself and keep the
  // standard property, so both browsers get a working declaration.
  vite: { build: { cssTarget: ['chrome90', 'edge90', 'firefox90', 'safari15'] } },
  integrations: [stripHtmlComments(), relativeAstroAssets(), react(), sitemap({
    // Keep noindex pages (form destinations, client guide) out of the sitemap
    // so it never contradicts their robots meta.
    filter: (page) =>
      !page.includes('/thank-you') &&
      !page.includes('/newsletter/thanks') &&
      !page.includes('/add-remove-photo') &&
      !page.includes('/admin') &&
      !page.includes('/forms/') &&
      !page.includes('/hlink') &&
      !page.includes('/clients/') &&
      !page.includes('/video-shoot-demo') &&
      !page.includes('/404'),
  })]
});

/**
 * Source comments are for whoever edits these files, not for whoever views the
 * page. The launch audit (2026-09-16) found 103 em dashes shipped inside HTML
 * comments across 27 pages, several of them build notes narrating edits
 * ("<!-- em-dash: ... -> comma -->"). Zero were visible copy, so no rule was
 * broken, but developer commentary has no reason to reach a client's browser.
 *
 * Strips only HTML comments, and only from the built output:
 *   - conditional comments (<!--[if ...]>) are preserved, since removing one
 *     changes behaviour rather than just stripping a note
 *   - comments inside <script> and <style> are left alone, because "<!--" in
 *     JS or CSS is code, not markup, and cutting it would break the file
 */
function stripHtmlComments() {
  return {
    name: 'lws-strip-html-comments',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const { readdirSync, statSync, readFileSync, writeFileSync } = await import('node:fs');
        const { join } = await import('node:path');
        // Jon 2026-09-17: dir.pathname on Windows yields "/C:/Users/..." so
        // join() built "C:\C:\Users\..." and the walk threw ENOENT, meaning
        // comments were never stripped on the Windows machine (Mac and the
        // Linux Netlify builder happened to work). fileURLToPath is correct
        // on all three.
        const { fileURLToPath } = await import('node:url');
        const files = [];
        (function walk(d) {
          for (const e of readdirSync(d)) {
            const p = join(d, e);
            if (statSync(p).isDirectory()) walk(p);
            else if (e.endsWith('.html')) files.push(p);
          }
        })(fileURLToPath(dir));

        let removed = 0;
        for (const f of files) {
          const html = readFileSync(f, 'utf8');
          // Protect script/style bodies, strip comments, then restore them.
          const parked = [];
          let out = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, (m) => {
            parked.push(m);
            return `\u0000LWS${parked.length - 1}\u0000`;
          });
          out = out.replace(/<!--[\s\S]*?-->/g, (m) => {
            if (/^<!--\[if/i.test(m)) return m; // conditional comment
            removed++;
            return '';
          });
          out = out.replace(/\u0000LWS(\d+)\u0000/g, (_, i) => parked[Number(i)]);
          if (out !== html) writeFileSync(f, out);
        }
        logger.info(`stripped ${removed} HTML comment(s) from ${files.length} page(s)`);
      },
    },
  };
}

/**
 * LWS path rule for bundled scripts. inlineStylesheets keeps CSS out of
 * /_astro/, but a script too big to inline (the three.js crane hero, Jon
 * 2026-09-26) still ships as <script src="/_astro/...">, root-relative, which
 * breaks on the next host move. Rewrite every /_astro/ reference in the built
 * HTML to a path relative to that page's folder. Chunks import each other with
 * "./" paths, so only the HTML needs touching.
 */
function relativeAstroAssets() {
  return {
    name: 'lws-relative-astro-assets',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const { readdirSync, statSync, readFileSync, writeFileSync } = await import('node:fs');
        const { join, relative, dirname, sep } = await import('node:path');
        const { fileURLToPath } = await import('node:url');
        const root = fileURLToPath(dir);
        const files = [];
        (function walk(d) {
          for (const e of readdirSync(d)) {
            const p = join(d, e);
            if (statSync(p).isDirectory()) walk(p);
            else if (e.endsWith('.html')) files.push(p);
          }
        })(root);

        let fixed = 0;
        for (const f of files) {
          const html = readFileSync(f, 'utf8');
          const up = relative(dirname(f), root).split(sep).join('/');
          const prefix = up ? `${up}/` : '';
          const rel = () => {
            fixed++;
            return `${prefix}_astro/`;
          };
          // src/href (scripts, <img>) and data-* (the /clients/vysyn-assets
          // lightbox's full-size URL), then every candidate in a srcset, not
          // just the first: astro:assets <Picture> writes
          // srcset="/_astro/a.avif 400w, /_astro/b.avif 800w".
          const out = html
            .replace(/(src|href|data-[\w-]+)="\/_astro\//g, (_, attr) => `${attr}="${rel()}`)
            .replace(/\bsrcset="([^"]*)"/g, (_, v) =>
              `srcset="${v.replace(/(^|,\s*)\/_astro\//g, (_m, sep) => `${sep}${rel()}`)}"`);
          if (out !== html) writeFileSync(f, out);
        }
        logger.info(`made ${fixed} /_astro/ reference(s) relative`);
      },
    },
  };
}
