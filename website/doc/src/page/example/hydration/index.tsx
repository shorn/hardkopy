/* The same picture viewer as on the page enhancement/, done with React. */
import { islandStarter, visible } from 'hardkopy/browser/island-starter';
import { FunctionRenderedIsland } from 'hardkopy/build-library/function-rendered-island';
import { PageScript } from 'hardkopy/build-library/page-script';
import { renderWithReact } from 'hardkopy/build-library/render-with-react';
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
    <FunctionRenderedIsland
      startedBy={islandStarter}
      on={visible}
      props={{ startAt: 0 }}
      renderInBuild={renderWithReact(PictureViewer)}
      runInBrowser={hydratePictureViewer}
    />
    <PageScript src={islandStarter} />
  </>
);
