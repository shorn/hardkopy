/* Stands in for hardkopy/browser/browser-function. */
export interface BrowserFunction<Props> {
  file: string;
  run: (island: HTMLElement, props: Props) => void;
}

/** A function that a reader's browser downloads and calls. */
export const browserFunction = <Props>(
  file: ImportMeta,
  run: (island: HTMLElement, props: Props) => void,
): BrowserFunction<Props> => ({ file: file.url, run });
