# Technical concept model of Hardkopy: definitions

What each term means to a hardkopy-maintainer. Read all of it before you use any of it, because the terms build on
each other.

How to read it:

- Each thing has one term. Use it exactly as it's written here, every time. If a term is wrong, change it here
  first.
- A term of several words has hyphens. It's in bold where it's defined. Backticks are only for code.
- This is Hardkopy as it's meant to be. Where the code isn't like that yet, the term has a link that says
  *deviation*. The model is right then, and the code has to change.
- *May change* means that the idea itself isn't settled. Don't build much on it.

Most examples are about one made-up site, for a company called Acme. It's deployed to
`https://acme.example/shop`, and these are some of its files:

```
acme-website/
  script/build.ts
  src/sitemap.tsx
  src/page/pricing/index.tsx     the code of the pricing page
  src/page/pricing/intro.md      text that index.tsx imports
  src/page/pricing/office.jpg    a large photo that intro.md shows
  src/page/pricing/readme.md     notes for whoever works on the page
  public/terms.pdf
```

## Who and what

- **consumer-project**: a project that depends on Hardkopy, and makes a site with it.
  - Examples: the whole folder `acme-website/`, and Hardkopy's own doc site in `/website/doc/`.
- **site**: what a consumer-project makes with Hardkopy: its pages, and everything that goes with them.
  - The pricing page and its photo are in the site. `script/build.ts` is only in the consumer-project.
- **hardkopy-maintainer**: whoever works on Hardkopy itself, human or LLM. That's anybody who changes its code or its
  documentation, also for one small fix, and not only somebody who can merge changes.
  - For example, whoever changes what Hardkopy looks for in check-site.
- **site-developer**: whoever writes a consumer-project, human or LLM.
  - For example, whoever adds the pricing page to Acme's sitemap.
- **reader**: whoever visits the site.
  - For example, somebody who looks up what Acme charges.
- Those three are roles, and one person can have all of them. Somebody who forks Hardkopy to fix something for
  their own site is a hardkopy-maintainer while they do that, and a site-developer when they go back to the site.
- **web-host**: whatever answers the HTTP requests for a site, from the built-site and the web-host's own settings.
  - Examples: GitHub Pages, S3 with CloudFront, and nginx on a machine that the site-developer runs.
  - An HTTP response has a status, headers and contents. The built-site only has the contents. The rest is up to
    the web-host, such as the status 404, a real redirect, and how long a browser can keep a file.
  - An API isn't a web-host. It works out its answer when somebody asks, and everything that a web-host answers
    with was settled before. Hardkopy isn't for making APIs, but the JavaScript on a page can call one.

## When

- **edit-time**: when the site-developer changes the files of the consumer-project. That can be code, and it can be
  only the text in a markdown file.
  - It's the first half of a loop: change something, look at it in [dev](#dev-and-preview) or build it, and change it
    again.
  - A good editor already shows some mistakes then. For example, `import Intro from './intr.md'` is misspelt. The
    editor can mark it at edit-time. If nobody notices, it stops the build at build-time.
- **build-time**: when Hardkopy makes the built-site. All of Hardkopy's work happens then, except for the
  island-starter, which runs at visit-time.
- **deploy-time**: when the site-developer puts the built-site on a web-host, by hand or with a deploy script of their
  own. Hardkopy has no part in it, and the files can be changed on the way.
  - For example, the deploy script of <https://kopi.cloud> stores `pricing.html` under the name `pricing`.
- **visit-time**: when a reader visits the site. The web-host answers the browser's requests, and the
  JavaScript on a page runs in the reader's browser. No code of the site's runs on a server.
- The same line of code gives another result at another time. Say that Acme's site is built on Monday, and a
  reader visits it on Friday:
  - A page's own code writes today's date. That ran at build-time, so the reader sees Monday.
  - A script on the page writes today's date. That runs at visit-time, so the reader sees Friday.
  - While the site is built and deployed every day, both nearly always show the right date, and nobody notices that the
    first one is wrong. It only shows on the first day that nobody deploys.

## What a site declares

