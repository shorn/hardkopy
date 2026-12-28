/* Preview's server: a static file server over a built site dir. It is a quick
   local tool for looking at the artifact and never a way to host a site —
   nothing in it is hardened, which is why it listens on loopback only.

   It answers the site's URLs from the files, by the rule the output itself
   follows: `/` is index.html, a page's URL is its file's path without
   `.html`, and every other file sits at its own path. A page's file name is
   not a URL, so /about.html misses, and a miss is answered with the site's
   404.html at status 404. A `.html` file that came from public/ isn't a page,
   and is only at its own name. An eligible body comes back compressed — the
   transferred sizes in the Network panel are most of what preview is opened
   for.

   A site with a prefix (internal/address.ts) is answered under its prefix, as
   on its real host. Any other URL gets a 404 that says where the site is.

   The policy shape lives here with the mechanism that reads it; the presets a
   caller picks between are in tooling/preview.ts. */
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, normalize } from 'node:path';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import { outsideSiteHtml, readAddress, withoutPrefix } from '#hardkopy/internal/address.ts';
import { contentTypeOf } from '#hardkopy/internal/content-type.ts';

export type Encoding = 'br' | 'gzip';

export interface EncodingChoice {
  encoding: Encoding;
  /** brotli quality (0–11) for `br`, zlib level (0–9) for `gzip`. */
  quality: number;
}

/** What a server does to a body before it reaches the browser: a property, not
    a mechanism (doc/code/interface-design-guide.md). Named presets are in
    tooling/preview.ts; a caller overrides one by spreading it. */
export interface CompressionPolicy {
  /** Offered best-first: the first entry the request accepts wins. Empty never
      compresses. */
  encodings: readonly EncodingChoice[];
  /** Bodies smaller or larger than this ship as they are. */
  minBytes: number;
  maxBytes: number;
  /** Eligible content types, matched without parameters — `'text/html'` covers
      the table's `'text/html; charset=utf-8'`. */
  types: readonly string[];
}

const compress: Record<Encoding, (data: Buffer, quality: number) => Buffer> = {
  br: (data, quality) =>
    brotliCompressSync(data, { params: { [constants.BROTLI_PARAM_QUALITY]: quality } }),
  gzip: (data, quality) => gzipSync(data, { level: quality }),
};

/** The two .html files that are not a page at their own path: the root page's
    file, and the notFound page's, which answers every miss. */
const ROOT_FILE = 'index.html';
const NOT_FOUND_FILE = '404.html';

/** The file in the site dir that an address names, or null: a file at its own path,
    or the page whose URL this is, which is the same path with `.html` added.
    The second is tried for every path, because a dot in a page's URL is part
    of its name and not a file extension.

    Nothing in the site dir says whether `help.html` is a page or came from public/,
    so that is read off public/ itself. */
async function fileAt(dir: string, publicDir: string, address: string): Promise<ServedFile | null> {
  const isFromPublic = async (path: string): Promise<boolean> =>
    (await stat(join(publicDir, path)).catch(() => undefined))?.isFile() ?? false;

  const path = address.replace(/^\/+/, '');
  if (path !== '' && (!path.endsWith('.html') || (await isFromPublic(path)))) {
    const file = await readIn(dir, path);
    if (file !== null) return file;
  }
  // The addresses that the two files above would have if they were ordinary pages.
  if (path === 'index' || path === '404') return null;
  const page = path === '' ? ROOT_FILE : `${path}.html`;
  return (await isFromPublic(page)) ? null : readIn(dir, page);
}

/** Whether Accept-Encoding offers this coding. `q=0` means the client refuses
    it (rfc 9110 §12.5.3), which a plain substring test reads backwards; the
    other q-values only rank codings, and the policy's own order decides that
    here. */
function accepts(header: string, encoding: Encoding): boolean {
  for (const entry of header.split(',')) {
    const [name, ...params] = entry.split(';').map((part) => part.trim());
    if (name === encoding) return !params.includes('q=0');
  }
  return false;
}

/** The encoding to answer with, or null to send the file unchanged. */
function chooseEncoding(
  policy: CompressionPolicy,
  contentType: string,
  size: number,
  accepted: string,
): EncodingChoice | null {
  if (size < policy.minBytes || size > policy.maxBytes) return null;
  if (!policy.types.includes(contentType.split(';')[0]?.trim() ?? '')) return null;
  return policy.encodings.find((choice) => accepts(accepted, choice.encoding)) ?? null;
}

const readIfPresent = async (filePath: string): Promise<Buffer | null> => {
  try {
    return await readFile(filePath);
  } catch {
    return null;
  }
};

interface ServedFile {
  data: Buffer;
  contentType: string;
}

/** A file under the site dir, with the type its extension names. */
async function readIn(dir: string, path: string): Promise<ServedFile | null> {
  const filePath = normalize(join(dir, path));
  if (!filePath.startsWith(dir)) return null; // path-traversal guard
  const data = await readIfPresent(filePath);
  return data === null ? null : { data, contentType: contentTypeOf(filePath) };
}

/** Vary is set wherever the policy could have compressed, not only where it
    did: a cache keyed without it would hand a compressed body to a client that
    never asked for one. */
function send(
  res: http.ServerResponse,
  status: number,
  { data, contentType }: ServedFile,
  policy: CompressionPolicy,
  accepted: string,
): void {
  const choice = chooseEncoding(policy, contentType, data.length, accepted);
  const body = choice ? compress[choice.encoding](data, choice.quality) : data;
  res.statusCode = status;
  res.setHeader('content-type', contentType);
  res.setHeader('content-length', body.length);
  if (choice) res.setHeader('content-encoding', choice.encoding);
  if (policy.encodings.length > 0) res.setHeader('vary', 'accept-encoding');
  res.end(body);
}

export function startStaticServer(
  dir: string,
  publicDir: string,
  port: number,
  compression: CompressionPolicy,
  prefix: string,
): void {
  const server = http.createServer(async (req, res) => {
    const path = withoutPrefix((req.url ?? '/').split('?')[0] ?? '/', prefix);
    if (path === undefined) {
      res.statusCode = 404;
      res.setHeader('content-type', 'text/html; charset=utf-8');
      res.end(outsideSiteHtml(prefix));
      return;
    }
    const address = readAddress(path);
    const accepted = req.headers['accept-encoding'] ?? '';

    const file = address === undefined ? null : await fileAt(dir, publicDir, address);
    if (file !== null) {
      send(res, 200, file, compression, accepted);
      return;
    }
    // A miss is answered with the site's own notFound page. The bare text is
    // for a site that declares none.
    const notFound = await readIn(dir, NOT_FOUND_FILE);
    if (notFound !== null) {
      send(res, 404, notFound, compression, accepted);
      return;
    }
    res.statusCode = 404;
    res.end('Not found');
  });

  server.on('error', (err) => {
    // The bind is the collision check — no pre-flight probe. Named here
    // because the alternative is an uncaught-'error' stack burying the fact.
    if ((err as NodeJS.ErrnoException).code === 'EADDRINUSE') {
      console.error(
        `[preview] port ${port} is already in use — something else is listening; free it, or pass a different port`,
      );
      process.exit(1);
    }
    throw err;
  });
  // Loopback only. Preview is a local developer tool and not a public host:
  // nothing in it is hardened, so it must not be reachable from another
  // machine. Without an address node listens on every network interface.
  server.listen(port, '127.0.0.1', () =>
    console.log(`preview: http://localhost:${port}${prefix}/ (serving ${dir})`),
  );
}
