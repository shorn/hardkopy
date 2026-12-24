/* Minimal vocabulary; deliberately no image member, so the optional default
   (a plain <img>) is what would render — when the build even gets that far. */
import { markdown } from '#hardkopy/build-library/markdown.ts';

export const { md, compileMd } = markdown({
  link: ({ href, children }) => <a href={href}>{children}</a>,
  inlineCode: ({ children }) => <code>{children}</code>,
  codeBlock: ({ code }) => <pre>{code}</pre>,
});
