# Ideas for the code snippets in the intro docs: tooltips and full screen

- Notes for the author, from a conversation on 2027-01-01. This isn't a plan, and no session
  should build from it. Nothing here is decided or has been tried. The work needs a plan of
  its own, and a prototype to see how it looks and feels.
- It's about the snippets on the doc site, in `website/doc/`, and mostly those in
  `src/page/intro/`. The author doesn't want to write and maintain tooltips for every
  snippet on the site.
- The author would start with the intro docs, and expects that to mean restructuring them, or
  the examples, or both. The idea isn't meant to fit onto the docs as they are now, so how
  they're written today doesn't limit it.

## the author's ideas

- A snippet can have tooltips that explain parts of its code. A button on the snippet
  switches between showing one tooltip at a time and showing all of them.
- On a phone, tapping a snippet shows it full screen.
- A tooltip's text comes from a comment in the snippet. The comment can say one of three
  things:
  - use the documentation of the thing that the code refers to, such as the doc comment on
    `routeTo` in Hardkopy's source
  - use the text in this comment
  - use both: the explanation in the comment, and a way to get to the documentation. The
    author doesn't know yet what that looks like in the browser, and suggested something
    like "expand more".

## suggestions from Claude

- Full screen could be on every snippet, because it needs no writing. A tooltip would only be
  on a snippet that has a comment asking for one.
- A button could open full screen, in place of a tap anywhere on the code. A tap might get in
  the way of scrolling the code, selecting it, or opening a tooltip.
- All the tooltips at once would probably overlap on a phone. Numbered markers in the code,
  with the notes in a list below it, is another way to show them all.
- For a tooltip that uses both, the explanation could show first, with the documentation
  closed under it in a `<details>`, which needs no script.
- Full screen might be worth trying first, because it gives tooltips more room on a phone.

## what the source looks like today

- Hardkopy's doc comments are written for somebody who is reading its source. The one on
  `routeTo` mentions `BuildOptions.canonicalBase`, and others point to `rules.md`. Somebody
  on an intro page hasn't met either.
- Some things that the intro docs import have no doc comment of their own. `build` has none,
  and what `PageScript` does is in the comment at the top of its file.
- The snippets in `what.md` already have ordinary comments that explain the code, such as the
  one about `import.meta`.

## questions to answer

- How is a comment that makes a tooltip told apart from an ordinary one, and does it stay
  visible in the code as well?
- What does a reader see without JavaScript, or in the `.md` file on GitHub? The comments are
  in the code there.
- How does the build find what a name in a snippet refers to?
  [Twoslash](https://shiki.style/packages/twoslash) works with Shiki, which the site uses for
  colours, and gets types and doc comments from TypeScript. Nobody has checked whether it
  works here. The snippets import files of an example site, so those may have to exist.
- Does the build stop when a comment asks for documentation that doesn't exist? Hardkopy does
  that for a broken link.
- Is any of this useful to other sites that use Hardkopy, or does it stay in the doc site?
