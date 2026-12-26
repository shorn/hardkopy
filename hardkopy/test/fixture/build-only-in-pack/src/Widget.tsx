import { routeTo } from '#hardkopy/build-library/route.ts';
import { metadata, src } from './about/index.tsx';

export const Widget = () => <a href={routeTo(src)}>{metadata.title}</a>;
