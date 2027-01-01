# Words to avoid

Each of these has misled somebody, or has a term in its place. The terms are in the [definitions](./definitions.md).
The code and the documentation still have many of them ([deviation](./deviations.md#old-words-in-the-code)).

| Don't say | Say | Because |
|---|---|---|
| address | site-path, or URL | It was used for both, and only one of them has the prefix in it. |
| artifact, build output, finished site, published site | built-site | Deploy-time can still change it, so it isn't finished. "Published" sounds as if it's online. |
| publish, for putting a site online | deploy | To publish a file is to put it in the built-site. |
| prerender | page-render | "Pre" suggests that there's another render later, as in Next.js. |
| stage, compile, resolve, compose | the name of the step | Each was the name of a phase. Compile and compose were two steps each. |
| build code, code that only runs in the build | say which step runs it | A React component in an island can run in both places. |
| browser code, browser-graph | browser-function, or island-graph | An island-graph has more in it than code, and everything in the built-site goes to a browser. |
| runtime | visit-time | It suggests code that runs on a server. |
| host, web server | web-host | "The host" is also what loads the pages in the code. "Web server" sounds like one program on one machine, where you could add an API. |
| visitor | reader | It's the same person, and needs only one word. |
| user | reader, or site-developer | One uses the site, and the other uses Hardkopy. |
| developer, maintainer, app-dev | site-developer, or hardkopy-maintainer | Without the first half, it doesn't say whether they work on a site or on Hardkopy. |
| author, owner, for somebody with a site | site-developer | In this repo, "the author" is the author of Hardkopy. |
| imported file | referenced-file | An import is only one kind of reference. A font in a stylesheet is another. |
| input model, output model | source-model, site-model | Every step has an input and an output. |
| hydrate | enhance | It's React's word for its own way to enhance. |
| props, for an island | initial-data | It's React's word too, and initial-data doesn't have to be properties. |
| client component, server component | say what runs when | In React, a client component also runs on the server. |
| bundle, pack, for a page's islands | island | Hardkopy has no such list. Most programmers call the script that comes out of Vite a bundle. |
| loading, packaging | delivery | The first leaves out how things are packed, and the second leaves out when they're sent. |
| the sitemap, for `sitemap.xml` | `sitemap.xml` | The sitemap goes into a build, and `sitemap.xml` comes out. |
