Most pages on this site are plain text. This one has pictures and a script as well,
to show how you'd add them to a page of your own. Its code is
[on GitHub](https://github.com/shorn/hardkopy/tree/main/website/doc/src/page/example).

## A picture

The cup of [kopi](https://en.wikipedia.org/wiki/Kopi_(drink)) at the top is the file
`public/kopi.svg`. Everything in the `public/` folder is published as it is, under
its own name, and you use it by its address:

```tsx
<img src="/hardkopy/kopi.svg" alt="A cup of kopi" width="160" height="140" />
```

The `/hardkopy` is there because this site is in a folder of its domain,
`https://shorn.github.io/hardkopy`. If your site has a domain to itself, you just
write `/kopi.svg`.

You can link to the file too: [here's the cup by itself](/hardkopy/kopi.svg). If you
misspell that link, or delete the cup, the build stops and tells you.
