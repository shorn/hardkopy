# Islands

How an island works, from `src/` to the reader's browser. The terms are in the
[definitions](./definitions.md#javascript-in-the-browser), and all of them are a draft.

## The copy button

1. In load-sitemap, Hardkopy finds the browser-function `copyOnClick`, because the page refers to it.
2. In browser-compile, Hardkopy makes a script from the code in the island-graph.
3. In page-render, Hardkopy makes the page's HTML. The button is in it, as part of the initial-HTML. The HTML also says
   where the script is, and what the start-event is.
4. At visit-time, the browser shows the page. The button is there, and does nothing yet.
5. The start-event happens: the button comes onto the screen. The island-starter calls `copyOnClick`, and now the button
   works.

When the script is downloaded isn't in this list, because that's delivery.

## Enhance, or replace?

- Ask whether the build knows the real thing.
  - It knows what a copy button looks like, so the browser-function can enhance that.
  - It can't know how many are left in stock when somebody visits, so the browser-function has to replace what's there.
- If the browser-function enhances it, the initial-HTML has to be the real thing. If it replaces it, the initial-HTML is
  only a stand-in, and can be a sentence, a grey box or nothing.

## React

React can do either, and they look alike.

- To replace, React throws the initial-HTML away, and makes new elements.
- To enhance, React runs the whole component again in the reader's browser, as if it were making everything new. Then it
  uses the elements that are there. So the component has to make the same HTML as it did in page-render.
  - One that shows today's date doesn't. In page-render, it's the day of the build. In the browser, it's the day of the
    visit.
- That rule is React's. A browser-function that only adds a click to a button doesn't have to make any HTML.
- A component that's enhanced goes through two steps of the build. In page-render, it makes the initial-HTML. In
  browser-compile, its code goes into the script.
- React calls this hydrating. People search for that word, so it's fine to say once that it's React's name for it.
