# Hello world

A consumer-project that builds one page, which says hello world. A consumer-project
is a project that depends on [Hardkopy](../../../readme.md), a tool that turns a
website written in TypeScript into plain HTML files.

- Start reading at [src/sitemap.tsx](./src/sitemap.tsx), and then open the files
  that it imports. The comments say what each part is for.
- To build it, you need node 26 or later. Run these in this folder:

  ```
  npm install
  npm run build
  ```

- The build output is the HTML that Hardkopy writes to `out/site/`. Open
  `out/site/index.html` in a browser to see the page.
