/* The widget page's own pack. */
import { pack } from '#hardkopy/declaration/pack.ts';
import { activateWidget } from './activate-widget.ts';

export default pack(import.meta, {
  Widget: activateWidget,
});
