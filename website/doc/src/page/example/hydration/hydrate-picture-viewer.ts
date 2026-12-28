/* A sketch, and not a design: Hardkopy can't build this. It's here to find out how a site's
   code should read (/doc/ai/temp/shorn/build-and-browser/principles.md).

   What the reader's browser does with the picture viewer in index.tsx. */
import { browserFunction } from 'hardkopy/browser/browser-function';
import { reactHydrates } from 'hardkopy/browser/react';
import { PictureViewer } from './PictureViewer.tsx';

export const hydratePictureViewer = browserFunction(import.meta, reactHydrates(PictureViewer));
