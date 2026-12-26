/* Reads the HTML of a finished page, for the code that looks for links and ids in
   it.

   Expressions are enough for that, because of how React writes HTML: every
   attribute is in double quotes, and in a text or an attribute, `<`, `>`, `&` and
   the quotes are escaped (react-dom 19.2.7). shiki escapes highlighted code too
   (4.2.0). So a code sample that shows a link isn't taken for one.
   What a site puts in as raw HTML, with dangerouslySetInnerHTML, can be written in
   other ways. An attribute in single quotes isn't seen there. */

/** A script, a style sheet or a comment. What is in one can look like an element,
    and never is. One that ends with `/>`, as an SVG can have it, is empty. */
const NOT_ELEMENTS_RE =
  /(<(script|style)(?:\s[^>]*)?(?<!\/)>)[\s\S]*?(<\/\2\s*>)|<!--[\s\S]*?-->/gi;

/** A page's HTML without everything that only looks like elements. */
export const elementsOf = (html: string): string => html.replace(NOT_ELEMENTS_RE, '$1$3');

const CHARACTERS: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#x27;': "'",
};

/** The text of an attribute, without React's escapes. */
export const unescapeAttr = (value: string): string =>
  value.replace(/&(?:amp|lt|gt|quot|#x27);/g, (escape) => CHARACTERS[escape]!);

const ID_RE = /<[a-z][^<>]*?\sid="([^"]*)"/gi;

/** Every id on a page, from the top down. An id can be in there twice. */
export const idsIn = (elements: string): string[] =>
  [...elements.matchAll(ID_RE)].map((m) => unescapeAttr(m[1] ?? ''));
