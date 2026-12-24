# plan: port Hardkopy (HK) into this repo

This plan adds to [handover.md](./handover.md), which still holds.

## the goal

- HK is in `hardkopy/`: source, tests and docs, laid out as in kopi. Its test
  container and lint rules come too. In kopi they sit beside that folder.
- HK's documentation site is in `website/doc/`, as a complete build of its own.
  HK's design docs move there and become its pages.
- HK's docs are corrected where the move makes them wrong, links included.

## decisions

- HK's `package.json` is at the top of the repo and not in `hardkopy/`,
  because npm has no documented way to install a package from a subfolder of
  a GitHub repo.
- The design docs change to fit HK. HK doesn't change to fit them.
- The doc site follows HK's `main` branch for now.
- HK's `doc/ai/` and the kopi site's `package.json` are not copied, because
  they aren't part of HK. One is working notes from jobs done in kopi, and the
  other describes the kopi site. Both also have kopi's AWS account number in
  them, and this repo is public.
- `test/container.ts` may change, because it names a kopi folder. No other
  test file changes.
- There is no license yet.

## commits and pushes

The author makes all of these, and the session makes none. The session stops
and waits at each one.

1. The session copies HK from kopi and changes nothing. The author commits
   that. From then on, the author's diff shows only what the port changed.
   Without this commit, all of HK shows as new files and hides the changes.
2. The session makes HK work as a package. The author commits and pushes,
   because the doc site can only get HK from GitHub.
3. The session builds the doc site and makes one small change to HK. The
   author commits and pushes, so there is a newer HK for the site to get.
4. The session updates the site to that newer HK, which changes the site's
   lock file. The author commits that.

## how done is checked

The checks in handover.md pass, and so do these:

- `hardkopy/` in the first commit matches kopi's, apart from `doc/ai/`. The
  author compares the two folders in IDEA.
- The doc site builds when the top of the repo has no `node_modules`.
  Otherwise it could be using HK's packages without listing them.
- An edit to HK shows up in the doc site without a push.
- In IDEA, "go to definition" in the doc site opens HK's source.
