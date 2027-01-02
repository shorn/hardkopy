/* What dev sends a file to a browser as. A file's extension is the only record of
   its type (output-format.md). */
import { extname } from 'node:path';

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json',
  '.xml': 'application/xml',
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
    (internal/source/image-modules.ts). An import of any other kind isn't Hardkopy's, and
    gets no types either (internal/source/sidecar.ts). */
export const imageExtensions: readonly string[] = ['.png', '.jpg', '.gif', '.svg'];

export const isImage = (file: string): boolean => imageExtensions.includes(extname(file));
