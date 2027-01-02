/* Makes `.md` files importable, as a Vite plugin for a consumer-project's
   vite.config. This file is only the option type and the hook; what a `.md`
   compiles to is internal/source/md-transform.ts. */
import type { Plugin } from 'vite';
import { isMdModuleId, mdModuleSource } from '#hardkopy/internal/source/md-transform.ts';

export interface MarkdownPluginOptions {
  /** Import specifier of the module exporting compileMd — the consumer-project's
      md-vocabulary binding, passed in where the plugin is wired
      (vite.config.ts): the boundary is config, and Hardkopy never imports the
      consumer-project (rules.md). */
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
      return { code: mdModuleSource(code, vocabulary, root, id), map: null };
    },
  };
}
