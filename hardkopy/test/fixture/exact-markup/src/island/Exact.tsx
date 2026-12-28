/* Markup that React in dev reports as a hydration mismatch if the build changes
   it at all: the space at the end of a class, the separators in a list, the way
   a number is written, a newline at the start of a <pre> or a <textarea>, and raw
   HTML that can be written in more than one way. */
import { useState } from 'react';

/* The address in the template is for the site with a prefix. Vite adds the prefix
   to a URL that it finds, and this one has it already. */
const rawHtml = `<iframe allowfullscreen="allowfullscreen"></iframe>
<a download="download" href="data:,">save</a>
<my-chart open="open" dataset="x"></my-chart>
<noscript>1 &lt; 2</noscript>
<template><img src="/docs/absent.png"></template>`;

export default function Exact() {
  const [isOn, setOn] = useState(false);
  return (
    <div className={`exact ${isOn ? 'on' : ''}`}>
      <button type="button" onClick={() => setOn(true)}>
        state: {isOn ? 'on' : 'off'}
      </button>
      <input type="file" accept=".png,.jpg" />
      <svg width="10.0" height="10.0">
        <path d="M0 5H10" strokeDasharray="4,2" />
      </svg>
      <pre>{'\nsecond line'}</pre>
      <textarea defaultValue={'\nsecond line'} />
      <div dangerouslySetInnerHTML={{ __html: rawHtml }} />
    </div>
  );
}
