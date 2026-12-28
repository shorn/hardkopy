## A picture beside the page

A picture that only one page uses can sit in the same folder as the page. In
markdown, you give the path to it from the markdown file:

```
![A coffee bean](./bean.svg)
```

![A coffee bean](./bean.svg)

In TSX, you import it. The coffee pot below is done like this:

```tsx
import pot from './pot.svg';

<img src={pot} alt="A coffee pot with a long spout" />
```

The build stops if either file isn't there. For the one in TSX, your editor tells
you while you type. Both pictures are small, so they're already in the page's HTML,
and your browser doesn't load a file for them. A bigger one is a file, and its name
changes whenever the picture does, so a browser can safely keep it.
