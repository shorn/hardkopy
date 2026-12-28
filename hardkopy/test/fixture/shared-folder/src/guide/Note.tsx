/* A component that two of the pages have on them. The note isn't either page's own,
   so a link can't name note.md. */
import note from './note.md';

export const Note = () => <aside>{note()}</aside>;
