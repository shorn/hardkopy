import { Note } from './Note.tsx';
import what from './what.md';

export const src = import.meta;
export const metadata = { title: 'What' };
export const body = () => (
  <>
    <div id="place">{what()}</div>
    <Note />
  </>
);
