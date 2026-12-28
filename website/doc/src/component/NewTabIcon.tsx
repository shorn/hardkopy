/** Goes at the end of a link that opens in a new tab, to say so.

    U+2060 is an invisible character that stops a line break before it. With it, and the
    nowrap in global.css, the icon is never alone at the start of a line. */
export const NewTabIcon = () => (
  <span className="new-tab">
    {'\u2060'}
    <svg viewBox="0 0 12 12" role="img" aria-label="(opens in a new tab)">
      <path d="M4.5 2H2v8h8V7.5M7 1.5h3.5V5M10.5 1.5 5.5 6.5" />
    </svg>
  </span>
);
