/* The one runner for all three test families — contract, artifact and dev
   (hardkopy/doc/code/testing.md). Only the artifact family and some dev
   tests ask for a `page`; the rest never launch a browser.

   Serial by choice, not by inheritance: fixtures build in place, so parallel
   workers would race on the shared fixture out/ dirs (compose and bundle both
   rm -rf them). The fixed server ports cost nothing — npm test has its
   container to itself (hardkopy/test/container.ts). The whole suite is
   in-process and fast, so there is nothing to win back. */
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'test',
  /* fixture/ holds sites the tests build, never tests: this keeps the runner
     out of it without a second exclusion to maintain. */
  testMatch: '*.test.ts',
  workers: 1,
  /* out/ is the machine-owned dir (site-anatomy.md), so traces and
     screenshots land there with the other build output rather than in a new
     top-level dir needing its own gitignore line. */
  outputDir: '../out/test-results',
  reporter: [['list']],
  use: {
    ...devices['Desktop Chrome'],
    trace: 'retain-on-failure',
  },
});
