export const src = import.meta;

/* Relative addresses start from /guide, so ./part would be the page /part. */
export default function Body() {
  return (
    <>
      <h1 id="part">addresses guide</h1>
      <a href="./guide/part">part</a> <a href="./">home</a>
    </>
  );
}
