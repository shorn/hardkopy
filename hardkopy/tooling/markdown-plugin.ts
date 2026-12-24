/* Makes `.md` files importable, as a Vite plugin for a site's vite.config.
   This file is only the option type and the hook; what a `.md` compiles to is
   internal/md-transform.ts. */
import type { Plugin } from 'vite';
import { isMdModuleId, mdModuleSource } from '#hardkopy/internal/md-transform.ts';

export interface MarkdownPluginOptions {
  /** Import specifier of the module exporting compileMd — the site's
      md-vocabulary binding, passed in where the plugin is wired
      (vite.config.ts): the boundary is config, never a site import
      (rules.md). */
  vocabulary: string;
}

export function markdownPlugin({ vocabulary }: MarkdownPluginOptions): Plugin {
  let root = '';
  return {
    name: 'hardkopy-markdown',
    configResolved(config) {
      root = config.root;
    },
    transform(code, id) {
      if (!isMdModuleId(id)) return null;
      const md = mdModuleSource(code, vocabulary, root, id);
      // a link target is checked but never imported, so watch it by hand: a
      // delete or rename must re-run this transform, not serve a stale pass
      for (const file of md.watched) this.addWatchFile(file);
      return { code: md.code, map: null };
    },
  };
}
