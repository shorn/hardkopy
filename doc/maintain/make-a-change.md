# Make a change

You need a clone of Hardkopy, and a site that uses the clone. The tests alone
won't do. The tests run the TypeScript source, and a site runs JavaScript that
npm compiled from the source. So it can happen that all the tests pass, and no
site can even install Hardkopy.

If you don't have a site, [set one up](../use/set-up.md), or use the
documentation site. It's in the clone, in `website/doc`.

## Get it running

You need git and node 26. Clone Hardkopy, or your fork of it, and install its
packages. There's another folder called `hardkopy` in the one that you clone, so
this page calls them the top folder and the inner folder:

```
git clone https://github.com/shorn/hardkopy
cd hardkopy
npm install
npm install --prefix hardkopy
```

The first `npm install` is for the top folder. It also compiles Hardkopy into
`dist/`, which is the code that a site runs. The second `npm install` is for the
inner folder. All the code and the tests are in there, and it has a
`package.json` of its own, for the test tools. If npm warns you about
vulnerabilities, see [Packages](./package.md).

Before you change anything, see if it all works. In the top folder, run:

```
npm run check
npm test
```

`npm run check` runs tsc and eslint, which print nothing if all is well.
`npm test` runs the tests in Docker. If you don't have Docker,
[run the tests without it](./test.md).

## Put it in a site

Say that you have a site that already uses Hardkopy, in `my-site`, next to the
top folder. These commands make the site use your clone:

```
cd ../my-site
npm install --no-save ../hardkopy
```

For the documentation site, run these in the top folder instead:

```
cd website/doc
npm ci
npm install --no-save ../..
```

The site is now linked to your clone: `node_modules/hardkopy` in the site is a
link to the top folder. The site's `package.json` hasn't changed, because of
`--no-save`. Ignore npm's warning about an install script. That script compiles
Hardkopy, which the first `npm install` has already done.

Now build the site, and keep a copy of the result:

```
npm run build
rm -rf out/before
cp -r out/site out/before
```

If you build a site twice, you get exactly the same files. So later on, this
copy shows you what your change did.

## Change it

In the top folder, start this command, and leave it running:

```
npm run watch
```

It compiles Hardkopy each time that you save a file. In another terminal, run
`npm run dev` in the site. (The documentation site is then at
<http://localhost:5173/hardkopy/>.) Then [find the code that you
need](./how-it-works.md), and change it. What you do to see the change depends
on where the code is in the inner folder:

- In `browser/`: nothing. The page reloads by itself. (The documentation site
  uses nothing from `browser/`. You need a site with [something
  interactive](../use/interactive.md) in it.)
- In `build-library/`, or in the file `internal/prerender.tsx`: reload the page.
- Anywhere else: stop `npm run dev`, and start it again.

If you still don't see the change, it's probably one of these:

- The site isn't linked any more. Any other `npm install` in the site replaces
  the link with the Hardkopy that the site had before, and doesn't tell you. If
  `ls -l node_modules/hardkopy` doesn't show a link, link the site again.
- There's an old file in `dist/`. When you rename or delete a source file, or
  switch to another branch, tsc doesn't delete the old JavaScript. Stop
  `npm run watch`, delete `dist/`, and start `npm run watch` again.

## Check it

`npm run dev` leaves out some of what a build does, such as checking the links.
So when your change looks right, build the site, and compare the result with the
copy that you kept:

```
npm run build
diff -r out/before out/site
```

To see the built site in a browser, run `npm run preview`.

Then run `npm run check` and the tests again, in the top folder. (Without
Docker, stop `npm run dev` and `npm run preview` first, because the tests need
the same ports.) Some mistakes get past the tests, so [look up your kind of
change](./what-tests-miss.md) too.

## Install it the way others will

So far, your site has used the clone, and all the packages that you've installed
there. Other people get a commit from git, and their npm compiles the commit
with only the packages in the top folder's `package.json`. To do the same,
commit your change to a branch, and check with `git status` that nothing is left
to commit. Then install the commit in your site:

```
npm install --no-save --allow-git=all "git+file:///home/me/hardkopy#my-change"
npm run check
npm run build
diff -r out/before out/site
```

`/home/me/hardkopy` is the full path of the top folder, and `my-change` is the
name of the branch. npm 12 needs `--allow-git=all` to install from git. Ignore
the warning about the install script here too. Whatever the warning says, npm
has compiled Hardkopy.

`diff` should show the same as it did with the link. (The names and sizes of
scripts can differ too, if the site's Vite is another version than your clone's.
A linked site uses the clone's.) If your change is missing, it isn't in the
commit. The other commands don't tell you, because they work with the old code
too. If one of them fails, mend your change, commit again, and run all of this
again.

When you're done, run `npm ci` in the site to get the site's own Hardkopy back.
Don't rely on `npm install` for that. `npm install` replaces a link, but when
you've installed a commit, it can say `up to date` and leave your commit in the
site.

## Push it

If your clone is of a fork, push the branch, and
[point your site at the fork](../use/fork.md).

If you push to `main` of the original Hardkopy, your change is released. There
are no version numbers, and nothing on GitHub runs the tests. A new site gets
whatever is on `main` that day, and an older site gets your change when somebody
updates Hardkopy there. To update the documentation site, run
`npm run update-hardkopy` in `website/doc`, and commit the lock file. Then start
the workflow "Deploy the documentation site" on GitHub.
