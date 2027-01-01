# Technical concept model of Hardkopy: notes

From a chat with the author on 2027-01-01. Nothing here is in the docs or the code yet,
and the author doesn't want the docs changed yet.

## Where this is going

- These are working notes, and they're meant to mention the chat. Don't tidy that away yet.
- The model was tried on real problems, starting with images. The author agreed that it's ready to be written
  out. A later session does that, and [handover.md](./handover.md) is for it.
- It's only Markdown files in the repo, for maintainers who read the source. It doesn't go on the doc site, or
  into any other documentation.
- It will never be perfect after one pass. The author expects it to be a constant work in progress.
- It will be a directory and not one file:
  - All of the definitions stay together in one short file, each with an example. Only the explanations get
    split up. Otherwise an LLM reads one part, misses a definition in another, and makes up its own.
  - Notes that help a person or an LLM to work with the model sit next to the part that they explain. They
    don't refer to this chat.
  - `deviations.md` lists everywhere that Hardkopy isn't as the model says yet. So the model can be complete
    and describe Hardkopy as it's meant to be, and the deviations are a to-do list for making it true. When
    there are none left, the two match.
- To check that the definitions work, give them to an LLM that has never seen Hardkopy, and ask it questions
  such as "is a `readme.md` in `src/` published?" A wrong answer means that a definition is unclear, or has
  been squeezed too far.
- The Model page of the design docs already has a Terminology section, with older terms such as
  "prerender". The technical concept model should replace it, so that there aren't two sets of terms.

## Who it's for

- The first version is only for people who work on Hardkopy itself: the author, other maintainers, and
  the LLMs that work with them. It isn't for users, and it isn't for the intro docs.
- Later there may be something for users, as a layer on top. Shaping this one for several audiences at
  once is probably a mistake. There may be two kinds of user to write for:
  - People who read the intro. Seeing all of this would make Hardkopy look bigger and harder to use
    than it is, and most of them never need it.
  - People who use Hardkopy in anger. They need some of it, and a reminder now and then that they may
    be pushing Hardkopy too hard.
- Suggested: a layer on top can leave terms out, and explain them more, but it never gives a term
  another meaning.

## What it is

- A technical concept model names the things in a tool and its steps, and says how they relate.
  The term is the author's. It comes from concept modelling, which is meant to be only about a
  business.
- It's separate from Hardkopy's principles. The technical concept model says what Hardkopy is meant to be.
  The principles say how to decide that, and how to get there in a consistent way. A review of a design needs
  both: the model to say what the design does, and the principles to judge it.
- It's the foundation for any discussion of Hardkopy, whoever is in it. Everybody uses the same
  word for the same thing, every time.
  - Without it, an LLM made up phrases, reworded them from one message to the next, and
    contradicted itself. When the author pointed out a mistake, the words changed again. The
    author called it building a house on quicksand.
  - So use a term exactly as it's written here. If a term is wrong, change it here first, and
    say so, and only then use the new one.
- The goal is that writer and reader mean the same thing. The reader can then find a mistake in an
  explanation, or work out something that it didn't say.
  - Short and plain isn't enough. An explanation can be both, and still mean nothing to the reader.
  - If the reader has to ask what a word means, or the writer has to reword an explanation, then a
    term is missing or wrong. Fix the term before you explain any further.
  - The limit on image kinds was the first problem that it was tried on
    ([notes](../image-types/notes.md)).
- It's a distillation of all the documentation. The same concepts could be explained in thousands of
  words of docs and code comments, but an LLM that has to sort through all that misses the ones that
  matter. So it has to stay short.
- The test for a definition is that two people who read it agree on what counts as one. A definition
  doesn't have to explain anything by itself, because explanations are only one of the things that
  get built on it. Names in the code, error messages and design discussions are others.
- In a sentence about a step, Hardkopy does something, and not the step: "In load-sitemap, Hardkopy
  loads the sitemap." Then say what Hardkopy knows or has afterwards, because that's what the step is
  for.
- The model and the code can differ in two ways, and a reader has to be able to tell which it is. The author
  called this a really important point. Otherwise an LLM that sees them disagree would "fix" whichever one it
  thinks is wrong.
  - A **deviation**: the model is right, and the code isn't there yet. It's in `deviations.md`, and the term in
    the model has a small link to it. Without the link, an LLM looks for the source-model in the code, doesn't
    find it, and decides that it must have another name. These notes say "not in the code yet" for now.
  - **May change**: the author isn't sure of the idea itself, so don't build much on top of it. That warning
    stays in the model.
  - Anything else is settled, and the code should match it.
