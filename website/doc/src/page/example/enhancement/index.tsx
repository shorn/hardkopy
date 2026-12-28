/* A sketch, and not a design: Hardkopy can't build this. It's here to find out how a site's
   code should read (/doc/ai/temp/shorn/build-and-browser/principles.md).

   The same picture viewer as on the page hydration/, done without a framework. */
import { islandStarter } from 'hardkopy/browser/island-starter';
import { Island } from 'hardkopy/build-library/island';
import { PageScript } from 'hardkopy/build-library/page-script';
import type { Metadata } from '#src/metadata.ts';
import { pictures } from '#src/page/example/pictures.ts';
import { showOneAtATime } from './show-one-at-a-time.ts';

export const src = import.meta;

export const metadata: Metadata = {
  title: 'Progressive enhancement',
  description: 'A page that works without JavaScript, and that a script makes better.',
};

export const body = () => (
  <>
    <h1>{metadata.title}</h1>
    <p>Without JavaScript, all of the pictures are here. With it, you see one at a time.</p>
    <Island startedBy={islandStarter} on="pageScriptStart" runInBrowser={showOneAtATime}>
      {pictures.map(({ address, alt }) => (
        <img key={alt} src={address} alt={alt} width="160" height="140" />
      ))}
    </Island>
    <PageScript src={islandStarter} />
  </>
);
