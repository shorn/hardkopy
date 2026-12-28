# Islands are not type-checked

An island is a part of a page that does something in the reader's browser, such
as a button that counts clicks. Hardkopy doesn't let TypeScript check that a page
uses an island correctly. This describes the problem and a possible fix. Nobody
has decided to do it.

## Example

A counter island is written in three places.

The page says where the counter goes, and what number it starts from. This runs
when the site is built:

```tsx
<Island name="Counter" props={{ start: 5 }}>
  <button>5</button>
</Island>
```

The counter's own code runs in the reader's browser. Hardkopy calls this function
and gives it the `props` that the page wrote:

```ts
interface CounterProps {
  start: number;
}

export const activateCounter: Activate = (el, props) => {
  const { start } = props as CounterProps;
  // ...counts up from `start` each time the button is clicked
};
```

A third file, the page's bundle, connects the name `Counter` to that function:

```ts
export default bundle(import.meta, { Counter: activateCounter });
```

## What goes wrong

- The page can pass the wrong data, and nothing notices.
  - Change `start: 5` to `begin: 5` in the page. The editor shows no error, and
    the site builds. In the reader's browser `start` is `undefined`, so the
    counter is broken.
- The page can get the name wrong, and the editor doesn't notice.
  - Change `"Counter"` to `"Countr"`. The editor shows no error. The mistake only
    comes out when the site is built, which stops with an error.
- The editor can't go from the page to the counter's code.
  - `"Counter"` is only text, so Ctrl+click does nothing. The reader has to search
    the project for the word.

An ordinary function call has none of these problems. If the page called
`counter({ begin: 5 })`, the editor would underline the mistake straight away, and
Ctrl+click would open the function. Using an island should be as safe as that.

## Why

- `Island` accepts any text as `name`, and any value as `props`
  ([island.tsx](../build-library/island.tsx)).
- Hardkopy tells the counter's function nothing about its `props`: their type is
  `unknown` ([activate.ts](../browser/activate.ts)).
  - TypeScript won't let code use an `unknown` value, so the function has to say
    what it expects: `props as CounterProps`. TypeScript takes that on trust, and
    never compares it with what the page passes.

## What sites do today

A page can ask TypeScript to check the name and the props itself:

```tsx
<Island
  name={'Counter' satisfies keyof typeof counterBundle.islands}
  props={{ start: 5 } satisfies CounterProps}
>
```

This is hard to read, and it is easy to leave out, because nothing warns you when
it is missing.

## Possible fix

Nobody has tried this. The page would name the bundle that the island comes from,
and the counter's function would say what props it takes:

```tsx
<Island<typeof counterBundle> name="Counter" props={{ start: 5 }}>
```

```ts
export const activateCounter: Activate<CounterProps> = (el, { start }) => {
```

TypeScript could then check the name and the props against the bundle, and Ctrl+click
on `counterBundle` would lead to the code.

## Afterwards

If this is fixed, kopi.cloud should be changed to use it. These files are in the
kopi repo, under `website/kopi.cloud/src/`:

- `not-found/did-you-mean.ts`: remove `props as DidYouMeanProps`.
- `not-found/NotFound.tsx`: remove `satisfies DidYouMeanProps`, and name the bundle.
- `island/Menu.tsx`: remove `satisfies keyof typeof siteBundle.islands`, and name the
  bundle.
