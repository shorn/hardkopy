import Prose from './help.md';
import './help.css';

export const src = import.meta;
export const metadata = { title: 'Help' };
export const body = Prose;
