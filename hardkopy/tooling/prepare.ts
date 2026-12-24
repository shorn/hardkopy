/* Arranges the filesystem so references resolve before anything else runs:
   - stage — mirror the site's asset store into out/asset-root/, where stylesheet
     url() refs and asset refs point
   - generate — write a sidecar for every content file (md, css, images)
     under src/ and out/asset-root/, so content imports typecheck

   Ordered stage-then-generate: the sidecar walk covers the freshly mirrored
   store. Everything it needs arrives as plain data because it runs on bare
   node with nothing built yet, so it can never load the sitemap. */
import { resolve } from 'node:path';
import { generateSidecars } from '#hardkopy/internal/sidecar.ts';
import { mirrorAssetStore } from '#hardkopy/internal/stage.ts';

export interface PrepareOptions {
  /** Absolute path of the site package root — src/ and the generated mirror
      live under it (the layout convention, rules.md). */
  root: string;
  /** Absolute path of the site's local asset store. Outside the site root, so
      the site names it rather than Hardkopy assuming it. Omitted by a site
      with no store assets. */
  assetStore?: string;
}

export async function prepare({ root, assetStore }: PrepareOptions): Promise<void> {
  if (assetStore !== undefined) {
    await mirrorAssetStore({ storeDir: assetStore, destDir: resolve(root, 'out', 'asset-root') });
  }
  for (const f of await generateSidecars(root)) console.log(`content types regenerated: ${f}`);
}
