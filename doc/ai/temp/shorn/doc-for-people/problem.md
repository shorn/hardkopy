# problems left in Hardkopy

The 24 problems that used to be on this list are fixed. These turned up on the way, and aren't. Each one was run with
node 26.15.1 and npm 12.2.3 on Linux.

- Nothing checks a typed `src` when there's no such file anywhere. A misspelt `<img src="/logo.svg">` goes out broken.
- Nothing checks a link that starts with a dot when it's typed in TSX, or in an `md` template. In a `.md` file, it's
  checked.
- If a feed's `path` has no `/` in front, and the site is in a folder of its domain, the feed gives itself an address like
  `https://acme.github.io/my-siteblog.atom`. The build says nothing.
- A page with the route `/pricing.html` ends up in the file `pricing.html.html`. The build says nothing.
- `preview` sends a PDF or a video as `application/octet-stream`, so a browser downloads the PDF. A real host sends the
  right type.
