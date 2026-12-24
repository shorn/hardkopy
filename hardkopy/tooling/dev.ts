/* The same compiler as build, in watch mode: pages prerender per request
   rather than once into out/site/.

   This file holds only the option type and the highlighter a whole session
   shares — building one per request would cost seconds each. The server is
   internal/dev-server.ts. */
import { startDevServer } from '#hardkopy/internal/dev-server.ts';
import { createHighlight, type BuildOptions } from '#hardkopy/tooling/build.ts';

/** Build's options minus robots: that is compose's input, and dev never
    composes — pages render per request, nothing derives sitemap.xml or
    robots.txt. canonicalBase is here for the site's prefix. A site without a
    prefix can leave it out. */
export interface DevOptions extends Omit<BuildOptions, 'robots'> {
  /** Dev server port; 5173 when omitted. */
  port?: number;
}

export async function dev(cfg: DevOptions): Promise<void> {
  // Never disposed: the session ends with the process.
  const { highlight } = await createHighlight(cfg.highlight);

  await startDevServer({
    root: cfg.root,
    sitemap: cfg.sitemap,
    port: cfg.port ?? 5173,
    highlight,
    canonicalBase: cfg.canonicalBase,
  });
}
