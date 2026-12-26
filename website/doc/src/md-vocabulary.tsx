import { useHighlight } from 'hardkopy/build-library/highlight';
import { markdown } from 'hardkopy/build-library/markdown';

export const { md, compileMd } = markdown({
  link: ({ href, title, children }) => (
    <a href={href} title={title}>
      {children}
    </a>
  ),
  inlineCode: ({ children }) => <code>{children}</code>,
  codeBlock: ({ code = '', lang = 'text' }) => {
    const highlight = useHighlight();
    return <div dangerouslySetInnerHTML={{ __html: highlight(code.trimEnd(), lang) }} />;
  },
});
