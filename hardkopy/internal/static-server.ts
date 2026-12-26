/* Preview's server: a static file server over a built site dir. It is a quick
   local tool for looking at the artifact and never a way to host a site —
   nothing in it is hardened, which is why it listens on loopback only.

   It answers the site's URLs from the files, by the rule the output itself
   follows: `/` is index.html, a page's URL is its file's path without
   `.html`, and every other file sits at its own path. A page's file name is
   not a URL, so /about.html misses, and a miss is answered with the site's
   404.html at status 404. A `.html` file that came from public/ is not a page,
   and nothing in the output tells the two apart, so this also looks in public/.
   An eligible body comes back compressed — the transferred sizes in the Network
   panel are most of what preview is opened for.

   A site with a prefix (internal/address.ts) is answered under its prefix, as
   on its real host. Any other URL gets a 404 that says where the site is.

   The policy shape lives here with the mechanism that reads it; the presets a
   caller picks between are in tooling/preview.ts. */
import http from 'node:http';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import { decodePath, outsideSiteHtml, withoutPrefix } from '#hardkopy/internal/address.ts';
import { imageMimeByExtension } from '#hardkopy/internal/image-kind.ts';

const MIME: Record<string, string> = {
  ...imageMimeByExtension,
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
  '.ico': 'image/x-icon',
};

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

/** What one URL path may name in the site dir, in order: a file at its own
    path, then the page whose URL this is — the same path with `.html` added.
    The second is tried for every path, because a dot in a page's URL is part
    of its name and not a file extension. A page's file name is not a URL, so
    a path ending in `.html` names nothing, and neither do /index and /404. A
    `.html` file from public/ is the other way round: it is at its own path, and
    is not the page of a path without the `.html`. */
function candidatePaths(urlPath: string, publicDir: string): string[] {
  if (urlPath === '/') return [ROOT_FILE];
  const path = urlPath.replace(/^\/+/, '');
  const isFromPublic = (file: string): boolean => existsSync(join(publicDir, file));
  if (path.endsWith('.html')) return isFromPublic(path) ? [path] : [];
  if (path === 'index' || path === '404' || isFromPublic(`${path}.html`)) return [path];
  return [path, `${path}.html`];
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

/** The first candidate present under the site dir, with the type its
    extension names. */
async function readFirst(dir: string, candidates: readonly string[]): Promise<ServedFile | null> {
  for (const candidate of candidates) {
    const filePath = normalize(join(dir, candidate));
    // path-traversal guard; the separator keeps out a folder such as site-old/
    if (!filePath.startsWith(`${dir}${sep}`)) continue;
    const data = await readIfPresent(filePath);
    if (data === null) continue;
    const contentType = MIME[extname(filePath).toLowerCase()] ?? 'application/octet-stream';
    return { data, contentType };
  }
  return null;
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
    const urlPath = decodePath(path);
    const accepted = req.headers['accept-encoding'] ?? '';

    const file = await readFirst(dir, candidatePaths(urlPath, publicDir));
    if (file !== null) {
      send(res, 200, file, compression, accepted);
      return;
    }
    // A miss is answered with the site's own notFound page. The bare text is
    // for a site that declares none.
    const notFound = await readFirst(dir, [NOT_FOUND_FILE]);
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
