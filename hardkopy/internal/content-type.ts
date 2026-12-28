/* What a file is sent to a browser as. A file's extension is the only record of
   its type (output-format.md), so dev and preview both go by it.

   Must not import vite, because preview imports this file and has no other use
   for vite. */
import { extname } from 'node:path';

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json',
  '.xml': 'application/xml',
  // Not in preview's compression types: application/atom+xml is absent from
  // CloudFront's documented compress list (aws docs, read 2026-08).
  '.atom': 'application/atom+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

export const contentTypeOf = (file: string): string =>
  CONTENT_TYPES[extname(file)] ?? 'application/octet-stream';

/** The kinds of image that a site can import, in TSX and in markdown
    (internal/image-modules.ts). An import of any other kind isn't Hardkopy's, and
    gets no types either (internal/sidecar.ts). */
export const imageExtensions: readonly string[] = ['.png', '.jpg', '.gif', '.svg'];

export const isImage = (file: string): boolean => imageExtensions.includes(extname(file));