- A term is bad if it suggests something wrong to a reader who doesn't know Hardkopy yet.
- Say "technical concept model" in full, because Hardkopy also has a site-model and a source-model.
- A term of the model with several words is always hyphenated, so that a reader can see it's one term.
  It's in bold where it's defined, and in plain text everywhere else. Backticks are only for code,
  because there's a real file called `check-types.ts`, for example.

## Times

- **build-time**: when the site is built. All of Hardkopy's work happens here, except for the island-starter,
  which is a script of Hardkopy's that runs at visit-time. Chosen by the author.
- **deploy-time**: when the built-site is put on a web-host. It belongs to the
  consumer-project, which can do what it likes there, such as its own post-processing. Brought
  up by the author.
- **visit-time**: when somebody visits the site. A web-host answers the browser's requests, and any
  JavaScript on the page runs in the reader's browser. Chosen by the author.
  - No code of the site's runs on a server then. That's on purpose, and the author calls it
    almost a defining characteristic of Hardkopy.
  - Draft: why a file gets sent then. It's separate from what the file is, which is settled at
    build-time. The same image can be sent for the first reason or the second.
    - The reader goes to it, by typing a URL or clicking a link. Usually that's a page.
    - The page needs it, so the browser asks for it: images, stylesheets, scripts and fonts.
    - JavaScript on the page asks for it later, such as the data for a search.
    - Something else was asked for and isn't there, so the web-host sends the not-found page.

## Dev and preview

- **dev**: running Hardkopy on your own computer while you work on a site. The three times collapse into one:
  each time you open a page, build-time and visit-time happen together for that page, and there's no
  deploy-time.
- **preview**: the real built-site, sent by a small stand-in for a web-host on your own computer.

What follows from it:

- Dev has no built-site. A page is made, shown and thrown away.
- Dev only checks the page that you open. A broken link on another page goes unnoticed until you build.
- Dev can fool you about time. A page that shows today's date is right each time you look, because it's built
  each time too. On the real site, it stays on the day of the build.
- Nothing that belongs to deploy-time or to the web-host is real in dev: real redirects, the 404 status,
  caching, and how the web-host handles URLs. Preview only stands in for a web-host, so a test deploy is the
  only way to see what yours does.

How to treat the differences, which the author wants said outright:

- Dev is made to be quick and pleasant to work with, so there will always be small, annoying edge cases where
  it differs from the real site, known or not.
- Each of those counts as a bug, or as something to fix if it can be. It's never fine just because it's dev.
- "It works on my machine" has to mean that it works in preview, and not in dev.
- Other parts of the model can point here to say that something isn't so in dev, or works differently there.
- Page-render runs the same code in dev and in a build, on purpose. Dev doesn't do browser-compile, though: Vite
  sends the browser each file by itself. So an island can work in dev and break on the real site. The author
  hates that kind of split, which the old Vite was known for.
- Considered: "debug" in place of "dev", because it's a special way of running and not the real thing.
  Suggested: keep "dev", because everybody types `npm run dev`, and say that in the definition.

For the user docs, on the page about JavaScript in the browser: dev cuts corners to be quick. Before you trust an
island, check it in preview. Before you trust your site, check it on your real web-host. Somebody whose site has
no JavaScript can mostly skip the first one.

## Delivery

A top-level concept. The author agrees with it at a very fundamental level. Most of what it could cover isn't
in the code yet, and may change.

- **delivery**: how the parts of a site get to the reader: what's packed together, in which file, and when
  it's sent. What the site is made of is separate, and stays the same whichever way it's delivered.
- **web-host**: whatever answers the HTTP requests for a site at visit-time, from the built-site and its own
  settings. GitHub Pages is one, S3 with CloudFront is one, and so is nginx on a machine of your own.
  - An HTTP response has a status, headers and contents. The built-site only has the contents. The rest is up
    to the web-host: redirects, the 404 of the not-found page, and headers for caching, CORS, security and the
    type of a file. That's why delivery can't be entirely up to Hardkopy.
  - It isn't an API. A web-host's answers are all settled before anybody visits, and an API works its answer
    out when somebody asks. Hardkopy isn't meant for making APIs, and the author wants that kept well apart:
    use proper API tools, in another project. An island can call one.
  - A CloudFront function that carries out redirects is still part of the web-host, because its list was
    settled at deploy-time.
