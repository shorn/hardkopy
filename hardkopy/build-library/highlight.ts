/* Syntax highlighting for a consumer-project's own code-block component.
   - a context, not a module singleton, so the dependency shows up in the
     component signatures instead of hiding in an import
   - the highlighter is created once per run and async; what crosses this
     boundary is synchronous, because prerender is one synchronous pass
   - internal/prerender.tsx provides it — the only thing holding a highlighter */
import { createContext, useContext } from 'react';

export type HighlightFn = (code: string, lang: string) => string;

/** The carrier the prerender phase provides; a consumer-project reads it through
    useHighlight rather than touching the context itself. */
export const HighlightContext = createContext<HighlightFn | null>(null);

export function useHighlight(): HighlightFn {
  const fn = useContext(HighlightContext);
  if (!fn) {
    throw new Error('useHighlight() used outside a <HighlightContext.Provider>. The prerender phase must wrap pages in the provider.');
  }
  return fn;
}
