#!/usr/bin/env bash
set -euo pipefail
mkdir -p dist/server dist/.openai
cp .openai/hosting.json dist/.openai/
node_modules/.bin/esbuild worker/client.js --bundle --minify --format=esm --outfile=worker/client.bundle.txt
node_modules/.bin/esbuild worker/index.js --bundle --minify --format=esm --outfile=dist/server/index.js --loader:.txt=text
