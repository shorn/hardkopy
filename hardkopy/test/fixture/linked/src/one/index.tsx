/* The md link forms live in prose.md beside this file; the TSX side adds a
   same-page anchor pair the audit must accept. */
import prose from './prose.md';

export const src = import.meta;

export default function Body() {
  return (
    <>
      <h1 id="top">one</h1>
      <a href="#top">back to top</a>
      {prose()}
    </>
  );
}
