/* npm test: the suite, in a container.

   The suite binds fixed ports and rebuilds shared fixture dirs, so it must
   not share a machine with the developer's own servers or with a second run.
   A container makes that structural — the suite cannot see a host process, so
   there is nothing to collide with and nothing to kill (doc/code/testing.md).
   Headed debugging needs the host browser: that is `npm run test:host`.

   Everything stays inside except out/, mounted so traces land where the
   developer reads them. Arguments pass through to playwright:
   `npm test -- hardkopy/test/dev.test.ts`. */
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/* A missing precondition names itself and its one-line fix, because an
   unnamed setup failure reads as a broken test run — the defect this file
   exists to remove. */
function requireDocker(): void {
  console.log('probing docker …');
  const probe = spawnSync('docker', ['version', '--format', '{{.Server.Version}}']);
  if (probe.error) {
    console.error(
      'docker is not installed — npm test runs the suite in a container (doc/code/testing.md)',
    );
    process.exit(1);
  }
  if (probe.status !== 0) {
    console.error('Docker Desktop is not running — start it, then re-run npm test');
    process.exit(1);
  }
}

/** Builds the image and returns its id. -q keeps a cached rebuild to one line
    while a failing build still reports on stderr. The id, not a tag, is what
    runs: concurrent runs each run exactly what they built. The build starts at
    the top of the repo, because docker can only copy files from the folder it
    starts in, and the image needs both package.json files. */
function buildImage(): string {
  console.log('building the test image …');
  const build = spawnSync('docker', ['build', '-q', '-f', 'hardkopy/test/Dockerfile', '.'], {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const image = (build.stdout ?? '').trim();
  if (build.status !== 0 || image === '') {
    console.error('test image failed to build (details above)');
    process.exit(1);
  }
  return image;
}

function run(image: string, args: readonly string[]): never {
  console.log('starting the suite …');
  const out = resolve(root, 'out');
  mkdirSync(out, { recursive: true });
  const suite = spawnSync(
    'docker',
    [
      'run',
      '--rm',
      // playwright's own docker guidance (1.62): chromium exhausts the
      // default /dev/shm without it
      '--ipc=host',
      // out/ rather than out/test-results, though test-results is all the
      // suite writes: playwright clears its output by removing and recreating
      // the dir, and a mount point itself cannot be removed. Machine-owned on
      // both sides. Concurrent runs share it, so their traces overwrite; the
      // runs themselves stay independent
      '-v',
      `${out.replaceAll('\\', '/')}:/hardkopy/out`,
      image,
      ...args,
    ],
    { stdio: 'inherit' },
  );
  process.exit(suite.status ?? 1);
}

requireDocker();
run(buildImage(), process.argv.slice(2));
