# Found while making errors lead to the source

This isn't fixed.

- A `%` that isn't part of an escape, in a stylesheet that another one imports with `@import`, still stops the
  build with `[postcss] URI malformed`, which names no `url()`. Vite never gives a plugin such a stylesheet.
  - To see it, put `url('./100%.svg')` in `hardkopy/test/fixture/source-place/src/part.css`, and build.