- **response-declaration** (not in the code yet, and may change): a file in which Hardkopy declares the HTTP
  responses that the site needs: the redirects, the not-found page, and headers, such as how long a file can
  be kept. The redirect-list is the first part of it.
  - It's for two readers: the deploy script, and a person who opens it to see what's in there.
  - It's JSON, because a person can read it and a script can use it. Hardkopy gives a type for it, as most
    deploy scripts are TypeScript or JavaScript. The details are documented on the type, and maybe in docs
    beside it. Suggested: the first field is a link to those, because JSON has no comments.
  - It's declarative. It says that `/old-pricing` leads to `/pricing`, and has no patterns or conditions. All
    that's imperative is in the deploy script, because only that knows the web-host. Otherwise this would
    turn into a bad copy of an Apache or nginx config, and it could never suit every web-host.
  - It goes in `out/`, next to the built-site and not in it, because nobody asks for it at visit-time.

The built-site isn't made for any web-host in particular. The author has always wanted it that way, and it's why
they never wanted to settle on one host's format:

- Web-hosts do the same thing in different ways, and not all of them can do everything.
- So what Hardkopy makes is generic, in plain files that a person can read, such as text or JSON.
- At deploy-time, the consumer-project maps it to what its web-host understands. Sometimes it doesn't map, and
  then the developer has to find a workaround, or go without.

Notes on it, which may not belong in the definition:

- It isn't only up to Hardkopy. Each of the three times has somebody else in charge:
  - At build-time, Hardkopy decides how the built-site is packed.
  - At deploy-time, the consumer-project reshapes the built-site for its web-host. kopi.cloud stores
    `pricing.html` under the name `pricing`, for example.
  - At visit-time, the web-host sends it, and can only do what it supports.
- Hardkopy has to work with many different web-hosts, and serving a site isn't part of Hardkopy. So these are
  all the same kind of problem, and not three oddities: redirects, the not-found page, and URLs without
  `.html`. Hardkopy wants each of them, and every web-host does it in its own way, or not at all.
- It's about every site, also one without any JavaScript, and about the whole visit, not only one page. A
  browser can fetch the next page when the reader hovers over a link, for example (speculation rules).
- Techniques aren't part of the model. Preloading is one, and so is a small picture inside the HTML as base64.
- Mixing up what a site is made of and how it's delivered was a mistake that LLMs made again and again. An
  example is to treat the moment when a script is downloaded as part of what an island is.
- The author expects to want control over delivery one day, to make pages fast and keep them from flickering.
  How a site would say what it wants isn't designed.
- Suggested, and not agreed: Hardkopy publishes something that works on any web-host, and hands over the facts
  to one that can do better. The redirect-page and the redirect-list are an example.
- One part of a site isn't always one file. Hardkopy puts a small picture straight into the HTML, for example.
  So a published-file is only about what's in the built-site, and not about what the site is made of.

## Steps of build-time

The author chose page-render and browser-compile, and suggested "stage-assets" and
"resolve-site-model". They haven't signed off on the whole list. The lifecycle doc's name is in brackets.

1. **stage-assets** (stage): copy the asset store into `out/asset-root/`, so that a page can refer to its
   files as if they were in `src/`. It's optional: a site without an asset store skips it. The asset
   store is a folder of the consumer-project's, and filling it is the consumer-project's job.
2. **generate-sidecars** (generate): write the type files for tsc.
3. **check-types** (check): run tsc.
4. **load-sitemap** (part of compile): load the sitemap and the files that it refers to. After that,
   Hardkopy knows what's in the site, and which files it's made from. The exception is a file that a
   stylesheet refers to, which Hardkopy finds in browser-compile.
5. **browser-compile** (compile): make the scripts and stylesheets that a browser downloads.
6. **resolve-site-model** (resolve): make the site-model. It's after the
   browser-compile because it needs the names of the compiled files. Those have a hash of the contents in
   them, so that a browser never uses an old copy. So the order comes from a choice, and isn't a law: a name
   without a hash, or a placeholder that's filled in later, would do away with it.
7. **page-render** (prerender): run the site's TSX, and make each page's finished HTML.
8. **check-site** (part of compose): look for broken links, islands that can't start, and so on.
9. **write-site** (part of compose): write it all to `out/site/`.

Which of Hardkopy's functions runs which steps. A consumer-project calls them from its own scripts:

- `prepare()` runs steps 1 and 2.
- `build()` runs steps 2 to 9. It generates the sidecars again, in case nobody called `prepare()`.
- `dev()` runs steps 4, 6, 7 and 8 again for each page that you open. Preview runs none of them.
- The doc site's `npm run build` calls both, so its sidecars are generated twice. hello-world only
  calls `build()`.

## Parts of a site

- **sitemap**: the site's own declaration of everything that's in it, in `src/sitemap.tsx`: its pages and
  their routes, the layout, the redirects, the feeds and so on. Hardkopy starts there, so it's where the
  reference-graph begins. Anything that it doesn't lead to isn't part of the site, apart from
  public-files.
