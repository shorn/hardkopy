# Website lifecycle

How a Hardkopy website comes to exist, from its source to what a visitor
gets, and which part of that Hardkopy does.

## From source to website

- A website comes out of a chain: source → build → output → hosting →
  website.
- The source is what the site's author writes: TSX, markdown and the
  assets.
- The build is Hardkopy turning the source into the output. It is a
  pipeline of its own, which [Build lifecycle](../lifecycle/lifecycle.md) describes.
- The output is the `out/site/` folder that the build writes.
  [Output format](../output-format/output-format.md) describes it.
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
  - A page ships no JavaScript unless the page or the site opts in: it loads only
    its own bundle and the site's, and a site that declares none ships none.
    [Model](../model/model.md) says what a bundle is.
  - The more of it a site adds, the further that site is from what
    Hardkopy is designed for.
- It is self-contained: fonts, images and scripts ship with the site, and
  it depends on nobody else's service.
- Its own pages have clean URLs: a page's URL has no extension, as in
  `/help`. Links to other sites can have any form.

## A site in a folder of its domain

- A site doesn't need a domain of its own. GitHub Pages, for example, publishes
  the site of a repo in a folder with the repo's name, such as
  `https://shorn.github.io/hardkopy/`.
- That folder, `/hardkopy`, is the site's prefix. Every URL of the site starts
  with it: the home page is `/hardkopy/`, and the page `/help` is
  `/hardkopy/help`.
- The consumer-project, which is the project that builds the site, gives the site's
  address, folder included, to `build`, `dev` and `preview` as `canonicalBase`.
  Write the address in `src/site.ts` and import it from the three scripts, so that
  it's in one place.
- `dev` and `preview` serve the site under the prefix, and nothing outside it, but
  for `/` in `preview`, which goes to the home page. So
  a URL that would break on the published site breaks locally too.
- The build puts the prefix on every URL that it writes itself. Those are the
  URLs of styles, scripts, fonts and images, the target of a redirect, and links
  from `routeTo` or from a relative link in markdown.
  - `sitemap.xml` and the feeds have full addresses, prefix included.
  - A stylesheet needs no prefix. Its `url()` names a source file by a relative
    path, and the build writes the URL.
- The build never changes a URL that an author types. A typed link to
  `/hardkopy/help` works, and a typed link to `/help` fails the build.
  - Adding the prefix silently would make the source say one thing and the page
    another.
  - The refusal isn't only for links. It covers images, icons, stylesheets in
    `public/` and the like as well, and [Build lifecycle](../lifecycle/lifecycle.md) lists
    where the build looks. It doesn't look inside scripts.
- A route, a redirect and a feed's path are written without the prefix in the
  sitemap: `/help`, and not `/hardkopy/help`. They say where something is within
  the site, and aren't links.
- Code that puts a URL together itself gets the prefix from Vite, as
  `import.meta.env.BASE_URL`. Here that is `/hardkopy/`, so
  `${import.meta.env.BASE_URL}favicon.svg` is the URL of `public/favicon.svg`. It
  works in a page and in a browser script.
- The output works at the address it was built for, and at no other. To publish
  the site at a second address, build it again for that address.
  - The sitemap lists every one of those addresses as `siteUrls`, and the
    `canonicalBase` of a build has to be one of them.
- The files in the output are named as they are without a prefix. The host
  serves `out/site/` as the folder.
- A search engine only reads `robots.txt` at the root of a domain, so the one
  that the build writes has no effect for a site in a folder.

## Turning the output into a website

- The output is not a website yet. The rest of the chain, which the site's
  owner builds, has to make these things true.
  - The URL `/` returns `index.html`.
  - A page's URL returns the page's file, so `/help` returns `help.html`.
  - Any other file is at its own name, a `.html` one from `public/` included.
  - Each file is sent as the type its extension names.
  - Any other URL returns the not-found page, `404.html`, with status 404.
  - A site in a folder has all of this under its prefix: `/hardkopy/` returns
    `index.html`, and `/hardkopy/help` returns `help.html`.
- That list is what is known so far, and it may not be complete. It is proven on
  two real hosts: S3 behind CloudFront, which serves <https://kopi.cloud>, and
  GitHub Pages, which serves this documentation at
  <https://shorn.github.io/hardkopy/>.
- What the output does not settle is the owner's decision, such as what a
  URL with a trailing slash returns.
- Each of these can be made true in one of three places, and the chain as a
  whole has to cover them all.
  - In the deploy step, as it transforms the output on its way to the host.
  - In the host's configuration.
  - In code that runs on the host.

### Example: S3 behind CloudFront

This is the host that Hardkopy's output was first deployed to. It shows the kind
of work that a new host may take. The deploy step and two CloudFront settings do
all of it, with no CloudFront function.

- `/` returns `index.html`: CloudFront's default root object setting.
- `/help` returns `help.html`: S3 only finds a file by its exact name, so the
  deploy step stores the page under the name `help`.
- Types: the deploy step sets the type on each file it stores. A file called
  `help` has no extension to guess the type from.
- The not-found page: CloudFront's custom error response setting, which returns
  `404.html` with status 404.

### Example: GitHub Pages

- GitHub Pages makes the whole list true with the output as it is. That is a
  coincidence: the output was not designed for GitHub Pages.
- The deploy step is a GitHub workflow that builds the site and uploads
  `out/site/`. This documentation has one to copy:
  [deploy-doc-site.yml](https://github.com/shorn/hardkopy/blob/main/.github/workflows/deploy-doc-site.yml).
- A page's URL with a trailing slash, such as `/help/`, returns the not-found page.
  The name of the page's file, `/help.html`, returns the page.
- One case is not proven, because this documentation has no such page: a page with
  other pages below it, which puts `help.html` beside a `help/` folder.

### Example: Hardkopy's preview

- Preview is Vite's own preview server, which
  [preview.ts](https://github.com/shorn/hardkopy/blob/main/hardkopy/tooling/preview.ts) starts.
- It does the whole list except for the not-found page. Any other URL returns an empty
  answer with status 404. The page is at `/404` in preview, and dev shows it for every
  URL that the site doesn't have.
- It also answers `/help.html`, as GitHub Pages does.

## Preview

- Preview is a quick local developer tool. It is not a way to host a
  website publicly, and Hardkopy does not support or patch it for that,
  security holes included.
- Preview is meant to be reachable only from the machine it runs on.
