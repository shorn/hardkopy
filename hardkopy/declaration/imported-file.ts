/* What a page imports when Hardkopy can't tell what to do with the file:

     import plan from './plan.dwg'; */

/** What a module gets when it imports a file of a kind that Hardkopy doesn't know. It isn't an
    address. publishAsIs() publishes the file, and gives you that. */
export interface ImportedFile {
  readonly kind: 'imported-file';
}
