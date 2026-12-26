# Installing and updating Hardkopy

Hardkopy isn't in npm's registry, on purpose. Your `package.json` says which
repo on GitHub it comes from:

```json
"hardkopy": "github:shorn/hardkopy#main",
```

That makes it easy to use your own version. You make a fork on GitHub, and put
the name of your fork in this line. You don't have to publish a package of your
own. [Changing Hardkopy](./fork.md) has the details.

Here's what you're letting yourself in for:

- npm gets the source and compiles it on your machine. That makes an install
  five to ten seconds longer. You don't need a GitHub account for it, or a key.
- There are no releases, no version numbers and no changelog. What you have is a
  commit.
- `package-lock.json` keeps you on that commit until you ask for a newer one. So
  commit that file.
- When you do ask, you get whatever is on `main` that day. It's one person's
  project, and nobody promises that your site still builds.
- `npm outdated` and `npm audit` don't tell you anything about Hardkopy itself.

## Get the newest Hardkopy

```
npm update hardkopy
npm run check
npm run build
```

If your site still works, commit `package-lock.json`. And if `npm run dev` is
running, restart it.

`npm update` without a name updates all your packages, and Hardkopy is one of
them. So if you don't want a new Hardkopy yet, name the packages that you do
want to update.

To see what has changed before you update, run `npm ls hardkopy`. The long
number that it shows after the `#` is your commit. Put that number in this
address, and open it in your browser:

```
https://github.com/shorn/hardkopy/compare/<your commit>...main
```

If your site doesn't work with the new one, go back:

```
git checkout package-lock.json
npm ci
```

(If you've already committed the new `package-lock.json`, undo that commit with
`git revert`, and then run `npm ci`.)

You can also pick a commit of Hardkopy yourself. Put its full id in your
`package.json`, in place of `main`, and run `npm update hardkopy`. If you change
it back to `main` later, you need `npm update hardkopy --allow-git=all` that one
time. Without it, npm stops with the error `EALLOWGIT`.

## After a `git pull`, use `npm ci`

If somebody you work with has updated Hardkopy in your project, and you pull and
run `npm install`, npm may say `up to date` and leave the old Hardkopy where it
is. npm compares version numbers, and every Hardkopy says that it's `0.0.0`.

`npm ci` installs everything from scratch, so it always gets the right one. Use
it whenever `package-lock.json` has changed under you, after a pull or when you
switch branches.

Use it on a build server too. If `NODE_ENV` is set to `production` there, it has
to be `npm ci --include=dev`. Otherwise npm leaves Hardkopy out, because it's
one of your `devDependencies`.

## If the build can't find Hardkopy

If it's looking for a file in `hardkopy/dist`, then npm didn't compile Hardkopy.
You've probably told npm not to run install scripts, with `ignore-scripts=true`
in the `.npmrc` in your home folder. npm doesn't warn you about that. Add this
to the `.npmrc` in your project, and run `npm ci`:

```ini
ignore-scripts=false
```

With that line, npm 12 still blocks the install scripts of packages that aren't
under `allowScripts`. But an older npm then runs the scripts of all your
packages.

Bun and Yarn 1 don't compile Hardkopy either, and Yarn says that everything went
fine. pnpm stops, and tells you what to add to its settings. What you add has
the commit in it, so you have to change it for every update. Hardkopy is only
tested with npm.
