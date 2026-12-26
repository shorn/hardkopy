# Changing Hardkopy

If Hardkopy does something that you don't like, change it. You make a fork, try
your change in your site, and then tell your site to use the fork. (If you only
want another version of a package that Hardkopy uses, such as Shiki, you don't
need a fork. That's at the end of this page.)

## Try a change

Fork <https://github.com/shorn/hardkopy> on GitHub. Then get a copy of your
fork, next to your project and not inside it:

```
git clone https://github.com/your-name/hardkopy
cd hardkopy
git switch -c my-change
npm install
npm run watch
```

Leave that running. It compiles Hardkopy each time you save a file.

Your copy has another folder in it that's also called `hardkopy`, and all the
code is in there. The functions that the files in your `script` folder call are
in `hardkopy/tooling/`. So you can start reading at `dev()` in
`hardkopy/tooling/dev.ts`, for example. [How it
works](../maintain/how-it-works.md) helps you find the rest.

In another terminal, in your project, run this:

```
npm install --no-save ../hardkopy
npm run dev
```

Your site now uses the copy in that folder. (npm warns you that it has blocked
an install script. Ignore that. The script compiles Hardkopy, and
`npm run watch` does that now.)

When you've changed something in there, reload the page in your browser. If that
doesn't show your change, restart `npm run dev`. After a change to the dev
server itself, you always have to restart it.

`--no-save` leaves your `package.json` and your `package-lock.json` as they
were, so nobody else notices. A plain `npm install` puts the usual Hardkopy
back. If you add another package, that puts it back too, and you have to run
`npm install --no-save ../hardkopy` again.

Before you go on, look at what `npm run watch` says. If there's a type error,
your site may work anyway, but npm can't compile that version when you install
it from GitHub.

## Use your fork

Commit your change in your copy of Hardkopy, and push it:

```
git add .
git commit -m "What I changed"
git push -u origin my-change
```

Then change the two lines in the `package.json` of your site that have
`shorn/hardkopy` in them. One is the dependency:

```json
"hardkopy": "github:your-name/hardkopy#my-change",
```

The other one is under `allowScripts`:

```json
"github:your-name/hardkopy": true
```

(If your copy is on another git server, and not on GitHub, its address looks
like this in both lines: `git+https://git.example.com/team/hardkopy.git`. In the
first one, `#my-change` comes after it.)

Now install it, and commit both `package.json` and `package-lock.json`:

```
npm update hardkopy --allow-git=all
```

You need `--allow-git=all` this one time, because Hardkopy now comes from
somewhere else. With only the `allow-git=root` in your `.npmrc`, npm stops with
the error `EALLOWGIT`. (That looks like a bug in npm.) To go back to the
original one day, change the two lines back, and run the same command.

From then on, you update your fork like the original. When you've pushed
something new to it, run `npm update hardkopy` in your site, and commit
`package-lock.json`. The others who work on your site get it with `npm ci`. They
don't need `--allow-git=all`.

## Get what's new in the original

In your copy of Hardkopy, on your own branch:

```
git remote add upstream https://github.com/shorn/hardkopy
git fetch upstream
git merge upstream/main
git push
```

You only need the first line once. When you've pushed, run `npm update hardkopy`
in your site.

## If it's only about a package that Hardkopy uses

You don't need a fork for that. To get another version of Shiki, for example,
which does the colouring of code, add this to your `package.json`, and run
`npm install`:

```json
"overrides": {
  "shiki": "4.8.2"
}
```
