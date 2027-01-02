# Hardkopy

Hardkopy is glue code for making a static website out of the tools that the
TypeScript ecosystem already has. You write your pages in TypeScript, run a script,
and get a folder of HTML files. If a link is broken, the build stops and tells you.

The name is "hard copy": the pages are finished when they're built, like something
printed on paper. It's also a pun on [kopi](https://kopi.cloud), the site it was
written for.

- [*What* is Hardkopy?](./website/doc/src/page/intro/what.md)
- [*Why* is Hardkopy?](./website/doc/src/page/intro/why.md)

The documentation is at <https://shorn.github.io/hardkopy/>. It is a website
built with Hardkopy: [website/doc/readme.md](./website/doc/readme.md).

Hardkopy isn't published on npm. The default way to use it is as a
[git dependency](./hardkopy/doc/consuming-hardkopy.md).

If you maintain Hardkopy, [Maintainer workflows](./hardkopy/doc/code/maintainer-workflow.md)
says what to run to test the code on your disk, and to deploy the documentation site.

## License

Hardkopy is under the [MIT license](./license.md), so you can use it, change it
and fork it.

Some of Hardkopy's code can end up in the JavaScript of a website you build with
it. You don't need to include Hardkopy's copyright or license notice in that
website, or mention Hardkopy at all. A link back is appreciated, never required.
