import { useId, useState } from 'react';
import { routeTo } from '#hardkopy/anywhere/route.ts';
import { src as other } from './other.tsx';

/* It runs in the build and in the browser, and has what React compares: a text in pieces, an
   id that React makes, and an address. */
export function Counter({ start }: { start: number }) {
  const [count, setCount] = useState(start);
  return (
    <>
      <button type="button" id={useId()} onClick={() => setCount(count + 1)}>
        count: {count}
      </button>
      <a href={routeTo(other)}>other</a>
    </>
  );
}
