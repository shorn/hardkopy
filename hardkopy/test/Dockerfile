# The test suite's container. npm test builds and runs this through
# hardkopy/test/container.ts, so the suite cannot see the developer's servers
# or write outside its own filesystem (hardkopy/doc/code/testing.md).
#
# The build starts at the top of the repo, so the paths in COPY are relative to
# that, and not to this file.
FROM node:26

# Browsers in a shared path rather than a home dir, so install (root, for apt)
# and the test run (the image's stock non-root user — chromium refuses to
# sandbox as root) see the same files. The official playwright image's layout.
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

RUN mkdir /hardkopy /ms-playwright && chown node:node /hardkopy /ms-playwright
WORKDIR /hardkopy

# node 26 comes with npm 11, and npm 12 is the only version Hardkopy is tested
# with (package.json.md).
RUN npm install --global npm@12

# Dependency layers: invalidated only by a lockfile change, cached across
# source edits. --ignore-scripts: no package's install script runs in the
# image, and the suite has never needed one. It also skips Hardkopy's own
# prepare script, so the image has no dist/: the suite runs the .ts source.
COPY --chown=node:node package.json package-lock.json ./
USER node
RUN npm ci --ignore-scripts

# The test tools have a package.json of their own, in hardkopy/. Playwright and
# its config are in that folder too, so the rest of this file runs there.
COPY --chown=node:node hardkopy/package.json hardkopy/package-lock.json hardkopy/.npmrc hardkopy/
WORKDIR /hardkopy/hardkopy
RUN npm ci --ignore-scripts

# Browsers to match the @playwright/test the lockfile just pinned, so the
# image cannot drift from hardkopy/package.json. Only chromium: the config runs
# Desktop Chrome alone (hardkopy/playwright.config.ts).
USER root
RUN npx playwright install-deps chromium
USER node
RUN npx playwright install chromium

COPY --chown=node:node . /hardkopy

ENTRYPOINT ["npx", "playwright", "test"]
