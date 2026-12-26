# Packages

## Which `package.json`?

There are two. One is in the folder that you cloned, which this page calls the
top folder. The other is in the `hardkopy` folder inside it, the inner folder.

npm normally leaves out the `devDependencies` of a package that you install. But
sites get Hardkopy from git, so npm has to compile Hardkopy on the machine where
it's installed, and npm needs the `devDependencies` to do that. So everybody who
installs Hardkopy downloads everything in the top folder's `package.json`. Only
put a package in there if Hardkopy needs the package to run or to compile:

- in `dependencies`, if Hardkopy's code imports it, such as `shiki`, which
  colours code
- in `devDependencies`, if only the compiler needs it, such as `typescript`

Every other package goes in the inner folder's `package.json`: eslint,
Playwright (which runs the tests), and whatever only a test uses.

If Hardkopy needs a package that's only in the inner folder's `package.json`,
`npm run check` and the tests still pass, because your machine has it. On
everybody else's machine, the install fails. So [install your commit in a
site](./make-a-change.md) before you push.

An npm workspace would save you one of the two `npm install`s. But when that was
tried, everybody who installed Hardkopy got eslint and Playwright as well.

## React and Vite

React and Vite belong to the site. They're in `peerDependencies`, with a range
of versions, and Hardkopy uses the copies that the site has. (In a site that's
linked to your clone, it uses the clone's Vite.) The versions in the top
folder's `package-lock.json` are only the ones that you test with. In the top
folder, these commands run the tests with the newest versions, and then go back
to the ones in the lock file:

```
npm install --no-save vite@latest react@latest react-dom@latest
npm run test:host
npm ci
```

(`npm run test:host` runs [the tests](./test.md) without Docker. In Docker, the
tests always use the versions in the lock file.)

To go on testing with a newer Vite, run `npm update vite`. That only changes the
lock file, and never goes outside the range. Change the range when Hardkopy
stops working with the oldest version in the range.

## Other packages

Every other package has an exact version. Add a new one with `--save-exact`. To
upgrade a package, change its version, and run `npm install` in the same folder.
Then the upgrade is [a change like any other](./make-a-change.md).

Some of Hardkopy's code relies on details of other packages, which can change in
any version. The comment beside such code names the version, as in
`(vite 8.0.16)`. So after you upgrade any package, Vite and React included,
search the code for the old version number, and check that each comment is still
true.

## When npm finds vulnerabilities

`npm audit` says which package it is, and `npm ls` with the package's name says
what uses it.

- If it's Vite, or a package that Vite uses, sites don't get it from Hardkopy,
  because every site has a Vite of its own. `npm update vite` gets you a newer
  one.
- If it's in the inner folder, no site ever gets it.
- If it comes with one of the top folder's `dependencies`, sites do get it.
  Upgrade that dependency.
