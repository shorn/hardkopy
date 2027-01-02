/* Arranges the filesystem so references resolve before anything else runs:
   - stage — mirror the consumer-project's asset store into out/asset-root/, where
     stylesheet url() refs and asset refs point
   - generate — write a sidecar for every content file (md, css, images)
     under src/ and out/asset-root/, so content imports typecheck

   Ordered stage-then-generate: the sidecar walk covers the freshly mirrored
   store. Everything it needs arrives as plain data because it runs on bare
   node with nothing built yet, so it can never load the sitemap. */
import { resolve } from 'node:path';
import { generateSidecars } from '#hardkopy/internal/source/sidecar.ts';
import { mirrorAssetStore } from '#hardkopy/internal/source/stage.ts';

export interface PrepareOptions {
  /** Absolute path of the consumer-project's root — src/ and the generated mirror
      live under it (the folder convention, rules.md). */
  root: string;
  /** Absolute path of the consumer-project's local asset store. Outside the
      consumer-project's root, so the consumer-project names it rather than Hardkopy
      assuming it. Omitted by one with no store assets. */
  assetStore?: string;
}

export async function prepare({ root, assetStore }: PrepareOptions): Promise<void> {
  if (assetStore !== undefined) {
    await mirrorAssetStore({ storeDir: assetStore, destDir: resolve(root, 'out', 'asset-root') });
  }
  for (const f of await generateSidecars(root)) console.log(`content types regenerated: ${f}`);
}
