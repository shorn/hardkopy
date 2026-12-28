## A script

This is the only page on the site that has any JavaScript. The button below lists
the files that your browser loaded for the page. The ones that end in `.js` are what
makes the button work.

Hardkopy calls a part of a page that has a script an *island*. The button is in the
page's HTML, like everything else. What it does when you press it is an ordinary
function, `listLoadedFiles`, with no framework.

A page's *bundle* is the scripts and stylesheets that it loads. This is the whole
bundle for this page, `bundle.ts`:

```ts
import { bundle } from 'hardkopy/declaration/bundle';
import { listLoadedFiles } from './list-loaded-files.ts';
import './example.css';

export default bundle(import.meta, { LoadedFiles: listLoadedFiles });
```

The page exports its bundle along with its title and its text. No other page uses this
one, so no other page loads the script or the stylesheet. An island can be a React
component as well, or use some other framework, and then only its own page loads
that framework.
