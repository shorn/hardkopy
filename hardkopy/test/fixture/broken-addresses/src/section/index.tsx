export const src = import.meta;

/* From here, ./other is beside /docs/section, and not inside it. */
export default function Body() {
  return (
    <>
      <h1 id="absence">section</h1>
      <a href="./other">other</a>
    </>
  );
}
