/* The same template twice, so the second heading of each is on the page twice. The
   page reads the ids from renders of its own, as a site does that makes a table
   of contents, or puts a link to itself into every heading. */
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { md } from './md-vocabulary.tsx';

const Method = ({ name }: { name: string }) => md`
  ## ${name}

  It gives [a result](#result).

  ### Result
`;

const headingsOf = (text: ReactNode): (readonly [id: string, words: string])[] =>
  [...renderToStaticMarkup(text).matchAll(/<h\d id="([^"]*)">(.*?)<\/h\d>/g)].map(
    ([, id = '', words = '']) => [id, words],
  );

const Contents = ({ of }: { of: ReactNode }) => (
  <nav>
    {headingsOf(of).map(([id, words]) => (
      <a key={id} href={`#${id}`}>
        {words}
      </a>
    ))}
  </nav>
);

const Linked = ({ children }: { children: ReactNode }) => (
  <div
    dangerouslySetInnerHTML={{
      __html: renderToStaticMarkup(children).replace(
        /<(h\d) id="([^"]*)">/g,
        '<$1 id="$2"><a href="#$2">#</a> ',
      ),
    }}
  />
);

const open = <Method name="open" />;
const close = <Method name="close" />;

// here no page is being rendered
const [first] = headingsOf(open);

export function Methods(): ReactNode {
  return (
    <>
      <Contents
        of={
          <>
            {open}
            {close}
          </>
        }
      />
      <a href={`#${first?.[0]}`}>the first one</a>
      <Linked>
        {open}
        <Contents of={close} />
        {close}
      </Linked>
    </>
  );
}
