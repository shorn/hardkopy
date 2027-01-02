/* Mirrors the consumer-project's local asset store into out/asset-root/ — the
   generated tree references point at: stylesheet url() refs reach it relatively,
   and typed asset refs resolve against it. Whatever resolves there is validated
   by the phase that reads it, so a missing asset fails the build instead of
   404ing in a reader's browser.

   A pure fs copy — no network, no transforms, no declarations: a store key IS
   the site tree path it serves, so there is nothing to list and nothing to
   map. Where the store lives arrives as an option, because it sits outside
   the consumer-project's root and Hardkopy never assumes it. */
import { cp, rm, stat } from 'node:fs/promises';

export interface MirrorOptions {
  /** Absolute path of the consumer-project's local asset store — the synced mirror
      of the shared store. */
  storeDir: string;
  /** Absolute path of the mirror target, out/asset-root/. */
  destDir: string;
}

export async function mirrorAssetStore({ storeDir, destDir }: MirrorOptions): Promise<void> {
  try {
    await stat(storeDir);
  } catch (err) {
    throw new Error(`[stage] asset store not found: ${storeDir} — populate it first`, {
      cause: err,
    });
  }
  await rm(destDir, { recursive: true, force: true });
  await cp(storeDir, destDir, { recursive: true });
  console.log('asset store mirrored into out/asset-root');
}
