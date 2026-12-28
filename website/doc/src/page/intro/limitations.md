# Limitations

This is what Hardkopy doesn't do, or only does in one way. Some of it is on purpose,
and some of it just isn't done yet. If something here is a problem for your site,
that's a good reason to use something else. The end of
[What is Hardkopy?](./what.md) says what kinds of site it isn't meant for.

## Addresses and links

- A page's address has no `.html` and no `/` at the end, as in `/help`. The build
  stops at a link to `/help.html` or `/help/`.
  - A redirect can't start from an address that ends in `/` either. If your old site
    had those, your host has to deal with them.
- An address can't have a space in it, or any of `?`, `#` and `%`. Not every server
  copes with those, and nobody needs them. If you have to keep addresses like that,
  Hardkopy isn't for you.
  - This is about the names of pages, and of files in `public/`. The build tells you
    what to rename. Links such as `/help#setup` and `/help?from=mail` are fine.
  - An image that you import can be called anything, because Hardkopy publishes it
    under a name of its own.
- Two addresses can't differ only in capitals, such as `/About` and `/about`. On
  Windows and macOS they'd be the same file.
- Every link to your own site has to work, down to the id in `/help#setup`, and it
  can't lead to a redirect. You can't turn that into a warning. If something else
  serves an address on your domain, such as an API, list it in the sitemap's
  `externalUrls`.
- An id can only be on a page once. SVGs that you paste into a page can break this,
  because drawing programs use the same ids again and again.
- A page can't have a `<base href>`.
- A site in a folder of its domain, such as `https://shorn.github.io/hardkopy`, only
  works at the address that it was built for. To publish it at another one, build it
  again.

## Pages

- Every page is finished when it's built. There's no server that makes a page when
  somebody asks for it, and no router for a single-page app.
- A site has one layout function and one not-found page. The layout is given each
  page's metadata, so it can still treat some pages differently.
- You write the whole `<head>` yourself, and Hardkopy adds nothing to it. Don't forget
  `<meta charSet="utf-8" />`, because without it a letter such as é can come out wrong.
- A redirect is a small HTML page that sends the browser on, and not a real 301. It
  can only lead to a page of your own site. For anything else, use your host's
  redirects.
- `sitemap.xml` has every page in it. You can't leave one out, and it has no dates.
- Feeds are Atom, and not RSS. The text of an entry is plain text.

## Images and folders

- An image next to a page can be a `.png`, `.jpg`, `.gif` or `.svg`. Any other kind has to
  go in `public/`, even `.jpeg` and `.webp`. You can import it from there.
- Images are published as they are. Hardkopy doesn't resize or compress them.
- The folders have to be called `src`, `public` and `out`.

## Markdown and islands

- Markdown is basic. It has no tables, and its headings have no ids, so you can't link
  to one.
- An island is a part of a page that runs [JavaScript in the browser](./javascript.md). Its component or
  function can't be in the page's own file, because that file never goes to the browser.
- An address that you type as text in an island's code or in its data isn't checked.
  Import the page or the file, and it's always right.
- Hardkopy never preloads an island's script, and you can't do it yourself yet, because
  nothing gives you the script's address.
- The build renders every page with one version of React. An island can use another one in
  the browser, but it then has to make its own HTML there, or bring it along finished.

## Working on a site

- The build runs `tsc` and stops at a type error, and you can't turn that off. It only
  checks the files that your `tsconfig.json` includes. The dev server doesn't check
  types, so watch your editor for those.
- A new `.md` file, or a new file in `public/`, is an error in your editor until its types are generated. The dev
  server does that when you save the file, and so does your prepare script.
- If you run two dev servers at once, only the first one refreshes its pages.
- Preview shows an empty page for an address that your site doesn't have. The dev
  server shows your not-found page.
- Hardkopy is glue for tsc, Vite, node and npm, and it doesn't hide them. If you
  haven't used them before, that's what you'd be learning.
