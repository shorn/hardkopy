import { islandStarter, pageScriptStart } from 'hardkopy/browser/island-starter';
import { Island } from 'hardkopy/build-library/island';
import { PageScript } from 'hardkopy/build-library/page-script';
import kopi from '#public/kopi.svg';
import type { Metadata } from '#src/metadata.ts';
import ImportedPicture from './imported-picture.md';
import exampleCss from './example.css';
import { listLoadedFiles } from './list-loaded-files.ts';
import Picture from './picture.md';
import pot from './pot.svg';
import Rest from './rest.md';
import Script from './script.md';
import Stylesheet from './stylesheet.md';

export const src = import.meta;

export const metadata: Metadata = {
  title: 'What a page can do',
  description: 'A page with pictures, a script and highlighted code, and how each one is done.',
};

export const stylesheets = [exampleCss];

const LoadedFiles = () => (
  <Island startedBy={islandStarter} on={pageScriptStart} runInBrowser={listLoadedFiles}>
    <div className="loaded-files">
      <button type="button">List the files</button>
      <ul aria-live="polite" />
    </div>
  </Island>
);

export const body = () => (
  <>
    <h1>{metadata.title}</h1>
    <img src={kopi} alt="A cup of kopi" width="160" height="140" />
    <Picture />
    <ImportedPicture />
    <img src={pot} alt="A coffee pot with a long spout" />
    <Stylesheet />
    <div className="beans" />
    <Script />
    <LoadedFiles />
    <PageScript src={islandStarter} />
    <Rest />
  </>
);
