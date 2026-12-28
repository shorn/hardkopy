/* This fixture's md construct map. Each component stamps a data-md marker so the
   contract tests can read "this construct went through the fixture's component"
   off the emitted html. */
import { markdown } from '#hardkopy/build-library/markdown.ts';

export const { md, compileMd } = markdown({
  link: ({ href, children }) => <a data-md="link" href={href}>{children}</a>,
  inlineCode: ({ children }) => <code data-md="inline-code">{children}</code>,
  // The class is how a transform finds out which language to colour it as (sitemap.tsx).
  codeBlock: ({ code, lang }) => (
    <div data-md="code-block">
      <pre>
        <code className={`language-${lang}`}>{code}</code>
      </pre>
    </div>
  ),
  image: ({ src, alt }) => <img data-md="image" src={src} alt={alt} />,
});
