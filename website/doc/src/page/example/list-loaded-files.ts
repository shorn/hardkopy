/** Makes the island's button list the files of this site that the browser has
    loaded for the page. */
export function listLoadedFiles(island: HTMLElement): void {
  const button = island.querySelector('button');
  const list = island.querySelector('ul');
  if (!button || !list) throw new Error('the island needs a <button> and a <ul>');

  button.addEventListener('click', () => {
    list.replaceChildren(...loadedPaths().map(listItem));
  });
}

/** A browser extension can load files into the page too, and those aren't the
    site's. */
function loadedPaths(): string[] {
  return performance
    .getEntriesByType('resource')
    .map((entry) => new URL(entry.name))
    .filter((url) => url.origin === location.origin)
    .map((url) => url.pathname);
}

function listItem(path: string): HTMLLIElement {
  const code = document.createElement('code');
  code.textContent = path;
  const item = document.createElement('li');
  item.append(code);
  return item;
}
