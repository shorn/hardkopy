/* A sketch, and not a design: Hardkopy can't build this. It's here to find out how a site's
   code should read (/doc/ai/temp/shorn/build-and-browser/principles.md).

   The same picture viewer as on the page enhancement/, done with React. */
import { islandStarter } from 'hardkopy/browser/island-starter';
import { Island } from 'hardkopy/build-library/island';
import { PageScript } from 'hardkopy/build-library/page-script';
import type { Metadata } from '#src/metadata.ts';
import { hydratePictureViewer } from './hydrate-picture-viewer.ts';
import { PictureViewer } from './PictureViewer.tsx';

export const src = import.meta;

export const metadata: Metadata = {
  title: 'React hydration',
  description: 'A React component that the build renders, and that React takes over in the browser.',
};

export const body = () => (
  <>
    <h1>{metadata.title}</h1>
    <p>The first picture is in the page. The button works once React has taken over.</p>
    <Island
      startedBy={islandStarter}
      on="visible"
      runInBrowser={hydratePictureViewer}
      props={{ startAt: 0 }}
    >
      <PictureViewer startAt={0} />
    </Island>
    <PageScript src={islandStarter} />
  </>
);
