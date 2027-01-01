# Dev and preview

What a site-developer can trust each of them for. The [definitions](./definitions.md#dev-and-preview) say what they
are. "You" is the site-developer here.

Dev is made to be quick and pleasant to work with, so it cuts corners. There will always be small, annoying cases where
it differs from the real site, known or not. Each one is still a bug, or something to fix if it can be.
It's never fine just because it's dev.

| | Dev | Preview | The site on its web-host |
|---|---|---|---|
| Is there a built-site? | No. A page is made, shown and thrown away. | Yes, the real one. | Yes, as deploy-time left it. |
| A page whose own code writes today's date | Right each time you look. | The day of the build. That's today, if you've just built. | The day of the build. |
| A broken link on a page that you don't open | You don't find out. | The build stopped at it. | The build stopped at it. |
| An island's script | Each file by itself. | Packed, as the reader gets it. | Packed. |
| Real redirects, headers, and what happens at `/pricing/` | Not real. | Not real. | Real. |

- Before you trust an island, try it in preview. Before you trust the site, try it on its own web-host, in a test
  deploy.
- Page-render runs the same code in dev and in a build, on purpose. So a page's HTML is the part of dev that you can
  trust most.
- Preview is worse than dev in one way. For a site-path that the site doesn't have, dev shows the not-found page, and
  preview only sends an empty 404.