- **`sitemap.xml`**: a published-file that lists the site's pages for search engines. Hardkopy can make
  it from the sitemap. It's defined here because it's easy to confuse the two, and they're on opposite
  sides of the build: the sitemap goes in, and `sitemap.xml` comes out. Never call it "the sitemap".
- **layout**: the function in the sitemap that writes the HTML around every page, such as the `<head>` and
  the menu. A site has exactly one.
- **page**: an entry in the sitemap that becomes one HTML file in the built-site. It isn't a
  source-file, and it can be made from any number of them. Most pages have a route.
  - **error-page** (draft): a page that the web-host sends when it can't give the reader what they
    asked for. It has no route, because nobody asks for it, and nothing can link to it. It only works
    if the web-host is set up to send it. The not-found page is the only one that Hardkopy has.
- **redirect**: an entry in the sitemap that says that an old site-path now leads somewhere else. It says what
  should happen, and not how. Nothing about the idea is limited to pages.

There's more than one way to carry out a redirect:

- **redirect-page**: a small HTML file that Hardkopy publishes at the old site-path, and that sends the
  browser on. It's a workaround for web-hosts that have nothing better, such as GitHub Pages, and CloudFront
  in front of a private S3 bucket. It isn't core to Hardkopy. It only works for pages: at `/manual.pdf`, a
  reader would get HTML that says it's a PDF.
- **redirect-list** (not in the code yet, and may change): all of the site's redirects, as data that Hardkopy
  hands to the consumer-project. It's part of the response-declaration (see Delivery). At deploy-time, it
  becomes whatever the web-host understands. The web-host then sends real redirects, and those work for any
  file.
  - Most sites would probably use this. Cloudflare Pages and Netlify read a `_redirects` file, for example.
    That's from memory, and wasn't checked.
  - For kopi.cloud, it could feed a CloudFront function one day, so that the function doesn't have to know
    the redirects itself.
  - A site that uses it has to be able to turn redirect-pages off.
- Checked on 2027-01-01: CloudFront has no list of redirects that you can just declare. S3 has one, but only
  for a bucket in website mode, which has to be public. A second bucket with only redirects in it would get
  around that, and the author rejected it as a silly hack. GitHub Pages has nothing.

Where a thing is:

- **site-path**: where something is inside the site, such as `/pricing`. The site-model uses it. It's the
  same wherever the site gets deployed, so it never has the prefix in it. It isn't a path on disk. Only
  something that can be asked for by itself has one. A small picture that's packed into the HTML doesn't need
  one, and it's still part of the site.
  - **route**: the site-path that the sitemap gives to a page. For most other things, Hardkopy picks the
    site-path, or it follows from the file's name.
- **URL**: what a browser uses to ask for something. It's the domain, the prefix and the site-path. In the
  HTML, the domain is normally left out.
- **prefix**: the folder of its domain that a site is deployed to, such as `/hardkopy` on GitHub Pages.
  Many sites have none. It's set once, in the build script.

The same things in each place, for the doc site. The source column can be empty, and the last two columns
follow from the site-path:

| | In `src/` or `public/` | Site-path | In `out/site/` | URL in the HTML |
|---|---|---|---|---|
| Page | `src/page/pricing/index.tsx` | `/pricing` | `pricing.html` | `/hardkopy/pricing` |
| Picture in `src/` | `src/page/bean.svg` | `/assets/image/bean-1a2b3c4d.svg` | `assets/image/bean-1a2b3c4d.svg` | `/hardkopy/assets/image/bean-1a2b3c4d.svg` |
| Public-file | `public/kopi.svg` | `/kopi.svg` | `kopi.svg` | `/hardkopy/kopi.svg` |
| Redirect | only a line in the sitemap | `/old-pricing` | `old-pricing.html` | nothing links to it |

The author found a table like this useful. Several concrete examples next to each other show what a term
really means.

## Declarations

- **declaration**: something that says what's so, and leaves it to whoever reads it to decide what to do about
  it. A site has one that somebody writes, the sitemap. Hardkopy makes the others from it, each for a
  different reader:

| Declaration | Who it's for | When they read it |
|---|---|---|
| sitemap | Hardkopy | build-time |
| response-declaration | the deploy script | deploy-time |
| `sitemap.xml` | search engines | visit-time |
| `robots.txt` | crawlers | visit-time |
| Atom feed | feed readers | visit-time |

`robots.txt` is the exception: the site writes its text in the build script, or puts one in `public/`.

## Files

This section answers "I put a file here, so will it end up on my website?" The author thinks that
the formal documentation needs a section like it.

