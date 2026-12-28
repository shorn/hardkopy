Build code and browser code:

- You can't tell which code runs in the build and which runs in the browser.
- You can't tell when an island's browser code runs.
- A page and its browser code are only joined by a name typed in both places, and nothing checks the props that go with
  it.

Addresses:

- You have to type a file's address on the finished site, `/hardkopy/kopi.svg`, and not where it is in your project.
- Broken addresses are caught on pages, but not in browser code or props.

I want to understand Hardkopy's design problems before anybody fixes them. I suspect that most of them come from one
thing: build code and browser code aren't clearly separated. I want to work out if that's true, and then fix them
together.
