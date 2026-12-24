/* Minimal vocabulary: the link member puts the href it is given on the page. */
import { markdown } from '#hardkopy/build-library/markdown.ts';

export const { md, compileMd } = markdown({
  link: ({ href, children }) => <a href={href}>{children}</a>,
  inlineCode: ({ children }) => <code>{children}</code>,
  codeBlock: ({ code }) => <pre>{code}</pre>,
});
