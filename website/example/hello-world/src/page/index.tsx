/* The page that says hello world. `body` is what's on the page, `metadata` has the
   title for the browser tab, and `src` tells Hardkopy which folder the page is in. */

export const src = import.meta;

export const metadata = {title: 'Hello world'};

/* The page's HTML, written as TSX so that tsc can check it. Hardkopy uses React to
   turn TSX into HTML during the build, and that's all React is for. None of it is in
   the build output, unless you want that, then you can opt in to it (any framework, not just react). */
export const body = () => <h1>Hello world</h1>;
