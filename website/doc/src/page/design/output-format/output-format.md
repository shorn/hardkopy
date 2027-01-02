# Output format

What Hardkopy's build output is, and why. The build output is the
`out/site/` folder.
[Website lifecycle](../website-lifecycle/website-lifecycle.md) says where the output sits
between the source and the website.

The URLs on this page are those of a site at the root of its domain. A site in a
folder of its domain has that folder, its prefix, in front of every URL, and its
files are named the same. [Website lifecycle](../website-lifecycle/website-lifecycle.md) says what a
prefix does.

## The principle

- The output is a generic format for a static website, meant for deployment
  to many kinds of host and not only kopi's.
- A lesser consideration: the output should look sensible to someone who
  goes to the folder and has a look at what Hardkopy wrote.
  - This holds for a simple site. A later, harder feature may not be
    obvious at first look, and then the docs explain it.
- Nothing standard says how a static website's files are laid out or
  served: each tool does it its own way. So the only way for the output to
  look sensible is for it to look familiar.
- The conventions of file-based web servers such as nginx and Apache are
  what readers already know, so they inform the format. Whether other
  things should inform it too is open.
- Those servers are not targets: the output does not have to be something
  they can serve as it is.
- The output is plain files a person can open. No manifest defines it.
- This file says what the output is, and nothing about how a host serves
  it.
- The format may end up the same as what the build writes today. What
  matters is that each part has its reason.

## Pages

- A page's file is the page's URL with `.html` added: `help.html` for
  `/help`, and `help/add-mail-link.html` for `/help/add-mail-link`.
  - The URL has no extension and the file has one. `.html` is how people
    and tools recognise the file. It is a convention and not a technical
    need.
  - A page with pages beneath it has a file and a folder of the same name:
    `help.html` beside `help/`.
- The other familiar way gives each page a folder that holds
  `index.html`. It is not used, because every page's file would then have
  the same name.
- A page's file name is not one of the site's URLs. The dev server doesn't
  answer `/about.html`, and a link to it fails the build. Preview and some hosts
  do answer it, because they only see the files.
- A page's URL may contain a dot, as in `/blog/2020/version-1.26`. Its file
  is `blog/2020/version-1.26.html`, and nothing reads the dot as a file
  extension.
- The root page's file is `index.html`, because the URL `/` gives no name
  and `index.html` is the name readers know.
- The not-found page's file is `404.html`. It has no URL of its own: it is
  what a URL the site does not have returns.

## Other files

- Every other file sits at its own URL: the file `assets/set-up-search-DrEuqxuv.js`
  is the URL `/assets/set-up-search-DrEuqxuv.js`.
- Styles, scripts, fonts and images are under `assets/`, and each has a
  hash in its name that changes when its content changes.
  - An asset's URL keeps its extension. This is a choice and not a
    universal fact. The name changes whenever the content changes, so the
    extension cannot go stale, and an asset URL with no extension is rare
    enough to confuse a reader.
- A file from the consumer-project's `public/` folder keeps the exact name it was
  given, such as `favicon.svg`. That's also true of a `.html` file, which isn't a
  page: `public/google123.html` is at `/google123.html`, because somebody else may
  have asked for that name.
- A URL can't have a space, or any of `?`, `#` and `%`, whether it's a page's or a
  file's. They only work as escapes, such as `%23` for `#`, and not every server finds
  a file by its escaped name.
  - The build refuses a page or a file in `public/` that has one, and says what to
    rename it to.
  - A file that code imports from `src/` can have any name, because its published name is Hardkopy's own,
    and gets a `-` instead.
- The build also writes `sitemap.xml`, `robots.txt` and the feeds.
- A file's extension is the only record of its type.

## Redirects

- A redirect makes an old URL send visitors on to a new one, for a page
  that has moved. A site declares its redirects in its source. kopi.cloud
  declares none.
- For each redirect the build writes a small page at the old URL, named as
  a page's file is, which tells the browser to go to the new URL.
- This is not a real redirect. The host returns an ordinary page, so only a
  browser follows it. A real redirect is an answer that only a host can
  give, and a file cannot hold one.
- The author accepts this as a workaround for a moved page.
- It has one merit: someone who finds the file in the output can open it
  and see what it does.
