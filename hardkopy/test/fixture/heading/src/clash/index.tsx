/* A page where a heading's id is wanted by something else: by the section around
   the markdown, and by the same markdown a second time. Its table of contents
   renders the markdown once more, to read the headings from it. */
import { renderToStaticMarkup } from 'react-dom/server';
import Price from './price.md';

const Contents = () => (
  <ul>
    {[...renderToStaticMarkup(<Price />).matchAll(/<h2 id="([^"]*)">(.*?)<\/h2>/g)].map(
      ([, id, text]) => (
        <li key={id}>
          <a href={`#${id}`}>{text}</a>
        </li>
      ),
    )}
  </ul>
);

export const src = import.meta;
export const metadata = { title: 'Clash' };
export const body = () => (
  <>
    <Contents />
    <section id="price">
      <Price />
    </section>
    <Price />
  </>
);
