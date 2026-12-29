/* A page without an island, that lists stylesheets of its own. The code of an island on
   the home page imports one of them. */
import { routeTo } from '#hardkopy/build-library/route.ts';
import { src as home } from './home.tsx';
import loadCss from './load.css';
import otherCss from './other.css';

export const src = import.meta;
export const metadata = { title: 'Other' };
export const stylesheets = [otherCss, loadCss];
export const body = () => (
  <>
    <h1>a text that only the other page has</h1>
    <a href={routeTo(home)}>home</a>
  </>
);
