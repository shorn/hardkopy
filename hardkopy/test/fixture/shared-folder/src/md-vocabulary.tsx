/* Minimal vocabulary, so that each link in markdown is a plain <a>. */
import { markdown } from '#hardkopy/build-library/markdown.ts';

export const { compileMd } = markdown({
  link: ({ href, children }) => <a href={href}>{children}</a>,
  inlineCode: ({ children }) => <code>{children}</code>,
  codeBlock: ({ code }) => <pre>{code}</pre>,
});
