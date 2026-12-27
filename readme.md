> **Don't merge this branch.** An LLM session wrote docs and fixed bugs here in December 2026, and the author rejected
> both. The branch is only kept to salvage things from. The
> [handover](./doc/ai/temp/shorn/doc-for-people/handover.md) says what's left, and what was decided.

# Hardkopy

Hardkopy is "hard copy": the output is a printed page's kind of thing —
static, complete, finished. The at-rest counterpart of kopi, which moves
documents (mail, RSS).

A small set of shims that make the ordinary JavaScript toolchain — tsc, Vite,
node — treat a website as a typed program and compile it to a static artifact:
no server to run, and JavaScript on a page only where that page declares it.

Why it exists and the intended
DX: [goal.md](/website/doc/src/page/design/goal/goal.md).

The documentation is at <https://shorn.github.io/hardkopy/>. It is a website
built with Hardkopy: [website/doc/readme.md](./website/doc/readme.md).

How HK is
consumed: [hardkopy/doc/consuming-hardkopy.md](./hardkopy/doc/consuming-hardkopy.md).

## License

Hardkopy is under the [MIT license](./license.md), so you can use it, change it
and fork it.

Some of Hardkopy's code can end up in the JavaScript of a website you build with
it. You don't need to include Hardkopy's copyright or license notice in that
website, or mention Hardkopy at all. A link back is appreciated, never required.
