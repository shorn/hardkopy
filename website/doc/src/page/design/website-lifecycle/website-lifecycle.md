# Website lifecycle

How a Hardkopy website comes to exist, from its source to what a visitor
gets, and which part of that Hardkopy does.

## From source to website

- A website comes out of a chain: source → build → output → hosting →
  website.
- The source is what the site's author writes: TSX, markdown and the
  assets.
- The build is Hardkopy turning the source into the output. It is a
  pipeline of its own, which [Build lifecycle](../lifecycle/) describes.
- The output is the `out/site/` folder that the build writes.
  [Output format](../output-format/) describes it.
- Hosting is the platform that serves the site, the configuration of that
  platform, and the script that puts the output on it.
- The website is what a visitor gets. It is the result of the whole chain.
- Hardkopy owns the source conventions, the build and the output. The
  site's owner owns hosting.
- The step from the output to hosting is the site owner's job, not
  Hardkopy's. The owner chooses the host and builds the deploy pipeline.
- Hardkopy gives a few convenience tools that help build that pipeline. It
  does not give a complete deploy tool.

## The kind of website

Hardkopy builds one kind of website. Every Hardkopy site has these traits,
whatever its content. This list is not settled.

- It is static: no server works anything out per request.
- Every page is complete as plain HTML: readers, crawlers and agents get
  the whole page.
  - Anything beyond plain HTML, JavaScript included, is not the point of
    Hardkopy. It supports a small amount, because most websites need a
    little.
  - A page ships no JavaScript unless a level opts in: it loads only the
    packs declared for its lineage, and a site that declares none ships
    none. [Model](../model/) defines a pack and a lineage.
  - The more of it a site adds, the further that site is from what
    Hardkopy is designed for.
- It is self-contained: fonts, images and scripts ship with the site, and
  it depends on nobody else's service.
- Its own pages have clean URLs: a page's URL has no extension, as in
  `/help`. Links to other sites can have any form.

## Turning the output into a website

- The output is not a website yet. The rest of the chain, which the site's
  owner builds, has to make these things true.
  - The URL `/` returns `index.html`.
  - A page's URL returns the page's file, so `/help` returns `help.html`.
  - Each file is sent as the type its extension names.
  - Any other URL returns the not-found page, `404.html`, with status 404.
- That list is what is known so far. It is not complete, and none of it is
  proven on a real host yet.
- What the output does not settle is the owner's decision, such as what a
  URL with a trailing slash returns.
- Each of these can be made true in one of three places, and the chain as a
  whole has to cover them all.
  - In the deploy step, as it transforms the output on its way to the host.
  - In the host's configuration.
  - In code that runs on the host.

### Example: S3 behind CloudFront

- `/` returns `index.html`: a CloudFront setting.
- `/help` returns `help.html`: the deploy step stores the page in S3 under
  the name `help`.
- Types: the deploy step sets the type on each object it stores.
- The not-found page: a CloudFront setting.

### Example: Hardkopy's preview

- Preview does all of it in code, in one small server:
  [static-server.ts](https://github.com/shorn/hardkopy/blob/main/hardkopy/internal/static-server.ts).

## Preview

- Preview is Hardkopy's local server for the built site. It must make true
  exactly the list above, no more and no less.
- Reading what preview does shows a site's owner what mapping the output
  onto their own host involves.
- Preview is a quick local developer tool. It is not a way to host a
  website publicly, and Hardkopy does not support or patch it for that,
  security holes included.
- Preview is meant to be reachable only from the machine it runs on.
