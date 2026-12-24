/* Minimal vocabulary — the defect under test is in the link machinery, not
   here. */
import { markdown } from '#hardkopy/build-library/markdown.ts';

export const { md, compileMd } = markdown({
  link: ({ href, children }) => <a href={href}>{children}</a>,
  inlineCode: ({ children }) => <code>{children}</code>,
  codeBlock: ({ code }) => <pre>{code}</pre>,
});
