/* Exports an identity like a page module would, but no page row claims it. */
export const src = import.meta;

export default function NotAPage() {
  return <p>not a page</p>;
}
