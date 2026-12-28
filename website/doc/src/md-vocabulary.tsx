import { markdown } from 'hardkopy/build-library/markdown';

export const { md, compileMd } = markdown({
  link: ({ href, title, children }) => (
    <a href={href} title={title}>
      {children}
    </a>
  ),
  inlineCode: ({ children }) => <code>{children}</code>,
  // The class says which language it is to rehypeShiki, which gives it its colours
  // (sitemap.tsx).
  codeBlock: ({ code, lang }) => (
    <pre>
      <code className={`language-${lang}`}>{code}</code>
    </pre>
  ),
});
