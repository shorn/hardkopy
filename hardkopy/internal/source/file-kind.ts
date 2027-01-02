/* What Hardkopy does with each file-kind, which goes by the ending of a file's name. This is
   the only list of them. A file-kind that isn't in it is unknown, and Hardkopy can't tell
   whether to publish such a file or not. */
import { extname } from 'node:path';

/** Capitals make no difference: a camera's `.JPG` is a `.jpg`. */
export const fileKindOf = (file: string): string => extname(file).toLowerCase();

/** The images that people expect to work. A rarer one can be published in the same way as any
    unknown file-kind. */
export const imageExtensions: readonly string[] = ['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.avif'];
const fontExtensions: readonly string[] = ['.woff2', '.woff', '.ttf', '.otf', '.eot'];
const codeExtensions: readonly string[] = ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs', '.json'];
/** Vite compiles all of these to CSS (vite 8.0.16). */
const stylesheetExtensions: readonly string[] = ['.css', '.scss', '.sass', '.less', '.styl', '.stylus', '.pcss', '.postcss', '.sss'];

export const isImage = (file: string): boolean => imageExtensions.includes(fileKindOf(file));
export const isCode = (file: string): boolean => codeExtensions.includes(fileKindOf(file));
export const isStylesheet = (file: string): boolean => stylesheetExtensions.includes(fileKindOf(file));

/** Whether a file is published as it is, without the site saying so. */
export const isPublishedKind = (file: string): boolean => isImage(file) || fontExtensions.includes(fileKindOf(file));

/** Whether the part of a module's id after the '?' has one of these in it. */
export const hasQuery = (query: string, ...names: readonly string[]): boolean =>
  query.split('&').some((it) => names.includes(it.split('=')[0]!));

/** A plugin of the site's can still know what to do with an unknown one. */
export const isKnownKind = (file: string): boolean =>
  isPublishedKind(file) || isCode(file) || isStylesheet(file) || fileKindOf(file) === '.md';
