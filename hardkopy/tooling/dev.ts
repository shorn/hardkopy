/* The same compiler as build, in watch mode: pages prerender per request
   rather than once into out/site/. This file holds only the option type. The
   server is internal/build/dev-server.ts. */
import { startDevServer } from '#hardkopy/internal/build/dev-server.ts';
import type { BuildOptions } from '#hardkopy/tooling/build.ts';

/** Build's options, and a port. Give both the same ones, or dev and the build
    disagree about what the site has. Without `robots` here, for example, a markdown
    link to /robots.txt is an error in dev and not in the build. */
export interface DevOptions extends BuildOptions {
  /** Dev server port; 5173 when omitted. */
  port?: number;
}

export async function dev(cfg: DevOptions): Promise<void> {
  await startDevServer({ ...cfg, port: cfg.port ?? 5173 });
}
