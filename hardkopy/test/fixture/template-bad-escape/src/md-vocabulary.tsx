/* Minimal vocabulary: the plain element for each construct. */
import { markdown } from '#hardkopy/build-library/markdown.ts';

export const { md, compileMd } = markdown({
  link: ({ href, title, children }) => (
    <a href={href} title={title}>
      {children}
    </a>
  ),
  inlineCode: ({ children }) => <code>{children}</code>,
  codeBlock: ({ code }) => <pre>{code}</pre>,
});
