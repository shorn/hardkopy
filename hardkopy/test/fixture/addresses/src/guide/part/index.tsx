export const src = import.meta;

/* Relative addresses start from /guide/part. */
export default function Body() {
  return (
    <>
      <h1 id="end">addresses part</h1>
      <a href="./part">here</a> <a href="../guide">guide</a> <a href="../">home</a>
      <img src="../logo.svg" alt="" />
      <svg fill="url(#end)">
        <use href="#end" />
      </svg>
      <form action="" />
    </>
  );
}
