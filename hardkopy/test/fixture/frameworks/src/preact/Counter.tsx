/** @jsxImportSource preact */
/* The Preact article's island. The pragma is what routes this one file's JSX
   to Preact while everything around it stays React. */
import { useState } from 'preact/hooks';

export default function Counter({ start = 0 }: { start?: number }) {
  const [count, setCount] = useState(start);
  return (
    <button type="button" onClick={() => setCount(count + 1)}>
      preact count: {count}
    </button>
  );
}
