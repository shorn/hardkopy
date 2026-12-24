/* A page with a page beneath it, whose links are in prose.md. */
import prose from './prose.md';

export const src = import.meta;

export default function Body() {
  return (
    <>
      <h1>prefixed help</h1>
      {prose()}
    </>
  );
}