The rule: Hardkopy only publishes what the sitemap leads to, and everything in `public/`.

- **source-file**: any file in `src/` or in the asset store, whatever kind it is. Most people will
  think of code, but a photo and a `readme.md` are source-files too.
  - **referenced-file**: a source-file that the sitemap refers to, directly or through other files.
    Most of them, such as TSX and markdown, are there to make something else, such as HTML, and aren't
    published themselves. Some, such as a photo or a font, are published-as-it-is.
  - **unreferenced-file**: a source-file that isn't in the reference-graph. It isn't published, so
    it can be anything, such as documentation or a page that isn't ready. Stage-assets copies the
    whole asset store to `out/asset-root/`, but that's a working folder, and publishes nothing.
- **public-file**: any file in `public/`. It's always published, unchanged, because that's what
  `public/` is for. It also keeps its exact name, because something outside the site may count on it, such
  as `robots.txt`, or a PDF that other websites link to. A file that doesn't need that belongs in `src/`,
  where Hardkopy puts a hash in its published name.
- **published-file**: any file in the built-site. It's a copy of a source-file that's published-as-it-is,
  a copy of a public-file, or something that the build made, such as an HTML page.

Where files go:

- **publish** a file: put it in the built-site, because it's there to be sent to somebody at visit-time.
  Usually that's a reader, and for `sitemap.xml` it's a search engine. A file that's never sent then, such as
  the response-declaration, isn't published. A published-file normally gets deployed next. Whether readers can
  get to it yet is up to the consumer-project, and Hardkopy can't know.
- **published-as-it-is** (draft): put in the built-site without Hardkopy changing it. It's about what
  happens to the content, and not where it came from. So it can be a source-file, a public-file, or
  something that a function of the site's made, such as a search index.
- **built-site**: `out/site/`, as a build makes it. Deploy-time can still change it.
- **output-format**: how the built-site is laid out, with its folders, names and everything in them.
  The doc site has a page about it.

A referenced-file of a kind that Hardkopy doesn't know stops the build. The author thinks that's
right:

- Hardkopy can't tell whether it should be published-as-it-is, or turned into something else. A `.vue` file
  without its Vite plugin is an example. Publishing it would publish source code.
- To publish a file like that anyway, put it in `public/`.
- An idea for later, from the author: `publishAsItIs`, a function that says so in the code. See
  below.

`publishAsItIs` is a draft, and not in the code yet:

```ts
const plan = publishAsItIs('plan.dwg', { copyOf: planFile });
const index = publishAsItIs('search-index.json', { madeBy: buildSearchIndex });
```

- It takes a name, and where the content comes from. It gives the URL, which a page can pass to its
  JavaScript.
- It only declares something, as the sitemap does. Nothing is read or made on that line. Hardkopy does
  the work when the time comes.
- The site chooses whether the published-file has exactly the name that it gives, or one with a hash in it.
  `robots.txt` needs its exact name, and can't be a public-file if a function of the site's makes it. An
  example is a test copy of a site that tells search engines to stay away:
  `publishAsItIs('robots.txt', { exactName: true, madeBy: writeRobots })`.
- Nothing on a site refers to a file like that, because crawlers just know to ask for it. So the sitemap has to
  be able to list it. Then it's published because the sitemap leads to it, like everything else.
- It could do away with the build script's own option for the text of `robots.txt`.
- It has three uses so far: a file of a kind that Hardkopy doesn't know, a `robots.txt` that's worked out, and
  the index for the doc site's search once that gets bigger. For the first, `public/` is enough until somebody needs more.

How a source-file comes to be a referenced-file:

- **reference**: one file pointing at another. An import is one, and so is a `url()` in a
  stylesheet or a picture in markdown.
- **reference-graph**: everything that can be reached from the sitemap by following references. It can have
  public-files and files of npm packages in it too, and not only source-files.

Not worked out yet:

- Data that a page fetches at build-time, from a database or another website. It ends up in
  the HTML without ever being a file. Left until somebody needs it.

## Models

The two sides of a build, in memory. The author's idea is that the terms in these notes get built
into the code, and aren't only for documentation.

- **source-model** (not in the code yet): what goes in. It has every referenced-file, what refers to
  it, and whether it's published-as-it-is, gets turned into something else, or is of a kind that Hardkopy
  doesn't know. A public-file is in it too if something refers to it. The author agreed to that.
- **site-model**: what comes out. It has the site's pages, redirects and published-files, each with
  its site-path. Only an error-page has none. Hardkopy makes it in resolve-site-model, and the later steps work from it. It's more than a list
  of files: it knows what's at each site-path, for example, and what a redirect leads to.

