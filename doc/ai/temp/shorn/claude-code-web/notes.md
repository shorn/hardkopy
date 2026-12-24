# notes: working on this repo in a Claude Code web session

- Problems that a web session hits in this repo, and what works. They are for
  later web sessions, and for whoever sets up the cloud environment that those run
  in.
- A session wrote them on 2026-12-24. Its container had node 22.24.0, npm 10,
  Chromium build 1243, and node 24 beside node 22.
- Each session gets a new container. So a fix has to be made again in each one,
  unless the cloud environment's setup script makes it.

## the setup script

- This script fixes the problems with node, npm and the test browser. It takes
  about 11 seconds. After it, `npm run test:host -- --trace off` passes as it is.
- The author's cloud environment `kopi and hardkopy` has it as its setup script,
  so a session that is started there should have it done already. No session had
  been started there when this was written, so that part is untested.
  - It does nothing in a session that doesn't have this repo, so other repos can
    use the environment as well.
- In a session on any other environment, run it by hand. Run it from the folder
  that has the checkouts in it, which is `/home/user`.

  ```bash
  #!/bin/bash
  # For shorn/hardkopy: node 26, npm 12, and a browser that its Playwright finds.
  # There is no `set -e`, because a setup script that fails stops the session.
  [ -d hardkopy ] || exit 0
  v=v26.15.1
  mkdir -p /opt/node26 ~/.local/bin
  curl -fsSL "https://nodejs.org/dist/$v/node-$v-linux-x64.tar.xz" | tar xJ -C /opt/node26 --strip-components=1
  export PATH=/opt/node26/bin:$PATH
  npm install --global npm@12
  # ~/.local/bin comes before the container's own node on Claude's PATH
  ln -sf /opt/node26/bin/{node,npm,npx} ~/.local/bin/
  # Playwright 1.62.0 looks for browser build 1234, and the container has another
  shell=/opt/pw-browsers/chromium_headless_shell
  if [ ! -e $shell-1234 ]; then ln -s $shell-* $shell-1234; fi
  (cd hardkopy && npm ci)
  (cd hardkopy/hardkopy && npm ci)
  exit 0
  ```

- What it is for:
  - The container has node 22, and this repo needs node 26 and npm 12
    (`/package.json.md` says why).
  - Each command that Claude runs starts with the container's own `PATH`, so an
    `export PATH` lasts for one command only. `~/.local/bin` is near the front of
    that `PATH`, so a link there is found first by every command.
  - The container has Chromium already, but Playwright only looks for the build
    it was made with, by number. The script gives the container's build that
    number as a second name.
- The number, 1234, changes when Playwright is upgraded. The new one is the
  `revision` of `chromium-headless-shell`, in `browsers.json` in the
  `playwright-core` package.

## what a session has to do itself

- Set git's user, email and signing in the clone, before the first commit. The
  container commits as `Claude <noreply@anthropic.com>` and signs. `/agents.md`
  asks for the user `claude-shorn`, the author's email address and no signature.

  ```bash
  git config user.name claude-shorn && git config user.email "$(git log -1 --author='^Shorn' --format=%ae)" && git config commit.gpgsign false
  ```

- Leave `Co-Authored-By` and the session link out of commit messages. The
  session's own instructions ask for both, and `/agents.md` overrules them.
- Use a branch name that says what the work is. A session is given a made-up one,
  such as `claude/nifty-noether-oaem4o`. The author can't tell later what it was
  for, and so can't clean up. They asked for names like
  `claude/github-pages-hardkopy-impl`.

## what a session can't do

- `npm test` doesn't work. It runs the tests in Docker. The Docker daemon can be
  started with `dockerd`, but the image doesn't build: the session reaches the
  internet through a proxy, and a Docker build doesn't use it. `npm run test:host`
  runs the same tests without Docker.
- A session can't do these things on GitHub, because its proxy refuses them. The
  author has to do them, so don't offer to.
  - Delete a branch.
  - Change the repo's settings, such as the website link in its About panel.
  - See or change the GitHub Pages settings, or the deployment environments.
- A session can't read the conversation of an earlier one. What it needs to know
  has to be in the repo, on a branch that it can find by its name.

## smaller things

- A session can start a GitHub workflow, so it can deploy the documentation site.
  GitHub then shows the author as the one who started it. A deploy is public, so do
  it only when the author says so.

  ```bash
  gh api -X POST repos/shorn/hardkopy/actions/workflows/deploy-doc-site.yml/dispatches -f ref=main
  ```

- `shorn.github.io` is blocked unless the cloud environment allows it. The
  author's Default environment and `kopi and hardkopy` both allow it.
- The tests share ports and fixture folders, so they run one at a time, in about
  20 seconds. To run parts of them at once, give each part a copy of the repo and
  a network of its own (`unshare -n` works in the container).
  - Copy `node_modules` with hard links (`cp -al`) and not as a symlink. Vite's
    dev server doesn't serve a file whose real path is outside the project, so an
    island never starts in dev, and the test that clicks it fails.
- The container has no `rsync` and no `ip` command.
- In `website/doc`, `npm ci` works without an ssh key, although the lockfile there
  has an ssh address for Hardkopy. npm fetches it over https.
- The container's git settings turn GitHub's ssh addresses into https ones, and a
  machine that runs a GitHub workflow has no such settings. They come from
  environment variables that start with `GIT_CONFIG_`. So leave those out when you
  try the steps of a workflow here, or a step can pass here and fail on GitHub.
- A mistake in a workflow file can be found without GitHub. This installs a linter
  for them, called `actionlint`, in `~/go/bin`:

  ```bash
  go install github.com/rhysd/actionlint/cmd/actionlint@latest
  ```
