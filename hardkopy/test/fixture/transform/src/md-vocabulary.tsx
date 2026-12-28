import { markdown } from '#hardkopy/build-library/markdown.ts';

export const { md, compileMd } = markdown({
  link: ({ href, title, children }) => <a href={href} title={title}>{children}</a>,
  inlineCode: ({ children }) => <code>{children}</code>,
  codeBlock: ({ code, lang }) => (
    <pre>
      <code className={`language-${lang}`}>{code}</code>
    </pre>
  ),
});