**source-link** (draft, and only partly in the code): what says where something that Hardkopy made came
from, such as a page's HTML. Following the links leads to a source-file and a line.

- Errors need it. A problem is found in what comes out, and has to be reported in terms of what went in.
  Dev could use it too, to redo only the pages that a changed file is part of.
- It's the same idea as a source map. Hardkopy already uses Vite's source maps for an error that a page's
  own code throws, and notes the line that each element of a page is written on.
- It's a description, such as a file name and a line number, and not the loaded contents. Then a later
  step can throw the contents away and still say where something came from.

Why the code needs a source-model:

- Without one, facts about source-files end up in the site-model. Each page there has a list of the
  markdown files that it was made from (`SitePage.markdown`), and there's a field for source-files
  (`Site.source`).
- Nothing in the code can say that a referenced-file is of an unknown kind, so the build only trips
  over it later.

What was decided about it:

- The author wants to build it along with the image work, because they're sure that it will be needed.
  They don't want to change the code while the concept model is being worked out.
- They're wary of what it costs: two models are more code to maintain. Suggested: it has to replace
  the places that hold facts about source-files today, and not sit next to them.
- Names rejected: input model and output model. Every step has an input and an output.

Not worked out yet:

- When the source-model is complete. Load-sitemap finds what the pages import, but the files that a
  stylesheet refers to with `url()` are only found by browser-compile. Suggested: it's complete after
  browser-compile, and resolve-site-model, the next step, makes the site-model from it.

## Component styling

May change, and nothing is decided here, so there's no term to define yet. The problem is in
[component-style](../component-style/problem.md).

- How it works today isn't a design. It's what was left over from doing whatever kopi.cloud needed, so
  don't describe it here as if it were one.
- Nobody has solved this well, in any tool, and the author doesn't think that they or an LLM can pick
  a winner. So Hardkopy needs a fairly simple approach for now, and will probably have to change it.
- What matters most is that the model is right about whichever approach Hardkopy uses, so that it
  doesn't mislead anybody, and a later change is easy to explain.
- The order of the work: what the author wants from it, then the simplest approach that does that, and
  then the terms.
- Suggested, and not agreed: two things are a must for now. If you use a component, its styles are
  there. And the code says where they come from. The order of stylesheets, and components that change
  each other by accident, are left to plain CSS.

## JavaScript in the browser

A first draft. It comes after everything else, and nothing before it should need its terms, so that
somebody whose site has no JavaScript can stop reading before it.

- There are two ways to get JavaScript onto a page: an island, and an ordinary `<script>` tag.
- The script of a `<script>` tag is a public-file, or comes from another website. Hardkopy doesn't
  compile it. `<PageScript>` only takes an island-starter.

- **island**: a part of a page that a browser-function works on at visit-time.
- **browser-function**: a function of the site's that runs in the reader's browser.
- **island-starter**: the small script on a page that waits for the start-event of each island, and then calls
  its browser-function.
- **start-event**: what has to happen before the island-starter calls the browser-function, such as the page
  being ready, or the island coming onto the screen. The page chooses it, with `on`. It says when the
  browser-function gets called, and not when its script gets downloaded.
- **island-graph**: an island's browser-function, and everything that it refers to, directly or through other
  files. That includes stylesheets, pictures and npm packages, and not only code. It's the part of the
  reference-graph that starts at a browser-function.
  - Treat everything in it as public, because the reader can get at it. Compiling doesn't hide anything, so
    a password is still readable in the script.
  - It can't have a page in it, because the page would be sent to the reader too. The build stops if it does.
- **initial-HTML**: the HTML inside an island in the built-site. It's what the reader sees before any
  JavaScript runs, and all that they ever see if none does.
  - It's in the page's HTML file from the start. Nothing that the browser-function adds or changes at
    visit-time is part of it.
  - It can be empty. That part of the page then stays blank until the browser-function fills it.
  - The page can write it, as with the copy button below. Or a function makes it in page-render, as with a
    React component.
  - The author thinks that this term matters, because LLMs were very bad at saying what's in the initial-HTML
    and what isn't while islands were being redone.
