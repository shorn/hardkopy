# Steps of a build

How things get through the steps that the [definitions](./definitions.md#the-steps-of-a-build) list. The names of the
steps are a draft there, and so they are here.

## The pricing page

1. The sitemap lists the page, and gives it the route `/pricing`.
2. In load-sitemap, Hardkopy loads the sitemap and the files that it leads to, such as `index.tsx` and `intro.md`.
3. In resolve-site-model, Hardkopy puts the page in the site-model, with its site-path, and the name of the file that
   it will become, `pricing.html`.
4. In page-render, Hardkopy makes the page's HTML.
5. In check-site, Hardkopy makes sure that every URL in that HTML leads to something in the site-model.
6. In write-site, Hardkopy writes the HTML to `pricing.html`.

## The photo on it

1. In load-sitemap, Hardkopy finds `office.jpg`, because `intro.md` refers to it. It works out the photo's site-path
   and its URL.
2. In resolve-site-model, Hardkopy puts the photo in the site-model, as a published-file.
3. In page-render, the photo's URL ends up in the page's HTML.
4. In check-site, Hardkopy looks that URL up in the site-model, like any other.
5. In write-site, Hardkopy copies the photo to the built-site.

## Why they're in this order

- Resolve-site-model is after browser-compile because it needs the names of the compiled files. Those have a hash of the
  contents in them, so that a browser never uses an old copy. This order comes from that choice. With names that don't
  have a hash, resolve-site-model could be first.
- Check-site is after page-render because most mistakes are only there once the pages have their HTML.
- Write-site is last, so that a build that stops leaves the last built-site as it was.

## Who runs them

The site-developer calls these functions from the scripts of the consumer-project:

- `prepare()` runs stage-assets and generate-sidecars.
- `build()` runs everything from generate-sidecars on. It makes the sidecars again, in case nobody called `prepare()`.
- `dev()` runs load-sitemap, resolve-site-model, page-render and check-site again for each page that's opened. It makes
  the sidecars again when a file changes.
- `preview()` runs none of them. It only sends what's in the built-site.

## Where they are in the code

All of these are in `hardkopy/internal/`. Most still have an older name
([deviation](./deviations.md#old-words-in-the-code)).

| Step | Function | File |
|---|---|---|
| stage-assets | `mirrorAssetStore` | `stage.ts` |
| generate-sidecars | `generateSidecars` | `sidecar.ts` |
| check-types | `checkTypes` | `check-types.ts` |
| load-sitemap | `loadSitemap` | `host.ts` |
| browser-compile | `compile` | `compile.ts` |
| resolve-site-model | `makeSite` | `site.ts` |
| page-render | `prerenderPage`, once for each page | `prerender.tsx` |
| check-site | `runChecks` | `check.ts` |
| write-site | `writeSite` | `write-site.ts` |

The site-model is the type `Site` in `model.ts`.
