import { url } from './unfinished.webp';

export { url as cover } from './cover.png';

export const src = import.meta;
export const metadata = { title: 'Not finished', isDraft: true };
export const body = () => <img src={url} alt="" />;
