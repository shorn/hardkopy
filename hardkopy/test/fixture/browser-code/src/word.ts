/* A site has `#public/` in its package.json for this. A fixture has no package.json, and lint
   refuses `..` everywhere else. */
// eslint-disable-next-line no-restricted-imports, import/no-relative-parent-imports
import word from '../public/word.json';

export default word;
