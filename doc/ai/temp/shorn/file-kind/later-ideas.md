# Later ideas: a site's own file-kinds

From a chat with the author on 2027-01-02, while planning the work on file-kinds. Nothing here is built or tried out, and
all of the code is only a sketch. The terms are in the [definitions](/doc/concept-model/definitions.md).

## Publishing every file of a file-kind

The author is happy for this to be done later.

- It's for a site with lots of `.dwg` files, where calling `publishAsItIs()` for each one gets tedious. That function is
  part of the work being planned, and publishes one file.
- The site-developer adds the file-kind to the ones that Hardkopy knows. A `.dwg` then works as an image does: markdown
  links to it, and code imports it and gets its URL. One that nothing refers to still isn't published.

  ```ts
  await build({ root, sitemap, canonicalBase, publishedKinds: ['.dwg'] });
  ```

- It can't be in the sitemap. Hardkopy generates the types for tsc before it loads the sitemap, and has to know by then
  that importing a `.dwg` gives a URL. So `prepare()`, `dev()` and `build()` all need to be told.
- Hardkopy should refuse `.ts` and `.tsx` there, because that would publish source code.

## Converting a file before it's published

The author thinks that it's worth recording, and hasn't decided on it.

- For example, a page shows `flow.puml`. A function of the site's makes an SVG from it, and that's what gets published.
  The file is then there to make something else, and isn't published-as-it-is.
- `flow.puml` itself isn't renamed. The published-file is a new one, such as `flow-1a2b3c4d.svg`.
- So the function gives back the new contents, and the ending that goes with them. The ending gives the result a
  file-kind of its own, and Hardkopy can treat it like any other `.svg`.

  ```ts
  '.puml': async (file) => ({ ending: '.svg', contents: await drawDiagram(file) })
  ```

- Call it converting. A transform is already something else: a site's function that changes the HTML of a page.
- The other way is to make the SVG before the build, which works today. The author thinks that both make sense.
  - Markdown that shows `flow.svg` also shows the picture on GitHub.
  - Somebody has to make the SVG again whenever the diagram changes.
- [Ruled out](../build-structure/ruled-out.md) says no to converting images inside the build, for two reasons: the
  published name has a hash of the contents in it, and tsc has to find the file. Both might be solved here, because tsc
  can find the `.puml`, and the function can run before the name is worked out. Look at that again before designing this.
- [Goal](/website/doc/src/page/design/goal/goal.md) already lists converting `.puml` diagrams at build-time as something
  for later.
