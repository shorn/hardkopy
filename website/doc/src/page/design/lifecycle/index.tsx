import type { Metadata } from '#src/metadata.ts';
import { LifecycleDiagram } from './LifecycleDiagram.tsx';
import Lifecycle from './lifecycle.md';

export const src = import.meta;

export const metadata: Metadata = {
  title: 'Build lifecycle',
  description: 'The phases of a build, the workflows that run them, and what makes a build fail.',
};

export const body = () => (
  <>
    <Lifecycle />
    <h2>The phases in a diagram</h2>
    <LifecycleDiagram />
  </>
);
