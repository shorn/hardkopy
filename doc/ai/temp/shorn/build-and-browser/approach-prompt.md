Build code and browser code:

- You can't tell which code runs in the build and which runs in the browser.
- You can't tell when an island's browser code runs.
- A page and its browser code are only joined by a name typed in both places, and nothing checks the props that go with
  it.

Addresses:

- You have to type a file's address on the finished site, `/hardkopy/kopi.svg`, and not where it is in your project.
- Broken addresses are caught on pages, but not in browser code or props.

I want to understand these design problems before anybody fixes them. They're several separate mistakes, so don't look
for one cause behind them all. But they're all in the same area, where build code meets browser code, so it may well
be useful to tackle them together. I want to work out how they affect each other, and then design the fixes together.
