/* The widget page's own bundle. */
import { bundle } from '#hardkopy/declaration/bundle.ts';
import { activateWidget } from './activate-widget.ts';

export default bundle(import.meta, {
  Widget: activateWidget,
});
