---
name: code-review
description: >-
  The repo author's preferences for naming and layout, the rule on secrets,
  and a checklist of mistakes to catch in review. Use it when writing or
  reviewing code, and when adding or naming a file or directory.
---

# code review

The repo author's preferences for naming and layout, one hard rule about
secrets, and a checklist of mistakes to catch in review. The rules for code
comments are in `/doc/ai/skill/doc-writing-style/skill.md`.

## preferences

- Everything in this section is the repo author's personal taste, not a
  rule. Most of it pushes back on conventions that people copy without
  asking what they are for.
- Follow the preferences by default. If you break one, say why in a
  comment.
  - Some reasons are too obvious to need a comment. Nobody has to explain
    `package.json` or `node_modules`.
  - "An AI tool expects it" is not a reason. If a tool looks for
    `AGENTS.md` or `SKILL.md`, name the file `agents.md` or `skill.md`
    anyway, even though the tool may not find it.
- In review, ask "are you sure?" the first time a preference is broken,
  then let it go.

### singular names

- Use singular names for directories, classes, tables, docker containers
  and the like: `skill/`, not `skills/`.
  - It keeps names consistent. Otherwise people flip-flop between singular
    and plural.
  - Singular words are usually shorter: `animal` vs `animals`.
  - English plurals are irregular and easy to get wrong: "knives" or
    "knifes", "mice" or "mouses".

### no shoutcase

- Shoutcase is a name in all capitals, like `README.md` or `MAX_RETRIES`.
  Don't use it for file names, directory names or TypeScript constants:
  write `readme.md` and `maxRetries`.
  - All-caps file names are an anachronism that the industry cargo-cults
    from old Unix, where capitals sorted a file to the top of a directory
    listing. Projects no longer fit in a single directory, and nobody much
    cares about the sort order of `ls` any more.
  - A root directory full of all-caps files looks like every file is
    shouting for attention.

### lowercase file and directory names

- Name files and directories in lowercase, with dashes or underscores
  between words: `code-review/`, not `CodeReview/`.
  - The author dislikes capitalised names for the same reasons as
    shoutcase, but less strongly.
  - This preference is the least worth fighting over. Where a tool has its
    own convention, as with `Dockerfile`, live with it.

### no product-specific files

- Don't commit files or directories that exist only because one product
  looks for them: `CLAUDE.md`, `.claude/`, `.idea/`.
  - Every product wants its own, and together they clutter the root with
    files that mean nothing to anyone who doesn't use that product.
  - If you use such a product, keep its files out of git with a
    `.gitignore` entry.
  - Docs can still discuss a product and mention it by name.

### config under `.config/`

- Put config in `.config/<name>/` in the repo root, with a name that says
  what the config is for. The point is to keep loose config files from
  piling up in the root.
  - The layout is loosely based on XDG. It doesn't try to follow the XDG
    spec.
  - Don't fight a product that insists on its own location: `.git/` and
    pipeline files stay where their products put them.

## no secrets in the repo

- This is a hard rule: no secret goes anywhere in the repo directory.
  - That includes encrypted secrets, and secrets in files that `.gitignore`
    hides. The repo is public, and one mistake in an ignore file commits
    the secret.
  - Secrets don't go in a directory beside the repo either.
- Secrets live in Hardkopy's config directory, which by default is under
  the user's home directory. Machine-specific config that you don't want in
  the repo goes there too.
  - This directory does follow the XDG spec. It is
    `$XDG_CONFIG_HOME/hardkopy/`, or `~/.config/hardkopy/` if that variable
    isn't set.
  - That lets anyone whose environment has a properly secured area point
    `XDG_CONFIG_HOME` at it.

## review checklist

- Look for these mistakes when you write or review code. The author has
  seen each of them cause trouble in other projects.

### logic goes in TypeScript, not shell

- Anything with logic is a program: conditionals, loops, parsing, or more
  than a couple of commands. Write it as a `.ts` file run by node, not as a
  shell, batch or PowerShell script.
  - Shell is untyped and untestable: no compiler, no LSP, and famous silent
    failure modes such as unquoted expansion, word-splitting and `set -e`
    surprises. A `.ts` file gets types, lint and the same review as product
    code.
  - It's cross-platform for free. Every shell dialect forks the toolchain,
    and node runs the same file everywhere.
  - A `.ts` file's dependencies are pinned in `package.json`. A shell
    script uses whatever happens to be on the `PATH`.
  - It's one language to review. Fluency in bash, batch and PowerShell is
    rarer than fluency in TypeScript, so their bugs pass review.
  - LLMs make this failure cheap. They'll emit a 200-character `sed`
    incantation or a 400-character `&&` chain on request. It is write-only
    code that passes as "just a script" and dodges the rigor the same logic
    would get in a `.ts` file.
- One-line commands in npm scripts and pipeline steps are fine. The rule
  bites when logic appears.
- Shell embedded in pipeline yaml counts too: a `script:` block is a shell
  script wearing yaml. Move its logic to a `.ts` file that the yaml calls.

### no interface with a single implementation

- Don't write an interface that only one class implements. Just write the
  class.
  - The interface costs every reader an indirection. Go-to-definition lands
    on the interface instead of the code, and at every call site the reader
    has to ask which implementation runs, although there is only one.
  - It doesn't buy future flexibility either. An interface designed against
    one implementation gets shaped by that implementation's incidentals.
    When a real second one arrives, the interface is usually wrong and gets
    reworked anyway.
  - Extract the interface when a second implementation forces it. That
    refactor is mechanical. Even then, expect the interface to change: its
    true shape often doesn't show until the third implementation.
  - Mocking doesn't need one either. Use a mocking tool, or write the class
    so it can be overridden.
- A TypeScript `interface` that just describes the shape of data is fine.
  The rule only covers interfaces that classes implement.

### no datetime handling in business logic

- Don't write datetime handling by hand in business logic. Factor it out
  into helper functions, each one named for its intent and well documented.
  - Datetime bugs are timezone, daylight-saving and boundary bugs. They
    usually pass review and unit tests, then corrupt production data on a
    transition day. Occasionally one shows up in tests instead, as a flaky
    failure.
  - Helpers give one place to test the edge cases. They also let call sites
    say what they mean instead of doing arithmetic.
  - This goes double for LLMs. Left alone they write lazy, duplicated,
    bug-prone datetime code inline, so don't accept it.
