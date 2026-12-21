#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
export PATH="$PWD/node_modules/.bin:$PATH"
prettier --check scripts tests tools/*.mjs prototypes
oxlint --deny-warnings scripts tests tools prototypes
tsc --strict --noEmit --target es2022 --module preserve --skipLibCheck scripts/core/*.ts scripts/gameplay/*.ts scripts/ui/*.ts
node tools/project.mjs
node tests/run.mjs
node tools/build.mjs
node tests/browser.mjs
node tests/realtime.mjs
node tests/audio.mjs
echo "ALL CHECKS PASSED"
