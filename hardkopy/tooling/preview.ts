/* Serves the built site from its files: a static file server, no build, no
   rendering. That is the point — it is the only way to look at the artifact
   itself rather than at something reproducing it. A local tool only, never a
   way to host a site.
   The server is internal/static-server.ts, and the compression policy shape
   is declared there with the mechanism that reads it. */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { prefixOf } from '#hardkopy/internal/address.ts';
import { startStaticServer, type CompressionPolicy } from '#hardkopy/internal/static-server.ts';

export type {
  CompressionPolicy,
  EncodingChoice,
  Encoding,
} from '#hardkopy/internal/static-server.ts';

/** Every body unchanged. What the test suite pins: inheriting a policy with a
    size threshold would make transport behaviour a function of fixture byte
    count (doc/code/testability-guide.md). */
export const noCompression: CompressionPolicy = {
  encodings: [],
  minBytes: 0,
  maxBytes: 0,
  types: [],
};

/** CloudFront's automatic compression as documented (aws docs, read 2026-07):
    brotli where the viewer takes it, a 1KB–10MB body band, and a content-type
    list that leaves out the already-compressed formats.

    The quality figures are the one guess. AWS does not publish the levels its
    edge compresses at, and node's brotli default (11) would report sizes
    smaller than production — the flattering direction, and the worst one for a
    tool whose value is that its numbers are honest. Preview approximates the
    transferred size; it does not promise the byte count. */
export const cloudfrontCompression: CompressionPolicy = {
  encodings: [
    { encoding: 'br', quality: 5 },
    { encoding: 'gzip', quality: 6 },
  ],
  minBytes: 1_000,
  maxBytes: 10_000_000,
  types: [
    'text/html',
    'text/css',
    'text/javascript',
    'application/json',
    'application/xml',
    'image/svg+xml',
  ],
};

export interface PreviewOptions {
  /** Absolute path of the consumer-project's root — the built site lives under it
      (the layout convention, rules.md). */
  root: string;
  /** The address the site was built for (BuildOptions.canonicalBase). Preview
      reads the site's prefix from it, and answers the site there. A site
      without a prefix can leave it out. */
  canonicalBase?: string;
  /** Preview port; 4173 when omitted. */
  port?: number;
  /** How bodies reach the browser; `cloudfrontCompression` when omitted, so
      what the Network panel reports is what a reader downloads. Override by
      spreading a preset: `{ ...cloudfrontCompression, minBytes: 0 }`. */
  compression?: CompressionPolicy;
}

export function preview({
  root,
  canonicalBase,
  port = 4173,
  compression = cloudfrontCompression,
}: PreviewOptions): void {
  const siteDir = resolve(root, 'out', 'site');
  /* Checked here because the server cannot: its only filesystem access is a
     per-request read whose failure is a 404, so an unbuilt site and a missing
     page are the same answer — printed under a startup line claiming to serve
     one. */
  if (!existsSync(siteDir)) {
    throw new Error(`[preview] no built site at ${siteDir} — run \`npm run build\` first`);
  }
  const publicDir = resolve(root, 'public');
  startStaticServer(siteDir, publicDir, port, compression, prefixOf(canonicalBase));
}
