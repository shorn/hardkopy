import { bundle } from 'hardkopy/declaration/bundle';
import { listLoadedFiles } from './list-loaded-files.ts';
import './example.css';

export default bundle(import.meta, { LoadedFiles: listLoadedFiles });
