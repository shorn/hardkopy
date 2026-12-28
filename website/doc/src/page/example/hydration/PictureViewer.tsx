/* A sketch, and not a design: Hardkopy can't build this. It's here to find out how a site's
   code should read (/doc/ai/temp/shorn/build-and-browser/principles.md).

   Shows one picture at a time. It's used twice: index.tsx has the build make the page's HTML
   from it, and hydrate-picture-viewer.ts has React take over that HTML in the browser. The
   button only works after that. */
import { useState } from 'react';
import { routeTo } from 'hardkopy/anywhere/route';
import { pictures } from '#src/page/example/pictures.ts';
import { src as limitations } from '#src/page/intro/limitations.tsx';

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
