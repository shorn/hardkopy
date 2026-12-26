# Publishing

`npm run build` puts your finished site in `out/site/`. It's only files, so any
web server can serve it, and there's nothing to run there.

## First, tell Hardkopy the address

Add `canonicalBase` to `script/site.ts`:

```ts
export const site: BuildOptions = {
  root: resolve(import.meta.dirname, '..'),
  sitemap: 'src/sitemap.tsx',
  canonicalBase: 'https://acme.github.io/my-site',
};
```

That's what an address on GitHub Pages looks like: your user name, and then a
folder with the name of your repo. (If the repo is named `acme.github.io`,
there's no folder, and the address is `https://acme.github.io`.)

If your site is in a folder, Hardkopy has to know. Without `canonicalBase`, or
with a mistake in it, everything works on your own machine, but the published
pages have no styles, and none of the links work. So write the name of the repo
exactly as it is on GitHub, capital letters included.

If your site has a domain to itself, such as `https://www.example.com`, it works
without `canonicalBase`. Add it anyway. The build then makes a `sitemap.xml` for
search engines, and you can have [a feed](./blog.md).

Now run `npm run check`, and then `npm run preview`, which builds your site
again. The site is at <http://localhost:4173/my-site/> this time, so you see it
the way your visitors will. If you typed a link to one of your pages, such as
`<a href="/pricing">`, the build stops, and tells you what to write instead.
There's more about that further down.

## GitHub Pages

This publishes your site every time you push to `main`. It's free if your repo
is public. For a private one, you need a paid plan.

In your repo on GitHub, go to Settings, and then to Pages. Set the source to
"GitHub Actions".

Then add this file to your project, `.github/workflows/publish.yml`:

```yaml
name: Publish the site

on:
  push:
    branches: [main]
  workflow_dispatch:

# If you push twice, the second run waits for the first one.
concurrency: publish

jobs:
  build:
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 26
      - run: npm ci
      - run: npm run check
      - run: npm run build
      - uses: actions/upload-pages-artifact@v5
        with:
          path: out/site
          include-hidden-files: true

  publish:
    needs: build
    runs-on: ubuntu-latest
    permissions:
      pages: write
      id-token: write
    environment:
      name: github-pages
      url: ${{ steps.publish.outputs.page_url }}
    steps:
      - id: publish
        uses: actions/deploy-pages@v5
```

Commit everything, `package-lock.json` and `.npmrc` included, and push. You can
see how it's going under Actions in your repo. When it's done, the address is
there too.

If you change something later and don't see it, wait ten minutes. That's how
long GitHub lets browsers keep a page.

If you have a domain, [GitHub's
docs](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site)
say how to use it. Change `canonicalBase` to that domain at the same time. If
you don't, your site has no styles there.

## When your site is in a folder

`npm run dev` uses the folder too. Restart it, and your site is at
<http://localhost:5173/my-site/>.

You don't have to do anything for links that you make with `routeTo`, for links
in markdown that go to a page's file, or for images that you import. They get
the folder by themselves. A URL that you typed doesn't get it. This is what the
build says about a link to `/pricing` on the home page:

```
/: link /pricing is outside the site, which is at /my-site/ — write /my-site/pricing, or a full address if it belongs to another site
```

You can type `/my-site/pricing`, but it's better to use [`routeTo`](./link.md).
For a file in `public`, use `import.meta.env.BASE_URL`. That's `/my-site/` now,
and `/` if you ever move the site to a domain of its own:

```tsx
<link rel="icon" href={`${import.meta.env.BASE_URL}favicon.svg`} />
```

The build only checks links and images. It doesn't check other places where you
can type a URL, such as the `action` of a form, a `<meta>` tag, or your own
browser code. So write the URL like this there too, as in
``fetch(`${import.meta.env.BASE_URL}price.json`)``.

Don't add the folder to the URLs in `src/sitemap.tsx`. Hardkopy does that.

## Another host

GitHub knows that the URL `/pricing` means the file `pricing.html`. Not every
host does. [Other hosts](./host.md) has the settings for nginx, Apache, S3 and a
few more.

## Search engines

If your site has a domain to itself, add this to `script/site.ts`, below
`canonicalBase`:

```ts
  robots: 'User-agent: *\nDisallow:',
```

The build writes that to `robots.txt`, and adds a line that says where your
`sitemap.xml` is. With these two lines, search engines may read everything. They
only look for `robots.txt` at the top of a domain, so there's no point in it if
your site is in a folder.
