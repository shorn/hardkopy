import { useHighlight } from 'hardkopy/build-library/highlight';
import { markdown } from 'hardkopy/build-library/markdown';

/* A component of its own, because useHighlight only works inside a rendered
   component, and the entries below are called as plain functions. */
function CodeBlock({ code, lang }: { code: string; lang: string }) {
  const highlight = useHighlight();
  return <div dangerouslySetInnerHTML={{ __html: highlight(code.trimEnd(), lang) }} />;
}

export const { md, compileMd } = markdown({
  link: ({ href, title, children }) => (
    <a href={href} title={title}>
      {children}
    </a>
  ),
  inlineCode: ({ children }) => <code>{children}</code>,
  codeBlock: ({ code, lang }) => <CodeBlock code={code ?? ''} lang={lang ?? 'text'} />,
});
