## A script

The button below lists the files that your browser loaded for the page. The ones that
end in `.js` are what makes the button and the search box in the menu work.

Hardkopy calls a part of a page that has a script an *island*. This is the whole island,
in the page's TSX:

```tsx
<Island startedBy={islandStarter} on={pageScriptStart} runInBrowser={listLoadedFiles}>
  <div className="loaded-files">
    <button type="button">List the files</button>
    <ul aria-live="polite" />
  </div>
</Island>
<PageScript src={islandStarter} />
```

- What's inside `<Island>` is in the page's HTML, like everything else on the page.
- `runInBrowser` says what your browser does with it, and `on` says when. With
  `on={visible}`, it would wait until you scroll there.
- `<PageScript>` puts Hardkopy's starter on the page. It's a small script that waits, and
  then downloads the island's own script. A page has no JavaScript without it, and the
  build stops if you forget it.

`listLoadedFiles` is an ordinary function, in a file next to the page. `browserFunction`
says that it runs in the browser:

```ts
import { browserFunction } from 'hardkopy/browser/browser-function';

export const listLoadedFiles = browserFunction(import.meta, (island) => {
  const button = island.querySelector('button');
  // …
});
```

[JavaScript in the browser](../intro/javascript.md) explains all of this, and has more
examples.

There are two more pages with an island. They have the same pictures, and a button that
shows the next one:

- [Progressive enhancement](./enhancement/index.tsx) does it with a function like the one
  above.
- [React hydration](./hydration/index.tsx) does it with a React component. Only that page
  loads React.
