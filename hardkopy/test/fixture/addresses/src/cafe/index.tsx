export const src = import.meta;

/* Relative addresses start from an address with an accent in it. */
export default function Body() {
  return (
    <>
      <h1 id="menu">addresses café</h1>
      <a href="guide">guide</a> <a href="#menu">menu</a> <a href="./café#menu">menu</a>
    </>
  );
}
