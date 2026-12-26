/* The kinds of picture that Hardkopy publishes. They are listed here and
   nowhere else, because everything that handles a picture has to agree on
   them: the import (internal/image-modules.ts), its type (internal/sidecar.ts),
   a markdown image (internal/md-transform.ts), and the type that dev and
   preview send. A kind that only some of them know is missing from the built
   site, or shows in one place and not in another.

   Must not import vite, because preview imports this file and has no other use
   for vite. */
import { extname } from 'node:path';

/** Each kind's extension, and the content type a server sends it as. */
export const imageMimeByExtension: Readonly<Record<string, string>> = {
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};

/** The content type of a picture, by its file's extension. Undefined for a file
    that isn't one of the kinds. Capitals count as small letters, because a
    camera writes `.JPG`. */
export const imageMime = (file: string): string | undefined =>
  imageMimeByExtension[extname(file).toLowerCase()];
