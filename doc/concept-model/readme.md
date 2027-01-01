# Technical concept model

What the things in Hardkopy are, and how they relate. It's for hardkopy-maintainers, which is
whoever works on Hardkopy itself, human or LLM, so that they all mean the same thing by the same word.

- Start with the [definitions](./definitions.md), and read all of them. They're in one file because a reader who has
  only seen some of them makes up the rest.
- [Deviations](./deviations.md) is where the code or the documentation isn't like the definitions yet.
- The other files explain how the things work together. They only use the terms, and don't define any:
  - [Steps of a build](./build-step.md): how a page and a picture get into the built-site, and where each step is in
    the code.
  - [Dev and preview](./dev-and-preview.md): what you can and can't trust them for.
  - [Delivery](./delivery.md): who decides what, and why the built-site isn't made for any web-host.
  - [Islands](./island.md): how an island gets from `src/` to working in a reader's browser.
  - [Words to avoid](./words-to-avoid.md): words that mislead, and what to say in their place.

What it's for:

- The model says what Hardkopy is meant to be. It doesn't say how to decide that, and it doesn't argue for it.
- It isn't for site-developers, who make a site with Hardkopy. Most of them never need to know this much about it.
- It will always need work. If you have to reword an explanation before somebody understands it, a term is missing or
  wrong. Fix the term first.
