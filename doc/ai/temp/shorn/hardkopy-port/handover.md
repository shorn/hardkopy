# handover: port Hardkopy into its own repo

For the session that plans the port of Hardkopy (HK) into this repo, and for
the session that runs that plan. `/doc/ai/skill/plan-writing/skill.md` says
how to act on it.

- [approach.md](../dependency-approach/approach.md) is the accepted approach
  for how a consumer gets HK. Read it first, because the goal depends on it.
- [approach-prompt.md](../dependency-approach/approach-prompt.md) defines "HK"
  and "consumer".
- HK lives today in the kopi repo, at `website/kopi.cloud/hardkopi/`. This
  repo holds only docs so far.

## the goal

- HK's source, tests and docs live in this repo, as the package that
  approach.md describes.
- HK's own documentation is a website built with HK. It is HK's first
  consumer, and it gets HK from GitHub in the way approach.md describes.
- kopi is unchanged, and still uses its own copy of HK.

## decisions already made

- The approach in approach.md is accepted. That includes opting out of version
  numbers, for the reasons it gives.
- The port and the change to kopi are separate pieces of work. The author
  wants to try HK out with its own documentation first. After the author has
  reviewed the port, another plan has kopi use HK from GitHub.
- The documentation site lives in this repo. So its HK line names a commit of
  the repo it is in, and that commit is always older than the site's own. The
  author expects that and is fine with it.
- The author makes every commit and push, because they don't trust an LLM
  session with the git history. The plan says when it needs a commit or a push
  and what for, and keeps them few.
  - npm can only install from GitHub what has been pushed. So the
    documentation site can't be finished without the author pushing HK first.
- The author reviews the plan before it is run, and reviews the port after it.

## how done is checked

- HK's own tests, which exist in kopi today, pass in this repo without being
  changed.
- A throwaway copy of the kopi site, using the ported HK, builds to exactly
  the same files as the kopi site does now. The testing behind approach.md did
  this and got all 58 files identical. It needs no change to kopi.
- The documentation site installs HK from GitHub and builds. After a change to
  HK is pushed, the site picks the change up in the way approach.md describes.
- approach.md lists what has not been tested. What this work relies on from
  that list is tested, and GitHub is the biggest item on it.

## out of scope

- Any change to kopi.
- Publishing HK to a registry.
- Putting the documentation site on the web, for example on GitHub Pages. That
  is a later job.

## traps

- This repo is public, so whatever is ported and pushed is published for good.
  HK's docs and tests in kopi have not been checked for things that should
  stay private.
- HK's tests can pass against an old build. In the testing behind approach.md,
  HK's internal import names (`#hardkopy/...`) pointed at the compiled files
  in `dist`. Set up like that, tests in this repo run the last build, and not
  the source as edited.
- An install with `--ignore-scripts` leaves HK without any code and reports
  success. HK's test container in kopi installs that way, in
  `website/kopi.cloud/Dockerfile`.
- HK and a consumer have to share one copy of React, and one copy of HK's own
  modules, because HK keeps state in some of them. HK needed extra Vite
  settings for that once it was installed as a package.
- This repo has no `.gitattributes`, and kopi's makes every text file use LF.
  With the author's git settings, files are checked out here with Windows line
  endings. In testing, that reached one of HK's built files.
- npm fetches a package from GitHub as an archive of the commit, and not as a
  git clone. So HK's build can't rely on git being there. This comes from
  reading npm's code, and has not been tried.
- HK exists in two repos until kopi changes over. A change made to HK in kopi
  after the port starts is missing here, unless it is ported too.

## working with the author

- A setting of the author's stops the file tools writing outside the Hardkopy
  and kopi repos. Scratch work goes in `.local/`, which git ignores. A session
  must not use shell commands to get around the setting.
- Commands are short and do one thing each, and no delete command uses a
  variable or a wildcard. The author stopped an earlier session over a long
  command that nobody could check by reading it.
- The author runs installs and npm scripts from IDEA, and doesn't type npm
  commands.
- The author stops reading a message that is long or padded.
  `/doc/ai/skill/llm-chat-style/skill.md` has the rules. The explanation that
  worked best was one real example, step by step, as in "how it works" in
  approach.md.

## the copy of HK used in testing

- `.local/npm-check/hk-clone/` holds the copy of HK that was tested as a
  package. It is a hint and not the port: it is older than several decisions
  in approach.md.
- Its newest commit adds a marker comment to every page, only for testing. The
  tag `v0.1.0` doesn't have the marker.
