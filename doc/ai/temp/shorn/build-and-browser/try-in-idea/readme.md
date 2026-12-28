# Try these imports in IDEA

This is only on the branch `try-imports-in-idea`, and gets thrown away. It's a small project that stands
alone, without Hardkopy or Vite, and has the imports that the design in `design.md`, on the branch `build-and-browser`, relies on.

`npm run check` shows the mistakes that are there on purpose. An LLM ran that, and asked tsserver, the part
of TypeScript that VS Code uses. Nobody has tried IDEA.

## Before you start

1. Run `npm install` in this folder.
2. Run `npm run check` once. It prints four errors, all on purpose, and writes the types that the page
   needs to `out/`.
3. In IDEA, check that TypeScript is on, and that it uses the TypeScript from this folder's
   `node_modules`.

## What to look at

The numbers are also in the comments in the code. Numbers 1 to 5 are the ones that matter most.

1. In `src/page.ts`, Ctrl+click `'#public/kopi.svg'`, and then `kopi` in the list `pictures`. Do you get
   the picture, or `generated/kopi.svg.d.ts`? That file has a source map that points to the picture.
2. Do the same with `'#public/pot.svg'`. It has no source map. Is there a difference?
3. Is `'#public/kopy.svg'` underlined?
4. Type `import x from '#public/` on a new line. Does IDEA list the files?
5. Ctrl+click `setUpMenu` in `island(setUpMenu, …)`. Do you get `src/menu/set-up-menu.ts`, or a file in
   `out/types/`?
6. In `src/menu/set-up-menu.ts`, is `process` underlined, and `document` not?
7. In `src/page.ts`, are `document` and `lable` underlined?
8. Rename `public/pot.svg` with Shift+F6. Does the import change?
9. In `src/page.md`, does the preview show the cup, and does Ctrl+click open it? Is `kopy.svg` underlined?
