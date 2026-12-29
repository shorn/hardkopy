Most pages on this site are plain text. This one has pictures and a script as well,
to show how you'd add them to a page of your own. Its code is
[on GitHub](https://github.com/shorn/hardkopy/tree/main/website/doc/src/page/example).

## A picture

The cup of [kopi](https://en.wikipedia.org/wiki/Kopi_(drink)) at the top is the file
`public/kopi.svg`. Everything in the `public/` folder is published as it is, under
its own name. You import the file, and get its address:

```tsx
import kopi from '#public/kopi.svg';

<img src={kopi} alt="A cup of kopi" width="160" height="140" />
```

The address is `/hardkopy/kopi.svg`, because this site is in a folder of its domain,
`https://shorn.github.io/hardkopy`. You never have to type that, and it's right in a
script as well.

In markdown, you give the path to the file from the markdown file. This is a link, and
a picture works the same: [here's the cup by itself](../../../public/kopi.svg).

```
[here's the cup by itself](../../../public/kopi.svg)
```

If you misspell either one, or delete the cup, the build stops and tells you.
