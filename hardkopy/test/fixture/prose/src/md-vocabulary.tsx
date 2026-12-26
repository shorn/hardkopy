/* This fixture's md construct map. Each component stamps a data-md marker so the
   contract tests can read "this construct went through the fixture's component"
   off the emitted html. */
import { markdown } from '#hardkopy/build-library/markdown.ts';
import { useHighlight } from '#hardkopy/build-library/highlight.ts';

/* A component rather than an inline entry because it reads a hook: vocabulary
   entries are called as plain functions, and the context is only reachable
   from inside the rendered tree. */
function CodeBlock({ code, lang }: { code: string; lang: string }) {
  const highlight = useHighlight();
  return <div data-md="code-block" dangerouslySetInnerHTML={{ __html: highlight(code.trimEnd(), lang) }} />;
}

export const { md, compileMd } = markdown({
  link: ({ href, children }) => <a data-md="link" href={href}>{children}</a>,
  inlineCode: ({ children }) => <code data-md="inline-code">{children}</code>,
  codeBlock: ({ code, lang }) => <CodeBlock code={code ?? ''} lang={lang ?? 'text'} />,
  image: ({ src, alt }) => <img data-md="image" src={src} alt={alt} />,
});
