/* Shows one picture at a time. It's used twice: index.tsx has the build make the page's HTML
   from it, and hydrate-picture-viewer.ts has React take over that HTML in the browser. The
   button only works after that. */
import { useState } from 'react';
import { pictures } from '#src/page/example/pictures.ts';

interface PictureViewerProps {
  startAt: number;
  /** The address of the page that says which pictures work. */
  limitationsPage: string;
}

export function PictureViewer({ startAt, limitationsPage }: PictureViewerProps) {
  const [shown, setShown] = useState(startAt);
  const picture = pictures[shown % pictures.length] ?? pictures[0];
  return (
    <figure>
      <img src={picture.address} alt={picture.alt} width="160" height="140" />
      <figcaption>
        <button type="button" onClick={() => setShown(shown + 1)}>
          Next picture
        </button>
        <a href={limitationsPage}>Which kinds of picture can I use?</a>
      </figcaption>
    </figure>
  );
}
