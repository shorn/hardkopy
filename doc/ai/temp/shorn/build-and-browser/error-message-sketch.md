# Sketch of error messages for islands

These messages are sketches of intent. They aren't requirements, and no design or code has to produce
them.

- What counts is the intent: a developer who makes one of these mistakes finds out, and can tell what to
  do about it. The wording, the place where the message shows, the line that it gives and what it knows
  about the mistake are all only examples.
- If you're designing or building this, don't add anything to Hardkopy, and don't rule out a simpler
  design, only to get one of these messages. A different message is fine. So is a worse one, if a better
  one costs too much. Tell the author what the trade is.
- Don't test for the wording here.
- The messages from tsc are real. They come from making each mistake in the sketches, with tsc 6.0.3
  and with throwaway types in place of Hardkopy's. Other types give other messages.
- The other messages are made up.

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

### Could be better

The props are left out:

```
Type 'BrowserFunction<{ startAt: number; }>' is not assignable to type
'BrowserFunction<undefined> | BrowserFunction<unknown>'.
  Type 'BrowserFunction<{ startAt: number; }>' is not assignable to type 'BrowserFunction<undefined>'.
    Type 'undefined' is not assignable to type '{ startAt: number; }'.
```

- It would be nicer if it said that `props` is missing, and underlined the `<Island>`. Now it underlines
  `runInBrowser`, and there's nothing wrong with that line.
- The cause is probably a union in the throwaway types, for islands with and without props. That's the mistake
  "too many shapes" in principles.md.

An ordinary function, without `browserFunction`, or a React component, without `reactHydrates`:

```
Type '(island: any) => void' is not assignable to type
'BrowserFunction<undefined> | BrowserFunction<unknown>'.
```

- It doesn't say to write `browserFunction(import.meta, …)` around it.

`import.meta` is left out, as in `browserFunction((island) => …)`:

```
Expected 2 arguments, but got 1.
Parameter 'island' implicitly has an 'any' type.
```

- It doesn't say which argument is missing. The second message has nothing to do with the mistake.

## In the build, made up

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

## In the browser's console, made up

An island's function throws an error:

```
[hardkopy] An island didn't start, because its function setUpMenu threw an error:
Error: the menu needs an element with the class menu-links
```

An island's file can't be downloaded:

```
[hardkopy] An island didn't start, because the browser couldn't download its function, setUpMenu.
```

- In dev, there could be more, such as the file and line of the `<Island>`.
