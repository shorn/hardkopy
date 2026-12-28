import { useState } from 'react';

/* The link is for the transforms that change every link. They can't change this one,
   because React expects to find it as it rendered it. */
export function Counter({ start }: { start: number }) {
  const [count, setCount] = useState(start);
  return (
    <>
      <button type="button" onClick={() => setCount(count + 1)}>
        count: {count}
      </button>
      <a href="https://github.com/shorn">in an island</a>
    </>
  );
}
