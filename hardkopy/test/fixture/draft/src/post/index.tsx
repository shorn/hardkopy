import { url } from './Q&A.png';

export const src = import.meta;
export const metadata = { title: 'A post', isDraft: false };
export const body = () => <img src={url} alt="" />;
