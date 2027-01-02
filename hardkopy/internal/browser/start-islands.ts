/* What a page's script does: it waits for each island's event, downloads the file of the
   island's function, and calls the function. The script that calls this is made by
   internal/browser/browser-entry.ts, and build-library/island.tsx writes what's read here.

   Only a browser runs this. One island that fails doesn't stop the others. */
import type { BrowserFunction } from '#hardkopy/browser/browser-function.ts';
import type { IslandStarter } from '#hardkopy/browser/create-island-starter.ts';

/** An island says which starter it belongs to, because a page can have more than one. `id`
    is what it calls this one (starterId in internal/browser/browser-entry.ts). */
export function startIslands({ events }: IslandStarter<string>, id: string): void {
  for (const island of document.querySelectorAll<HTMLElement>('[data-starter]')) {
    const { starter = '', on = '', island: name = '' } = island.dataset;
    if (starter !== id) continue;
    const listen = events[on];
    if (listen === undefined) {
      console.error(`${didNotStart(name)}, because its starter has no event called ${on}.`);
      continue;
    }
    try {
      listen(island, () => void start(island, name));
    } catch (error) {
      console.error(`${didNotStart(name)}, because its event ${on} threw an error:`, error);
    }
  }
}

async function start(island: HTMLElement, name: string): Promise<void> {
  const { script = '', stylesheets = '', props = '{}' } = island.dataset;
  let found: BrowserFunction<unknown>;
  try {
    const [module] = await Promise.all([
      import(/* @vite-ignore */ script) as Promise<Record<string, BrowserFunction<unknown>>>,
      ...stylesheets.split(' ').filter(Boolean).map(loadStylesheet),
    ]);
    found = module[name]!;
  } catch (error) {
    console.error(`${didNotStart(name)}, because the browser couldn't load ${script}:`, error);
    return;
  }
  try {
    await found.run(island, JSON.parse(props));
  } catch (error) {
    console.error(`${didNotStart(name)}, because its function threw an error:`, error);
  }
}

const didNotStart = (name: string): string => `[hardkopy] The island ${name} didn't start`;

/** Waits for the stylesheet, so that the function doesn't run on a page that's about to
    change. One that doesn't load isn't a reason to leave the island dead. */
function loadStylesheet(href: string): Promise<void> {
  const { href: full } = new URL(href, document.baseURI);
  if ([...document.styleSheets].some((sheet) => sheet.href === full)) return Promise.resolve();
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = full;
  return new Promise((done) => {
    link.onload = () => done();
    link.onerror = () => done();
    document.head.append(link);
  });
}
