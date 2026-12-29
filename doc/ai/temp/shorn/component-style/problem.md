# How does a component bring its styles along?

This is a problem that nobody has designed an answer for. It came up on 2026-12-29, in number 6 of the
[review of islands](../build-and-browser/review.md), but islands didn't cause it. The author thinks that Hardkopy has
had it from the start, because nobody thought about it. None of the design docs mention it.

## The problem

A component and its styles belong together. In Hardkopy the component comes with the TSX, and somebody else has to add
the styles.

- A page lists its stylesheets, as in `export const stylesheets = [pricingCss]`. So it has to list the ones of every
  component that it uses, and of every component inside those.
- If one is missing, the page is published without those styles, and nothing says so.
- `import './pricing.css'` in a page or a component does nothing, and nothing says so. In most other tools that use Vite,
  that line is all that you write.
- In a browser function's file, the same line does work. Vite collects the styles, and they're loaded when the island
  starts. So one line means two things, depending on the file that it's in.

## What a good answer would do

1. If you use a component, its styles are there. The page doesn't have to know about them.
2. The code says where the styles come from. Nothing is collected behind your back.
3. If the order of the stylesheets matters, you can read it somewhere.
4. A component can't change how another one looks by accident.

## What was talked about

None of these does all four.

| | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| The page lists the stylesheets, as now | no | yes | yes | no |
| The bundler follows the imports, as in most other tools | yes | no | no | no |
| A component puts its stylesheet on the page, as in `<Stylesheet src={pricingCss} />` | yes | yes | partly | no |

- The author doesn't want the bundler's way, because it's spooky action at a distance. Nobody writes the order down.
  It comes from who imports what, and two files can import the same two stylesheets in opposite orders.
- The list on the page isn't good enough either, because of components inside components.
- `<Stylesheet>` is only an idea. It isn't decided, and nobody has tried it. Its order would come from what's on the
  page.

## What's known

- The site's stylesheets always come before the page's. That's the right order for the usual case, where a component
  changes something that the site says about every link or heading.
- Most other clashes are accidents: two components that both have a class called `title`. No order is right for those.
  Names that can't clash fix them, and so can `@scope`, which is part of CSS.
- CSS modules make such names, and they don't work in Hardkopy. The published stylesheet has the unique name in it, but
  what a page gets from the import is Hardkopy's own value, without the names. That was tried on 2026-12-29.
- Browsers have a standard for importing a stylesheet, `import sheet from './pricing.css' with { type: 'css' }`. That
  doesn't style anything by itself either. The code gets the stylesheet, and has to say where to use it.
- An npm package can import its own stylesheets in its code, and a site can't change that.

## Close to this, but separate

The doc site finds its pages with a glob, and picks up what they export by name. So a misspelt `styleSheets` is ignored,
and `website/doc/src/find-page.ts` has a check of its own for a missing title or body. One typed export for each page
would let tsc do that.
