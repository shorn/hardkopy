# Delivery

How the parts of a site get to the reader, and who decides what. The terms are in the
[definitions](./definitions.md#delivery). Most of this can still change, because Hardkopy has no design yet for how a
site would say what it wants.

## Who decides

| When | Who | For example |
|---|---|---|
| build-time | Hardkopy decides how the built-site is packed. | A small picture goes into the HTML. |
| deploy-time | The site-developer changes the built-site for their web-host. | kopi.cloud stores `pricing.html` as `pricing`. |
| visit-time | The web-host sends it, and can only do what it supports. | S3 with CloudFront sends `404.html` with the status 404. |

## The built-site isn't made for any web-host

- Web-hosts do the same things in different ways, and not all of them can do everything. So Hardkopy makes plain files
  that a person can open and read, and doesn't settle on the format of any one web-host.
- At deploy-time, the site-developer turns that into what their web-host understands. Sometimes that isn't possible.
  Then they have to find a workaround, or go without.
- These look like three separate oddities, and they're all this one problem: redirects, the not-found page, and a URL
  without `.html`. Hardkopy wants each of them, and it's up to the web-host whether and how they work.

## Redirects

- The built-site can't have a real redirect in it, because that's a status and a header, and a file is only contents.
  So a redirect-page is the most that Hardkopy can do by itself.
- A redirect-list goes the other way. Hardkopy only says what should happen, and the site-developer, who knows the
  web-host, makes it happen.
- A site that hands its redirect-list to a web-host has no use for redirect-pages, so it has to be able to turn them
  off.
- A loop through the web-host is still possible, although one redirect can't lead to another. For example, `/prices`
  leads to `/pricing`, and a setting of the web-host's sends `/pricing` back to `/prices`. Hardkopy doesn't know the
  web-host's settings, so a loop like that only shows in a test deploy.
- What web-hosts can do differs a lot. This was checked on 2027-01-01:
  - GitHub Pages has no real redirects.
  - S3 has a list of them, but only for a bucket that's a public website.
  - CloudFront has no list. A CloudFront function can do it. That's still the web-host, because what it answers was
    settled at deploy-time.

## The response-declaration

- It has two readers: the deploy script, and a site-developer who opens it to see what's in there. That's why it's
  JSON.
- It only says what's so. Whatever has to be done is in the deploy script, because only that knows the web-host.
  With patterns and conditions in it, it would turn into a bad copy of an nginx config, and wouldn't suit every
  web-host.

## What it isn't

- Delivery isn't only about JavaScript. Every site has it, also one that has no scripts at all.
- It isn't only about one page either. A browser can fetch the next page when the reader points at a link, for
  example.
- Don't mix it up with what a site is made of. When a script is downloaded says nothing about what an island is.
