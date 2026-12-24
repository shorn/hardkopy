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
- It works in two places.
  - As the setup script of a cloud environment, so that each new session starts
    with it done.
  - By hand, in a session whose environment doesn't have it. Run it from the
    folder that has the checkouts in it, which is `/home/user`.

  ```bash
  #!/bin/bash
  # For github.com/shorn/hardkopy, which needs node 26 and npm 12.
  # A step that fails prints a warning and no more, because a setup script that
  # fails stops the session from starting.
  set -o pipefail

  install_node() {
    local v=v26.15.1
    mkdir -p /opt/node26 ~/.local/bin &&
      curl -fsSL "https://nodejs.org/dist/$v/node-$v-linux-x64.tar.xz" |
      tar xJ -C /opt/node26 --strip-components=1 &&
      PATH=/opt/node26/bin:$PATH npm install --global npm@12 &&
      # ~/.local/bin comes before the container's own node on the PATH
      ln -sf /opt/node26/bin/{node,npm,npx} ~/.local/bin/
  }

  # Playwright 1.62.0 looks for browser build 1234, and the container has another.
  link_browser() {
    local shell
    shell=$(readlink -f /opt/pw-browsers/chromium_headless_shell) &&
      ln -sfn "$(dirname "$(dirname "$shell")")" /opt/pw-browsers/chromium_headless_shell-1234
  }

  install_packages() {
    [ -d hardkopy ] || return 0
    export PATH=/opt/node26/bin:$PATH
    (cd hardkopy && npm ci) && (cd hardkopy/hardkopy && npm ci)
  }

  for step in install_node link_browser install_packages; do
    $step || echo "setup: $step failed"
  done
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
- A session can't see or change the repo's GitHub Pages settings, or its
  deployment environments. The session's proxy refuses those two parts of the
  GitHub API, so the author has to do them on github.com.
- A session can't read the conversation of an earlier one. What it needs to know
  has to be in the repo, on a branch that it can find by its name.

## smaller things

- `shorn.github.io` is blocked unless the cloud environment allows it. The author
  allowed it in the Default environment on 2026-12-24.
- The tests share ports and fixture folders, so they run one at a time, in about
  20 seconds. To run parts of them at once, give each part a copy of the repo and
  a network of its own (`unshare -n` works in the container).
  - Copy `node_modules` with hard links (`cp -al`) and not as a symlink. Vite's
    dev server doesn't serve a file whose real path is outside the project, so an
    island never starts in dev, and the test that clicks it fails.
- The container has no `rsync` and no `ip` command.
- In `website/doc`, `npm ci` works, although the lockfile there has an ssh address
  for Hardkopy.
