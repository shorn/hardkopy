/* What the reader's browser does with the picture viewer in index.tsx. */
import { browserFunction } from 'hardkopy/browser/browser-function';
import { hydrateWithReact } from 'hardkopy/browser/react';
import { PictureViewer } from './PictureViewer.tsx';

export const hydratePictureViewer = browserFunction(import.meta, hydrateWithReact(PictureViewer));
