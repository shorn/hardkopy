# plan: an error leads to the source

The author accepted this on 2026-12-28, and it's built. `/doc/ai/skill/plan-writing/skill.md` says how to act on a plan.

## The problem

Hardkopy checks nearly everything on the finished HTML, so a mistake in a source file is reported as a
problem with a page. The author of the site then has to find the file alone. The bugs behind this are in
[bug.md](../build-structure/bug.md), and the idea is in [dx-principle.md](../build-structure/dx-principle.md).

## The goal

- **A check runs where the mistake is.** A bad address is a mistake in the source, and is checked there. Two
  elements with the same id are a mistake on the page, and are checked there.
- **An error gives the file and line if they're known.** That holds for TSX, markdown and stylesheets, and for
  an error that a page's own code throws.
- **If they aren't known, it can guess.** Guesses are marked as guesses, there are only a few, and the most
  likely is first. A check on the page can point back to the source in this way too.
- **An error gets as close to the mistake as a build can without working out what the code does.** If code puts
  an address together, the error says where that address was passed to a component, and says that this is what
  it's showing.
- **An error says what the author did wrong and how to fix it**, and not what the check saw.

## Decisions

- Finding the place never changes whether something is an error.
- Nothing is added to the HTML to carry a place, not even for a moment. The author turned that down.
- Text that happens to be the same is only good enough for a guess.
- Hardkopy doesn't check that HTML is valid. This plan used to include that for a `<div>` in a `<p>`. The author took
  it out on 2026-12-28, after it was built.

## How the author knows that it worked

- Break every link in the doc site and in a copy of kopi.cloud, each in its own way, and compare the line in each
  error with the line that was broken. No line that's given as known is wrong. The prototype managed that for
  144 of 153, and its first guess was right for the 7 that it guessed.
- [compare-builds.ts](../build-structure/compare-builds.ts) shows that every site that builds has the same
  output as before, and that no other site is refused.
- Hardkopy's existing tests pass. A test only changes if it compares the text of a message.

## Traps

- TSX can make an element that never gets onto the page, and a transform can replace one. A bad address in it
  isn't an error.
- The `<a>` of a markdown link is made in the site's md-vocabulary, which isn't where the link was written.
  A component such as `<Link to="…">` is the same.

## Not in this plan

These came up in the same review. Each needs a plan of its own.

- Typing `/kopi.svg` without the site's prefix.
- Naming when an island's function runs, and checking the types of its props.
- The text of the example page.
