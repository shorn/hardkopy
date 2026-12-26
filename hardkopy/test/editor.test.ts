/* What an editor is told about a content import: goal.md, in website/doc/, says
   that references navigate in the IDE with no plugin. Asked of tsserver, the
   service in the typescript package that VS Code uses for TypeScript.

   Contract family (doc/code/testing.md): the claim is about files that prepare
   writes, and no server or browser of Hardkopy's is involved. */
import { spawn } from 'node:child_process';
import { copyFile, readFile, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { fixtureRoot, prepareSite, storeOf, workingCopy } from './fixture.ts';

const tsserver = fileURLToPath(import.meta.resolve('typescript/lib/tsserver.js'));

/** The settings that make a site's content imports resolve
    (site-anatomy.md, in website/doc/). */
const tsconfig = {
  compilerOptions: {
    target: 'esnext',
    module: 'esnext',
    moduleResolution: 'bundler',
    jsx: 'react-jsx',
    allowArbitraryExtensions: true,
    allowImportingTsExtensions: true,
    noEmit: true,
    rootDirs: ['src', 'out/sidecar'],
  },
  include: ['src'],
};

interface Place {
  file: string;
  start: { line: number; offset: number };
}

/** Where "Go to definition" leads from the start of `text` in a file, as
    `file:line`. */
async function definitionOf(root: string, file: string, text: string): Promise<string[]> {
  const path = join(root, file);
  const before = (await readFile(path, 'utf8')).split(text)[0]!.split('\n');
  const position = { file: path, line: before.length, offset: before.at(-1)!.length + 1 };
  const server = spawn(process.execPath, [tsserver, '--disableAutomaticTypingAcquisition'], {
    cwd: root,
    stdio: ['pipe', 'pipe', 'inherit'],
  });
  try {
    const send = (seq: number, command: string, args: object): boolean =>
      server.stdin.write(`${JSON.stringify({ seq, type: 'request', command, arguments: args })}\n`);
    send(1, 'open', { file: path });
    send(2, 'definition', position);
    // each message is one line of JSON, after a header of its own
    for await (const line of createInterface(server.stdout)) {
      if (!line.startsWith('{')) continue;
      const message = JSON.parse(line) as { request_seq?: number; body?: Place[] };
      if (message.request_seq !== 2) continue;
      return (message.body ?? []).map(
        ({ file: at, start }) => `${relative(root, at).replaceAll('\\', '/')}:${start.line}`,
      );
    }
    throw new Error('tsserver ended without an answer');
  } finally {
    server.kill();
  }
}

test('"Go to definition" on a content import opens the content file', async () => {
  const root = await workingCopy('prose');
  await writeFile(join(root, 'tsconfig.json'), JSON.stringify(tsconfig), 'utf8');
  await copyFile(join(root, 'src', 'diagram.png'), join(root, 'src', 'a photo.png'));
  await writeFile(
    join(root, 'src', 'import.ts'),
    `import Prose from './prose.md';\nimport photo from './a photo.png';\nimport shot from './shot.gif';\nexport default [Prose, photo, shot];\n`,
    'utf8',
  );
  await prepareSite(root, { assetStore: storeOf(fixtureRoot('prose')) });

  const targetByText = {
    'Prose from': 'src/prose.md:1',
    "'./prose.md'": 'src/prose.md:1',
    'photo from': 'src/a photo.png:1',
    // prepare copies the asset store here, and this is the copy that the site uses
    'shot from': 'out/asset-root/shot.gif:1',
  };
  await Promise.all(
    Object.entries(targetByText).map(async ([text, target]) => {
      expect(await definitionOf(root, 'src/import.ts', text), text).toEqual([target]);
    }),
  );
});
