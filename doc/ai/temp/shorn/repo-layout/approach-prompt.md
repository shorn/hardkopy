# approach prompt: TypeScript packages as git dependencies

For the session that finds the approach, under
`/doc/ai/skill/approach-finding/skill.md`. Read [findings.md](./findings.md) too.

## why git dependencies don't just work with TypeScript

- The author saw that npm can install a package straight from its git repo, and
  assumed that it would work for TypeScript packages. That was the mistake.
- Node and npm are built for JavaScript. The author's opinion is that the people
  who build them don't understand TypeScript or why it's used, and only add things
  for it to stop people complaining. So a feature can be there, and be documented,
  and still be no good for TypeScript for years and several LTS versions.
- Before relying on a Node or npm feature, check whether well-known TypeScript
  projects use it that way.

## what goes wrong

- With a JavaScript package, the files in the repo are the files that get
  installed. The project that installs it, the consumer, gets those files and the
  package's `dependencies`. The `devDependencies` are left for the developer, who
  works on the package.
- A TypeScript package has to be compiled first, and the compiler is in
  `devDependencies`. So npm installs all of the `devDependencies` on the
  consumer's machine, test and lint tools included, and compiles the package
  there.
- The consumer then depends on how the package is developed. If one of its test
  tools can't be installed, the consumer can't install the package.

## the developer matters as much as the consumer

- The answer has to work for both of them. A little awkwardness for the developer is
  fine, especially if a bit of extra work can take most of it away.
- An earlier session got this wrong. It moved the developer's side into a folder,
  and then the paths no longer lined up, for example because `dist/` wasn't at the
  top of the repo. It added one workaround after another, until the author told it
  to stop, step back and think.
- If one workaround starts to need another, do the same.

## the question

- Can a TypeScript package be a git dependency, so that the consumer doesn't get the
  developer's tools, and the package is still fine to work on? If it can, how does
  its repo have to be set up?
- If the answer is no, it needs proof, and it has to say what the author would have
  to accept instead. Until there's proof, the session keeps working, and doesn't
  hand the problem back to the author.

## what is settled

- Node won't run a dependency's TypeScript source. So somebody has to compile the
  package, and the compiled files have to be kept somewhere.
- That's normally an artifact repo, such as the npm registry. The author doesn't want
  one, and that includes home-made ones: like compiled files in git, or a packed file
  attached to a GitHub release.
- So each consumer's machine does that job, whether it's a developer's machine or
  CI. npm compiles the package there, during the install. That costs CPU and time on
  every machine, and the author is willing to pay for that.
- The consumer names the package's git repo, and not a folder on disk.
- The answer only uses features that are documented, for what the docs say they're
  for.

## an answer works if

These can be tested with a small made-up TypeScript package.

- The package still installs when one of its test tools can't be installed.
- The consumer doesn't download anything that's only for testing or linting.
- The developer can run the tests on the source, without compiling it first.
- Each dependency is listed once.
- Installing, compiling, testing and linting the package, and opening it in an
  editor, are at most a little awkward for the developer.

## what the session may do

- It may experiment in `.local/`, which git ignores. It changes nothing else
  until the author accepts an approach.
- It may run `git commit` inside a throwaway Docker container, and nowhere else.
  That lets it test installing HK from a git repo.
  - The container only gets copies. The real HK and kopi repos are never shared
    with it.
  - The author's Claude settings block `git commit`, because the author doesn't
    trust an LLM with their git history. This exception is only for test repos.
    Don't use it, or anything like it, to get around what the author obviously
    wants.
  - If Claude Code blocks the commit, tell the author, and don't look for another
    way to do it.
- It never pushes, and it doesn't change the kopi repo or the author's Node
  setup.
- It reads `/doc/ai/skill/llm-chat-style/skill.md` before it writes to the
  author. The author gave up on most of the last session's messages, because
  they didn't make sense on first read.
