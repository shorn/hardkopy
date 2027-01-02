/* Serves the built site from its files, with Vite's own preview server: no build, no
   rendering. That is the point — it is the only way to look at the artifact
   itself rather than at something reproducing it. A local tool only, never a
   way to host a site. */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { preview as vitePreview } from 'vite';
import { prefixOf } from '#hardkopy/internal/site/address.ts';

export interface PreviewOptions {
  /** Absolute path of the consumer-project's root — the built site lives under it
      (the folder convention, rules.md). */
  root: string;
  /** The address the site was built for (BuildOptions.canonicalBase). Preview
      reads the site's prefix from it, and answers the site there. A site
      without a prefix can leave it out. */
  canonicalBase?: string;
  /** Preview port; 4173 when omitted. */
  port?: number;
}

export async function preview({ root, canonicalBase, port = 4173 }: PreviewOptions): Promise<void> {
  const siteDir = resolve(root, 'out', 'site');
  // Vite only checks this for its own command line (vite 8.0.16). Without the check, an
  // unbuilt site is a server that has no pages.
  if (!existsSync(siteDir)) {
    throw new Error(`[preview] no built site at ${siteDir} — run \`npm run build\` first`);
  }
  const server = await vitePreview({
    root,
    // The site is finished, so nothing in the site's vite.config applies to it.
    configFile: false,
    base: `${prefixOf(canonicalBase)}/`,
    // Finds help.html for /help. Vite's default also answers a missing page with the home page.
    appType: 'mpa',
    build: { outDir: siteDir },
    // Loopback only, because nothing in preview is hardened. Without strictPort, Vite
    // takes the next free port when something else is on this one.
    preview: { host: '127.0.0.1', port, strictPort: true },
  });
  server.printUrls();
}
