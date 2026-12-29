# What a review of the design found

On 2026-12-28 an LLM that hadn't worked on the design was asked to attack it. It ran most of what it found, in a copy
of the repo. It said to keep the design and change parts of it. This is the list of what it found, and what became of
each one.

- "Seen twice" means that the session that built the design made it happen as well.
- Nothing here changes how a site is written, except for numbers 1, 3 and 7.
- Numbers don't change, so that other notes can use them.

## Done

1. **`on="visible"` is a dead end.** Somebody who doesn't know the word clicks on it, and nothing happens. Then they
   click on `on`, and land on `NoInfer<Event>`.
   - The author agreed with the problem, and chose another fix than the review's. `visible` and `pageScriptStart`
     are consts now, as in `on={visible}`, and `NoInfer` is gone.
   - `startedBy` stays, although the review would drop it. The author wants it, because the line then says who starts the
     island, when, and what runs.
   - `on="visible"` still works. The author is fine with that, and the docs only show the const.

2. **Editing a site's own starter in dev stops its islands.** Seen twice. Nothing is in the console, and loading the page
   again doesn't help. It only happened on a site that isn't in a folder of its domain, and the tests all used one that is.
   - The cause was in `hardkopy/internal/start-islands.ts`. It compared the script's address with the one on the island,
     and Vite adds `?t=…` to the first after an edit.
   - The same happened on a published site if something between the server and the reader adds a query to the script's address.
   - Fixed on 2026-12-29. An island has a name for its starter now, and the script has the same name in it. Its
     address is only for downloading it.

3. **Calling `hydrateWithReact(…)` from a function of the site's own.** Seen twice. The build then made HTML that React
   couldn't take over, and React rendered it again in the browser.
   - The cause was that the page didn't say that its HTML gets hydrated. Hardkopy looked for a hidden property on the
     browser's function, and the site's own function didn't have it.
   - Fixed on 2026-12-29. A `<FunctionRenderedIsland>` says how its HTML is made, in `renderInBuild`, and the hidden
     property is gone. The types refuse a hydrating function in an ordinary `<Island>`, also inside a function of the
     site's own.
   - The build used to compare the HTML with what the component renders, and doesn't any more. If the two functions use
     different components that take the same props, only the browser's console says so.

4. **A React component that throws an error leaves its part of the page blank.** Seen twice. The HTML that was there
   was gone, and the message didn't name the island.
   - The author decided that an island handles its own errors, whatever it's made with. For React that's an error boundary.
     If there's none, the island is still blank, because the old HTML would look as if it worked.
   - The message was fixed on 2026-12-29. It names the island, and in dev also the component. On a built site the
     component's name is shortened.

5. **Data that can't be sent as JSON.** Seen twice. A `Date`, a `Set` or a function in `props` passed tsc and the build,
   and was something else in the browser. `main` has this too.
   - The cause was that the design treated props as the arguments of a call. They're data that the build writes and the
     browser reads later, and the types didn't say so.
   - Fixed on 2026-12-29. A browser function can only ask for what JSON can hold (`JsonProps`). For anything else, the
     docs show how a site sends text of its own, and recommend devalue. The author didn't want that in Hardkopy.
   - `NaN` and `Infinity` still arrive as `null`, because their type is `number`.
   - A data file that the browser loads, for the full search, crosses the same line. Its type should have the same limit.

7. **`await import()` of a page in browser code.** Seen twice. It passed the build, and gave `undefined` in the browser.
   - The cause was that Hardkopy replaced a page that browser code imports with a file that only had the address in it.
     The code didn't say so, and TypeScript didn't know.
   - Fixed on 2026-12-29. Browser code can't import a page at all, and gets an address as a prop. That's number 20,
     which was rejected at first.

17. **A hydrated component is written twice, with the same props.** Fixed along with number 3. The props are written
    once now, and both functions get them.

## Open: something breaks, and nobody is told why

6. **A stylesheet that's imported and not listed.** Seen twice. Nothing happens, and nothing says so. A misspelt
   `export const styleSheets` does the same. `main` has this too.
   - It's part of a larger design problem, [how a component brings its styles along](../component-style/problem.md).
     Nothing is fixed yet, and the build could already refuse `import './pricing.css'` in a page, where it does nothing.
## Open: smaller

8. **A browser function that no page uses is published.** Seen twice. Nobody downloads it.
   [rules.md](/website/doc/src/page/design/rules/rules.md) says that this doesn't happen.
9. **Two React islands that use `useId` can't be on one page.** The build refuses the page for a duplicate id. `main` has
   this too, and it's number 29 in [problem.md](../doc-for-people/problem.md).
10. **An island's function that comes from an npm package.** The build says that the function isn't exported, although it
    is. `ssr: { noExternal: ['the-package'] }` in `vite.config.ts` makes it work, and the message should say that.
11. **A library that uses `window` when it's imported.** The build stops with only "window is not defined". The
    JavaScript page of the docs explains it, and the message doesn't.
12. **The `clicked` event in the docs loses the reader's first click.** That click starts the island, and does nothing else.
13. **The doc site leaves out a page without `src`, and doesn't say so.** That's `find-page.ts`, and not Hardkopy.
14. **An island takes one more request than it did on `main`.** The starter, the island's script and a tiny file that they
    share are downloaded one after the other.
15. **The data for the search is on every page of the doc site.** It's small now, and grows with the number of pages.
    It goes away with the full search, which has a file of its own.
16. **`visible` never happens for an island with `display: contents`.**

## Open: types that nobody has checked for discoverability

18. The type of `props` on `<Island>` still has `NoInfer` and a conditional type in it. It wasn't in the review. It's the
    same problem as number 1, and [principles.md](./principles.md) says what's wrong with it.

## Rejected

19. **Leave `import.meta` out of `browserFunction`.** The build could find the file without it. It stays, because it
    shows in the code how Hardkopy knows which file to send, and lets an error name the file. The session that built the
    design decided that, and the author hasn't.
20. **Browser code never imports a page, and gets addresses as props.** It was rejected at first, because the author had
    decided that `routeTo` works in browser code. It's done now, along with number 7.

## What held up

Newer versions of Vite, up to 8.4.6. A strict Content-Security-Policy. Default exports, exporting a function again from
another file, plain islands inside each other, and a script that's gone after a deploy.
