## A picture in a stylesheet

The row of coffee beans below is only decoration, so it isn't in the page's HTML.
It's a background in the page's own stylesheet, `example.css`:

```css
.beans {
  height: 24px;
  background: url('./bean.svg?no-inline') round;
}
```

The path starts from the stylesheet, so the picture can sit in the same folder. If
it isn't there, the build stops. The `?no-inline` is for Vite, which does the
bundling. Without it, Vite copies a picture as small as this one into the stylesheet
itself, and there's no separate file.
