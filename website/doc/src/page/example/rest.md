## Coloured code

The code on this page gets its colours when the site is built. They're already in the
HTML, so your browser doesn't need a script for them. You choose the languages and the
theme.

## Files that go with the pages

- This site has an [Atom feed](/hardkopy/feed.atom), for news about the
  documentation. You write the entries as a list in TypeScript, and the build stops if
  one of them links to a page that isn't there.
- When you move a page, you can leave a redirect at its old address. There's one here
  to try: `https://shorn.github.io/hardkopy/demo` brings you back to this page.
- The build writes a [`sitemap.xml`](/hardkopy/sitemap.xml) for search engines, from
  the site's list of pages.
