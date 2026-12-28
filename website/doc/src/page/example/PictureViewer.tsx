/* A sketch, and not a design: Hardkopy can't build this. It's here to find out how a site's
   code should read (/doc/ai/temp/shorn/build-and-browser/principles.md).

   It isn't meant for the finished site. It's only here as an example of hydration.

   Shows one picture at a time. index.tsx uses this twice: for the page's HTML, which the build
   makes, and for what React does with that HTML in the browser. The button only works after
   that. */
import { useState } from 'react';
import { routeTo } from 'hardkopy/anywhere/route';
import kopi from '#public/kopi.svg';
import { src as limitations } from '#src/page/intro/limitations.tsx';
import bean from './bean.svg';
import pot from './pot.svg';

const pictures = [
  // Two ways to write the address of public/kopi.svg. Only one of them should stay.
  { address: kopi, alt: 'A cup of kopi' },
  { address: '/kopi.svg', alt: 'The same cup of kopi' },
  { address: bean, alt: 'A coffee bean' },
  { address: pot, alt: 'A coffee pot with a long spout' },
] as const;

export function PictureViewer({ startAt }: { startAt: number }) {
  const [shown, setShown] = useState(startAt);
  const picture = pictures[shown % pictures.length] ?? pictures[0];
  return (
    <figure>
      <img src={picture.address} alt={picture.alt} width="160" height="140" />
      <figcaption>
        <button type="button" onClick={() => setShown(shown + 1)}>
          Next picture
        </button>
        <a href={routeTo(limitations)}>Which kinds of picture can I use?</a>
      </figcaption>
    </figure>
  );
}
