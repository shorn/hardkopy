import { routeTo } from 'hardkopy/build-library/route';
import { src as home } from '#src/page/index.tsx';

export const src = import.meta;

export function NotFound() {
  return (
    <>
      <h1>Page not found</h1>
      <p>
        There is no page at this address. The <a href={routeTo(home)}>home page</a> says what
        Hardkopy is.
      </p>
    </>
  );
}
