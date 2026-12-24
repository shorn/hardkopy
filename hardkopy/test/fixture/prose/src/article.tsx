/* A single-file article using both write-mode entry points: the .md file
   beside it for standalone prose, and the md`` tag for inline prose with a
   real JavaScript value spliced in. */
import { md } from './md-vocabulary.tsx';
import prose from './prose.md';

const jdk = 26;

export default function Article() {
  return (
    <>
      {prose()}
      {md`
        Written against node ${jdk}, spliced mid-sentence.
      `}
    </>
  );
}
