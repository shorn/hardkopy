/* This fixture's md construct map. Each component stamps a data-md marker so the
   contract tests can read "this construct went through the fixture's component"
   off the emitted html. */
import { markdown } from '#hardkopy/build-library/markdown.ts';
import { useHighlight } from '#hardkopy/build-library/highlight.ts';

export const { md, compileMd } = markdown({
  link: ({ href, children }) => <a data-md="link" href={href}>{children}</a>,
  inlineCode: ({ children }) => <code data-md="inline-code">{children}</code>,
  // an entry runs while the page renders, so it can read a hook
  codeBlock: ({ code = '', lang = 'text' }) => {
    const highlight = useHighlight();
    return <div data-md="code-block" dangerouslySetInnerHTML={{ __html: highlight(code.trimEnd(), lang) }} />;
  },
  image: ({ src, alt }) => <img data-md="image" src={src} alt={alt} />,
});
