/* A fixture's script/preview.ts and script/dev.ts, in one file.

   Both verbs listen until the process ends, so a test that has to stop one can
   only do it by owning the process — this is what it spawns. Options arrive as
   argv because that is all a spawn boundary carries; it is the same bootstrap
   ring a consumer-project's own scripts live in (design/rules.md).

   Run with:
     node hardkopy/test/serve.ts <preview|dev> <root> <port> [canonicalBase] [robots] */
import { dev } from '#hardkopy/tooling/dev.ts';
import { preview } from '#hardkopy/tooling/preview.ts';

const [verb, root, port, canonicalBase, robots] = process.argv.slice(2);
if (root === undefined || port === undefined) {
  throw new Error(
    'usage: node hardkopy/test/serve.ts <preview|dev> <root> <port> [canonicalBase] [robots]',
  );
}
const address = canonicalBase === undefined ? {} : { canonicalBase };

if (verb === 'preview') {
  await preview({ root, port: Number(port), ...address });
} else if (verb === 'dev') {
  await dev({
    root,
    port: Number(port),
    sitemap: 'src/sitemap.tsx',
    ...address,
    ...(robots === undefined ? {} : { robots }),
  });
} else {
  throw new Error(`unknown verb: ${verb} (expected preview or dev)`);
}