- **enhance** and **replace**: the two things that a browser-function can do with the initial-HTML. The test is
  whether the elements that were there before are still on the page after it has run. This was fuzzy for the
  author for a long time, and the test is what cleared it up.
  - Enhance: they're the same elements. The browser-function finds the button that's there, and makes it do
    something. It can change its text, and it's still that button. So the initial-HTML has to be the real
    thing.
  - Replace: they're gone, and there are new ones, even if those look identical. So the initial-HTML is only a
    stand-in until then. It can be a skeleton, a sentence or nothing.
  - To choose, ask whether the build knows the real thing. It does for a copy button, so enhance. It doesn't
    for how many are left in stock right now, so replace.
  - The word comes from progressive enhancement, which is broader: a stylesheet can do that too. Here it's
    only about a browser-function and the initial-HTML.
  - React enhances in an odd way, and that makes the two look alike. It runs the whole component again in the
    reader's browser, as if it were making everything new, and then uses the elements that are there. So it
    has to make the same HTML as it did in page-render. One that shows today's date doesn't: the first
    time it's the day of the build, and the second time it's the day of the visit. That rule is the
    framework's, and not every island has it.
- **initial-data**: the data that a page gives to an island. It's fixed at build-time, and written into the
  page's HTML as JSON. So it's as old as the last build, the reader can see it, and it can only hold what JSON
  can. Hardkopy's code calls it `props`.

A component that enhances an island goes through both browser-compile and page-render, because both use it.

How an island gets from `src/` to working in the reader's browser. The example is a button that copies an
install command:

1. In load-sitemap, Hardkopy finds the browser-function, because the page refers to it.
2. In browser-compile, Hardkopy makes a script from the code in the island-graph.
3. In page-render, Hardkopy makes the page's HTML. The button is in it, as the island's initial-HTML. The
   page's HTML also says where the script is, and what the start-event is.
4. At visit-time, the browser shows the page. The button is there, and does nothing yet.
5. The start-event happens, such as the button coming onto the screen. The island-starter calls the
   browser-function, and now the button works.

When the script gets downloaded is a question of delivery, and not part of what an island is. Today that
happens at the start-event. The author never liked it, because some scripts should be there much earlier.

Not worked out yet:

- The author has quibbles about how this is worded, and finds some of it a bit misleading.
- The code's names. The author would call `hydrateWithReact` `enhanceWithReact`, to go with
  `replaceWithReact`. It needs a comment that says that React calls it hydrating, because people will search
  for that. Suggested: `props` becomes `initialData`. It's for a later pass over the code.
- An idea: a page outside the model that maps the words of React, Next.js and others to these terms.

## How they relate

The author said that the page makes sense. The picture is a draft.

How a page, such as `/pricing`, gets from `src/` to the built-site:

1. The sitemap lists the page, and gives it the route `/pricing`.
2. In load-sitemap, Hardkopy loads the sitemap and the files that it refers to. After that, it knows
   what's in the site, and which files it's made from.
3. In resolve-site-model, Hardkopy makes the site-model. The page is in it, with its site-path, and the
   name of the file that it will become, `pricing.html`.
4. In page-render, Hardkopy makes the page's HTML.
5. In check-site, Hardkopy makes sure that every URL in that HTML leads to something in the
   site-model. If one doesn't, the build stops.
6. In write-site, Hardkopy writes the HTML to `pricing.html` in the built-site.

How a picture gets there, when a page refers to it:

1. In load-sitemap, Hardkopy finds the picture, and works out its site-path and its URL.
2. In resolve-site-model, Hardkopy puts it in the site-model, as a published-file.
3. In page-render, its URL ends up in the page's HTML.
4. In check-site, Hardkopy looks up that URL, like any other.
5. In write-site, Hardkopy copies the picture to the built-site.

## For the principles

These came up here, and they say what Hardkopy should be, so they aren't part of the model. All of them
are drafts.

- What a function needs decides when it runs. A site has several functions that Hardkopy calls: a
  transform needs one page's HTML, a check needs all the finished pages, and a browser-function needs the
  reader's browser. Something that makes a search index needs the finished pages, so it can only run after
  page-render. The site says what the function needs, and never when to run it.
- Source code refers to source things, and only Hardkopy makes URLs. The author decided this when a page had
  to have `/hardkopy/kopi.svg` typed in it to show `public/kopi.svg`. Nobody should have to know about the
  prefix to show a picture.
- A later layer points back to the one that it was made from, and doesn't copy facts from it.
- Nothing goes into the built-site until the whole site has been worked out and checked. That's so today,
  and it's why a failed build leaves the last good site alone. A stricter rule, that no step reads,
  decides and writes at once, was rejected: browser-compile does all three, and that's fine.

## Deviations

There are two kinds: where the code isn't as the model says, and where the documentation isn't. Both are only
listed, and get fixed later.

### In the code

What `deviations.md` would start with. The ones marked with a star get done the next time that somebody writes
code. The author doesn't want any code written as part of the concept model.

- * There's no source-model.
- * There's no `publishAsItIs`, and the sitemap can't list a file that no page refers to. The author doesn't
  want to keep putting this one off.
