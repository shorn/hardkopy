import { reactActivate } from '#hardkopy/browser/react.ts';
import { pack } from '#hardkopy/declaration/pack.ts';
import { Widget } from './Widget.tsx';

export default pack(import.meta, { Widget: reactActivate(Widget) });
