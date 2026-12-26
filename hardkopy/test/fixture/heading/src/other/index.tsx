/* The links that go to the top of a page, for which no element needs an id, and one
   that has the browser look for a text. */
import Other from './other.md';

export const src = import.meta;
export const metadata = { title: 'Other' };
export const body = () => (
  <>
    <Other />
    <a href="#top">Back to top</a>
    <a href="/#top">Top of the first page</a>
    <a href="/#">The first page</a>
    <a href="/#:~:text=Installing">Installing</a>
  </>
);