- * `.webp`, `.jpeg`, `.avif` and an extension in capitals aren't known kinds of image. This one is suggested,
  and the author hasn't said yes to it yet.
- There's no response-declaration, and so no redirect-list. Redirect-pages can't be turned off.
- A script is always downloaded at its start-event, and a page can't ask for anything else.
- Old words in the code and the error messages: address, prerender, compile, compose, the host, build
  code, `props` and `hydrateWithReact`.
- Dev doesn't pack scripts and stylesheets as browser-compile does. It comes from Vite. Not checked: how far
  Vite has got with a dev server that packs them too.
- Component styling has no design yet, so what the code does isn't in the model.

### In the documentation

The author wants this for the intro docs above all: bad terms, wrong terms, and things that are wrong. These are
only the ones that came up in the chat. Nobody has gone through the docs to look for more.

- "What is Hardkopy?" never says that no code of the site's runs on a server at visit-time. That's almost a
  defining characteristic of Hardkopy, and the intro only has it on the limitations page, as if it were a fault.
- The limitations page says that only four kinds of image can sit next to a page, and not why an unknown kind
  stops the build.
- The limitations page says that a redirect is a small HTML page. That's a redirect-page, which is only one way to
  carry out a redirect.
- The page about JavaScript in the browser explains islands with React's words, hydrate and props. It doesn't say
  to check an island in preview.
- Site anatomy and the islands design notes say "build code".
- The lifecycle page has the old names of the steps, such as prerender and compose.
- The Model page has a Terminology section of its own, with older terms.
- Address is used all over, for a site-path and for a URL.

## Words with no definition yet

These notes use them as if everybody knew what they mean.

- site, and consumer-project. The Model page of the design docs defines both.
- asset store, which has no hyphen yet either. Stage-assets says what it is.
- reader. Here it's somebody who visits the site, and in the first sections it's also whoever reads the model.
- component.

## Terms and the code

The author's idea: the formal documentation can link a term to its source. Each step is one
function in the code, and the site-model is a type. All of these are in `hardkopy/internal/`:

- stage-assets: `mirrorAssetStore` in `stage.ts`
- generate-sidecars: `generateSidecars` in `sidecar.ts`
- check-types: `checkTypes` in `check-types.ts`
- load-sitemap: `loadSitemap` in `host.ts`
- browser-compile: `compile` in `compile.ts`
- resolve-site-model: `makeSite` in `site.ts`
- page-render: `prerenderPage` in `prerender.tsx`, once for each page
- check-site: `runChecks` in `check.ts`
- write-site: `writeSite` in `write-site.ts`
- site-model: the type `Site` in `model.ts`

## Rejected terms

- "prerender": "pre" suggests that there's another render later, as in Next.js.
- "browser-graph": everything in the built-site goes to a browser, so it doesn't say what's special about
  these files. "Browser-code": an island-graph has more than code in it.
- "pack" and "bundle": old names for a page's list of islands, which Hardkopy doesn't have any more. A bundle
  is also what most programmers call the script that comes out of a tool like Vite.
- "hydrate": the author has outlawed it. It's what React and others call their own way to enhance, and the
  concept is broader than that. Use it only to say what it means, for somebody who knows it from there.
- "props": React's word. It's initial-data, which doesn't have to be properties.
- "client component" and "server component", as React has them: a client component also runs on the server,
  and a server component can run at build-time without one. They're good examples of bad terms.
- "loading" and "packaging", for delivery: the first leaves out how things are packed, and the second leaves
  out when they're sent.
- "response-rules": "rules" sounds like an Apache config, which is what it mustn't become.
- "web server": it makes people think of one program on one machine. It's also where they start to add APIs,
  which Hardkopy isn't for. It's "web-host" now.
- "address": it was used for a site-path and for two forms of a URL. Hardkopy's code and docs still say it,
  for all three.
- "runtime": it suggests code that runs on a server.
- "imported file": an import is only one kind of reference, so it left out a font in a stylesheet
  and a picture in markdown. It's "referenced-file" now.
- "ingredient", for a referenced-file that gets turned into something else: it's a metaphor, and doesn't
  say what happens to the file. Nothing needs a term for it. "Converted-file" was no better.
- "used as it is": it doesn't say what using a file means. It's "published-as-it-is" now.
- "finished site": deploy-time can still change it. It's "built-site" now.
- "published site": programmers know `npm publish`, and would take it to be online already.
- "code that only runs in the build", and "build code": vague, and a React component in an
  island can run in both places. "Build code" is still in the docs.
- "the host", for what loads and renders the pages: the docs also use it for a web-host.
