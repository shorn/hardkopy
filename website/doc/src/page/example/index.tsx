import { islandStarter } from 'hardkopy/browser/island-starter';
import { reactHydrates } from 'hardkopy/browser/react';
import { Island } from 'hardkopy/build-library/island';
import type { Metadata } from '#src/metadata.ts';
import ImportedPicture from './imported-picture.md';
import type exampleBundle from './bundle.ts';
import Picture from './picture.md';
import { PictureViewer } from './PictureViewer.tsx';
import pot from './pot.svg';
import Rest from './rest.md';
import Script from './script.md';
import Stylesheet from './stylesheet.md';

export const src = import.meta;

export const metadata: Metadata = {
  title: 'What a page can do',
  description: 'A page with pictures, a script and highlighted code, and how each one is done.',
};

export { default as bundle } from './bundle.ts';

const LoadedFiles = () => (
  <Island name={'LoadedFiles' satisfies keyof typeof exampleBundle.islands}>
    <div className="loaded-files">
      <button type="button">List the files</button>
      <ul aria-live="polite" />
    </div>
  </Island>
);

export const body = () => (
  <>
    <h1>{metadata.title}</h1>
    <img src="/hardkopy/kopi.svg" alt="A cup of kopi" width="160" height="140" />
    <Picture />
    <ImportedPicture />
    <img src={pot} alt="A coffee pot with a long spout" />
    {/* A sketch: see PictureViewer.tsx. LoadedFiles, above, is still written the old way. */}
    <Island
      startedBy={islandStarter}
      on="scrolledIntoView"
      run={reactHydrates(PictureViewer)}
      props={{ startAt: 0 }}
    >
      <PictureViewer startAt={0} />
    </Island>
    <Stylesheet />
    <div className="beans" />
    <Script />
    <LoadedFiles />
    <Rest />
  </>
);