- **declaration**: something that says what's so, and leaves it to whoever reads it to decide what to do about
  it. These are all declarations:

  | Declaration | Written by | Written when | Read by | Read when |
  |---|---|---|---|---|
  | sitemap | the site-developer | edit-time | Hardkopy | build-time |
  | response-declaration | Hardkopy, from the sitemap | build-time | the deploy script | deploy-time |
  | `sitemap.xml` | Hardkopy, from the sitemap | build-time | search engines | visit-time |
  | `robots.txt` | the site-developer | edit-time | crawlers | visit-time |
  | Atom feed | Hardkopy, from the sitemap | build-time | feed readers | visit-time |

  - `robots.txt` is the exception, because it doesn't come from the sitemap. The site-developer puts the file in
    `public/`, or gives its text to Hardkopy in the build script. Then Hardkopy makes the file at build-time, and can
    add a line that says where `sitemap.xml` is.

- **sitemap**: the site's own declaration of everything that's in it, in `src/sitemap.tsx`. Hardkopy starts there.
  What the sitemap doesn't lead to isn't in the site, apart from public-files.
  ([deviation](./deviations.md#the-sitemap-cant-list-a-file-that-nothing-refers-to))

  ```tsx
  export default {
    pages: [{ route: '/pricing', ...pricing }],
    redirects: [{ from: '/prices', to: '/pricing' }],
    layout,
  } satisfies Sitemap<Metadata>;
  ```

- **`sitemap.xml`**: a published-file that lists the site's pages for search engines. Hardkopy makes it from the
  sitemap. So the sitemap goes into a build, and `sitemap.xml` comes out. Never call it "the sitemap".
- **page**: an entry in the sitemap that becomes one HTML file in the built-site.
  - It isn't a source-file. The pricing page is made from `index.tsx`, `intro.md` and the layout, and would still be
    the same page if all of that were in one file.
  - The not-found page is a page too. The web-host sends it when a reader asks for something that isn't there. So
    it has no site-path, and nothing can link to it.
- **layout**: the function in the sitemap that writes the HTML around every page, such as the `<head>` and the
  menu. A site has exactly one.
- **redirect**: an entry in the sitemap that says that a site-path leads somewhere else. It says what should happen,
  and not how. It isn't only for pages. ([deviation](./deviations.md#a-redirect-only-works-for-pages))
  - For something that has moved: `/prices` leads to `/pricing`, where the page is now.
  - For a name that should last: `/price-list.pdf` leads to the public-file `/price-list-2027.pdf`, and next year to
    `/price-list-2028.pdf`. A link that another website has to `/price-list.pdf` always gets the newest one.
  - A redirect can't lead to another redirect, so the redirects of a site can't make a loop. Say that the page was at
    `/rates` before it was at `/prices`. Then `/rates` has to lead straight to `/pricing` as well. If it leads to
    `/prices`, the build stops.
    - This rule is only a precaution. No site has had such a loop, so the rule can be relaxed if a site needs that.
  - *May change*: the sitemap says whether a redirect is permanent or temporary. The first example is permanent. The
    second has to be temporary, because a browser can remember a permanent one, and keep showing last year's prices.
    ([deviation](./deviations.md#a-redirect-cant-say-whether-its-permanent))
  - There are two ways to carry one out, the redirect-page and the redirect-list. Both are under
    [Delivery](#delivery). Hardkopy can supply either. Which one a reader gets is up to the site-developer, by the
    web-host that they choose and what they do at deploy-time.

## Files

The rule: a file in the consumer-project only ends up in the built-site if the sitemap leads to it, or if it's in
`public/`.

- **publish**: to put a file in the built-site, so that it can be sent to somebody at visit-time. It doesn't mean
  that the file is online, because that takes a deploy.
- **built-site**: the folder `out/site/`, as a build makes it. Deploy-time can still change it.
- **output-format**: how the built-site is laid out: its folders, its names, and what's in the files.
  - For example, the page at `/pricing` is the file `pricing.html`, and not `pricing/index.html`.
- **asset-store**: a folder of files that a consumer-project keeps out of git, such as large photos. A page
  refers to one of them as if it were in `src/`. Filling the folder is up to the site-developer.
- **source-file**: any file in `src/` or in the asset-store, whatever its file-kind. A photo and a `readme.md` are
  source-files, just as code is.
- **file-kind**: what sort of file a source-file is, going by the ending of its name. Capitals make no difference. It
  decides what happens to the file when something refers to it:
  - `.jpg` is published-as-is.
  - `.md` is there to make something else.
  - `.dwg` is a file-kind that Hardkopy doesn't know, so the build stops, unless the site says what to do with it.
  - It makes no difference for a public-file, because that's always published-as-is.
- **reference**: one file pointing at another. These are all references: an `import`, a picture in markdown, and a
  `url()` in a stylesheet.
- **reference-graph**: everything that can be reached from the sitemap by following references. It can also have
  public-files in it, and files of npm packages.
  - For example: `sitemap.tsx` → `index.tsx` → `intro.md` → `office.jpg`.
- **referenced-file**: a source-file that's in the reference-graph. One of two things happens to it:
  - Most are there to make something else. HTML is made from `index.tsx` and `intro.md`, and they aren't
    published themselves.
  - Others are published-as-is, such as `office.jpg`. A small picture can be packed into the HTML instead
    ([Delivery](#delivery)).
  - If Hardkopy doesn't know the file-kind, it can't tell which of the two is right, so the build stops. An
    example is a `.vue` file without its Vite plugin: publishing that would publish source code. A site-developer
    who wants a file like that published passes it to `publishAsIs()` in code, or puts it in `public/`.
    ([deviation](./deviations.md#dev-doesnt-find-every-file-of-an-unknown-file-kind))
- **unreferenced-file**: a source-file that isn't in the reference-graph, such as `src/page/pricing/readme.md`. It
  isn't published, so it can be anything, such as notes, or a page that isn't ready.
- **public-file**: any file in `public/`. It's always published, whether anything refers to it or not. It's
  unchanged, and keeps its exact name, because something outside the site may count on that name.
  - Examples: `robots.txt`, and a PDF that other websites link to. A file that doesn't need its exact name
    belongs in `src/`.
- **published-file**: any file in the built-site. It's a copy of a source-file, a copy of a public-file, or something
  that Hardkopy made, such as an HTML page.
- **published-as-is**: put in the built-site without Hardkopy changing what's in it. That's so for
  every public-file, and for some referenced-files. The name of a referenced-file still changes, as that of
  `office.jpg` does.

So, for the files of Acme's site:

| File | What it is | Is it published? |
|---|---|---|
| `src/page/pricing/index.tsx` | referenced-file | No. The HTML that's made from it is. |
| `src/page/pricing/intro.md` | referenced-file | No. Its text is in that HTML. |
| `src/page/pricing/office.jpg` | referenced-file | Yes, as it is, with a hash in its name. |
| `src/page/pricing/readme.md` | unreferenced-file | No. |
| `public/terms.pdf` | public-file | Yes, as it is, as `terms.pdf`. |
| `script/build.ts` | not a source-file | No. |

## Where a thing is

- **site-path**: where something is inside the site, such as `/pricing`. It's the same wherever the site is
  deployed, so it never has the prefix in it. It isn't a path on disk.
  - Only something that a browser can ask for by itself has one. A small picture can be packed into a page's HTML.
    It has no site-path then, and it's still part of the site.
    ([deviation](./deviations.md#a-picture-in-the-html-is-published-as-well))
- **route**: the site-path that the sitemap gives to a page. Only a page has one. The site-path of a public-file comes
  from the file's name, and Hardkopy picks the site-path of most other things.
- **prefix**: the folder of its domain that a site is deployed to, such as `/shop`. Many sites have none. It comes
  from the site's full address, which the site-developer gives to Hardkopy.
- **URL**: what a browser uses to ask for something: the domain, the prefix and the site-path. In the HTML, the
  domain is normally left out.

The same things in each place:

| | In the consumer-project | Site-path | In `out/site/` | URL in the HTML |
|---|---|---|---|---|
| Page | `src/page/pricing/index.tsx` | `/pricing` | `pricing.html` | `/shop/pricing` |
| Photo | `src/page/pricing/office.jpg` | `/assets/image/office-1a2b3c4d.jpg` | `assets/image/office-1a2b3c4d.jpg` | `/shop/assets/image/office-1a2b3c4d.jpg` |
| Public-file | `public/terms.pdf` | `/terms.pdf` | `terms.pdf` | `/shop/terms.pdf` |
| Redirect | a line in the sitemap | `/prices` | `prices.html`, if it's a redirect-page | none, because the site's own pages can't link to it |
| Not-found page | `src/page/not-found.tsx` | none | `404.html` | none, because nothing can link to it |

## The two models

Hardkopy keeps what it knows in memory, in two models. One is about what goes into a build, and the other about what
comes out.

- **source-model**: every referenced-file, and every public-file that something refers to. For each, it has what
  refers to it, and what happens to it: it's published-as-is, it's there to make something else, or Hardkopy
  doesn't know its file-kind.
  - For example: `office.jpg`, which `intro.md` refers to, is published-as-is.
- **site-model**: the site's pages, redirects and published-files, each with its site-path. Only the not-found page
  has none. It knows what's at each site-path, so Hardkopy can look up where a link leads.
  - For example: at `/pricing` there's a page, which becomes `pricing.html`. At `/prices` there's a redirect, which
    leads to that page.

## The steps of a build

What Hardkopy does at build-time, in this order.

| Step | What Hardkopy does | For the pricing page |
|---|---|---|
| **stage-assets** | copies the asset-store into `out/asset-root/`, which is a working folder and isn't published. Without an asset-store, there's nothing to do. | nothing, because Acme has no asset-store |
| **generate-sidecars** | writes the type files that tsc needs for files that aren't TypeScript | `import Intro from './intro.md'` now has a type |
| **check-types** | runs tsc, and stops at a type error | a misspelt `./intr.md` stops the build here |
| **load-sitemap** | loads the sitemap, and the files that it leads to. After that, Hardkopy knows what's in the site, and which files it's made from, but for the ones that it only finds in browser-compile. | `index.tsx`, `intro.md` and `office.jpg` are found |
| **browser-compile** | makes the scripts and stylesheets that a browser downloads. It also finds the files that load-sitemap couldn't: those behind a `url()` in a stylesheet, or an `import()` inside a browser-function. | the copy button's script becomes a file |
| **resolve-site-model** | makes the site-model. After that, Hardkopy knows where everything on the site is. | the page is at `/pricing`, and becomes `pricing.html` |
| **page-render** | runs the site's TSX, and makes the finished HTML of each page | the HTML has the text, and the photo's URL |
| **check-site** | looks for what's broken, such as a link that leads nowhere. If there's anything, the build stops. | the photo's URL is looked up in the site-model |
| **write-site** | writes everything to `out/site/`. A build that stopped before this leaves the last built-site alone. | `pricing.html` and the photo are written |

- Say that Hardkopy does something in a step, and not that the step does it: "In load-sitemap, Hardkopy loads the
  sitemap."

## Delivery

- **delivery**: how the parts of a site get to the reader: what's packed together, in which file, and when it's sent.
  What the site is made of is another question, and the answer stays the same whichever way it's delivered.
  - For example, a small picture is part of the pricing page. It can be packed into the HTML or be a file of its
    own, and it can be sent at once or when the reader scrolls to it. Only the delivery changes.
  - It isn't up to Hardkopy alone. Hardkopy packs the built-site, the site-developer can change it at deploy-time, and
    the web-host sends it in the way that it can.
- **redirect-page**: a small HTML file that Hardkopy publishes at the redirect's site-path, and that sends the browser
  on. It's a workaround for a web-host that has nothing better, such as GitHub Pages. It only works for a page: a
  reader who asks for `/price-list.pdf` would get HTML. A redirect like that needs the redirect-list.
- **redirect-list** (*may change*, [deviation](./deviations.md#theres-no-response-declaration)): all of the site's
  redirects, as data. At deploy-time, the deploy script turns it into whatever the web-host understands, if the
  web-host can do redirects at all. The web-host then sends real redirects, and those work for any file.
- **response-declaration** (*may change*, [deviation](./deviations.md#theres-no-response-declaration)): a JSON file in
  which Hardkopy declares the HTTP responses that the site needs: the redirects, the not-found page, and headers. The
  redirect-list is part of it.
  - It says that `/prices` leads to `/pricing`, and has no patterns or conditions. How to get a certain web-host to do
    that is up to the deploy script.
  - It's in `out/`, next to the built-site. Nobody asks for it at visit-time, so it isn't published.

## JavaScript in the browser

A site without JavaScript needs none of this section.

There are two ways to get JavaScript onto a page. One is an ordinary `<script>` tag, for a public-file or a script from
another website. Hardkopy doesn't compile that. The other is an island. Acme's pricing page has one, with a button that
copies a discount code:

```tsx
<Island startedBy={islandStarter} on={visible} runInBrowser={copyOnClick}>
  <code>ACME10</code> <button type="button">Copy</button>
</Island>
```

- **island**: a part of a page that a browser-function works on at visit-time. Here it's the code and the button.
- **browser-function**: a function of the site's that runs in the reader's browser, such as `copyOnClick`.
- **start-event**: what has to happen before the browser-function gets called. The page chooses it with `on`. Here
  it's `visible`, which is when the island comes onto the screen.
  - It doesn't say when the browser-function's script is downloaded. That's delivery.
    ([deviation](./deviations.md#a-script-is-always-downloaded-at-the-start-event))
- **island-starter**: the small script of Hardkopy's on a page that waits for the start-event of each island, and then
  calls its browser-function.
- **island-graph**: an island's browser-function, and everything that can be reached from it by following references.
  It's the part of the reference-graph that starts there, so it can have stylesheets, pictures and npm packages in it.
  - A reader can get at all of it, so a password in there isn't secret.
  - It can't have the file in it that the sitemap gets a page from, such as `index.tsx`. All of the page's code
    would be sent to the reader then, so the build stops.
- **initial-HTML**: the HTML inside an island in the built-site. A reader sees it before any JavaScript runs, and it's
  all that they see if none does.
  - Here it's the `<code>` and the `<button>`. Nothing that the browser-function adds later is part of it.
  - It can be empty. That part of the page is then blank until the browser-function fills it.
- **initial-data** ([deviation](./deviations.md#old-words-in-the-code)): data that a page gives to an island. It's
  written into the page's HTML as JSON at build-time. So it's as old as the last build, every reader can see it,
  and it can only hold what JSON can.
  - For example: `{ "perSeat": 4 }`, for an island that works out a price.
- **enhance** and **replace**: the two things that a browser-function can do with the initial-HTML. If it keeps the
  elements that are there and works with them, it enhances them. If it takes them out and puts new ones in, it replaces
  them, even if the new ones look the same.
  - You can tell which it is from the source of the browser-function: it either looks up an element in the island and
    uses it, or it gives the island new contents. If a library does the work, the function that's called says which.

  | Island | Initial-HTML | In the browser-function | |
  |---|---|---|---|
  | Copy button | the button | `island.querySelector('button')`, and then `addEventListener` on that button | enhance |
  | Price for a number of seats | the price for 5 seats, made by React in page-render | `enhanceWithReact(SeatPrice)`, which has React use the elements that are there ([deviation](./deviations.md#old-words-in-the-code)) | enhance |
  | Items left in stock | "Checking…" | `island.textContent = '3 left'`, once an API has answered | replace |
  | Chart of sales | the numbers, in a sentence | `island.replaceChildren(canvas)`, and then a chart is drawn on the canvas | replace |

## Dev and preview

Two ways for a site-developer to look at a site on their own computer. They're conveniences, and everything above is
about the real site. [Dev and preview](./dev-and-preview.md) says what to trust them for.

- **dev**: running Hardkopy while working on a site. Each time that the site-developer opens a page, build-time and
  visit-time happen together, for that page only. Hardkopy makes the page as it does in a build, but doesn't write
  it to a built-site. There's no deploy-time.
  - Every other way in which dev differs from the real site is a bug, known or not.
    ([deviation](./deviations.md#dev-doesnt-pack-scripts-and-stylesheets))
- **preview**: the real built-site, sent by a small stand-in for a web-host.
  - "It works on my machine" means that it works in preview, and not in dev. How the site's web-host behaves only shows
    once the site is deployed there.

Take the two dates again. The site was last built on Monday, and it's Friday now:

| | Date from the page's own code | Date from a script on the page |
|---|---|---|
| In dev | Friday, because opening the page builds it | Friday |
| In preview | Monday | Friday |
| On the real site | Monday | Friday |

Dev never shows that the first date goes wrong. Preview usually doesn't either, because people often build right before
they look, and then the day of the build is today. So a site-developer has to know it from when the code runs, and can't
count on seeing it.

## Not settled

- How a component brings its styles along has no design yet, so there are no terms for it. What the code does today
  is what was left over from other work. Don't take it for the intended design.
  ([deviation](./deviations.md#component-styling-has-no-design))
