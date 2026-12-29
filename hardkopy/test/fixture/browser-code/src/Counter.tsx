import { useId, useState } from 'react';

/* It runs in the build and in the browser, and has what React compares: a text in pieces, an
   id that React makes, and an address. */
export function Counter({ start, otherPage }: { start: number; otherPage: string }) {
  const [count, setCount] = useState(start);
  return (
    <>
      <button type="button" id={useId()} onClick={() => setCount(count + 1)}>
        count: {count}
      </button>
      <a href={otherPage}>other</a>
    </>
  );
}
