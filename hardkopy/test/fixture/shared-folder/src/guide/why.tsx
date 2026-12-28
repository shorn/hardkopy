import { Note } from './Note.tsx';
import why from './why.md';

export const src = import.meta;
export const metadata = { title: 'Why' };
export const body = () => (
  <>
    {why()}
    <Note />
  </>
);
