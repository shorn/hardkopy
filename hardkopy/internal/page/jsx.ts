/* The JSX runtime for a site's TSX while a page is made (internal/build/host.ts). It's React's,
   and notes where each element is written (internal/page/written.ts). A browser never gets this
   one. */
import * as development from 'react/jsx-dev-runtime';
import { Fragment, jsx, jsxs } from 'react/jsx-runtime';
import { writtenNow } from '#hardkopy/internal/page/render-slot.ts';

export { Fragment };

type Create = (type: unknown, props: Readonly<Record<string, unknown>>, key: unknown, ...more: unknown[]) => unknown;

/** React's production version has this name with nothing in it (react 19.2.7). */
const reactJsxDEV = (development as { jsxDEV?: Create }).jsxDEV;

/** What Vite compiles an element to, if it's told to say where the element is. */
export const jsxDEV = (
  type: unknown,
  props: Readonly<Record<string, unknown>>,
  key: unknown,
  isStatic: boolean,
  source?: { fileName: string; lineNumber: number },
  self?: unknown,
): unknown => {
  if (source !== undefined) {
    const tag = typeof type === 'string' ? type : undefined;
    const component = typeof type === 'function' ? type.name : undefined;
    writtenNow().made.push({ tag, component, props, file: source.fileName, line: source.lineNumber });
  }
  if (reactJsxDEV !== undefined) return reactJsxDEV(type, props, key, isStatic, source, self);
  return ((isStatic ? jsxs : jsx) as Create)(type, props, key);
};
