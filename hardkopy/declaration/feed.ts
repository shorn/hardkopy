/* One published feed and its rows. The consumer-project maps its own metadata
   into these — Hardkopy holds no metadata (decisions.md) — so every fact an Atom
   document needs arrives here as plain data. The publishing modes are
   ordinary TypeScript, not options: publish a subset by filtering before the
   map, override a date by spreading over a mapped entry, and an entry that
   is its own announcement is a literal with content and no link. */

/** One feed the site publishes: the build derives an Atom document (RFC 4287)
    at path. Declaring any feed requires BuildOptions.canonicalBase — entry
    links and ids must be absolute. */
export interface Feed {
  /** Path of the emitted file inside the site, e.g. '/feed/blog.atom'. */
  path: string;
  title: string;
  /** The feed-level author Atom requires. */
  author: string;
  /** Emitted in this order — sorting is the consumer-project's own code. Empty is
      fatal: the feed's updated is its newest entry's. */
  entries: readonly FeedEntry[];
}

/** One entry. Dates are 'YYYY-MM-DD' (emitted as UTC midnight) or full
    RFC 3339. */
export interface FeedEntry {
  title: string;
  /** A path inside the site, such as a page's route, or a full address. A path never
      has the site's prefix. The build stops if it leads nowhere, like any other link.
      Absent = the entry is its own content: content and id become required. */
  link?: string;
  /** Stable identity for readers; the resolved link when absent. */
  id?: string;
  /** Last significant change — Atom requires it, and the newest across
      entries becomes the feed's own updated. */
  updated: string;
  published?: string;
  /** Plain text, no markup. */
  summary?: string;
  /** Plain text, no markup. Rendered article HTML is deliberately absent —
      it needs render access (doc/todo.md, full-content feed entries). */
  content?: string;
}
