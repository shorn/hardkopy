/** What the layout needs to know about a page. */
export interface Metadata {
  /** The page's name in the browser tab and in the site's menu. */
  title: string;
  /** The text a search engine shows under the title. */
  description: string;
  /** Words that find this page in the site's search box, besides those in its title and
      description. They don't have to be on the page. */
  searchTerms?: readonly string[];
}
