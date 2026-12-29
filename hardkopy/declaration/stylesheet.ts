/* What a page or the sitemap lists for the styles that it has:

     import exampleCss from './example.css';
     export const stylesheets = [exampleCss]; */

/** What a module gets when it imports a `.css` file. Importing one doesn't put it on a
    page. Listing it does. */
export interface Stylesheet {
  readonly kind: 'stylesheet';
  /** The file, as import.meta.url would have it. */
  readonly url: string;
}
