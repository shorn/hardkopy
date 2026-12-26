/* Running one of the long-lived verbs as a process the tests can stop.

   What it has to get right, each costing a whole run when it does not:
   - the child is spawned as node, never through npm: killing an npm wrapper
     leaves the node process it started still holding the port
   - teardown waits for the port to be free rather than for the process to
     exit, because the next test may want the same one
   - the child does not inherit the caller's NODE_ENV (devEnv, below) */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { connect } from 'node:net';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const serveScript = resolve(dirname(fileURLToPath(import.meta.url)), 'serve.ts');

/** preview()'s and dev()'s own defaults, copied (tooling/preview.ts,
    tooling/dev.ts). Fixed ports are safe where npm test runs — the suite has
    its container to itself (doc/code/testing.md); under `npm run test:host`,
    keeping them free is the developer's own business. */
const PREVIEW_PORT = 4173;
const DEV_PORT = 5173;
export interface FixtureServer {
  url: string;
  /** Kills the child and waits until its port is free again. */
  stop: () => Promise<void>;
}

/** The built site, served by preview. The preset is named
    rather than inherited: the suite runs uncompressed so a fixture growing past
    a size threshold cannot change what the transport does, and the one test
    that is about compression asks for the real policy
    (doc/code/testability-guide.md).
    A site with a prefix needs its canonicalBase, here and in startDev. The url
    that comes back is the server's root, without the prefix. */
export const startPreview = (
  root: string,
  compression: 'none' | 'cloudfront' = 'none',
  canonicalBase?: string,
): Promise<FixtureServer> =>
  start('preview', root, PREVIEW_PORT, [
    compression,
    ...(canonicalBase === undefined ? [] : [canonicalBase]),
  ]);

/** The dev server, rendering per request out of the same host build uses. Two at
    once need a port each. */
export const startDev = (
  root: string,
  canonicalBase?: string,
  port = DEV_PORT,
): Promise<FixtureServer> =>
  start(
    'dev',
    root,
    port,
    // dev has no compression, but the address comes after it in serve.ts's argv
    canonicalBase === undefined ? [] : ['none', canonicalBase],
  );

async function start(
  verb: 'preview' | 'dev',
  root: string,
  port: number,
  /** Appended to serve.ts's argv, after the port. */
  args: readonly string[] = [],
): Promise<FixtureServer> {
  const child = spawn(process.execPath, [serveScript, verb, root, String(port), ...args], {
    stdio: 'inherit',
    env: devEnv(),
  });
  // undefined until it exits, so both the startup wait and stop() can ask
  // whether there is still a process to wait on.
  let exitCode: number | null | undefined;
  child.once('exit', (code) => {
    exitCode = code;
  });

  await until(async () => {
    if (exitCode !== undefined) {
      throw new Error(`${verb} server exited before it listened (code ${String(exitCode)})`);
    }
    return isBound(port);
  }, `${verb} to listen on ${port}`);

  return {
    url: `http://localhost:${port}`,
    stop: async () => {
      if (exitCode === undefined) {
        child.kill();
        await once(child, 'exit');
      }
      await until(async () => !(await isBound(port)), `port ${port} to free`);
    },
  };
}

/** The environment `npm run dev` would start in, which is not the one a test
    process is in: build() pins NODE_ENV=production (tooling/build.ts, so the
    client build is not silently the development React), and a spawned child
    inherits it. Left in place, React Fast Refresh switches itself off and a
    React island never activates in dev at all. */
function devEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env['NODE_ENV'];
  return env;
}

/** Whether anything accepts a connection on a port. A TCP probe rather than a
    request, because a request would make dev render a page. */
const isBound = (port: number): Promise<boolean> =>
  new Promise((settle) => {
    const socket = connect({ port, host: '127.0.0.1' });
    socket.once('connect', () => {
      socket.destroy();
      settle(true);
    });
    socket.once('error', () => {
      socket.destroy();
      settle(false);
    });
  });

async function until(
  ready: () => Promise<boolean>,
  what: string,
  timeoutMs = 20_000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await ready()) return;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error(`timed out after ${timeoutMs}ms waiting for ${what}`);
}
