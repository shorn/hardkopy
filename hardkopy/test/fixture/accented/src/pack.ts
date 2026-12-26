/* css only: page.css names a picture with a space in its name. */
import { pack } from '#hardkopy/declaration/pack.ts';
import './page.css';

export default pack(import.meta, {});
