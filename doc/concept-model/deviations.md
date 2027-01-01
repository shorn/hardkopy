# Technical concept model of Hardkopy: deviations

Where Hardkopy isn't as the [definitions](./definitions.md) say yet. The model is right in each case, and the code or
the documentation has to change.

- When you fix one, delete it here, and delete the links to it in the definitions. When there are none left, Hardkopy
  and the model match.
- When you find another one, add it here. Don't change a definition to match the code.
- "Next" after a heading means that the author wants it done the next time that somebody works on the code near it.

## In the code

### There's no source-model

Next.

- Nothing in the code holds what's known about the source-files. Some of it is in the site-model, where it doesn't
  belong: `SitePage.markdown` has the markdown files that a page was made from, and `Site.source` is about
  source-files too. Both are in `hardkopy/internal/model.ts`.
- Nothing says what happens to each referenced-file, or that one is of a kind that Hardkopy doesn't know.

### The sitemap can't list a file that nothing refers to

Next.

- A file that only a crawler asks for, or that a function of the site's makes, can't be listed in the sitemap. So the
  sitemap isn't a declaration of everything in the site.
- The text of `robots.txt` is an example. A site that works it out gives it to `build()` as the option `robots`.
- An index for searching the site is another. [todo.md](/hardkopy/doc/todo.md) has that one, under "a file that the
  build makes for the browser".

### A file of an unknown kind doesn't always stop the build

What happens to a file such as `office.webp` depends on what refers to it:

- If code imports it, tsc has no type for it, and the build stops in check-types. A site can add a type for that kind
  itself, and then it depends on the rest of this list.
- If a page shows it, the build stops in check-site. That should be in load-sitemap, where Hardkopy first meets the
  file.
- If a page imports it and never uses the URL, the build goes on, and the file isn't published.
- If a stylesheet or something in an island-graph refers to it, it's published. Vite does that in browser-compile, and
  Hardkopy doesn't look at which kind it is.

### A picture in the HTML is published as well

- A small picture that a page imports is packed into the page's HTML. Hardkopy also puts it in the built-site as a
  file with a site-path of its own, and usually nobody ever asks for that.
- The code does it because an import of a picture also gives a `url`, for a place that needs a real URL, such as
  `og:image`. It doesn't find out whether anything uses that. `hardkopy/internal/image-modules.ts` has this.

### A redirect only works for pages

- It can only lead to a page. One to a public-file, such as `/terms.pdf`, stops the build.
- The redirect-page always gets `.html` after its name. A redirect from `/terms-2025.pdf` becomes
  `terms-2025.pdf.html`, and the build says nothing about it.

### A redirect can't say whether it's permanent

- A redirect in the sitemap only has `from` and `to`. Nothing says whether it's permanent or temporary, so a deploy
  script that makes real redirects couldn't know which one to make.

### There's no response-declaration

- So there's no redirect-list either. A site can't hand its redirects to its deploy script.
- Every redirect becomes a redirect-page, and a site can't turn that off.

### A script is always downloaded at the start-event

- The island-starter downloads the browser-function's script when the start-event happens, and a page can't ask for
  anything else. Some scripts should be there much earlier.
- A page can't work around it with a preload of its own, because nothing gives it the script's URL.

### Dev doesn't pack scripts and stylesheets

- In dev, Vite sends the browser each file by itself. In a build, browser-compile packs them. So an island can work in
  dev and break on the real site.
- Nobody has checked whether Vite has a dev server that packs them too.
- [Lifecycle](/website/doc/src/page/design/lifecycle/lifecycle.md) lists what else only the build checks, under
  "Workflows and verbs".

### Component styling has no design

- A page has to list the stylesheets of every component that it uses, and of the components inside those. If one is
  missing, the page is published without those styles, and nothing says so.
- `import './pricing.css'` does nothing in the code of a page or a component. In a browser-function's file, it does
  load the stylesheet. So the same line means two things.

### Old words in the code

[Words to avoid](./words-to-avoid.md) says what to use in place of each.

- Error messages start with the old name of a step: `[stage]`, `[check]`, `[compile]`, `[prerender]` and `[compose]`.
  The functions and files have old names too, such as `prerenderPage`. [Steps of a build](./build-step.md) lists
  them.
- "Address" is in names, comments and messages all over the code, for two things that the code has to keep apart. In
  `hardkopy/internal/model.ts`, the `address` of a page is a site-path. In `hardkopy/internal/browser-export.ts`, the
  `address` of a script is a URL, with the prefix in it.
- "The host" is what loads and runs the site's code in a build and in dev (`createHost`), and not a web-host.
- Initial-data is called `props`, in the API and in the messages.
- `hydrateWithReact` should be `enhanceWithReact`, to go with `replaceWithReact`. It needs a comment that says that
  React calls this hydrating, because people will search for that word.
