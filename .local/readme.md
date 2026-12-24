Everything in this dir gets ignored, except this readme and the `.gitignore`.

It can be used for storing input files, data files, output files, temporary
build files or caches, whatever.

Basically, anything you're sure you don't want committed.

*BUT NOT SECRETS!*

Don't put secrets in this dir, even prod data is probably a bad idea.
This is a public repo - if someone accidentally mis-configures the ignore
files, anything in here could get committed.

## How the ignoring works

- the root `.gitignore` ignores the whole `/.local` directory
- the `.gitignore` in this directory redundantly ignores everything in it,
  except itself and this readme, in case the root file gets mis-configured
- because the root rule covers the whole directory, it covers these two files
  as well - they're only tracked because they were added with `git add -f`
  - once tracked, changes to them show up as normal
  - tracking any other file in here needs both an exception in this
    directory's `.gitignore` and a `git add -f`

## Why the name starts with a dot

Shell `*`, TypeScript's `include` wildcards and most glob libraries skip
dot-directories by default, so scratch files in here are unlikely to get
type-checked, linted or run as tests.
