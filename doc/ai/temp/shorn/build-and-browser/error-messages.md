# Error messages for the island sketches

A sketch of what a developer should see when they get an island wrong. It goes with the code in
[principles.md](./principles.md), and nothing here is built or decided.

- The messages from tsc are real. They come from making each mistake in the sketches, with tsc 6.0.3
  and with throwaway types in place of Hardkopy's. Hardkopy can't change the wording of those, only the
  types that lead to them.
- The other messages are made up. They look like the ones that Hardkopy's build prints now.

## In the editor and in the build, from tsc

### Good already

A misspelt event, `on="visable"`:

```
Type '"visable"' is not assignable to type 'IslandEvent'. Did you mean '"visible"'?
```

A misspelt prop, `props={{ startsAt: 0 }}`:

```
Object literal may only specify known properties, but 'startsAt' does not exist in type
'{ startAt: number; }'. Did you mean to write 'startAt'?
```

A misspelt file, `import kopi from '#public/kopy.svg'`:

```
Cannot find module '#public/kopy.svg' or its corresponding type declarations.
```

### Not good enough

The props are left out:

```
Type 'BrowserFunction<{ startAt: number; }>' is not assignable to type
'BrowserFunction<undefined> | BrowserFunction<unknown>'.
  Type 'BrowserFunction<{ startAt: number; }>' is not assignable to type 'BrowserFunction<undefined>'.
    Type 'undefined' is not assignable to type '{ startAt: number; }'.
```

- It should say that `props` is missing, and underline the `<Island>`. Now it underlines
  `runInBrowser`, and there's nothing wrong with that line.
- The cause is probably a union in the throwaway types, for islands with and without props. That's the mistake
  "too many shapes" in principles.md.

An ordinary function, without `browserFunction`, or a React component, without `reactHydrates`:

```
Type '(island: any) => void' is not assignable to type
'BrowserFunction<undefined> | BrowserFunction<unknown>'.
```

- It should say to write `browserFunction(import.meta, …)` around it. tsc can't be made to say that,
  but the type can have a name or a property that hints at it.

`import.meta` is left out, as in `browserFunction((island) => …)`:

```
Expected 2 arguments, but got 1.
Parameter 'island' implicitly has an 'any' type.
```

- It should say which argument is missing. The second message has nothing to do with the mistake.

## In the build, from Hardkopy

An island is on the page, and the script that starts it isn't:

```
/example/enhancement: this page has an island, and not the script that starts it. Add
<PageScript src={islandStarter} /> to the page.
    at src/page/example/enhancement/index.tsx:23
```

The HTML inside an island that hydrates isn't what its component renders:

```
/example/hydration: React can't take over the HTML inside this island, because PictureViewer renders
something else with the props { startAt: 1 }. Give the tags inside the island the same props.
    at src/page/example/hydration/index.tsx:23
```

The static half uses something that only a browser has:

```
/example/enhancement: this page uses document, which only exists in a browser. Move that into a
browserFunction.
    at src/page/example/enhancement/index.tsx:21
```

A browser function imports something that only the build has:

```
src/menu/set-up-menu.ts runs in the browser, and it imports node:fs, which only exists in the build.
Read the file while the page is built, and give the island what it needs as props.
    at src/menu/set-up-menu.ts:6
```

- If the import is in a file that the function's file imports, the message has to show how one leads to
  the other.

## In the browser, in the console

An island's function throws an error:

```
[hardkopy] An island didn't start, because its function setUpMenu threw an error:
Error: the menu needs an element with the class menu-links
```

An island's file can't be downloaded:

```
[hardkopy] An island didn't start, because the browser couldn't download its function, setUpMenu.
```

- In dev, both also give the file and line of the function and of the `<Island>`.
- The rest of the page goes on working in both cases, and so do the other islands.

## What this says about the design

- The types for `props` need another shape than the throwaway ones.
- `import.meta` as the first argument makes for a poor message when it's left out.
- The build has to know the file and line of an `<Island>`, and which `<PageScript>` is on which page.
- The browser needs the name of an island's function, also on the published site.
