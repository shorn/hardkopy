# Why I wrote Hardkopy

I made [Hardkopy](./what.md) because I wanted the build to catch the mistakes in my
website, the way it does in any other TypeScript program.

I wanted it for [kopi.cloud](https://kopi.cloud), the website of my email
forwarding service: some landing pages, some help pages and a blog. The old
version was built with Next.js, which has had massive, fundamental churn over the
years. Keeping up with that was too much work for a simple static website that
rarely changes.

Astro is made for exactly this kind of site, and it's a good choice for a lot of
people. I built kopi.cloud in it as well, to compare it with Hardkopy, and there
was plenty I didn't like.

You write your pages in Astro's own language. Your editor needs a plugin to
understand it, and `tsc` can't read it. Astro has a checker of its own, but that
misses some things that `tsc` would find, such as a misspelt tag (`<dvi>`).

Too much depends on what a file is called, and where you put it. If you rename
`pricing.astro` to `_pricing.astro`, that page is gone from your site. I'd rather
write down what's on the site.

I deliberately haven't published Hardkopy on npm. The default way to use it is as a
[git dependency](https://github.com/shorn/hardkopy/blob/main/hardkopy/doc/consuming-hardkopy.md): a line in your
`package.json` that names a git repo and a branch, tag or commit. npm fetches the
code from there.

So if there's something in it that you don't like, you can fork it, fix it, and
point your `package.json` at your fork. You don't have to opt in to a whole npm
publishing process, or vendor the code, though vendoring it may well make sense.
It's not that much code… yet. With LLMs, fixing it yourself is a lot more realistic
than it used to be.

I wrote Hardkopy for my own site, to scratch my own itch. If you like TypeScript
and you have a small or medium-sized site to put up, you can use it too. It's under
the MIT license, but I don't promise any support. I'm happy to talk about Hardkopy
or answer questions, though, on the
[discussions page](https://github.com/shorn/hardkopy/discussions).
