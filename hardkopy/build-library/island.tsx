/* Emits an island's container: the name and props that browser/activate.ts
   reads, wrapped around the island's prerendered markup. Where that markup
   comes from is what differs between the emitters — children are ordinary page
   markup the activation attaches to afterwards, `html` is another framework's
   server-rendered output injected verbatim for its adapter to hydrate, and
   `reactIsland` renders the component here.

   reactIsland uses renderToString, not renderToStaticMarkup, because react.dev
   states static-markup output cannot be hydrated (react 19.2.7). The rest of
   the page stays renderToStaticMarkup, so content ships no JS.

   The name must match a key of the pack that activates this island. Nothing
   here can check that; the use site pins it with
   `'X' satisfies keyof typeof somePack.islands`.

   Props are not hand-escaped, deliberately: React escapes attribute values
   already, and U+2028/U+2029 are inert inside an attribute. A
   `<script type="application/json">` carrier would need manual escaping of
   `<`, `>`, `&` and the line separators — the reason this uses an attribute. */
import { createElement, type ComponentType, type ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { nextIdPrefix } from '#hardkopy/internal/island-id.ts';

export function Island({ name, props, children, html }: {
  name: string;
  /** JSON-serialisable; arrives as the activation's second argument. */
  props?: unknown;
} & (
  // children and html are mutually exclusive — the union makes passing both a
  // compile error instead of silently dropping the children.
  | { children?: ReactNode; html?: never }
  | { html: string; children?: never }
)) {
  if (html !== undefined) {
    return (
      <div
        className="island"
        data-island={name}
        data-props={JSON.stringify(props ?? {})}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }
  return (
    <div className="island" data-island={name} data-props={JSON.stringify(props ?? {})}>
      {children}
    </div>
  );
}

export function reactIsland<P extends object>(name: string, Component: ComponentType<P>) {
  return function ReactIsland(props: P) {
    const idPrefix = nextIdPrefix();
    const inner = renderToString(createElement(Component as never, props as never), {
      identifierPrefix: idPrefix ?? '',
    });
    return (
      <div
        className="island"
        data-island={name}
        data-props={JSON.stringify(props ?? {})}
        data-id-prefix={idPrefix}
        dangerouslySetInnerHTML={{ __html: inner }}
      />
    );
  };
}