- "Published at" is used for where a site is deployed, such as in the comments on `canonicalBase` and `siteUrls`.

## In the documentation

The pages of the doc site were all read from start to end on 2027-01-01. No fault was found in
[home.md](/website/doc/src/page/home.md) and [why.md](/website/doc/src/page/intro/why.md).

### What is Hardkopy?

[what.md](/website/doc/src/page/intro/what.md)

- It never says that no code of the site's runs on a server at visit-time. The intro only has that on the limitations
  page, as if it were a fault.
- It says that the sitemap has each page's URL. The sitemap has each page's route. The URL has the prefix in it as
  well.
- "Host" is a web-host.

### Limitations

[limitations.md](/website/doc/src/page/intro/limitations.md)

- "There's no server that makes a page when somebody asks for it" is listed as a limitation. It's on purpose, and
  comes close to defining Hardkopy.
- "A redirect is a small HTML page" is about the redirect-page. That's one way to carry out a redirect, and not what a
  redirect is.
- It says that any kind of image but four has to go in `public/`, and not why: Hardkopy can't tell what to do with a
  kind that it doesn't know, so it stops. It's also only true of an image that a page shows
  ([above](#a-file-of-an-unknown-kind-doesnt-always-stop-the-build)).
- It says that an island is a part of a page that runs JavaScript. The browser-function runs, and the island is
  what it works on.
- "Address" is a site-path in most places ("a page's address has no `.html`"), a URL in others ("the script's
  address"), and the full address of the site in one ("the address that it was built for").
- "To publish it at another one" is about deploying.
- "Working on a site" doesn't say that dev only checks the page that you open.

### JavaScript in the browser

[javascript.md](/website/doc/src/page/intro/javascript.md)

- It explains islands with React's words, hydrate and props.
- It says that `on` decides when your function runs, and in the next sentence that its file isn't downloaded before
  that. The second is delivery, and not part of what a start-event is.
- It doesn't say that dev works differently here, and that an island has to be tried in preview.
- "Address" is a URL.

### The example pages

They're in [example/](/website/doc/src/page/example/).

- `script.md` says that an island is a part of a page that has a script, and that a page has no JavaScript without a
  `<PageScript>`. An ordinary `<script>` tag makes both wrong.
- `hydration/index.tsx` is called "React hydration".
- "Address" is a URL in `picture.md`, and a site-path in `rest.md`.

### The design docs

They're in [design/](/website/doc/src/page/design/).

- All of these say that a page without an island has no JavaScript, or that an island is the only way to get some.
  They forget the `<script>` tag: `design.md`, `model.md`, `rules.md`, `site-anatomy.md` and
  `website-lifecycle.md`.
- `model.md` has a Terminology section of its own, which these definitions should replace one day. Until then,
  there are two sets of terms, and these differ:
  - A declaration is only a value that a consumer-project hands to Hardkopy, and the options of `build()` count as
    one.
  - A page is "one route", so the not-found page isn't one.
  - "Hydrate", "starter" and "import graph" are terms there.
  - A site is "published in" the folder that's its prefix.
- `model.md` and `design.md` divide everything into "build-time in node" and "runtime in the browser". That leaves out
  deploy-time, and "runtime" is visit-time.
- `lifecycle.md` has the old names of the steps. It says "while writing" for edit-time, and so do `goal.md`,
  `rules.md` and `decisions.md`.
- `goal.md` says that code in the browser "only enhances". It can also replace. The section is called "Client side".
- `output-format.md` says that a page's file is the page's URL with `.html` added. It's the site-path, as the page's
  own note about the prefix shows.
- `output-format.md` and `website-lifecycle.md` call the built-site "the output" or "the build output". Other pages
  call it "the artifact".
- `website-lifecycle.md` has a chain of its own, from source to website, in place of edit-time, build-time,
  deploy-time and visit-time. "Hosting" in it is the web-host and deploy-time together.
- `site-anatomy.md` divides code into "build code" and "browser code". A React component in an island runs in both
  places.
- A site-developer has many names: "app-dev" in `design.md`, `goal.md` and `alternatives.md`, "the site owner" in
  `lifecycle.md`, and "the site's author", "the site's owner" and "an author" in `website-lifecycle.md`. A reader is a
  "visitor" in some places.
- "Address", "host", "hydrate" and "props" are used all over, as in the intro.

### Other documentation

- [hardkopy/readme.md](/hardkopy/readme.md) has the old names of the steps, and "the host", "address" and
  "hydrates".
- [The prompt for hello-world](/website/example/doc/hello-world.md) tells its reader to call the built-site "the build
  output", and the example's own readme does.
- [testing.md](/hardkopy/doc/code/testing.md) says "artifact", "prerender" and "host". The other guides beside it were
  only searched for old words, and not read.
